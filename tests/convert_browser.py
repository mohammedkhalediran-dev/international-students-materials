# python3 -I tests/convert_browser.py — تحويل الملفات وفحصها قبل النشر: صور ← PDF، PDF تالف أو فارغ، PowerPoint عبر Google (محاكى)
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(__file__))); import guest_mode  # noqa: E402
import os, subprocess, time, tempfile, zipfile, json
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); PORT = 8791; BASE = f'http://localhost:{PORT}/'
srv = subprocess.Popen(['node', os.path.join(HERE, 'dev_server.mjs'), str(PORT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
fails = []; passes = 0
def chk(c, m):
    global passes
    if c: passes += 1
    else: fails.append(m); print('FAIL', m)
tmp = tempfile.mkdtemp()
def make(name, pages):
    path = os.path.join(tmp, name); subprocess.run(['node', os.path.join(HERE, 'make_pdf.cjs'), path, str(pages)], check=True); return path
good = make('Lecture 1 - Cells.pdf', 2)
export = make('export.pdf', 2)
broken = os.path.join(tmp, 'Lecture 3 broken.pdf'); open(broken, 'wb').write(b'%PDF-1.7\n' + os.urandom(3000))
def pptx(name, slides):
    path = os.path.join(tmp, name)
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        for i, t in enumerate(slides, 1):
            z.writestr(f'ppt/slides/slide{i}.xml', f'<p:sld><p:txBody><a:p><a:r><a:t>{t}</a:t></a:r></a:p></p:txBody></p:sld>')
    return path
ok_pptx = pptx('Lecture 4 - Immunity.pptx', ['Innate immunity page 1', 'Innate immunity page 2'])
short_pptx = pptx('Lecture 5 - More.pptx', ['Innate immunity page 1', 'page 2', 'page 3'])
lost = pptx('Lecture 6 - Lost.pptx', ['alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november oscar papa quebec romeo sierra tango uniform victor whiskey', 'x'])
GIS = "window.google={accounts:{oauth2:{initTokenClient:function(o){return{requestAccessToken:function(){o.callback({access_token:'t'})}}}}}};"
seen = []; mode = {'export': 'ok', 'upload': 'ok'}
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/opt/pw-browsers/chromium')
        p = b.new_context(viewport={'width': 440, 'height': 894}, service_workers='block').new_page(); errs = []
        p.on('pageerror', lambda e: errs.append(str(e))); p.on('dialog', lambda d: d.accept())
        p.route('**/api/tools/config', lambda r: r.fulfill(json={'ok': True, 'driveConvert': 'cid'}))
        p.route('https://accounts.google.com/gsi/client', lambda r: r.fulfill(body=GIS, content_type='text/javascript'))
        def drive(route):
            req = route.request; seen.append(req.method + ' ' + req.url.split('googleapis.com/')[1].split('?')[0])
            h = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'location'}
            if req.method == 'OPTIONS': return route.fulfill(status=204, headers=h)
            if req.method == 'POST' and mode['upload'] == 'full': return route.fulfill(status=403, headers=h, json={'error': {'errors': [{'reason': 'storageQuotaExceeded'}]}})
            if req.method == 'POST': return route.fulfill(status=200, headers={**h, 'location': 'https://www.googleapis.com/put/1'}, body='')
            if req.method == 'PUT': return route.fulfill(status=200, headers=h, json={'id': 'f1'})
            if req.method == 'DELETE': return route.fulfill(status=204, headers=h)
            pdf = dict(status=200, headers={**h, 'content-type': 'application/pdf'}, body=open(export, 'rb').read())
            if '/export?' in req.url and mode['export'] != 'ok':
                return route.fulfill(status=403, headers=h, json={'error': {'errors': [{'reason': 'exportSizeLimitExceeded'}]}})
            if 'fields=exportLinks' in req.url:
                links = {'application/pdf': 'https://www.googleapis.com/big/1'} if mode['export'] == 'link' else {}
                return route.fulfill(status=200, headers=h, json={'exportLinks': links})
            route.fulfill(**pdf)
        p.route('https://www.googleapis.com/**', drive)
        p.goto(BASE + 'upload.html'); p.wait_for_timeout(400)
        p.fill('#code', 'test-code-sara'); p.click('#loginBtn'); p.wait_for_selector('#appArea:not([hidden])')
        p.select_option('#course', 'medical-immunology')
        status = lambda i: p.locator('#queue .up-row').nth(i).locator('.up-row-status').inner_text()
        def settled(i, word):
            try: p.wait_for_function("([i,w]) => ((document.querySelectorAll('#queue .up-row-status')[i]||{}).textContent||'').includes(w)", arg=[i, word], timeout=20000)
            except Exception: print('  status:', status(i))
            return word in status(i)

        # العربي من PDF تنقلب حروفه المدمجة، ولا يُعد ضياعاً؛ والكلمة المفقودة فعلاً تُذكر
        cov = p.evaluate("MSConvert.coverage('الانقباض والانبساط البطين الأيسر', 'االنقباض واالنبساط البطني األيسر')")
        chk(cov['ratio'] == 1, 'الحروف المدمجة المقلوبة مقبولة: ' + json.dumps(cov, ensure_ascii=False))
        cov = p.evaluate("MSConvert.coverage('الانقباض الهرمونات', 'االنقباض فقط')")
        chk(cov['missing'] == ['الهرمونات'], 'الكلمة المفقودة تُكتشف: ' + json.dumps(cov, ensure_ascii=False))

        # صورتان تصيران ملفاً واحداً
        pics = []
        for n, color in ((1, 'red'), (2, 'blue')):
            data = p.evaluate("(c) => { const v=document.createElement('canvas'); v.width=900; v.height=1200; const g=v.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,900,1200); g.fillStyle=c; g.fillRect(100,100,500,500); return v.toDataURL('image/png').split(',')[1]; }", color)
            import base64; path = os.path.join(tmp, f'Lecture 2 - Shot {n}.png'); open(path, 'wb').write(base64.b64decode(data)); pics.append(path)
        p.set_input_files('#file', pics)
        chk(p.locator('#queue .up-row').count() == 1, 'صورتان = ملف واحد')
        chk(settled(0, 'سليم: 2 صفحة'), 'الصور تحولت إلى PDF بصفحتين')
        p.locator('#queue .up-row button', has_text='معاينة').click(); p.wait_for_selector('.cv-dlg canvas')
        p.wait_for_function("document.querySelectorAll('.cv-dlg canvas').length === 2")
        p.screenshot(path=os.path.join(tmp, 'preview.png'))
        p.locator('.cv-dlg button', has_text='إغلاق').click()
        chk(p.evaluate('document.documentElement.scrollWidth') <= 440, 'لا تمرير أفقي')

        p.set_input_files('#file', broken); chk(settled(1, 'تالف'), 'PDF التالف يُرفض')
        p.locator('#queue .up-row').nth(1).locator('.r-number').fill('3')
        chk('تالف' in status(1), 'سبب الرفض يبقى بعد تعديل الخانات')
        chk(p.locator('#send').is_enabled(), 'الملف التالف لا يمنع رفع السليم')

        p.set_input_files('#file', ok_pptx)
        chk(settled(2, 'اضغط'), 'PowerPoint ينتظر موافقة الرافع')
        chk(not any(x.startswith('POST') for x in seen), 'لا يُرسل شيء إلى Google قبل الضغط')
        row = p.locator('#queue .up-row').nth(2)
        row.locator('button', has_text='حوّل').click()
        chk(settled(2, 'راجع الصفحات'), 'بعد التحويل تلزم المراجعة')
        chk('DELETE drive/v3/files/f1' in seen, 'النسخة المؤقتة تُحذف من Drive')
        row.locator('button', has_text='راجع').click(); p.wait_for_selector('.cv-dlg canvas')
        p.locator('.cv-dlg button', has_text='الصفحات سليمة').click()
        chk(settled(2, 'روجعت'), 'بعد المراجعة يصير جاهزاً')
        p.set_input_files('#file', short_pptx)
        chk(settled(3, 'ناقصة'), 'صفحات أقل من الشرائح: مرفوض')
        p.set_input_files('#file', lost)
        chk(settled(4, 'ضاع'), 'نص ضائع: مرفوض')

        # حد Google (10 ميغا) ومساحة ممتلئة: رابط التصدير، وإلا رسالة واضحة
        def extra(i, name, export_mode, upload_mode, word):
            mode.update(export=export_mode, upload=upload_mode)
            p.set_input_files('#file', pptx(name, ['Innate immunity page 1', 'Innate immunity page 2']))
            chk(settled(i, word), name + ': ' + word)
            row = p.locator('#queue .up-row').nth(i); row.locator('button', has_text='إزالة').click()
            mode.update(export='ok', upload='ok')
        n = p.locator('#queue .up-row').count()
        extra(n, 'Lecture 7 - Big.pptx', 'link', 'ok', 'راجع الصفحات')
        extra(n, 'Lecture 8 - Huge.pptx', 'none', 'ok', 'أكبر من 10 ميغا')
        extra(n, 'Lecture 9 - Full.pptx', 'ok', 'full', 'ممتلئة')

        p.click('#send'); p.wait_for_timeout(300)
        p.wait_for_function("document.querySelectorAll('#queue .up-row').length === 3", timeout=30000)
        names = p.evaluate("fetch('api/uploads').then(r => r.json()).then(d => (d.uploads || d.items || d).map(x => x.name || x.label))")
        chk(len(names) == 2, 'رُفع الملفان السليمان فقط: ' + json.dumps(names, ensure_ascii=False))
        chk(not errs, 'بلا أخطاء JavaScript: ' + str(errs))
        b.close()
finally:
    srv.kill()
print(('convert OK: %d checks' % passes) if not fails else 'FAILED %d' % len(fails))
print('shot', os.path.join(tmp, 'preview.png'))
raise SystemExit(1 if fails else 0)

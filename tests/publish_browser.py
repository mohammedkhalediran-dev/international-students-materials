# python3 -I tests/publish_browser.py — «نشر محاضرة للطلاب» من دفتري: يظهر لصاحب الصلاحية فقط، ويرفع ملفاً مفحوصاً بالحقول الصحيحة
import os, subprocess, time, tempfile, json
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); PORT = 8792; BASE = f'http://localhost:{PORT}/'
srv = subprocess.Popen(['node', os.path.join(HERE, 'dev_server.mjs'), str(PORT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.5)
fails = []; passes = 0
def chk(c, m):
    global passes
    if c: passes += 1
    else: fails.append(m); print('FAIL', m)
tmp = tempfile.mkdtemp()
good = os.path.join(tmp, 'Lecture 7 - Cytokines.pdf')
subprocess.run(['node', os.path.join(HERE, 'make_pdf.cjs'), good, '2'], check=True)
CID = 'medical-immunology'
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/opt/pw-browsers/chromium')
        def page(role, courses=None):
            p = b.new_context(viewport={'width': 440, 'height': 894}, service_workers='block').new_page()
            sent = []; errs = []
            p.on('pageerror', lambda e: errs.append(str(e)))
            user = {'id': 5, 'name': 'Test', 'email': 't@x.y', 'role': role}
            p.add_init_script("localStorage.setItem('ms.authed','1');localStorage.setItem('ms.tour','99');localStorage.setItem('ms.sem','3')")
            p.route('**/api/auth/me', lambda r: r.fulfill(json={'ok': True, 'user': user}))
            p.route('**/api/auth/config', lambda r: r.fulfill(json={'ok': True, 'enabled': True, 'clientId': ''}))
            p.route('**/api/check', lambda r: r.fulfill(json={'ok': True, 'name': 'Test', 'courses': courses, 'semester': None}) if role != 'student' else r.fulfill(status=401, json={'ok': False}))
            def chunk(r): sent.append(('chunk', len(r.request.post_data_buffer or b''))); r.fulfill(json={'ok': True})
            p.route('**/api/chunk*', chunk)
            p.route('**/api/finish', lambda r: (sent.append(('finish', json.loads(r.request.post_data))), r.fulfill(json={'ok': True})))
            return p, sent, errs
        def menu(p, url):
            p.goto(BASE + url); p.wait_for_timeout(1500); p.click('#dfAdd'); p.wait_for_timeout(200)
            return p.locator('#dfMenu').inner_text()

        p, sent, errs = page('student'); chk('نشر محاضرة' not in menu(p, f'dafter.html#s={CID}'), 'الطالب لا يرى النشر')
        p, sent, errs = page('rep', ['nutrition-principles']); chk('نشر محاضرة' not in menu(p, f'dafter.html#s={CID}'), 'الممثل لا يرى النشر في مادة ليست من كورسه')
        p, sent, errs = page('uploader')
        chk('نشر محاضرة' in menu(p, f'dafter.html#s={CID}'), 'الرافع يرى النشر')
        p.locator('#dfMenu').get_by_text('نشر محاضرة للطلاب').click(); p.wait_for_selector('.cv-pub')
        ok = p.locator('.cv-pub button[type=submit]')
        chk(ok.is_disabled(), 'النشر معطل بلا ملف')
        chk(p.locator('.cv-pub select').first.input_value() == CID, 'المادة الحالية مختارة')
        p.set_input_files('#pubFile', good)
        p.wait_for_function("document.querySelector('.cv-status').textContent.includes('سليم')", timeout=20000)
        chk(p.locator('.cv-pub input[type=number]').input_value() == '7', 'الرقم من اسم الملف')
        chk(p.locator('.cv-pub input[maxlength="200"]').input_value() == 'Cytokines', 'العنوان من اسم الملف')
        chk(p.evaluate("document.querySelector('.cv-pub').scrollWidth <= document.querySelector('.cv-pub').clientWidth"), 'لا تمرير أفقي في النافذة')
        p.screenshot(path=os.path.join(tmp, 'publish.png'))
        ok.click(); p.wait_for_function("document.querySelector('.cv-status').textContent.includes('نُشرت')", timeout=20000)
        fin = [x[1] for x in sent if x[0] == 'finish']
        chk(len(fin) == 1 and fin[0]['courseId'] == CID and fin[0]['number'] == 7 and fin[0]['type'] == 'lecture' and fin[0]['title'] == 'Cytokines' and fin[0]['filename'].endswith('.pdf'), 'الحقول المرسلة: ' + json.dumps(fin, ensure_ascii=False))
        chk(sum(x[1] for x in sent if x[0] == 'chunk') == os.path.getsize(good), 'الملف أُرسل كاملاً')
        with p.expect_navigation(): ok.click()
        chk(not errs, 'بلا أخطاء JavaScript: ' + str(errs))
        b.close()
finally:
    srv.kill()
print(('publish OK: %d checks' % passes) if not fails else 'FAILED %d' % len(fails))
print('shot', os.path.join(tmp, 'publish.png'))
raise SystemExit(1 if fails else 0)

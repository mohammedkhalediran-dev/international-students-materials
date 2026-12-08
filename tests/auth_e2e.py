# python3 -I tests/auth_e2e.py — دخول Google (برمز اختبار) ومزامنة بين جهازين وصفحة الدخول وعودة الزائر.
import subprocess, time, sys, os
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PORT = 8773; BASE = f'http://localhost:{PORT}/'
srv = subprocess.Popen(['node', '--no-warnings', os.path.join(ROOT, 'tests', 'dev_server.mjs'), str(PORT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
fails = []
def chk(c, m):
    if not c: fails.append(m); print('FAIL', m)
def google_login(pg, email='ali@test.com', sub='sub-ali', name='Ali Test'):
    # يحاكي ما يفعله زر Google: رمز موقّع يُرسل إلى الخادم
    return pg.evaluate("""async ([email, sub, name]) => {
      const t = await (await fetch('/__test/token?email=' + encodeURIComponent(email) + '&sub=' + sub + '&name=' + encodeURIComponent(name))).text();
      const r = await fetch('/api/auth/google', {method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({credential: t})});
      return r.status;
    }""", [email, sub, name])
try:
  with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium')
    A = b.new_context(); B = b.new_context()
    for c in (A, B): c.route('https://accounts.google.com/**', lambda r: r.abort()); c.route('https://fonts.googleapis.com/**', lambda r: r.abort())
    pa = A.new_page(); errs = []; pa.on('pageerror', lambda e: errs.append(str(e)))
    # صفحة الدخول: Google محجوب -> رسالة، والزائر يعمل
    pa.goto(BASE + 'login.html'); pa.wait_for_timeout(1500)
    chk(pa.locator('#googleBtn').is_visible(), 'custom google button visible when GIS unavailable')
    pa.wait_for_function("document.getElementById('notice').textContent.length > 0", timeout=12000)
    chk('زائر' in pa.inner_text('#notice'), 'offline Google message suggests guest')
    pa.click('[data-auth="guest"]'); pa.wait_for_url('**/index.html', timeout=5000)
    # ضيف يضيف مفضلة ثم يسجّل
    pa.wait_for_timeout(800)
    chk(pa.locator('#accountBtn').inner_text().strip() == 'تسجيل الدخول', 'guest sees login button in header')
    pa.evaluate("MS.favs.toggle('medical-immunology')")
    chk(google_login(pa) == 200, 'google login ok'); pa.reload(); pa.wait_for_timeout(2500)
    chk(pa.locator('#accountBtn').inner_text().strip() == 'Ali', 'header shows first name')
    # صفحة الدخول لمن سجّل: رسالة واسمه وخروج
    pa.goto(BASE + 'login.html'); pa.wait_for_timeout(1000)
    chk('Ali Test' in pa.inner_text('#actions'), 'login page shows logged-in state')
    # جهاز ب
    pb = B.new_page(); pb.on('pageerror', lambda e: errs.append(str(e)))
    pb.goto(BASE + 'index.html'); pb.wait_for_timeout(500)
    chk(google_login(pb) == 200, 'device B login ok'); pb.reload(); pb.wait_for_timeout(3000)
    favs = pb.evaluate("JSON.parse(localStorage.getItem('ms.fav')||'[]')")
    chk('medical-immunology' in favs, f'favorite synced to device B: {favs}')
    pb.evaluate("MS.progress.toggle('medical-immunology', 1)"); pb.wait_for_timeout(2500)
    pa.goto(BASE + 'index.html'); pa.wait_for_timeout(2800)
    read = pa.evaluate("JSON.parse(localStorage.getItem('ms.read')||'{}')")
    chk(read.get('medical-immunology') == [1], f'progress synced to device A: {read}')
    # خروج
    pa.goto(BASE + 'login.html'); pa.wait_for_timeout(800); pa.click('#actions button:last-child'); pa.wait_for_timeout(1000)
    chk(pa.evaluate("localStorage.getItem('ms.fav')") is None, 'logout clears synced local data')
    chk(pa.evaluate("fetch('/api/auth/me').then(r=>r.status)") == 401, 'session closed after logout')
    # الأدوار والتبليغات: طالب لا يكتب، المشرف يجعله ممثلاً، والزائر يرى التبليغ
    chk(google_login(pa) == 200, 'ali logs in again')
    pa.goto(BASE + 'announce.html'); pa.wait_for_timeout(1200)
    chk(pa.locator('#formCard').is_hidden() and 'ممثل الدفعة' in pa.inner_text('#msg'), 'student cannot use announcements page')
    C = b.new_context(); C.route('https://fonts.googleapis.com/**', lambda r: r.abort())
    pc = C.new_page(); pc.on('pageerror', lambda e: errs.append(str(e)))
    pc.goto(BASE + 'index.html'); pc.wait_for_timeout(400)
    chk(google_login(pc, email='boss@x.com', sub='sub-boss', name='Boss') == 200, 'admin login ok')
    pc.goto(BASE + 'admin.html'); pc.wait_for_timeout(1500)
    chk(pc.locator('select.field').count() == 1, 'admin page shows one role select (admin row has none)')
    # الخادم يرفض أن يوقف المشرف حسابه (self_locked) فلا يظهر زر «إيقاف» في صفّه
    boss_row = pc.locator('.up-item', has_text='boss@x.com'); ali_row = pc.locator('.up-item', has_text='ali@test.com')
    chk(boss_row.locator('button', has_text='إيقاف').count() == 0, 'no disable button on the admin own row')
    chk(ali_row.locator('button', has_text='إيقاف').count() == 1, 'disable button still on other rows')
    pc.select_option('select.field', 'rep'); pc.wait_for_timeout(1200)
    chk('تم تغيير الدور' in pc.inner_text('#msg'), 'admin sets rep role')
    pa.reload(); pa.wait_for_timeout(1500)
    chk(pa.locator('#formCard').is_visible(), 'rep sees the announcement form')
    pa.fill('#title', 'موعد الامتحان'); pa.fill('#body', 'يوم الأحد القادم')
    pa.click('#send'); pa.wait_for_timeout(1200)
    chk('موعد الامتحان' in pa.inner_text('#list'), 'rep sees the posted announcement')
    G = b.new_context(); G.route('https://fonts.googleapis.com/**', lambda r: r.abort())
    pg = G.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + 'index.html'); pg.wait_for_timeout(1800)
    chk(pg.locator('#announcements').is_visible() and 'موعد الامتحان' in pg.inner_text('#annList'), 'guest sees the announcement on the home page')
    pa.click('#list .btn'); pa.wait_for_timeout(1000)
    pg.reload(); pg.wait_for_timeout(1500)
    chk(pg.locator('#announcements').is_hidden(), 'section hides after the announcement is deleted')
    # الرفع بالحساب: الممثل يدخل صفحة الرفع بلا رمز
    pa.goto(BASE + 'upload.html'); pa.wait_for_timeout(1500)
    chk(pa.locator('#appArea').is_visible(), 'rep enters the upload page without a code')
    # صفحات الخصوصية والشروط وجهات الاتصال
    for u in ('privacy.html', 'terms.html'):
        pa.goto(BASE + u); pa.wait_for_timeout(300); chk(pa.locator('.doc h1').count() == 1, u + ' renders')
    pa.goto(BASE + 'login.html#contact'); pa.wait_for_timeout(500)
    chk(pa.evaluate("document.getElementById('contact').open"), 'contact dialog opens from hash')
    chk(pa.locator('.c-row').count() == 7, 'seven contact rows')
    # الدردشة: لا تظهر أزرار كتم/حذف لرسالة صاحبها في رتبة المشاهد أو أعلى (الخادم يرفضها)، ولا حذف لرسالتي بعد 15 دقيقة لغير المشرف
    import json as _json
    def chat_page(me, items):
        X = b.new_context(); X.route('https://fonts.googleapis.com/**', lambda r: r.abort())
        X.route('**/api/chat/rooms', lambda r: r.fulfill(status=200, content_type='application/json', body=_json.dumps({'ok': True, 'items': [{'id': 1, 'slug': 'general', 'name': 'عامة'}], 'me': me})))
        X.route('**/api/chat/messages*', lambda r: r.fulfill(status=200, content_type='application/json', body=_json.dumps({'ok': True, 'items': items})))
        pg2 = X.new_page(); pg2.on('pageerror', lambda e: errs.append(str(e)))
        pg2.goto(BASE + 'chat.html'); pg2.wait_for_selector('.chat-msg', timeout=8000); pg2.wait_for_timeout(300)
        return pg2
    now = int(time.time() * 1000); old = now - 60 * 60 * 1000
    msg = lambda i, uid, at, **k: dict({'id': i, 'user_id': uid, 'user_name': 'u' + str(uid), 'body': 'نص ' + str(i), 'created_at': at, 'deleted_at': None}, **k)
    acts = lambda pg2, i: pg2.locator(f'.chat-msg[data-id="{i}"] .chat-act').all_inner_texts()
    pr = chat_page({'id': 3, 'mod': True}, [msg(1, 2, now, can_mod=True), msg(2, 4, now, can_mod=False), msg(3, 5, now, can_mod=False), msg(4, 3, old, can_mod=False)])
    chk('حذف' in acts(pr, 1) and 'كتم 10 دقائق' in acts(pr, 1), f'rep can moderate a student message: {acts(pr, 1)}')
    chk('حذف' not in acts(pr, 2) and 'كتم 10 دقائق' not in acts(pr, 2), f'rep sees no mod buttons on admin message: {acts(pr, 2)}')
    chk('حذف' not in acts(pr, 3) and 'كتم 10 دقائق' not in acts(pr, 3), f'rep sees no mod buttons on another rep message: {acts(pr, 3)}')
    chk('حذف' in acts(pr, 4), f'rep keeps delete on own old message: {acts(pr, 4)}')
    ps = chat_page({'id': 2, 'mod': False}, [msg(1, 2, now), msg(2, 2, old), msg(3, 1, now)])
    chk('حذف' in acts(ps, 1), f'student deletes own recent message: {acts(ps, 1)}')
    chk('حذف' not in acts(ps, 2), f'student has no delete after 15 minutes: {acts(ps, 2)}')
    chk(acts(ps, 3) == ['إبلاغ'], f'student only reports others: {acts(ps, 3)}')
    chk(not errs, f'js errors {errs}')
    b.close()
finally: srv.terminate()
print('AUTH E2E OK' if not fails else f'{len(fails)} failures'); sys.exit(1 if fails else 0)

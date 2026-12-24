# python3 -I tests/mine_offline_browser.py — ملفات الطالب الخاصة تُحفظ على جهازه وتفتح بلا إنترنت، ولا تبقى بعد خروجه.
import subprocess, time, os, sys, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); PORT = 8871; B = f'http://localhost:{PORT}/'
srv = subprocess.Popen(['node', '--no-warnings', os.path.join(ROOT, 'tests', 'dev_server.mjs'), str(PORT)], stdout=subprocess.DEVNULL); time.sleep(1.5)
fails = []; n = 0
def chk(c, m):
    global n; n += 1
    if not c: fails.append(m); print('FAIL', m)
LOGIN = """async t => { const r = await MSAuth.api('POST', 'auth/google', {credential: t}); await MSAuth.afterLogin(r.data.user); localStorage.setItem('ms.authed', '1'); return r.data.user.name; }"""
SAVED = "async () => (await (await caches.open('medixa-mine-1')).keys()).map(r => new URL(r.url).pathname).sort()"
src = os.path.join(ROOT, 'site', 'files', 'المناعة-الطبية', 'المحاضرة-1-Overview-of-the-Immune-System.pdf')
tmp = tempfile.mkdtemp()
def mk(name): p = os.path.join(tmp, name); open(p, 'wb').write(open(src, 'rb').read()); return p
try:
  with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/opt/pw-browsers/chromium')
    def device(sw='allow', off=False):
        c = br.new_context(viewport={'width': 440, 'height': 956}, service_workers=sw); c.set_default_timeout(15000)
        c.add_init_script("localStorage.setItem('ms.sem','3'); localStorage.setItem('ms.guest','1')" + ("; localStorage.setItem('ms.autoOffline','0')" if off else ''))
        g = c.new_page(); g.on('dialog', lambda x: x.accept()); return g
    def login(g, s):
        g.goto(B + 'login.html'); g.wait_for_timeout(1000); t = g.request.get(f'{B}__test/token?email={s}@x.com&sub={s}&name={s}').text()   # خارج sw.js حتى لا يعيد رمزاً محفوظاً
        chk(g.evaluate(LOGIN, t) == s, 'login ' + s)
    def saved(g, count, wait=20):   # ننتظر التنزيل الصامت
        for _ in range(wait * 2):
            x = g.evaluate(SAVED)
            if len(x) == count: return x
            g.wait_for_timeout(500)
        return g.evaluate(SAVED)
    def add(g, name):
        before = g.locator('.is-file').count(); g.set_input_files('#dfPick', mk(name))
        g.wait_for_function('n => document.querySelectorAll(".is-file").length > n', arg=before)
    # جهاز آخر يرفع، وهذا الجهاز يحفظه دون أن يفتحه
    other = device('block'); login(other, 'ali'); other.goto(B + 'dafter.html'); other.wait_for_timeout(1500); add(other, 'one.pdf')
    g = device(); login(g, 'ali'); g.goto(B + 'index.html'); g.wait_for_timeout(2000); g.reload()
    x = saved(g, 1); chk(len(x) == 1, 'file from another device is saved from the home page: %s' % x)
    g.goto(B + 'dafter.html'); g.wait_for_timeout(1500); add(g, 'two.pdf'); x = saved(g, 2); chk(len(x) == 2, 'new upload is saved: %s' % x)
    g.locator('.is-file', has_text='two').locator('.daf-dots').click(); g.click('#dfMenu .is-danger'); x = saved(g, 1); chk(len(x) == 1, 'deleted file leaves the device: %s' % x)
    # الإيقاف من الإعدادات
    o = device(off=True); login(o, 'ali'); o.goto(B + 'dafter.html'); o.wait_for_timeout(2000); o.reload(); o.wait_for_timeout(7000); chk(o.evaluate(SAVED) == [], 'setting off saves nothing')
    # الخروج يمسح النسخ
    g.goto(B + 'dafter.html'); g.wait_for_timeout(1500); g.evaluate('MSAuth.logout()'); g.wait_for_timeout(500); chk(g.evaluate(SAVED) == [], 'logout removes the copies')
    login(g, 'sara'); g.goto(B + 'dafter.html'); g.wait_for_timeout(7000); chk(g.evaluate(SAVED) == [], 'another student sees no copy')
    login(g, 'ali'); g.goto(B + 'dafter.html'); x = saved(g, 1); chk(len(x) == 1, 'saved again for its owner: %s' % x)
    # بلا إنترنت (الخادم مطفأ فعلاً)
    srv.kill(); srv.wait(); g.context.set_offline(True)
    g.goto(B + 'dafter.html'); g.wait_for_timeout(2000); chk(g.locator('.daf-tabs button:has-text("ملفاتي")').count() == 1, 'offline: my files listed')
    g.click('.daf-tabs button:has-text("ملفاتي")'); g.click('.is-file .daf-hit'); g.wait_for_url('**/pdf-notes.html*')
    try: g.wait_for_selector('.page canvas', state='attached')
    except Exception: chk(False, 'offline: my PDF opens: ' + g.inner_text('body')[:120])
    else: chk(True, 'offline: my PDF opens')
    br.close()
finally: srv.kill()
print(('%d FAILED' % len(fails)) if fails else 'PASS mine offline: %d checks' % n); sys.exit(1 if fails else 0)

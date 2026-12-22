# python3 -I tests/mine_browser.py [مجلد للصور] — ملفات الطالب الخاصة ودفاتره: طالبان على جهاز واحد، ثم جهاز ثانٍ.
import subprocess, time, os, sys, tempfile
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = sys.argv[1] if len(sys.argv) > 1 else None
PORT = 8867; B = f'http://localhost:{PORT}/'
srv = subprocess.Popen(['node', '--no-warnings', os.path.join(ROOT, 'tests', 'dev_server.mjs'), str(PORT)], stdout=subprocess.DEVNULL); time.sleep(1.5)
fails = []; n = 0
def chk(c, m):
    global n; n += 1
    if not c: fails.append(m); print('FAIL', m)
LOGIN = """async s => { const t = await (await fetch('/__test/token?email=' + s + '@x.com&sub=' + s + '&name=' + s)).text();
  const r = await MSAuth.api('POST', 'auth/google', {credential: t}); await MSAuth.afterLogin(r.data.user); localStorage.setItem('ms.authed', '1'); return r.status; }"""
KEYS = "() => Object.keys(localStorage).filter(k => /^medixa\\.(pdf|notebooks|mine|studio.tabs)/.test(k))"
tmp = tempfile.mkdtemp(); src = os.path.join(ROOT, 'site', 'files', 'المناعة-الطبية', 'المحاضرة-1-Overview-of-the-Immune-System.pdf')
pdf = os.path.join(tmp, 'ملخص الكيمياء.pdf'); open(pdf, 'wb').write(open(src, 'rb').read()); bad = os.path.join(tmp, 'x.pdf'); open(bad, 'wb').write(b'hello world, not a pdf')
try:
  with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); errs = []
    def device(w, theme='light'):
        c = br.new_context(viewport={'width': w, 'height': 850}, service_workers='block'); c.set_default_timeout(8000)
        c.add_init_script("localStorage.getItem('ms.sem') || localStorage.setItem('ms.sem','3'); localStorage.setItem('ms.guest','1'); localStorage.setItem('ms.theme', '\"%s\"')" % theme)
        g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e)) if not any(x in str(e) for x in ('Transition', 'gis is not defined')) else None); return g
    def shot(g, k): OUT and g.screenshot(path=f'{OUT}/mine_{k}.png')
    def login(g, s): g.goto(B + 'login.html'); g.wait_for_timeout(500); chk(g.evaluate(LOGIN, s) == 200, 'login ' + s); g.goto(B + 'dafter.html'); g.wait_for_timeout(1300)
    files = lambda g: g.locator('.daf-files .daf-name').all_inner_texts()
    nbs = lambda g: g.locator('.daf-nb .daf-name').all_inner_texts()
    g = device(393)
    g.goto(B + 'dafter.html'); g.wait_for_timeout(900); chk(g.locator('.daf-private a').count() == 1 and 'رفع PDF' not in g.inner_text('#dfList'), 'guest is asked to sign in'); shot(g, 'guest')
    login(g, 'ali'); g.click('.daf-add >> nth=1'); g.fill('#dfName', 'دفتر علي'); g.click('#dfForm .btn-primary'); g.wait_for_url('**/pdf-notes.html*'); g.wait_for_timeout(500)
    g.goto(B + 'dafter.html'); g.wait_for_timeout(900)
    g.set_input_files('#dfPick', bad); g.wait_for_selector('.daf-up.is-err'); chk('ليس PDF' in g.inner_text('.daf-up'), 'non-PDF is refused with a reason'); shot(g, 'err'); g.click('.daf-up button')
    g.set_input_files('#dfPick', pdf); g.wait_for_selector('.daf-files .daf-card'); g.wait_for_timeout(2500); chk(files(g) == ['ملخص الكيمياء'], 'file listed: %s' % files(g)); shot(g, 'files')
    chk(g.locator('.daf-files img').count() == 1, 'first page preview'); chk(g.evaluate('document.documentElement.scrollWidth-innerWidth') == 0, 'no overflow')
    chk(g.locator('.daf-sec h2').all_inner_texts()[2].startswith('محاضرات الجامعة'), 'university lectures are a separate section')
    g.click('.daf-files .daf-hit'); g.wait_for_url('**/pdf-notes.html*'); g.wait_for_selector('.page canvas', state='attached'); g.wait_for_timeout(2500)
    chk('ملخص الكيمياء' in g.evaluate("document.title + JSON.stringify(JSON.parse(localStorage.getItem('medixa.studio.tabs.v1')).open)"), 'reader tab shows the file name')
    g.evaluate("() => { MedixaStudio.addItem({id:'A1',v:2,rev:1,page:1,tool:'pen',points:[[.1,.1],[.5,.5]],color:'#e43d56',width:3}); MedixaStudio.markDirty(); }"); g.wait_for_timeout(800); furl = g.url
    g.evaluate("""() => new Promise(r => { const q = indexedDB.open('medixa-studio', 1); q.onupgradeneeded = () => q.result.createObjectStore('drafts'); q.onsuccess = () => { const t = q.result.transaction('drafts', 'readwrite'); t.objectStore('drafts').put({at: 1, items: []}, 'medixa.pdf.annotations.v1:test'); t.oncomplete = () => { q.result.close(); r(); }; }; })""")
    drafts = """() => new Promise(r => { const q = indexedDB.open('medixa-studio', 1); q.onsuccess = () => { const k = q.result.transaction('drafts').objectStore('drafts').getAllKeys(); k.onsuccess = () => { q.result.close(); r(k.result.filter(x => x.indexOf('medixa.') === 0).length); }; }; })"""
    g.goto(B + 'dafter.html'); g.wait_for_timeout(900); g.evaluate('MSAuth.logout()'); g.wait_for_timeout(500)
    chk(g.evaluate(KEYS) == [], 'after logout nothing of Ali is readable: %s' % g.evaluate(KEYS)); chk(g.evaluate(drafts) == 0, 'drafts moved with their owner')
    login(g, 'sara'); chk(files(g) == [] and nbs(g) == [], 'Sara sees none of Ali things: %s %s' % (files(g), nbs(g))); shot(g, 'sara')
    r = g.evaluate("async u => { const id = new URL(u).searchParams.get('file'); return (await fetch('/' + id)).status; }", furl); chk(r == 404, 'Sara cannot open Ali file by its link: %s' % r)
    g.goto(B + 'files-none') ; login(g, 'ali')   # دخول علي بلا خروج سارة
    g.wait_for_timeout(800); chk(files(g) == ['ملخص الكيمياء'] and nbs(g) == ['دفتر علي'], 'Ali gets everything back: %s %s' % (files(g), nbs(g))); chk(g.evaluate(drafts) == 1, 'and his draft')
    g.goto(furl); g.wait_for_timeout(2500); chk('A1' in g.evaluate("MedixaStudio.getItems().map(x => x.id).join()"), 'and his handwriting')
    d = device(1280, 'dark'); login(d, 'ali'); d.wait_for_timeout(1500); chk(files(d) == ['ملخص الكيمياء'] and nbs(d) == ['دفتر علي'], 'second device: %s %s' % (files(d), nbs(d))); shot(d, 'desk')
    d.goto(furl); d.wait_for_timeout(5000); chk('A1' in d.evaluate("MedixaStudio.getItems().map(x => x.id).join()"), 'handwriting on the second device')
    d.goto(B + 'dafter.html'); d.wait_for_timeout(1200); d.click('.daf-files .daf-dots'); shot(d, 'menu'); d.click('#dfMenu button >> nth=0'); d.fill('#dfName', 'ملخص جديد'); d.click('#dfForm .btn-primary'); d.wait_for_timeout(500); chk(files(d) == ['ملخص جديد'], 'rename')
    d.on('dialog', lambda x: x.accept()); d.locator('.daf-files .daf-dots').scroll_into_view_if_needed(); d.wait_for_timeout(900); d.click('.daf-files .daf-dots'); d.click('#dfMenu button >> nth=1'); d.wait_for_timeout(700); chk(files(d) == [], 'delete')
    chk(not errs, 'page errors: %s' % errs[:3]); br.close()
finally: srv.kill()
print(('%d FAILED' % len(fails)) if fails else 'PASS mine browser: %d checks' % n); sys.exit(1 if fails else 0)

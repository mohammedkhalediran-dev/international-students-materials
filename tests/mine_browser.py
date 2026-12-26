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
    files = lambda g: g.locator('.is-file .daf-name').all_inner_texts()
    tab = lambda g, t: g.click('.daf-tabs button:has-text("%s")' % t)   # الملفات والدفاتر تبويبان في الرئيسية (crs166)
    nbs = lambda g: g.locator('.is-book .daf-name').all_inner_texts()
    def own(g):   # كل تبويب يعرض نوعه فقط: نفتح الاثنين ونجمع ما فيهما
        out = []
        for t, f in (('ملفاتي', files), ('دفاتري', nbs)):
            b = g.locator('.daf-tabs button:has-text("%s")' % t)
            if b.count(): b.click(); g.wait_for_timeout(250)
            out.append(f(g) if b.count() else [])
        return out
    g = device(393)
    g.goto(B + 'dafter.html'); g.wait_for_timeout(900); g.click('#dfAdd'); chk(g.locator('#dfMenu a[href*="login"]').count() == 1, 'guest is asked to sign in'); g.keyboard.press('Escape'); shot(g, 'guest')
    login(g, 'ali'); g.click('#dfAdd'); g.click('#dfMenu button:has-text("دفتر")'); g.fill('#dfName', 'دفتر علي'); g.click('#dfForm .btn-primary'); g.wait_for_url('**/pdf-notes.html*'); g.wait_for_timeout(500)
    g.goto(B + 'dafter.html'); g.wait_for_timeout(900)
    g.set_input_files('#dfPick', bad); g.wait_for_selector('.daf-up.is-err'); chk('ليس PDF' in g.inner_text('.daf-up'), 'non-PDF is refused with a reason'); shot(g, 'err'); g.click('.daf-up button')
    g.set_input_files('#dfPick', pdf); g.wait_for_selector('.is-file'); g.wait_for_timeout(2500); chk(files(g) == ['ملخص الكيمياء'], 'file listed: %s' % files(g)); shot(g, 'files')
    chk(g.locator('.is-file img').count() == 1, 'first page preview'); chk(g.locator('.is-file .daf-pgs').count() == 1 and any(w in g.inner_text('.is-file .daf-pgs') for w in ('صفحة', 'صفحتان', 'صفحات')), 'page count under the file: %s' % g.locator('.is-file .daf-pgs').all_inner_texts()); chk(g.evaluate('document.documentElement.scrollWidth-innerWidth') == 0, 'no overflow')
    chk(g.locator('.daf-tabs button').first.inner_text().startswith('المواد'), 'university subjects come first')
    g.click('.is-file .daf-hit'); g.wait_for_url('**/pdf-notes.html*'); g.wait_for_selector('.page canvas', state='attached'); g.wait_for_timeout(2500)
    chk('ملخص الكيمياء' in g.evaluate("document.title + JSON.stringify(JSON.parse(localStorage.getItem('medixa.studio.tabs.v1')).open)"), 'reader tab shows the file name')
    g.evaluate("() => { MedixaStudio.addItem({id:'A1',v:2,rev:1,page:1,tool:'pen',points:[[.1,.1],[.5,.5]],color:'#e43d56',width:3}); MedixaStudio.markDirty(); }"); g.wait_for_timeout(800); furl = g.url
    g.evaluate("""() => new Promise(r => { const q = indexedDB.open('medixa-studio', 1); q.onupgradeneeded = () => q.result.createObjectStore('drafts'); q.onsuccess = () => { const t = q.result.transaction('drafts', 'readwrite'); t.objectStore('drafts').put({at: 1, items: []}, 'medixa.pdf.annotations.v1:test'); t.oncomplete = () => { q.result.close(); r(); }; }; })""")
    drafts = """() => new Promise(r => { const q = indexedDB.open('medixa-studio', 1); q.onsuccess = () => { const k = q.result.transaction('drafts').objectStore('drafts').getAllKeys(); k.onsuccess = () => { q.result.close(); r(k.result.filter(x => x.indexOf('medixa.') === 0).length); }; }; })"""
    g.goto(B + 'dafter.html'); g.wait_for_timeout(900); g.evaluate('MSAuth.logout()'); g.wait_for_timeout(500)
    chk(g.evaluate(KEYS) == [], 'after logout nothing of Ali is readable: %s' % g.evaluate(KEYS)); chk(g.evaluate(drafts) == 0, 'drafts moved with their owner')
    login(g, 'sara'); chk(files(g) == [] and nbs(g) == [], 'Sara sees none of Ali things: %s %s' % (files(g), nbs(g))); shot(g, 'sara')
    r = g.evaluate("async u => { const id = new URL(u).searchParams.get('file'); return (await fetch('/' + id)).status; }", furl); chk(r == 404, 'Sara cannot open Ali file by its link: %s' % r)
    g.goto(B + 'files-none') ; login(g, 'ali')   # دخول علي بلا خروج سارة
    g.wait_for_timeout(800); x = own(g); chk(x == [['ملخص الكيمياء'], ['دفتر علي']], 'Ali gets everything back: %s' % x); chk(g.evaluate(drafts) == 1, 'and his draft')
    g.goto(furl); g.wait_for_timeout(2500); chk('A1' in g.evaluate("MedixaStudio.getItems().map(x => x.id).join()"), 'and his handwriting')
    d = device(1280, 'dark'); login(d, 'ali'); d.wait_for_timeout(1500); x = own(d); chk(x == [['ملخص الكيمياء'], ['دفتر علي']], 'second device: %s' % x); shot(d, 'desk')
    d.goto(furl); d.wait_for_timeout(5000); chk('A1' in d.evaluate("MedixaStudio.getItems().map(x => x.id).join()"), 'handwriting on the second device')
    d.goto(B + 'dafter.html'); d.wait_for_timeout(1200); tab(d, 'ملفاتي'); d.click('.is-file .daf-dots'); shot(d, 'menu'); d.click('#dfMenu button >> nth=0'); d.fill('#dfName', 'ملخص جديد'); d.click('#dfForm .btn-primary'); d.wait_for_timeout(500); chk(files(d) == ['ملخص جديد'], 'rename')
    d.on('dialog', lambda x: x.accept()); d.locator('.is-file .daf-dots').scroll_into_view_if_needed(); d.wait_for_timeout(900); d.click('.is-file .daf-dots'); d.click('#dfMenu .is-danger'); d.wait_for_timeout(700); chk(files(d) == [], 'delete')
    # الدفاتر داخل المواد، ثم النقل والتسمية والحذف
    g.goto(B + 'dafter.html#s=medical-immunology'); g.wait_for_timeout(1300); shot(g, 'subj0'); g.click('#dfAdd'); chk(g.locator('#dfMenu button').count() == 2, 'subject offers both ways to add')
    g.click('#dfMenu button:has-text("دفتر")'); g.fill('#dfName', 'ملخص المناعة'); g.click('#dfForm .btn-primary'); g.wait_for_url('**/pdf-notes.html*'); g.wait_for_timeout(2500); nurl = g.url
    g.evaluate("() => { MedixaStudio.addItem({id:'N1',v:2,rev:1,page:100001,tool:'pen',points:[[.1,.1],[.5,.5]],color:'#e43d56',width:3}); MedixaStudio.markDirty(); }"); g.wait_for_timeout(8000)
    g.goto(B + 'dafter.html#s=medical-immunology'); g.wait_for_timeout(1300); chk(g.locator('.daf-lec').count() == 1 and g.locator('.daf-nb').count() == 0, 'lectures come first'); g.click('#dfAdd')
    with g.expect_file_chooser() as fc: g.click('#dfMenu button:has-text("PDF")')
    fc.value.set_files(pdf); g.wait_for_selector('.is-file'); g.wait_for_timeout(2000); shot(g, 'subj'); chk(nbs(g) == ['ملخص المناعة'] and 'ملخص الكيمياء' in files(g), 'both are inside the subject: %s %s' % (nbs(g), files(g)))
    chk(g.evaluate('document.documentElement.scrollWidth-innerWidth') == 0, 'no overflow in the subject')
    g.goto(B + 'dafter.html#s=anatomy-urogenital'); g.wait_for_timeout(900); chk(nbs(g) == [] and g.locator('.is-file').count() == 0, 'other subjects do not show them')
    g.goto(B + 'dafter.html'); g.wait_for_timeout(1300); shot(g, 'home'); tab(g, 'دفاتري'); chk(sorted(nbs(g)) == sorted(['دفتر علي', 'ملخص المناعة']), 'home lists all notebooks')
    d.goto(B + 'dafter.html'); d.wait_for_timeout(1500); shot(d, 'desk2'); chk(len(own(d)[1]) == 2, 'second device has both notebooks')
    old = g.locator('.is-book', has_text='دفتر علي'); old.locator('.daf-dots').scroll_into_view_if_needed(); g.wait_for_timeout(300); old.locator('.daf-dots').click(); shot(g, 'nbmenu'); g.click('#dfMenu button:has-text("نقل إلى مادة")'); g.wait_for_timeout(200); shot(g, 'move'); g.locator('#dfMenu button').nth(2).click(); g.wait_for_timeout(700)
    chk(g.evaluate("JSON.parse(localStorage['medixa.notebooks.v1']).filter(n => n.course).length") == 2, 'notebook moved to a subject')
    old.locator('.daf-dots').scroll_into_view_if_needed(); g.wait_for_timeout(300); old.locator('.daf-dots').click(); g.click('#dfMenu button:has-text("إعادة التسمية")'); g.fill('#dfName', 'دفتر آخر'); g.click('#dfForm .btn-primary'); g.wait_for_timeout(700); chk('دفتر آخر' in nbs(g), 'notebook renamed')
    g.on('dialog', lambda x: x.accept()); x = g.locator('.is-book', has_text='ملخص المناعة').locator('.daf-dots'); x.scroll_into_view_if_needed(); g.wait_for_timeout(300); x.click(); g.click('#dfMenu button:has-text("حذف الدفتر")'); g.wait_for_timeout(800); chk(nbs(g) == ['دفتر آخر'], 'notebook deleted: %s' % nbs(g))
    nid = nurl.split('%3A')[-1]; chk(g.evaluate("i => Object.keys(localStorage).filter(k => k.includes(i)).length + (localStorage['medixa.studio.tabs.v1'] || '').includes(i)", nid) == 0, 'its writing and tab are gone from the device')
    d.goto(B + 'dafter.html'); d.wait_for_timeout(1500); x = own(d)[1]; chk(x == ['دفتر آخر'], 'gone and renamed on the second device: %s' % x)
    g.goto(nurl); g.wait_for_timeout(3500); chk('N1' not in g.evaluate("MedixaStudio.getItems().map(x => x.id).join()"), 'its writing is gone from the account')
    e = br.new_context(viewport={'width': 393, 'height': 850}, service_workers='block'); e.add_init_script("localStorage.setItem('ms.sem','3'); localStorage.setItem('ms.guest','1'); localStorage.setItem('ms.theme', '\"dark\"'); localStorage.setItem('medixa.notebooks.v1', JSON.stringify([{id:'nabc123',title:'محمد',created:Date.now()},{id:'nzzz999',title:'2',created:Date.now()-9e4}]))")
    h = e.new_page(); h.on('dialog', lambda x: x.accept()); h.goto(B + 'dafter.html'); h.wait_for_timeout(1300); shot(h, 'guest_dark'); tab(h, 'دفاتري'); h.locator('.is-book .daf-dots').first.click(); h.click('#dfMenu .is-danger'); h.wait_for_timeout(400); chk(nbs(h) == ['2'], 'guest can delete too: %s' % nbs(h))
    chk(not errs, 'page errors: %s' % errs[:3]); br.close()
finally: srv.kill()
print(('%d FAILED' % len(fails)) if fails else 'PASS mine browser: %d checks' % n); sys.exit(1 if fails else 0)

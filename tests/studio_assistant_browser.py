# MEDIXA_CDN_DIR=... python3 -I tests/studio_assistant_browser.py [مجلد الصور] — المساعد داخل قارئ PDF (ردود الخادم وهمية).
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers.studio_env import *
from playwright.sync_api import sync_playwright
PORT = 8891 + PORT_OFFSET; BASE = f'http://localhost:{PORT}/'; OUT = sys.argv[1] if len(sys.argv) > 1 else None
DOC = 'files/%D8%A7%D9%84%D9%85%D9%86%D8%A7%D8%B9%D8%A9-%D8%A7%D9%84%D8%B7%D8%A8%D9%8A%D8%A9/' + '%D8%A7%D9%84%D9%85%D8%AD%D8%A7%D8%B6%D8%B1%D8%A9-1-Overview-of-the-Immune-System.pdf'
asks = []; login = [False]
def ask(r):
    b = json.loads(r.request.post_data); asks.append(b)
    if login[0]: return r.fulfill(status=401, json={'error': 'auth'})
    if b['mode'] == 'quiz': return r.fulfill(json={'ok': True, 'items': [{'q': 'What is immunity?', 'options': ['Defense', 'Bone', 'Skin', 'Blood'], 'correct': 0, 'why': 'المناعة دفاع.', 'page': 3}]})
    r.fulfill(json={'ok': True, 'answer': 'المناعة هي **دفاع الجسم** (ص 4).', 'sources': []})
chk = Checker('reader assistant'); srv = start_server(PORT)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--no-sandbox'])
        for name, w, h, dark in (('phone', 390, 800, False), ('small', 320, 620, False), ('ipad', 1180, 820, True)):
            ctx = new_context(b, {}, viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True, service_workers='block'); ctx.set_default_timeout(12000)
            ctx.route('**/api/assistant/ask', ask)
            ctx.add_init_script("localStorage.setItem('ms.guest','1');localStorage.setItem('ms.sem','3')" + (";localStorage.setItem('ms.theme','\"dark\"')" if dark else ''))
            pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)) if 'Transition' not in str(e) and 'google' not in str(e) else None)
            pdfs = []; pg.on('request', lambda r: pdfs.append(r.url) if '.pdf' in r.url and 'pdf-notes' not in r.url else None)
            pg.goto(reader(BASE, DOC)); pg.wait_for_function("document.querySelectorAll('section.page').length>=10"); pg.wait_for_timeout(1900)
            g = pg.evaluate("""() => { const r = e => document.querySelector(e).getBoundingClientRect(), a = r('#st-compact-nav'), c = r('#studio-hdr-actions'), t = r('#st-ai-btn');
              const h = document.elementFromPoint(t.x + t.width / 2, t.y + t.height / 2); return { gap: c.left - a.right, right: innerWidth - c.right, hit: !!h.closest('#st-ai-btn'), frames: document.querySelectorAll('iframe[src*=assistant]').length }; }""")
            chk(g['gap'] >= 0 and g['right'] >= 0 and g['hit'] and g['frames'] == 0, f'{name}: the button has room and nothing loads before it: {g}')
            pg.evaluate('MedixaStudio.reader.goto(4, false)'); pg.wait_for_timeout(400); n0 = len(pdfs)
            pg.tap('#st-ai-btn'); f = pg.frame_locator('#st-ai iframe'); f.locator('.ai-sg').first.wait_for(); pg.wait_for_timeout(700)
            chk('Overview' in f.locator('.ai-lec').inner_text() or 'Immune' in f.locator('.ai-lec').inner_text(), f"{name}: knows the lecture: {f.locator('.ai-lec').inner_text()}")
            chk(pg.evaluate("document.querySelector('#st-ai iframe').contentDocument.documentElement.dataset.theme") == 'light', f'{name}: same light as the reader')
            if OUT: pg.screenshot(path=f'{OUT}/ra_{name}1.png')
            asks.clear(); f.locator('.ai-sg').first.tap(); f.locator('.ai-body').first.wait_for()
            cur = pg.evaluate('MedixaReaderAssistant.page()'); q = asks[0]
            chk(q['question'].endswith(str(cur)) and cur > 1 and any(x['p'] == cur and len(x['t']) > 20 for x in q['pages']) and q['lectureTitle'], f"{name}: explains the page in front of the student: {q['question']} {[x['p'] for x in q['pages']]}")
            chk(len(pdfs) == n0, f'{name}: the open file is reused, not downloaded again: {pdfs[n0:]}')
            if name == 'phone':
                f.locator('.ai-plus').tap(); f.locator('.ai-mi', has_text='اختبرني').tap(); f.locator('.ai-save .btn').first.wait_for()
                chk(f.locator('.ai-save .btn').count() == 1, 'no «open in reader» inside the reader')
                f.locator('.ai-save .btn').first.tap(); pg.wait_for_timeout(300)
                k = "JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.startsWith('medixa.study.v1:')))).quiz"
                chk('✓' in f.locator('.ai-save .btn').first.inner_text() and len(pg.evaluate(k)) == 1 and pg.evaluate("MedixaStudyStore.addCard({question:'a',answer:'b',page:1})!==null") and len(pg.evaluate(k)) == 1, 'saved through the reader store, which keeps working')
                login[0] = True; f.locator('textarea').fill('سؤال'); f.locator('.ai-send').first.tap(); a = f.locator('.ai-err a'); a.wait_for(); login[0] = False
                chk('pdf-notes.html' in a.get_attribute('href') and f.locator('base').get_attribute('target') == '_top', f"signing in returns to this file: {a.get_attribute('href')}")
            o = pg.evaluate("""() => { const r = document.getElementById('st-ai').getBoundingClientRect(), d = document.querySelector('#st-ai iframe').contentDocument; return { l: r.left, r: innerWidth - r.right, t: r.top, b: innerHeight - r.bottom, w: r.width, over: d.documentElement.scrollWidth - d.documentElement.clientWidth }; }""")
            chk(min(o['l'], o['r'], o['t'], o['b']) >= -1 and o['over'] <= 0 and (w < 700 or o['w'] < w / 2), f'{name}: fits: {o}')
            if OUT: pg.screenshot(path=f'{OUT}/ra_{name}2.png')
            # on a wide screen the pages are measured again when the panel leaves: the same point of the same page stays, not the same scrollY
            at = "n => { const r = document.querySelector('section.page[data-page=\"' + n + '\"]').getBoundingClientRect(); return (120 - r.top) / r.height; }"
            cur = pg.evaluate('MedixaStudio.reader.current()'); f0 = pg.evaluate(at, cur); pg.tap('#st-ai .ai-x'); pg.wait_for_timeout(700)
            chk(pg.evaluate("document.getElementById('st-ai').hidden") and abs(pg.evaluate(at, cur) - f0) < .03, f'{name}: closes, same place: {f0} {pg.evaluate(at, cur)}')
            pg.tap('#st-ai-btn'); chk(f.locator('.ai-body').count() >= 1, f'{name}: the conversation is still there')
            chk(not errs, f'{name} errors: {errs[:3]}'); ctx.close()
        b.close()
finally: srv.terminate()
chk.done()

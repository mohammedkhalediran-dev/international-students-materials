# MEDIXA_CDN_DIR=... python3 -I tests/studio_ai_panel_browser.py [مجلد الصور] — مكان لوحة «اسأل عن هذا الملف»: عمود بجانب الصفحة على
# العريض، ولوحة سفلية بثلاثة ارتفاعات غير ذلك، دون تحريك الرسم المحفوظ (ردود الخادم وهمية).
import os, sys, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers.studio_env import *
from playwright.sync_api import sync_playwright
PORT = 8894 + PORT_OFFSET; BASE = f'http://localhost:{PORT}/'; OUT = sys.argv[1] if len(sys.argv) > 1 else None
DOC = 'files/%D8%A7%D9%84%D9%85%D9%86%D8%A7%D8%B9%D8%A9-%D8%A7%D9%84%D8%B7%D8%A8%D9%8A%D8%A9/' + '%D8%A7%D9%84%D9%85%D8%AD%D8%A7%D8%B6%D8%B1%D8%A9-1-Overview-of-the-Immune-System.pdf'
chk = Checker('assistant panel place'); srv = start_server(PORT)
BOX = "s => { const r = document.querySelector(s).getBoundingClientRect(); return {l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height}; }"
box = lambda g, s: g.evaluate(BOX, s)
page1 = lambda g: box(g, 'section.page[data-page="1"]')
items = lambda g: g.evaluate('JSON.stringify(MedixaStudio.S.items)')
def shot(g, n):
    if OUT: g.screenshot(path=f'{OUT}/{n}.png')
def drag(g, x, y, dx, dy, slow=True):
    g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x + dx, y + dy, steps=8)
    if slow: g.wait_for_timeout(200); g.mouse.move(x + dx, y + dy)
    g.mouse.up(); g.wait_for_timeout(600)
def line(g, a, b):   # a stroke in page-1 coordinates (0..1)
    r = page1(g); g.mouse.move(r['l'] + r['w'] * a[0], r['t'] + r['h'] * a[1]); g.mouse.down(); g.mouse.move(r['l'] + r['w'] * b[0], r['t'] + r['h'] * b[1], steps=12); g.mouse.up(); g.wait_for_timeout(500)
# where the red ink sits, as fractions of page 1 (reads the ink canvas itself)
INK = """() => { const c = document.querySelector('canvas.ink[data-page="1"]'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return x1 < 0 ? null : [x0 / c.width, y0 / c.height, x1 / c.width, y1 / c.height]; }"""
same = lambda a, b: bool(a and b) and max(abs(x - y) for x, y in zip(a, b)) < .01
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--no-sandbox'])
        def start(w, h):
            ctx = new_context(b, {}, viewport={'width': w, 'height': h}, has_touch=True, service_workers='block'); ctx.set_default_timeout(12000)
            ctx.route('**/api/assistant/ask', lambda r: r.fulfill(json={'ok': True, 'answer': 'المناعة هي دفاع الجسم.', 'sources': []}))
            ctx.add_init_script("localStorage.setItem('ms.guest','1');localStorage.setItem('ms.sem','3')")
            g = ctx.new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e)) if 'Transition' not in str(e) and 'google' not in str(e) else None)
            g.goto(reader(BASE, DOC)); g.wait_for_function("document.querySelectorAll('section.page').length>=10"); g.wait_for_timeout(2000)
            return ctx, g, errs
        def opened(g):
            g.click('#st-ai-btn'); g.frame_locator('#st-ai iframe').locator('.ai-sg').first.wait_for(); g.wait_for_timeout(800)

        # ---- wide (iPad landscape): a column beside the page ----
        ctx, g, errs = start(1180, 820)
        line(g, (.2, .3), (.6, .5)); ink0, it0, full = g.evaluate(INK), items(g), page1(g)
        chk(ink0 is not None and it0 != '[]', f'a stroke was drawn: {ink0}')
        opened(g); a, pg_ = box(g, '#st-ai'), page1(g)
        chk(a['l'] >= 0 and pg_['l'] >= a['r'] and pg_['r'] <= 1180 and pg_['w'] < full['w'], f'the whole page is beside the panel: panel {a} page {pg_}')
        chk(items(g) == it0 and same(g.evaluate(INK), ink0), f'the drawing did not move: {g.evaluate(INK)} {ink0}')
        hit = g.evaluate("""() => ['#studio-toolbar .st-tools .st-btn', '.st-quick .st-swatch', '#studio-toolbar #undo'].map(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!h && (h === e || e.contains(h)); })""")
        chk(all(hit), f'the drawing bar stays reachable: {hit}')
        n = g.evaluate('MedixaStudio.S.items.length'); line(g, (.3, .6), (.7, .65)); chk(g.evaluate('MedixaStudio.S.items.length') == n + 1, 'the pen writes while the panel is open')
        g.evaluate('MedixaStudio.undo()'); g.wait_for_timeout(300)
        y0 = g.evaluate('scrollY'); g.mouse.move(800, 500); g.mouse.wheel(0, 300); g.wait_for_timeout(400); chk(g.evaluate('scrollY') > y0, 'the page scrolls')
        g.mouse.wheel(0, -900); g.wait_for_timeout(400)
        w0 = page1(g)['w']; g.evaluate('MedixaStudio.reader.setZoom(1.5)'); g.wait_for_timeout(500); chk(page1(g)['w'] > w0 * 1.3, 'zoom works'); g.evaluate('MedixaStudio.reader.fit()'); g.wait_for_timeout(500)
        shot(g, 'land_left')
        gr = box(g, '#st-ai .ai-grip'); a = box(g, '#st-ai'); drag(g, gr['l'] + 9, gr['t'] + gr['h'] / 2, 100, 0); a2, pg_ = box(g, '#st-ai'), page1(g)
        chk(a2['w'] > a['w'] + 80 and pg_['l'] >= a2['r'], f"the handle widens it and the page follows: {a['w']} -> {a2['w']} page {pg_['l']}")
        g.click('#st-ai .ai-move'); g.wait_for_timeout(600); a3, pg_ = box(g, '#st-ai'), page1(g)
        chk(a3['l'] > 590 and pg_['r'] <= a3['l'] and pg_['l'] >= 0 and same(g.evaluate(INK), ink0), f'moved to the right: panel {a3} page {pg_}')
        arrows = box(g, '#st-edge-nav'); chk(arrows['r'] <= a3['l'], f'page arrows stay outside the panel: {arrows}')
        shot(g, 'land_right')
        g.click('#st-ai .ai-min'); g.wait_for_timeout(600)
        chk(g.is_hidden('#st-ai') and g.is_visible('#st-ai-chip') and abs(page1(g)['w'] - full['w']) < 2, f"minimized: the page is full again {page1(g)['w']} / {full['w']}")
        shot(g, 'land_min'); g.click('#st-ai-chip'); g.wait_for_timeout(600); chk(g.is_visible('#st-ai') and g.is_hidden('#st-ai-chip') and g.frame_locator('#st-ai iframe').locator('.ai-sg').count() > 0, 'back from the floating button')
        g.click('#st-ai .ai-x'); g.wait_for_timeout(600); chk(g.is_hidden('#st-ai') and g.is_hidden('#st-ai-chip') and abs(page1(g)['w'] - full['w']) < 2, 'closed: full width')
        g.reload(); g.wait_for_function("document.querySelectorAll('section.page').length>=10"); g.wait_for_timeout(2000)
        chk(g.evaluate("!document.getElementById('st-ai')"), 'nothing opens or loads by itself')
        opened(g); a4 = box(g, '#st-ai'); chk(a4['l'] > 590 and abs(a4['w'] - a2['w']) < 2, f'side and width are remembered: {a4}')
        # turning the iPad: the same panel becomes a sheet and back
        g.set_viewport_size({'width': 820, 'height': 1180}); g.wait_for_timeout(900); s = box(g, '#st-ai')
        chk(g.evaluate("document.documentElement.classList.contains('st-ai-sheet')") and abs(s['b'] - 1180) < 2 and page1(g)['r'] <= 820 and same(g.evaluate(INK), ink0), f'rotated to portrait: {s}')
        g.set_viewport_size({'width': 1180, 'height': 820}); g.wait_for_timeout(900); chk(g.evaluate("document.documentElement.classList.contains('st-ai-side')") and same(g.evaluate(INK), ink0), 'rotated back')
        chk(not errs, f'landscape errors: {errs[:3]}'); ctx.close()

        # ---- portrait iPad and phone: a bottom sheet with three heights ----
        for name, w, h in (('port', 820, 1180), ('phone', 440, 956)):
            ctx, g, errs = start(w, h)
            line(g, (.2, .3), (.6, .5)); ink0, it0, full = g.evaluate(INK), items(g), page1(g)
            opened(g)
            def height(): return box(g, '#st-ai')['h']
            def pull(dy, slow=True):
                bar = box(g, '#st-ai .ai-bar'); drag(g, w / 2, bar['t'] + 36, 0, dy, slow)
            mid = height(); shot(g, f'{name}_mid')
            chk(abs(page1(g)['w'] - full['w']) < 2 and items(g) == it0 and same(g.evaluate(INK), ink0), f'{name}: the page keeps its size and drawing')
            pull(-600); tall = height(); shot(g, f'{name}_tall'); pull(tall - mid); back = height(); pull(int(mid * .42)); low = height(); shot(g, f'{name}_low')
            chk(low < mid - 60 and mid < tall - 120 and abs(back - mid) < 2, f'{name}: three heights: low {low} mid {mid} tall {tall}')
            top = box(g, '#st-ai')['t']; bar = box(g, '#studio-toolbar')
            chk(box(g, '#st-ai')['b'] <= (bar['t'] if bar['t'] > h / 2 else h) + 1 and (bar['t'] > h / 2 or top >= bar['b']), f'{name}: the drawing bar is not covered: sheet {top} bar {bar}')
            n = g.evaluate('MedixaStudio.S.items.length'); r = page1(g); line(g, (.3, .15), (.7, .2))
            chk(g.evaluate('MedixaStudio.S.items.length') == n + 1, f'{name}: the pen writes above the sheet')
            y0 = g.evaluate('scrollY'); g.mouse.move(w / 2, 200); g.mouse.wheel(0, 300); g.wait_for_timeout(400); chk(g.evaluate('scrollY') > y0, f'{name}: the page scrolls')
            g.evaluate('scrollTo(0, 1e7)'); g.wait_for_timeout(900)
            last = g.evaluate("[...document.querySelectorAll('section.page')].pop().getBoundingClientRect().bottom"); chk(last <= box(g, '#st-ai')['t'] + 1, f'{name}: the last page can be scrolled above the sheet: {last}')
            pull(int(height()), False); chk(g.is_hidden('#st-ai') and g.is_visible('#st-ai-chip'), f'{name}: pulled all the way down: minimized')
            shot(g, f'{name}_min'); g.click('#st-ai-chip'); g.wait_for_timeout(500); chk(abs(height() - low) < 2, f'{name}: comes back at the same height')
            chk(not errs, f'{name} errors: {errs[:3]}'); ctx.close()
        b.close()
finally: srv.terminate()
chk.done()

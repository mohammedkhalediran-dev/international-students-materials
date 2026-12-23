# python3 -I tests/studio_phone_tools_browser.py [مجلد للصور] — شريط الهاتف: خانة آخر أداة، وورقة «كل الأدوات».
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'helpers'))
from studio_env import *
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else None
PORT = 8899 + PORT_OFFSET; BASE = f'http://localhost:{PORT}/'; srv = start_server(PORT); chk = Checker('STUDIO PHONE TOOLS'); URL = 'files/uploaded/studio-mixed.pdf'
def bar(g): return g.evaluate("[...document.querySelectorAll('#studio-toolbar button')].filter(e => e.offsetParent && !e.closest('.st-pop')).map(e => e.dataset.tool || e.id || e.getAttribute('aria-label'))")
def fits(g): return g.evaluate("(() => { const b = [...document.querySelectorAll('#studio-toolbar button')].filter(e => e.offsetParent && !e.closest('.st-pop')).map(e => e.getBoundingClientRect()); return b.every(r => r.left >= 0 && r.right <= innerWidth && Math.abs(r.top - b[0].top) < 12); })()")
def shot(g, k): OUT and g.screenshot(path=f'{OUT}/pt_{k}.png')
try:
  with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); errs = []
    for w in (440, 360):
        ctx = new_context(br, {URL: 'mixed.pdf'}, viewport={'width': w, 'height': 894}, has_touch=True, is_mobile=True, device_scale_factor=2, service_workers='block')
        g = ctx.new_page(); g.on('pageerror', lambda e: errs.append(str(e)) if 'Transition' not in str(e) else None); g.goto(reader(BASE, URL))
        g.wait_for_function("document.querySelectorAll('section.page').length===5 && MedixaStudio.textsel.model(1)", timeout=20000); g.wait_for_timeout(1200)
        g.evaluate("MedixaStudio.setTool('pen')"); g.wait_for_timeout(200)
        b = bar(g); chk(b[3:7] == ['pen', 'highlight', 'eraser', 'select'] and 'st-timer-btn' not in b and len(b) <= 9 and fits(g), f'{w}: three tools and text selection, one row ({b})'); shot(g, f'{w}_bar')
        g.click('#studio-settings'); g.wait_for_timeout(350); shot(g, f'{w}_sheet')
        heads = g.locator('.st-morepop > .st-pop-h').all_inner_texts(); chk(heads == ['الكتابة', 'التحديد', 'الأشكال', 'أخرى'], f'{w}: sections ({heads})')
        for t in ('text', 'sticky', 'lasso', 'rectangle', 'zoom', 'laser', 'brush'): chk(g.is_visible(f'.st-morepop [data-tool={t}]'), f'{w}: {t} in the sheet')
        chk(g.is_visible('.st-morepop #st-timer-btn') and g.is_visible('.st-morepop #studio-insert-image') and not g.is_visible('#studio-fingermode'), f'{w}: timer and image are tiles; settings folded')
        g.click('.st-fold > summary'); chk(g.is_visible('#studio-fingermode') and g.is_visible('#studio-margins-btn'), f'{w}: settings unfold')
        g.click('.st-morepop [data-tool=text]'); g.wait_for_timeout(250); b = bar(g); chk(b[6] == 'text' and fits(g) and len(b) <= 9, f'{w}: the slot takes the chosen tool ({b})')
        g.click('#studio-toolbar .st-tools [data-tool=pen]'); g.wait_for_timeout(200); chk(bar(g)[6] == 'text', f'{w}: and keeps it')
        g.click('#studio-settings'); g.click('.st-morepop [data-tool=laser]'); g.wait_for_timeout(250); b = bar(g); chk(b.count('laser') == 1 and fits(g), f'{w}: laser once ({b})')
        g.click('#studio-settings'); g.click('.st-morepop #st-timer-btn'); g.wait_for_timeout(300); chk(g.is_visible('#st-timer-pop') and not g.is_visible('.st-morepop'), f'{w}: the timer opens from the sheet'); shot(g, f'{w}_timer')
        ctx.close()
    chk(not errs, f'no page errors {errs[:3]}')
finally:
    srv.terminate()
chk.done()

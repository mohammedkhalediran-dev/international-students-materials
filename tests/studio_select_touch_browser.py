# python3 -I tests/studio_select_touch_browser.py — «تحديد نص» باللمس (CDP): السحب يمرّر، اللمسة تحدد كلمة، الضغط المطوّل ثم السحب يحدد جملة؛ وتنزيل PDF يمزج التظليل.
import os, sys, base64, zlib, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'helpers'))
from studio_env import *
from playwright.sync_api import sync_playwright
PORT = 8871 + PORT_OFFSET; BASE = f'http://localhost:{PORT}/'; srv = start_server(PORT); chk = Checker('STUDIO SELECT TOUCH'); URL = 'files/uploaded/studio-mixed.pdf'
try:
  with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); errs = []
    ctx = new_context(br, {URL: 'mixed.pdf'}, viewport={'width': 440, 'height': 894}, has_touch=True, is_mobile=True)
    g = ctx.new_page(); g.on('pageerror', lambda e: errs.append(str(e)) if 'Transition' not in str(e) else None); g.goto(reader(BASE, URL))
    g.wait_for_function("document.querySelectorAll('section.page').length===5 && MedixaStudio.textsel.model(1)", timeout=20000); g.wait_for_timeout(1000)
    cdp = ctx.new_cdp_session(g)
    def touch(t, x=None, y=None): cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if x is None else [{'x': x, 'y': y, 'id': 1}]})
    def drag(a, b, hold=0, n=10):
        touch('touchStart', *a); g.wait_for_timeout(hold or 30)
        for i in range(1, n + 1): touch('touchMove', a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); g.wait_for_timeout(20)
        touch('touchEnd'); g.wait_for_timeout(500)
    def word(u): return g.evaluate("u => { const m = MedixaStudio.textsel.model(1), l = m.lines[0], r = document.querySelector('canvas.ink').getBoundingClientRect(); return [r.left + (l.u0 + (l.u1 - l.u0) * u) * r.width, r.top + (l.v0 + l.v1) / 2 * r.height]; }", u)
    def sel(): return g.evaluate("(() => { const s = MedixaStudio.textsel.get && MedixaStudio.textsel.get(); return s ? s.quote : document.querySelectorAll('.st-tsel-h').length ? '?' : ''; })()")
    chk(g.evaluate("!MedixaStudio.penMode()"), 'phone default: the finger draws with the pen')
    g.evaluate("MedixaStudio.setTool('select')"); g.wait_for_timeout(300)
    w = word(.05); drag(w, (w[0], w[1] - 300)); y = g.evaluate('scrollY'); chk(y > 120 and not sel(), f'a drag scrolls, selects nothing ({y}, {sel()!r})')
    g.evaluate('scrollTo(0, 0)'); g.wait_for_timeout(500)
    w = word(.05); touch('touchStart', *w); g.wait_for_timeout(60); touch('touchEnd'); g.wait_for_timeout(500); chk(g.locator('.st-tsel-h').count() > 0, f'a tap selects the word ({sel()!r})')
    g.mouse.click(400, 600); g.wait_for_timeout(300)
    a, b = word(.05), word(.45); y0 = g.evaluate('scrollY'); drag(a, b, hold=750); s = sel(); chk(g.locator('.st-tsel-h').count() > 0 and g.evaluate('scrollY') == y0, f'long press then drag selects a range without scrolling ({s!r})')
    g.evaluate("MedixaStudio.setTool('pen')"); g.wait_for_timeout(200); n = g.evaluate('MedixaStudio.S.items.length'); drag((100, 400), (250, 430)); chk(g.evaluate('MedixaStudio.S.items.length') == n + 1, 'back to the pen: the finger writes')
    # التنزيل: التظليل بنمط Multiply فيبقى النص أسود
    g.evaluate("MedixaStudio.commit([MedixaStudio.addItem({ id: 'm1', page: 1, tool: 'texthl', color: '#f2c230', op: 0.3, rects: [[.1,.05,.6,.08]], points: [[.1,.05],[.6,.08]], quote: 'x' })])"); g.wait_for_timeout(100)
    pdf = base64.b64decode(g.evaluate("async u => { const by = new Uint8Array(await (await fetch(u)).arrayBuffer()), out = await MedixaStudio.exportPdf(by, {}); let s = ''; for (const c of out) s += String.fromCharCode(c); return btoa(s); }", URL))
    blob = pdf
    for m in re.finditer(rb'stream\r?\n(.*?)endstream', pdf, re.S):
        try: blob += zlib.decompressobj().decompress(m.group(1))
        except zlib.error: pass
    chk(b'Multiply' in blob, 'exported highlight multiplies')
    chk(not errs, f'no page errors {errs[:3]}')
finally:
    srv.terminate()
chk.done()

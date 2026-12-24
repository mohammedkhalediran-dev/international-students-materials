# python3 -I tests/studio_sticky_browser.py [مجلد للصور] — الملاحظة اللاصقة: ورقة مربعة، كتابة بالقلم عليها، طيّ إلى أيقونة وفتح، نقل وحذف.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'helpers'))
from studio_env import *
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else None
PORT = 8896 + PORT_OFFSET; BASE = f'http://localhost:{PORT}/'; srv = start_server(PORT); chk = Checker('STUDIO STICKY NOTE'); URL = 'files/uploaded/studio-mixed.pdf'
def at(g, u, v): return g.evaluate("([u,v]) => { const r = document.querySelector('canvas.ink').getBoundingClientRect(); return [r.left + u * r.width, r.top + v * r.height]; }", [u, v])
def items(g): return g.evaluate("JSON.parse(JSON.stringify(MedixaStudio.S.items))")
def note(g): return [s for s in items(g) if s['tool'] == 'sticky']
def pens(g): return [s for s in items(g) if s['tool'] == 'pen']
def red(g): return g.evaluate("""() => { const c = MedixaStudio.page(1).ink, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i+1] < 100 && d[i+2] < 120 && d[i+3] > 120) n++; return n; }""")
def tool(g, t): g.evaluate(f"MedixaStudio.setTool('{t}')"); g.wait_for_timeout(250)
def click(g, u, v): g.mouse.click(*at(g, u, v)); g.wait_for_timeout(350)
def line(g, a, b): g.mouse.move(*at(g, *a)); g.mouse.down(); g.mouse.move(*at(g, *b), steps=10); g.mouse.up(); g.wait_for_timeout(600)
try:
  with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); errs = []
    ctx = new_context(br, {URL: 'mixed.pdf'}, viewport={'width': 1180, 'height': 900})
    g = ctx.new_page(); g.on('pageerror', lambda e: errs.append(str(e)) if 'Transition' not in str(e) else None)
    g.goto(reader(BASE, URL)); g.wait_for_selector('section.page .st-text span', timeout=20000); g.wait_for_timeout(1200)
    g.evaluate("scrollTo(0, document.querySelector('canvas.ink').getBoundingClientRect().top + scrollY - 140)"); g.wait_for_timeout(500)
    tool(g, 'sticky'); click(g, .2, .15); n = note(g)
    square = lambda s: abs(s['w'] * g.evaluate("MedixaStudio.page(1).cssW") - s['h'] * g.evaluate("MedixaStudio.page(1).cssH")) < 3
    chk(len(n) == 1 and n[0]['text'] == '' and square(n[0]), f'one tap places an empty square note {n}')
    chk(g.evaluate("MedixaStudio.textbox.active.mode") == 'select' and g.locator('.tb-fold').is_visible(), 'it is selected, with a fold button, without a keyboard')
    OUT and g.screenshot(path=f'{OUT}/sn_new.png')
    tool(g, 'pen'); g.evaluate("MedixaStudio.setStyle('pen', {color:'#e43d56'})"); line(g, (.25, .2), (.42, .24)); line(g, (.7, .6), (.8, .62))
    chk(len(pens(g)) == 2, 'writing on the note and elsewhere'); both = red(g); OUT and g.screenshot(path=f'{OUT}/sn_written.png')
    tool(g, 'sticky'); click(g, .46, .35); chk(g.locator('.st-tb canvas.tb-ink').count() == 1, 'opening the note keeps the writing visible on it'); OUT and g.screenshot(path=f'{OUT}/sn_open.png')
    g.locator('.tb-fold').click(); g.wait_for_timeout(400); n = note(g)[0]; kids = [s for s in pens(g) if s.get('on') == n['id']]
    chk(n.get('min') == 1 and len(kids) == 1 and red(g) < both * .7, f'folding hides the note and only its own writing ({red(g)} of {both})')
    OUT and g.screenshot(path=f'{OUT}/sn_folded.png')
    g.evaluate("MedixaStudio.undo()"); g.wait_for_timeout(400); chk(not note(g)[0].get('min') and abs(red(g) - both) < both * .05, 'undo opens it again')
    g.evaluate("MedixaStudio.redo()"); g.wait_for_timeout(400); chk(note(g)[0].get('min') == 1, 'redo folds it')
    g.reload(); g.wait_for_selector('section.page .st-text span', timeout=20000); g.wait_for_timeout(1500)
    g.evaluate("scrollTo(0, document.querySelector('canvas.ink').getBoundingClientRect().top + scrollY - 140)"); g.wait_for_timeout(500)
    chk(note(g)[0].get('min') == 1 and red(g) < both * .7, 'stays folded after reopening the file')
    tool(g, 'hand'); click(g, .215, .165); chk(g.locator('.st-tb canvas.tb-ink').count() == 1, 'opened with its writing'); OUT and g.screenshot(path=f'{OUT}/sn_unfolded.png'); g.evaluate('MedixaStudio.textbox.close()'); g.wait_for_timeout(300); chk(not note(g)[0].get('min') and abs(red(g) - both) < both * .05, f'a tap on the icon opens it ({red(g)} of {both})')
    tool(g, 'sticky'); x0 = note(g)[0]['points'][0][0]; k0 = [s for s in pens(g) if s.get('on')][0]['points'][0][0]; out0 = [s for s in pens(g) if not s.get('on')][0]['points'][0]
    g.mouse.move(*at(g, .4, .35)); g.mouse.down(); g.mouse.move(*at(g, .5, .35), steps=8); g.mouse.up(); g.wait_for_timeout(400)
    x1 = note(g)[0]['points'][0][0]; k1 = [s for s in pens(g) if s.get('on')][0]['points'][0][0]
    chk(x1 - x0 > .08 and abs((k1 - k0) - (x1 - x0)) < .002 and [s for s in pens(g) if not s.get('on')][0]['points'][0] == out0, f'moving the note carries its writing only ({x1 - x0:.3f} {k1 - k0:.3f})')
    b = g.locator('.th-se').bounding_box(); w0 = note(g)[0]['w']; g.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2); g.mouse.down(); g.mouse.move(b['x'] + 90, b['y'] + 60, steps=8); g.mouse.up(); g.wait_for_timeout(400)
    chk(note(g)[0]['w'] > w0 + .04, 'the corner makes the paper bigger'); 
    g.locator('.st-tbbar .st-del').click(); g.wait_for_timeout(400); chk(not note(g) and len(pens(g)) == 1, 'delete removes the note with its writing')
    g.evaluate("MedixaStudio.undo()"); g.wait_for_timeout(400); chk(len(note(g)) == 1 and len(pens(g)) == 2, 'undo brings both back')
    chk(not errs, f'no page errors {errs[:3]}'); br.close()
finally: srv.kill()
chk.done()

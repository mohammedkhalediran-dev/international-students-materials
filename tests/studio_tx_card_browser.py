# python3 -I tests/studio_tx_card_browser.py [مجلد للصور] — بطاقة الترجمة: على الجانب، تُسحب، وتختفي بلمسة خارجها.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'helpers'))
from studio_env import *
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else None
PORT = 8894 + PORT_OFFSET; BASE = f'http://localhost:{PORT}/'; srv = start_server(PORT); chk = Checker('STUDIO TRANSLATION CARD'); URL = 'files/uploaded/studio-mixed.pdf'
OPEN = "MedixaStudio.smart.translate({pageId:1,rects:[[.1,%s,.6,.24]],quote:'',text:'Aldosterone increases sodium reabsorption.'})"
try:
  with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); errs = []
    for name, vp in (('desk', {'width': 1180, 'height': 820}), ('ipad', {'width': 820, 'height': 1180}), ('phone', {'width': 440, 'height': 956})):
      phone = name == 'phone'
      ctx = new_context(br, {URL: 'mixed.pdf'}, viewport=vp, has_touch=phone)
      ctx.add_init_script("try{localStorage.setItem('ms.guest','1');localStorage.setItem('ms.autoOffline','0')}catch(e){}")
      g = ctx.new_page(); g.on('pageerror', lambda e: errs.append(str(e)) if 'Transition' not in str(e) else None)
      g.goto(reader(BASE, URL)); g.wait_for_selector('section.page .st-text span', timeout=20000); g.wait_for_timeout(600)
      box = lambda: g.locator('#st-tx').bounding_box()
      def open_(v='.2'): g.evaluate(OPEN % v); g.wait_for_selector('#st-tx:not([hidden])'); g.wait_for_timeout(500)
      open_(); b = box(); OUT and g.screenshot(path=f'{OUT}/tx_{name}.png')
      if phone:
        chk(b['y'] + b['height'] > vp['height'] * .75 and b['height'] <= vp['height'] * .47, f'{name}: a selection high on the page → the sheet is at the bottom, under half the screen {b}')
        g.evaluate("MedixaStudio.smart.translate({pageId:1,rects:[[.1,.8,.6,.84]],quote:'',text:'Sodium.'})"); g.wait_for_timeout(500); low = box()
        sel_low = g.evaluate("(()=>{const r=document.querySelector('section.page').getBoundingClientRect();return r.top+r.height*.82})()")
        if sel_low > vp['height'] / 2: chk(low['y'] < vp['height'] * .3, f'{name}: a selection low on the screen → the sheet is at the top {low}')
        open_()
      else:
        side = min(b['x'], vp['width'] - b['x'] - b['width'])
        chk(side <= 20 and b['width'] <= 342, f'{name}: the card is at the side, not the middle {b}')
      h = g.locator('#st-tx .st-ta-title').bounding_box(); x, y = h['x'] + h['width'] / 2, h['y'] + h['height'] / 2; b = box()
      dx, dy = (0, -250) if phone else (150 if b['x'] < vp['width'] / 2 else -150, 90)
      g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x + dx, y + dy, steps=6); g.mouse.up(); m = box()
      chk(abs(m['y'] - b['y'] - dy) < 6 and (phone or abs(m['x'] - b['x'] - dx) < 6), f'{name}: dragged by its header {b} -> {m}')
      OUT and g.screenshot(path=f'{OUT}/tx_{name}_moved.png')
      g.locator('#st-tx .st-tx-q').click(); chk(g.locator('#st-tx').is_visible(), f'{name}: a tap inside keeps it')
      px, py = (vp['width'] / 2, vp['height'] - 260) if phone else (vp['width'] / 2, vp['height'] / 2)
      if not phone and m['x'] <= px <= m['x'] + m['width']: px = 60
      g.mouse.click(px, py); g.wait_for_timeout(200); chk(not g.locator('#st-tx').is_visible(), f'{name}: a tap outside closes it')
      open_(); again = box(); chk(abs(again['y'] - m['y']) < 6 or abs(again['y'] + again['height'] - (vp['height'] - 8)) < 80, f'{name}: it reopens where the student put it {m} {again}')
      if phone:
        g.reload(); g.wait_for_selector('section.page .st-text span', timeout=20000); g.wait_for_timeout(600); open_(); b = box()
        h = g.locator('#st-tx .st-ta-title').bounding_box(); x, y = h['x'] + 5, h['y'] + 5
        g.mouse.move(x, y); g.mouse.down(); g.mouse.move(x, y + 160, steps=6); g.mouse.up(); chk(not g.locator('#st-tx').is_visible(), 'phone: pulling the docked sheet down closes it')
      ctx.close()
    chk(not errs, f'no page errors {errs[:3]}'); br.close()
finally: srv.kill()
chk.done()

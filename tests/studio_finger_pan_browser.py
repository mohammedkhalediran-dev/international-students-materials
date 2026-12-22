# MEDIXA_CDN_DIR=... python3 -I tests/studio_finger_pan_browser.py — تحريك الصفحة بإصبع واحد وبإصبعين، ورسالة «جلسة سابقة».
# iPhone: clientY يُحسب من موضع تمرير متأخر عن تمرير السكربت، فنحاكي هذا التأخر (LAG). INK_OLD=ملف يشغّل محركاً قديماً للمقارنة.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from helpers.studio_env import *
from playwright.sync_api import sync_playwright
PORT = 8881 + PORT_OFFSET; BASE = f'http://localhost:{PORT}/'; OUT = sys.argv[1] if len(sys.argv) > 1 else None
DOC = 'files/%D8%A7%D9%84%D9%85%D9%86%D8%A7%D8%B9%D8%A9-%D8%A7%D9%84%D8%B7%D8%A8%D9%8A%D8%A9/' + '%D8%A7%D9%84%D9%85%D8%AD%D8%A7%D8%B6%D8%B1%D8%A9-1-Overview-of-the-Immune-System.pdf'
SWIPE = """async ({dy, ms, fingers, spread, lag, hold}) => {
  const hist = []; let run = true; const log = () => { hist.push([performance.now(), scrollY]); if (run) requestAnimationFrame(log); }; log();
  const ui = () => { const t = performance.now() - lag; let v = hist[0][1]; for (const h of hist) if (h[0] <= t) v = h[1]; return v; };
  const X = innerWidth / 2, Y0 = dy < 0 ? 560 : 260, ids = fingers === 2 ? [31, 32] : [31], tg = {};
  const fire = (type, k, y) => { const s = spread ? (y - Y0) / dy * spread : 0, off = ids.length === 2 ? (k ? 60 + s : -60 - s) : 0;
    const x = X + off, cy = y + ui() - scrollY; const t = tg[k] || (tg[k] = document.elementFromPoint(X + off, y).closest('canvas.ink') || document.querySelector('canvas.ink'));
    t.dispatchEvent(new PointerEvent(type, {pointerId: ids[k], pointerType: 'touch', clientX: x, clientY: cy, width: 30, height: 30, bubbles: true, cancelable: true, isPrimary: !k, buttons: type === 'pointerup' ? 0 : 1})); };
  const mark = [...document.querySelectorAll('section.page')].find(e => e.getBoundingClientRect().bottom > 200), top = () => mark.getBoundingClientRect().top, t0 = top(), seen = [];
  ids.forEach((_, k) => fire('pointerdown', k, Y0));
  const start = performance.now(); let y = Y0;
  for (;;) { await new Promise(requestAnimationFrame); const f = Math.min(1, (performance.now() - start) / ms); y = Y0 + dy * f; ids.forEach((_, k) => fire('pointermove', k, y)); seen.push(top() - t0); if (f === 1) break; }
  if (hold) { const e = performance.now(); while (performance.now() - e < hold) await new Promise(requestAnimationFrame); }
  const before = top() - t0; ids.forEach((_, k) => fire('pointerup', k, y)); const after = top() - t0;
  await new Promise(r => setTimeout(r, 1700)); run = false;
  let back = 0, big = 0; for (let i = 1; i < seen.length; i++) { const d = (seen[i] - seen[i - 1]) * Math.sign(dy); back = Math.min(back, d); big = Math.max(big, Math.abs(d)); }
  return {before, after, end: top() - t0, back, big, left: [...document.querySelectorAll('section')].filter(s => s.style.transform).length, y: scrollY, zoom: MedixaStudio.reader.zoom};
}"""
chk = Checker('finger pan'); srv = start_server(PORT)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--no-sandbox'])
        ctx = new_context(b, {}, viewport={'width': 440, 'height': 860}, has_touch=True, is_mobile=True, service_workers='block'); ctx.set_default_timeout(15000)
        if os.environ.get('INK_OLD'): ctx.route('**/studio-ink.js*', lambda r: r.fulfill(path=os.environ['INK_OLD'], content_type='application/javascript'))
        ctx.add_init_script("localStorage.setItem('ms.guest','1'); localStorage.getItem('medixa.studio.input.v1') || localStorage.setItem('medixa.studio.input.v1', JSON.stringify({fingerMode:'nav'}))")
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)) if 'Transition' not in str(e) else None)
        def open_(): pg.goto(reader(BASE, DOC)); pg.wait_for_function("document.querySelectorAll('section.page').length>=10"); pg.wait_for_timeout(2200)
        sw = lambda **k: pg.evaluate(SWIPE, dict(dict(dy=-200, ms=260, fingers=1, spread=0, lag=45, hold=0), **k))
        open_(); pg.evaluate('scrollTo(0, 900)'); pg.wait_for_timeout(300)
        r = sw(hold=150); chk(abs(r['before'] + 200) < 12 and r['back'] > -1.5 and r['big'] < 45, f'one finger: the page follows the finger, never jumps: {r}')
        chk(abs(r['after'] - r['before']) < 1.5 and abs(r['end'] - r['after']) < 2 and r['left'] == 0, f'lifting after a pause leaves it where it is: {r}')
        r = sw(dy=-220, ms=150); chk(-1400 < r['end'] < -330, f"a quick swipe glides on, one or two pages: {r['end']}")
        r = sw(dy=220, ms=260, hold=150); chk(abs(r['before'] - 220) < 12 and r['back'] > -1.5, f'the other way: {r}')
        r = sw(fingers=2, hold=150); chk(abs(r['before'] + 200) < 14 and r['back'] > -1.5 and r['left'] == 0, f'two fingers move the page too: {r}')
        pg.evaluate('scrollTo(0, 60)'); pg.wait_for_timeout(200); r = sw(dy=240, hold=150); chk(r['y'] == 0 and abs(r['after'] - r['before']) < 1.5 and r['left'] == 0, f'stops at the top: {r}')
        pg.evaluate('scrollTo(0, 1e6)'); pg.wait_for_timeout(300); r = sw(dy=-240, hold=150); chk(abs(r['before']) < 1.5 and r['left'] == 0, f'stops at the end: {r}')
        pg.evaluate('scrollTo(0, 900)'); pg.wait_for_timeout(300); r = sw(fingers=2, dy=-60, spread=70, hold=100); chk(r['zoom'] > 1.4 and r['left'] == 0, f'pinch still zooms: {r}')
        chk(pg.evaluate("MedixaStudio.getItems().length") == 0, 'no ink from navigation')
        # «جلسة سابقة»
        pg.evaluate("scrollTo(0, 900)"); pg.wait_for_timeout(1200); K = "Object.keys(localStorage).filter(k => k.startsWith('medixa.v88.session')).length"; chk(pg.evaluate(K) == 1, 'session saved')
        bar = "getComputedStyle(document.getElementById('mx88-recovery')).display"
        open_(); chk(pg.evaluate(bar) == 'none' and pg.evaluate('scrollY') > 100, f"back at the same place without asking: {pg.evaluate('scrollY')}")
        pg.wait_for_timeout(700); pg.evaluate("localStorage.removeItem('medixa.studio.tabs.v1')"); pg.add_init_script("localStorage.removeItem('medixa.studio.tabs.v1')")
        open_(); chk(pg.evaluate(bar) != 'none', 'asks when the place is not known')
        o = pg.evaluate("""() => { const R = e => e.getBoundingClientRect(), a = document.getElementById('mx88-recovery'), r = R(a), hit = (q) => { const t = R(q); return a.contains(document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2)); };
          return {free: ['mx-dock', 'studio-toolbar'].map(i => document.getElementById(i)).filter(Boolean).every(e => { const d = R(e); return r.bottom <= d.top || r.top >= d.bottom || r.right <= d.left || r.left >= d.right; }), btn: [...a.querySelectorAll('button')].map(hit), in: r.left >= 0 && r.right <= innerWidth, h: r.height}; }""")
        chk(o['free'] and o['btn'] == [True, True] and o['in'] and o['h'] < 60, f'its buttons can be pressed and nothing covers it: {o}')
        if OUT: pg.screenshot(path=OUT + '/pan_bar.png')
        pg.wait_for_timeout(9500); chk(pg.evaluate(bar) == 'none', 'leaves by itself')
        chk(not errs, 'page errors: %s' % errs[:2]); b.close()
finally: srv.terminate()
chk.done()

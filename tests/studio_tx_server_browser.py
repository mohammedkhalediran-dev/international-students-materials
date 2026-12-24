# python3 -I tests/studio_tx_server_browser.py [مجلد للصور] — الترجمة: نموذج الخادم للمسجّل المتصل، نقاط التعداد سطور، والصوت يقول سبب فشله.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'helpers'))
from studio_env import *
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else None
PORT = 8900 + PORT_OFFSET; BASE = f'http://localhost:{PORT}/'; srv = start_server(PORT); chk = Checker('STUDIO SERVER TRANSLATION'); URL = 'files/uploaded/studio-mixed.pdf'
SEL = "MedixaStudio.smart.translate({pageId:1,rects:[[.1,.2,.6,.24]],quote:'',text:'Divisions \\uf0b7First meiotic divi-\\nsion occurs before ovulation \\uf0b7Second meiotic division stops.'})"
try:
  with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); errs = []; sent = []
    ctx = new_context(br, {URL: 'mixed.pdf'}, viewport={'width': 1180, 'height': 900})
    ctx.add_init_script("""localStorage.setItem('ms.guest','1'); localStorage.setItem('ms.autoOffline','0');
      window.__voices = [{lang:'en-US', localService:true, name:'en'}]; window.__said = [];
      Object.defineProperty(window, 'speechSynthesis', {value: {speaking:false, pending:false, getVoices: () => window.__voices, cancel(){}, resume(){}, speak(u){ window.__said.push(u.text); u.onstart && u.onstart(); }}});
      window.SpeechSynthesisUtterance = class { constructor(t){ this.text = t; } set voice(v){} };""")
    def api(r):
        if r.request.url.endswith('status'): return r.fulfill(json={'translate': True, 'explain': True, 'signedIn': True})
        sent.append(json.loads(r.request.post_data)); time.sleep(0.6); r.fulfill(json={'ok': True, 'to': 'ar', 'text': 'الانقسامات\n• الانقسام الانتصافي الأول\n• الانقسام الانتصافي الثاني'})
    ctx.route('**/api/ai/*', api)
    g = ctx.new_page(); g.on('pageerror', lambda e: errs.append(str(e)) if 'Transition' not in str(e) else None)
    g.goto(reader(BASE, URL)); g.wait_for_selector('section.page .st-text span', timeout=20000); g.wait_for_timeout(800)
    g.evaluate(SEL); g.wait_for_selector('#st-tx-out:not([hidden])', timeout=15000)
    t = sent[0]['text']; chk(t.count('\n• ') == 2 and '\uf0b7' not in t and 'division occurs' in t, f'bullets become lines, hyphen joined {t!r}')
    chk(g.locator('#st-tx .st-tx-badge').is_hidden() and 'الانتصافي' in g.inner_text('#st-tx-out') and g.inner_text('#st-tx-out').count('\n') >= 2, 'signed in and online: the server translation, in lines')
    OUT and g.screenshot(path=f'{OUT}/tx_server.png')
    g.locator('#st-tx-speak-src').click(); g.wait_for_timeout(300); chk(g.evaluate('window.__said.length') >= 1, f"the English is read {g.evaluate('window.__said')}")
    g.locator('#st-tx-speak').click(); g.wait_for_timeout(300); msg = g.inner_text('#st-ta-toast'); chk('لا يوجد في جهازك صوت عربي' in msg, f'no Arabic voice is said plainly: {msg}')
    chk(not errs, f'no page errors {errs[:3]}'); br.close()
finally: srv.kill()
chk.done()

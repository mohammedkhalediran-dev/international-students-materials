# python3 -I tests/studio_mt_browser.py [مجلد للصور] — المترجم على الجهاز: التنزيل التلقائي، ترجمة نص محدد بلا إنترنت، والفارسية.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'helpers'))
from studio_env import *
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else None
PORT = 8886 + PORT_OFFSET; BASE = f'http://localhost:{PORT}/'; srv = start_server(PORT); chk = Checker('STUDIO OFFLINE TRANSLATOR'); URL = 'files/uploaded/studio-mixed.pdf'
try:
  with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/opt/pw-browsers/chromium'); errs = []
    ctx = new_context(br, {URL: 'mixed.pdf'}, viewport={'width': 1180, 'height': 820}, service_workers='allow')
    ctx.add_init_script("try{localStorage.setItem('ms.guest','1')}catch(e){}")
    g = ctx.new_page(); g.on('pageerror', lambda e: errs.append(str(e)) if 'Transition' not in str(e) else None)
    g.goto(reader(BASE, URL)); g.wait_for_selector('section.page .st-text span', timeout=20000)
    chk(g.evaluate("MedixaMT.supported"), 'supported here')
    g.wait_for_function("MedixaMT.has('ar')", timeout=60000); chk(True, 'the Arabic translator downloads by itself')
    chk(not g.evaluate("MedixaMT.has('fa')"), 'Persian is not downloaded for an Arabic reader')
    # الملفات في حفظ المتصفح الدائم: ينقطع الاتصال الآن ولا يُعاد تحميل الصفحة
    g.wait_for_function('!!navigator.serviceWorker.controller', timeout=40000); chk(True, 'the service worker controls the reader'); g.wait_for_timeout(3000)
    ctx.set_offline(True)
    out = g.evaluate("MedixaMT.translate('Aldosterone increases sodium reabsorption in the collecting duct.', 'ar')")
    chk('الصوديوم' in out, f'translates offline: {out}')
    out = g.evaluate("MedixaMT.translate('The median nerve passes through the car-\\npal tunnel.', 'ar')"); chk('العصب' in out and '-' not in out, f'line breaks of the PDF joined: {out}')
    g.evaluate("MedixaStudio.setTool('select')"); g.wait_for_timeout(300)
    bx = g.locator('section.page .st-text span').filter(has_text='Alpha').first.bounding_box()
    g.mouse.click(bx['x'] + bx['width'] * .3, bx['y'] + bx['height'] / 2); g.wait_for_selector('.st-sel-tr', timeout=5000); g.locator('.st-sel-tr').first.click()
    g.wait_for_selector('#st-tx-out:not([hidden])', timeout=30000); txt = g.inner_text('#st-tx')
    chk('على جهازك' in txt and g.inner_text('#st-tx-out').strip(), 'the panel shows the result of the device translator, offline')
    OUT and g.screenshot(path=f'{OUT}/mt_panel.png')
    ctx.set_offline(False)
    g.evaluate("MedixaMT.download('fa')"); ctx.set_offline(True)
    out = g.evaluate("MedixaMT.translate('Vitamin D deficiency causes rickets in children.', 'fa')"); chk('ویتامین' in out, f'Persian offline: {out}')
    r = g.evaluate("MedixaMT.lookup('pancreatic islets')"); chk('البنكرياس' in r['exact'], f'a selected term comes from the dictionary: {r}')
    r = g.evaluate("MedixaMT.lookup('The proximal convoluted tubule and the loop of Henle reabsorb sodium in the kidney.')"); ens = [x[0] for x in r['list']]; chk('proximal convoluted tubule' in ens and 'loop of henle' in ens and 'the' not in ens, f'terms inside a sentence: {r}')
    g.evaluate("MedixaStudio.smart.translate({pageId:1,rects:[[.1,.05,.6,.08]],quote:'',text:'The proximal convoluted tubule reabsorbs about 65 percent of the filtered sodium and water.'})"); g.wait_for_selector('.st-tx-term', timeout=20000); OUT and (g.wait_for_timeout(400), g.screenshot(path=f'{OUT}/mt_terms.png'))
    chk(not errs, f'no page errors {errs[:3]}'); br.close()
finally: srv.kill()
chk.done()

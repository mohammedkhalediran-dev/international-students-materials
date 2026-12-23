# python3 -I tests/update_photos_browser.py [مجلد اللقطات] — الصفحة المفتوحة تنتقل إلى النسخة الجديدة وحدها، وإرسال عدة صور في الدردشة والخاص
import subprocess, sys, time, json, re, threading, urllib.request, urllib.error
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
PORT = 8941; B = f"http://localhost:{PORT}/"; P2 = 8942; W = f"http://localhost:{P2}/"; OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else None
srv = subprocess.Popen(["node", "--no-warnings", str(ROOT / "tests/dev_server.mjs"), str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL)
fails = []; errs = []; ver = ["v1"]
def ok(c, m):
    print(("PASS " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)
def until(f, s=8):
    t0 = time.time()
    while time.time() - t0 < s:
        try:
            if f(): return True
        except Exception: pass
        time.sleep(.1)
    return False
class Front(BaseHTTPRequestHandler):  # الموقع نفسه، مع رقم نسخة نغيّره أثناء الفحص
    def log_message(self, *a): pass
    def do_GET(self):
        try: r = urllib.request.urlopen(B[:-1] + self.path); code = r.status
        except urllib.error.HTTPError as e: r = e; code = e.code
        d = r.read(); t = r.headers.get("content-type", "")
        if self.path.startswith("/sw.js"): d = re.sub(rb'var V = "[^"]+"', b'var V = "test-%s"' % ver[0].encode(), d)
        if "text/html" in t: d = d.replace(b"<html", b'<html data-ver="%s"' % ver[0].encode(), 1)
        self.send_response(code); self.send_header("content-type", t); self.send_header("content-length", str(len(d))); self.end_headers()
        try: self.wfile.write(d)
        except OSError: pass
web = ThreadingHTTPServer(("127.0.0.1", P2), Front); web.daemon_threads = True; threading.Thread(target=web.serve_forever, daemon=True).start()
def update(br):
    c = br.new_context(viewport={"width": 390, "height": 780}); c.set_default_timeout(9000)
    c.add_init_script("try{localStorage.setItem('ms.sem','3');localStorage.setItem('ms.guest','true');localStorage.setItem('ms.tour','1')}catch(e){}")
    v = c.new_page(); v.on("pageerror", lambda e: errs.append("sw: " + str(e))); loads = []; v.on("load", lambda: loads.append(1))
    shown = lambda: v.evaluate("document.documentElement.dataset.ver")
    # الزيارة الأولى: تثبيت بلا إعادة تحميل
    v.goto(W + "index.html"); ok(until(lambda: v.evaluate("!!navigator.serviceWorker.controller"), 25), "العامل استلم الصفحة"); time.sleep(.5); ok(len(loads) == 1, "أول زيارة بلا إعادة تحميل")
    ver[0] = "v2"; v.goto(W + "exams.html"); n = len(loads); ok(shown() == "v1", "تفتح المحفوظة فوراً")
    ok(until(lambda: shown() == "v2", 25), "ثم تصير الجديدة وحدها"); time.sleep(1); ok(len(loads) == n + 1, "مرة واحدة فقط")
    # من بدأ يستعمل الصفحة لا تُعاد تحت يده
    v.evaluate("sessionStorage.clear()"); ver[0] = "v3"; v.goto(W + "index.html"); v.mouse.click(5, 300); n = len(loads)
    until(lambda: v.evaluate("caches.keys().then(k => k.includes('test-v3') && !k.includes('test-v2'))"), 25); time.sleep(1); ok(len(loads) == n and shown() == "v2", "لا إعادة تحميل بعد اللمس")
    back = """(ms) => { const real = Date.now, set = h => { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
      set(true); Date.now = () => real() + ms; set(false); Date.now = real; }"""
    v.evaluate(back, 5000); time.sleep(.6); ok(shown() == "v2", "عودة سريعة: تبقى كما هي")
    v.evaluate(back, 90000); ok(until(lambda: shown() == "v3"), "بعد غياب دقيقة تتجدد"); c.close()
def photos(br):
    def user(e, name, vp, touch=False):
        c = br.new_context(viewport=vp, has_touch=touch, service_workers="block"); c.set_default_timeout(7000)
        c.add_init_script("try{localStorage.setItem('ms.sem','3');localStorage.setItem('ms.authed','true');localStorage.setItem('ms.tour','1')}catch(e){}")
        h = {"content-type": "application/json", "origin": B[:-1]}; tok = c.request.get(B + f"__test/token?email={e}&sub={e}&name={name}").text()
        assert c.request.post(B + "api/auth/google", data=json.dumps({"credential": tok}), headers=h).ok
        c.request.put(B + "api/sync", data=json.dumps({"items": {"ms.sem": {"v": 3, "t": int(time.time() * 1000)}}}), headers=h)
        me = c.request.get(B + "api/auth/me").json(); g = c.new_page(); g.on("pageerror", lambda x: errs.append(name + ": " + str(x))); return c, g, (me.get("user") or me)["id"]
    ca, a, ida = user("boss@x.com", "Sara Ali", {"width": 1100, "height": 760}); cb, b, idb = user("b@x.com", "Omar Hassan", {"width": 390, "height": 780}, True)
    png = ca.new_page(); fs = []
    for k, col in enumerate(["#fa0,#c36", "#168C8C,#17324D", "#7b5cff,#111", "#0a0,#030", "#c00,#300", "#888,#222"]):
        png.set_content(f"<body style='background:linear-gradient({col});height:100vh;font:90px sans-serif;color:#fff'>{k + 1}"); fs.append({"name": f"{k}.png", "mimeType": "image/png", "buffer": png.screenshot()})
    png.close()
    def pick(open_, files):
        with b.expect_file_chooser() as fc: open_()
        ok(fc.value.is_multiple(), "اختيار متعدد"); fc.value.set_files(files); b.wait_for_selector(".mx-comp-t")
    a.goto(B + "chat.html"); a.wait_for_selector("#form:not([hidden])"); b.goto(B + "chat.html"); b.wait_for_selector("#form:not([hidden])")
    pick(lambda: (b.tap("#attachBtn"), b.locator(".chat-sheet-row").first.tap()), fs[:4]); ok(b.locator(".mx-comp-t").count() == 4, "أربع صور في المعاينة")
    b.locator(".mx-comp-td").nth(1).tap(); ok(b.locator(".mx-comp-t").count() == 3, "إزالة صورة"); b.fill(".mx-comp-cap", "صفحات الملخص")
    if OUT: b.screenshot(path=OUT / "up_comp.png")
    b.tap(".mx-comp-go"); ok(b.locator(".mx-photo").count() == 3, "تظهر عند المرسل فوراً"); b.fill("#msg", "نص بعد الصور"); b.tap("#send")
    ok(until(lambda: a.locator(".mx-photo").count() == 3 and "نص بعد الصور" in a.inner_text("#log"), 20), "وصلت الثلاث والنص بعدها"); time.sleep(1.5)
    ok(b.locator(".chat-msg").count() == 4 and b.locator(".is-tmp").count() == 0 and a.locator(".chat-msg").count() == 4, "بلا تكرار ولا فقاعة معلّقة"); ok(a.inner_text("#log").count("صفحات الملخص") == 1, "التعليق مع صورة واحدة")
    if OUT: b.screenshot(path=OUT / "up_chat.png")
    b.goto(B + f"dm.html?u={ida}"); b.wait_for_selector("#form:not([hidden])"); pick(lambda: b.tap("#dmPhoto"), fs)
    ok(b.locator(".mx-comp-t").count() == 5 and "5 صور" in b.inner_text("body"), "أكثر من خمس: أول خمس مع تنبيه"); b.locator(".mx-comp-td").first.tap(); b.locator(".mx-comp-td").first.tap(); b.locator(".mx-comp-td").first.tap(); b.tap(".mx-comp-go")
    a.goto(B + f"dm.html?u={idb}"); ok(until(lambda: a.locator(".mx-photo").count() == 2, 15), "وصلت صورتا الخاص"); time.sleep(1); ok(b.locator(".mx-photo").count() == 2, "بلا تكرار")
try:
    until(lambda: urllib.request.urlopen(B + "privacy.html").status == 200)
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path="/opt/pw-browsers/chromium")
        for f in (photos, update):
            try: f(br)
            except Exception as e: ok(False, f.__name__ + ": " + str(e)[:300])
        errs = [e for e in errs if "gis" not in e]; ok(not errs, "بلا أخطاء في الصفحة " + " | ".join(errs)); br.close()
finally:
    web.shutdown(); srv.terminate()
print("ALL OK" if not fails else f"{len(fails)} FAILED"); sys.exit(bool(fails))

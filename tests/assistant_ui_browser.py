#!/usr/bin/env python3
"""python3 -I tests/assistant_ui_browser.py — واجهة المساعد المطوَّر (Playwright + Chromium).

الخادم هنا يحاكي /api/assistant/ask ويسجّل ما يصله. pdf.js يُقدَّم من نسخة محلية (PDFJS_DIR = مجلد build من pdfjs-dist 3.11.174)
لأن cdnjs قد يكون محجوباً. يفحص: اختيار المحاضرة في الرئيسية وقراءة ملفها وإرسال الصفحات بأرقامها، الأسئلة وحفظها في أدوات
الدراسة للملف (medixa.study.v1)، زر المساعد في عارض صفحة المادة، ومساعد مختبر التشريح.
"""
import http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
PDFJS = os.environ.get("PDFJS_DIR", "")
CHROMIUM = os.environ.get("CHROMIUM_PATH", "/opt/pw-browsers/chromium")
ASKS = []
fails, n = 0, 0


def ok(c, m):
    global fails, n
    n += 1
    if not c:
        fails += 1
        print("FAIL", m)


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=SITE, **k)

    def log_message(self, *a):
        pass

    def send_body(self, body, status=200, ctype="application/json"):
        b = body.encode() if isinstance(body, str) else body
        self.send_response(status)
        self.send_header("content-type", ctype)
        self.send_header("content-length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        if self.path.startswith("/api/uploads.js"):
            return self.send_body("window.UPLOADS=[];", ctype="text/javascript")
        if self.path.startswith("/api/"):
            return self.send_body(json.dumps({"ok": False}), 404)
        return super().do_GET()

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers.get("content-length") or 0)) or b"{}")
        if not self.path.startswith("/api/assistant/ask"):
            return self.send_body("{}", 404)
        ASKS.append(body)
        q = {"limit": 30, "used": len(ASKS), "remaining": 30 - len(ASKS)}
        if body.get("mode") == "quiz":
            return self.send_body(json.dumps({"ok": True, "items": [{"q": "Where is renin made?", "options": ["Liver", "Juxtaglomerular cells", "Lung", "Heart"], "correct": 1, "page": 2, "why": "خلايا جنب الكبيبة"}], "quota": q}))
        if body.get("mode") == "cards":
            return self.send_body(json.dumps({"ok": True, "items": [{"q": "GFR?", "a": "Glomerular filtration rate", "page": 1}], "quota": q}))
        return self.send_body(json.dumps({"ok": True, "answer": "**Renin**\nيُفرز من الكلية (ص 2)\n- نقطة", "via": "gemini", "quota": q}))


class Srv(http.server.ThreadingHTTPServer):
    def handle_error(self, *a):
        pass


srv = Srv(("127.0.0.1", 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = "http://127.0.0.1:%d" % srv.server_port


def ctx_page(br):
    ctx = br.new_context(viewport={"width": 1200, "height": 900}, service_workers="block")
    ctx.add_init_script("try{localStorage.setItem('ms.guest','1');localStorage.setItem('ms.sem','3');localStorage.setItem('ms.sem.asked','1');}catch(e){}")
    pg = ctx.new_page()
    errs = []

    def route(r):
        u = r.request.url
        if u.startswith(BASE):
            return r.continue_()
        if "pdf.js/3.11.174/" in u and PDFJS:
            f = os.path.join(PDFJS, u.rsplit("/", 1)[1].split("?")[0])
            if os.path.exists(f):
                return r.fulfill(path=f, content_type="text/javascript")
        return r.abort()
    pg.route("**/*", route)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    return ctx, pg, errs


def last_ask(after):
    for _ in range(80):
        if len(ASKS) > after:
            return ASKS[-1]
        pg.wait_for_timeout(250)
    return None


with sync_playwright() as p:
    br = p.chromium.launch(executable_path=CHROMIUM, args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader"])
    try:
        # 1) الرئيسية: اختيار المحاضرة وقراءة الملف
        ctx, pg, errs = ctx_page(br)
        pg.goto(BASE + "/index.html")
        pg.wait_for_selector("#aiLaunch")
        pg.click("#aiLaunch")
        pg.wait_for_selector(".ai-modal:not([hidden]) #aiPick")
        info = pg.evaluate("() => ({groups: document.querySelectorAll('#aiPick optgroup').length, quizOff: document.querySelector('.ai-actions .btn').disabled})")
        ok(info["groups"] >= 1 and info["quizOff"], "picker lists courses; quiz disabled until a lecture is chosen: %s" % info)
        val = pg.evaluate("""() => { const o=[...document.querySelectorAll('#aiPick option')].find(o=>o.parentNode.label && /الكلية|Kidney/i.test(o.parentNode.label) && /Session-1|Session 1|Physiology/i.test(o.textContent)) || [...document.querySelectorAll('#aiPick optgroup option')][0]; return o && o.value; }""")
        pg.select_option("#aiPick", val)
        n0 = len(ASKS)
        pg.fill(".ai-modal textarea", "What is renin?")
        pg.click(".ai-modal .ai-form .btn")
        body = last_ask(n0)
        ok(body and body.get("mode") == "ask" and body.get("lang") == "ar", "question sent in ask mode")
        if PDFJS:
            ok(body and len(body.get("pages") or []) > 0 and all(isinstance(x.get("p"), int) and x.get("t") for x in body["pages"]), "lecture pages with numbers sent: %d" % len((body or {}).get("pages") or []))
            ok(body and sum(len(x["t"]) for x in body["pages"]) <= 13000, "pages within the size budget")
        pg.wait_for_function("document.querySelector('.ai-modal .ai-bot strong')")
        ok(pg.evaluate("document.querySelector('.ai-modal .ai-bot').textContent.includes('ص 2')"), "answer rendered with the page number")

        # 2) الأسئلة وحفظها
        n0 = len(ASKS)
        pg.click(".ai-modal .ai-actions .btn >> nth=0")
        body = last_ask(n0)
        ok(body and body["mode"] == "quiz", "quiz request")
        pg.wait_for_selector(".ai-modal .ai-opt")
        pg.click(".ai-modal .ai-opt >> nth=0")
        st = pg.evaluate("() => ({wrong: !!document.querySelector('.ai-opt.is-wrong'), right: !!document.querySelector('.ai-opt.is-right'), why: !document.querySelector('.ai-why').hidden})")
        ok(st["wrong"] and st["right"] and st["why"], "wrong pick marked, correct shown, reason shown: %s" % st)
        pg.click(".ai-modal .ai-save .btn-primary")
        saved = pg.evaluate("""() => { const k=Object.keys(localStorage).find(k=>k.startsWith('medixa.study.v1:')); const d=k&&JSON.parse(localStorage.getItem(k)); return {k, n: d&&d.quiz.length, q: d&&d.quiz[0], cards: d&&d.cards.length}; }""")
        ok(saved["k"] and saved["k"].startswith("medixa.study.v1:" + BASE + "/files/") and saved["n"] == 1 and saved["q"]["correct"] == 1 and saved["q"]["page"] == 2 and saved["cards"] == 0, "quiz saved to the file's study store: %s" % saved)
        href = pg.get_attribute(".ai-modal .ai-save a", "href")
        ok(href and href.startswith("pdf-notes.html?file="), "link to open the file in the reader")
        ok(not errs, "home: no page errors %s" % errs[:3])
        ctx.close()

        # 3) عارض صفحة المادة
        ctx, pg, errs = ctx_page(br)
        pg.goto(BASE + "/course.html?id=physiology-kidney")
        pg.wait_for_selector(".file-link")
        pg.click(".file-link >> nth=0")
        pg.wait_for_selector("#viewer[open] #aiAskFile")
        pg.click("#aiAskFile")
        pg.wait_for_selector("#viewer .ai-modal:not([hidden]) textarea")
        vis = pg.evaluate("() => { const r=document.querySelector('#viewer .ai-modal textarea').getBoundingClientRect(); const e=document.elementFromPoint(r.x+5,r.y+5); return !!(e && e.closest('.ai-modal')); }")
        ok(vis, "assistant dialog shows above the PDF viewer")
        n0 = len(ASKS)
        pg.fill("#viewer .ai-modal textarea", "ما وظيفة الكلية؟")
        pg.click("#viewer .ai-modal .ai-form .btn")
        body = last_ask(n0)
        ok(body and body.get("courseName") and (not PDFJS or body.get("pages")), "viewer question carries the course and file pages")
        ok(not errs, "course: no page errors %s" % errs[:3])
        ctx.close()

        # 4) مختبر التشريح
        ctx, pg, errs = ctx_page(br)
        pg.goto(BASE + "/anatomy/")
        pg.wait_for_selector(".mx-ai-btn")
        pg.wait_for_function("(document.getElementById('lvlPill')||{}).textContent", timeout=60000)
        pg.click(".mx-ai-btn")
        ok(pg.is_visible(".mx-ai"), "anatomy assistant panel opens")
        n0 = len(ASKS)
        pg.fill(".mx-ai-form input", "What is the scaphoid?")
        pg.click(".mx-ai-form button")
        body = last_ask(n0)
        ok(body and body["mode"] == "anatomy" and "region" in body, "anatomy question sent in anatomy mode: %s" % (body and {k: body[k] for k in ("mode", "structure", "region")}))
        pg.wait_for_function("document.querySelectorAll('.mx-ai-msg.bot p').length > 0")
        ok(not pg.evaluate("document.querySelector('.mx-ai-msg.bot').innerHTML.includes('**')"), "anatomy answer rendered as plain text")
        ctx.close()
    except Exception as e:  # noqa: BLE001
        import traceback; traceback.print_exc(limit=2)
        ok(False, "test crashed: %s" % str(e).splitlines()[0])
    br.close()

srv.shutdown()
print("ASSISTANT UI FAILED: %d/%d" % (fails, n) if fails else "ASSISTANT UI OK: %d checks" % n)
sys.exit(1 if fails else 0)

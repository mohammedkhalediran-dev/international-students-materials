#!/usr/bin/env python3
"""python3 -I tests/anatomy_lab_check.py — «مختبر التشريح» في المتصفح (Playwright + Chromium).

- يُشغَّل بعد كل استيراد (tools/anatomy-lab/update.sh) وقبل النشر.
- كل اتصال خارج الخادم المحلي محجوب، ومنه speedanatomy.app: اللعبة يجب أن تعمل وتُظهر صورها بلا أي طلب إليه.
- /api/anatomy/progress محاكى هنا بنفس قواعد functions/_lib/anatomy.js (المراجعة revision والتعارض 409)، والحساب كوكي sid.
- استعادة التقدّم: tests/fixtures/anatomy_progress_v1.json تقدّم محفوظ من الإصدار السابق (قبل تغيير الاسم والاستيراد):
  الجهاز الأول يرفعه، والجلسة الثانية للحساب نفسه (متصفح فارغ) يجب أن تستعيده وتعرضه اللعبة.
"""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
GAME = os.path.join(SITE, "anatomy", "game")
FIX = json.load(open(os.path.join(ROOT, "tests", "fixtures", "anatomy_progress_v1.json"), encoding="utf-8"))
CHROMIUM = os.environ.get("CHROMIUM_PATH", "/opt/pw-browsers/chromium")
DB = {}  # sid → {"snapshot", "revision"}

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

    def sid(self):
        for part in (self.headers.get("Cookie") or "").split(";"):
            k, _, v = part.strip().partition("=")
            if k == "sid" and v:
                return v
        return None

    def send_json(self, body, status=200):
        b = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        if self.path.startswith("/api/anatomy/progress"):
            s = self.sid()
            if not s:
                return self.send_json({"error": "Sign-in required"}, 401)
            row = DB.get(s)
            return self.send_json({"snapshot": row["snapshot"] if row else None, "revision": row["revision"] if row else 0})
        if self.path.startswith("/api/tools/config"):
            return self.send_json({"ok": True, "speedAnatomy": {"configured": True, "available": True, "status": "public", "url": "anatomy/"}})
        if self.path.startswith("/api/"):
            return self.send_json({"error": "not_found"}, 404)
        return super().do_GET()

    def do_PUT(self):
        if not self.path.startswith("/api/anatomy/progress"):
            return self.send_json({"error": "not_found"}, 404)
        s = self.sid()
        if not s:
            return self.send_json({"error": "Sign-in required"}, 401)
        body = json.loads(self.rfile.read(int(self.headers.get("content-length") or 0)) or b"{}")
        cur = DB.get(s)
        if (cur["revision"] if cur else 0) != body.get("revision"):
            return self.send_json({"error": "conflict"}, 409)
        DB[s] = {"snapshot": body["snapshot"], "revision": body["revision"] + 1}
        return self.send_json({"revision": body["revision"] + 1})


class Srv(http.server.ThreadingHTTPServer):
    def handle_error(self, request, client_address):
        pass  # المتصفح يقطع الاتصال عند إعادة التحميل؛ ليس خطأ في الفحص


srv = Srv(("127.0.0.1", 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = "http://127.0.0.1:%d" % srv.server_port


def new_page(browser, sid=None, local=None):
    ctx = browser.new_context(viewport={"width": 1200, "height": 800})
    if sid:
        ctx.add_cookies([{"name": "sid", "value": sid, "url": BASE}])
    init = "try{localStorage.setItem('ms.guest','1');}catch(e){}"
    if local is not None:
        init += "if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.setItem('bonetype.v2',%s);}" % json.dumps(json.dumps(local))
    ctx.add_init_script(init)
    pg = ctx.new_page()
    st = {"external": [], "speedanatomy": [], "errors": [], "bad": []}

    def route(r):
        u = r.request.url
        if u.startswith(BASE):
            return r.continue_()
        st["external"].append(u)
        if "speedanatomy.app" in u:
            st["speedanatomy"].append(u)
        return r.abort()
    pg.route("**/*", route)
    pg.on("pageerror", lambda e: st["errors"].append(str(e)))
    pg.on("response", lambda r: st["bad"].append((r.status, r.url)) if r.status >= 400 and "/api/" not in r.url else None)
    return ctx, pg, st


def open_lab(pg):
    pg.goto(BASE + "/anatomy/")
    pg.wait_for_timeout(2500)  # قد تعيد الصفحة تحميل نفسها مرة بعد جلب التقدّم من الحساب
    pg.wait_for_load_state("load")
    pg.wait_for_function("(document.getElementById('lvlPill')||{}).textContent", timeout=60000)
    pg.wait_for_timeout(1000)


def body_map(pg):
    pg.wait_for_selector("#mxHome:not([hidden]) .mxh-rg", timeout=30000)
    if pg.locator(".tour-btn[data-go=x]").count():
        pg.locator(".tour-btn[data-go=x]").first.click()
    pg.wait_for_timeout(500)


def run(p):
    br = p.chromium.launch(executable_path=CHROMIUM, args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader"])

    # 1) الاسم وزر الرجوع وتشغيل اللعبة مع حجب speedanatomy.app
    ctx, pg, st = new_page(br)
    open_lab(pg)
    ok("مختبر التشريح" in pg.title(), "page title is «مختبر التشريح»: " + pg.title())
    ok(pg.get_attribute("#mxBack", "href") == "/index.html", "back button → MEDIXA home")
    body_map(pg)
    ok(pg.locator(".mxh-rg").count() == 9 and not pg.locator(".mxh-cont").count(), "home: 9 regions, and no «continue» card for a new student")
    for _ in range(4):
        pg.mouse.wheel(0, 700)
        pg.wait_for_timeout(250)
    shelf = pg.evaluate("() => { const im=[...document.querySelectorAll('.mxh-pic img')]; return {n: im.length, ok: im.filter(i=>i.complete && i.naturalWidth>0).length, local: im.every(i=>i.getAttribute('src').startsWith('/anatomy/game/thumbs/'))}; }")
    ok(shelf["n"] > 0 and shelf["ok"] == shelf["n"] and shelf["local"], "shelf thumbnails load from MEDIXA: %s" % shelf)
    files = []
    for d in ("thumbs", "data/brainsec", "brain2d"):
        full = os.path.join(GAME, d)
        if os.path.isdir(full):
            files += ["/anatomy/game/%s/%s" % (d, f) for f in sorted(os.listdir(full))]
    man = json.load(open(os.path.join(GAME, "manifest.json"), encoding="utf-8"))
    a = man["assets"]
    ok(len(files) == a["thumbs"] + a["brainsec"] + a.get("brain2d", 0) - len(a["missing"]), "every listed image is present (missing: %d)" % len(a["missing"]))
    res = pg.evaluate("""async (urls) => { const bad=[]; await Promise.all(urls.map(u=>new Promise(r=>{const i=new Image(); i.onload=()=>{ if(!i.naturalWidth) bad.push(u); r(); }; i.onerror=()=>{bad.push(u); r();}; i.src=u;}))); return bad; }""", files)
    ok(not res, "all %d thumbnails and brain slices decode (bad: %s)" % (len(files), res[:5]))
    ok(not st["speedanatomy"], "no request to speedanatomy.app: %s" % st["speedanatomy"][:3])
    ok(not st["errors"], "no page errors: %s" % st["errors"][:3])
    ok(not st["bad"], "no failed local files: %s" % st["bad"][:3])
    ok(pg.evaluate("window.__saAuth && window.__saAuth.signedIn === false"), "guest: game knows it is signed out")
    ctx.close()

    # 2) البطاقة في الرئيسية
    ctx, pg, st = new_page(br)
    pg.goto(BASE + "/index.html")
    pg.wait_for_selector("#speedAnatomyCard:not([hidden])", timeout=20000)
    card = pg.evaluate("() => { const a=document.getElementById('speedAnatomyCard'); return {t: a.querySelector('h3').textContent, href: a.getAttribute('href'), target: a.target}; }")
    ok(card["t"] == "مختبر التشريح" and card["href"] == "anatomy/" and card["target"] == "_blank", "home card «مختبر التشريح» opens anatomy/ in a new page: %s" % card)
    ctx.close()

    # 3) تقدّم محفوظ من الإصدار السابق على الجهاز الأول ← يُرفع إلى الحساب
    DB.clear()
    ctx, pg, st = new_page(br, sid="student-1", local=FIX)
    open_lab(pg)
    for _ in range(20):
        if "student-1" in DB:
            break
        pg.wait_for_timeout(250)
    up = DB.get("student-1")
    ok(up and up["snapshot"]["regions"]["hand"]["levels"][0]["clearedOn"] == FIX["regions"]["hand"]["levels"][0]["clearedOn"], "device 1: saved progress uploaded to the account")
    ok(pg.evaluate("window.__saAuth && window.__saAuth.signedIn === true"), "device 1: game knows it is signed in")
    ctx.close()

    # 4) جلسة ثانية للحساب نفسه بمتصفح فارغ ← تستعيد التقدّم وتعرضه
    ctx, pg, st = new_page(br, sid="student-1")
    open_lab(pg)
    pg.wait_for_timeout(1500)
    loc = pg.evaluate("() => JSON.parse(localStorage.getItem('bonetype.v2') || 'null')")
    ok(loc and loc["regions"]["hand"]["levels"][0]["clearedOn"] == "2026-12-01" and loc["regions"]["hand"]["items"].get("scaphoid", {}).get("last") == "2026-12-03", "device 2: progress restored into the game")
    body_map(pg)
    ok(pg.locator(".mxh-cont").count() == 1, "device 2: home offers to continue")
    pg.click(".mxh-rg[data-r=c_arm]")
    hand = pg.text_content(".mxh-tp[data-g=hand] .mxh-mt")
    pg.click(".mxh-tp[data-g=hand] summary")
    pg.wait_for_selector(".mxh-tp[data-g=hand] .mxh-sub .mxh-lv")
    got = pg.locator(".mxh-tp[data-g=hand] .mxh-st i.on").count()
    ok("1/4" in hand and got == 2, "device 2: the Hand topic shows the restored level and its 2 stars: %r, %s" % (hand, got))
    pg.click(".mxh-tp[data-g=hand] .mxh-lv[data-l='1']")
    pg.wait_for_selector("#lAct .btn", timeout=20000)
    covered = pg.evaluate("() => { const b=document.querySelector('#lAct .btn'), r=b.getBoundingClientRect(), e=document.elementFromPoint(r.x+r.width/2, r.y+r.height/2); return !b.contains(e); }")
    ok(not covered, "lesson: nothing covers the main button")
    pg.go_back(); pg.wait_for_timeout(900)
    ok(pg.is_visible("#mxHome") and pg.text_content(".mxh-ht h1") == "الطرف العلوي", "browser back: lesson → region page")
    ok(not st["errors"], "device 2: no page errors: %s" % st["errors"][:3])
    ctx.close()

    # 5) زائر آخر لا يرى تقدّم الطالب
    ctx, pg, st = new_page(br, sid="student-2")
    open_lab(pg)
    loc = pg.evaluate("() => JSON.parse(localStorage.getItem('bonetype.v2') || 'null')")
    ok(not loc or not (loc.get("regions", {}).get("hand", {}).get("levels") or [{}])[0].get("clearedOn"), "another account starts empty")
    ctx.close()
    br.close()


with sync_playwright() as p:
    try:
        run(p)
    except Exception as e:  # noqa: BLE001
        ok(False, "test crashed (page stuck or game did not start): %s" % str(e).splitlines()[0])

srv.shutdown()
print("ANATOMY LAB FAILED: %d/%d" % (fails, n) if fails else "ANATOMY LAB OK: %d checks" % n)
sys.exit(1 if fails else 0)

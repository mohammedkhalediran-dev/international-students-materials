# python3 -I tests/msg_admin_browser.py [مجلد اللقطات] — تثبيت المحادثة وحذفها، البلاغ حتى لوحة المشرف، مشاركة محاضرة، تغيير كلمة المرور
import subprocess, sys, time, os, io, json
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
PORT = 8933; B = f"http://localhost:{PORT}/"; OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else None
srv = subprocess.Popen(["node", "--no-warnings", str(ROOT / "tests/dev_server.mjs"), str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL)
fails = []; errs = []
def ok(c, m):
    print(("PASS " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)
def until(f, s=6):
    t0 = time.time()
    while time.time() - t0 < s:
        try:
            if f(): return time.time() - t0
        except Exception: pass
        time.sleep(.1)
    return None
try:
    time.sleep(1.5)
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path="/opt/pw-browsers/chromium", args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
        def user(email, name, vp, touch=False):
            c = br.new_context(viewport=vp, has_touch=touch, device_scale_factor=1)
            c.add_init_script("try{localStorage.setItem('ms.sem','3');localStorage.setItem('ms.authed','true');localStorage.setItem('ms.nav','{}')}catch(e){}")
            tok = c.request.get(B + f"__test/token?email={email}&sub={email}&name={name}").text()
            r = c.request.post(B + "api/auth/google", data=json.dumps({"credential": tok}), headers={"content-type": "application/json", "origin": B[:-1]})
            assert r.ok, r.text()
            me = c.request.get(B + "api/auth/me").json(); 
            sr = c.request.put(B + "api/sync", data=json.dumps({"items": {"ms.sem": {"v": 3, "t": int(time.time() * 1000)}}}), headers={"content-type": "application/json", "origin": B[:-1]}); assert sr.ok, sr.text()
            c.set_default_timeout(6000); g = c.new_page(); g.on("pageerror", lambda e: errs.append(name + ": " + str(e)))
            return c, g, (me.get("user") or me)["id"]
        ca, a, ida = user("boss@x.com", "Sara Ali", {"width": 1100, "height": 760})
        cb, b, idb = user("b@x.com", "Omar Hassan", {"width": 390, "height": 780}, True)
        cc, c, idc = user("c@x.com", "Lina Noor", {"width": 390, "height": 780}, True)
        def api(pg, path, body): return pg.evaluate("([p, b]) => fetch('/api/' + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json().then(j => Object.assign(j, { s: r.status })))", [path, body])
        for g in (a, b, c): g.goto(B + "dm.html"); g.on("dialog", lambda d: d.accept("كلام غير لائق" if d.type == "prompt" else None))
        r = api(a, "dm/send", {"peer": idb, "body": "من المشرف"}); assert r["s"] == 201, r
        r = api(c, "dm/send", {"peer": idb, "body": "رسالة مسيئة جداً"}); assert r["s"] == 201, r
        b.reload(); b.wait_for_selector(".dm-row"); ok(until(lambda: b.locator(".dm-row").count() == 2) is not None and "Lina" in b.inner_text(".dm-row"), "الأحدث أولاً")
        def hold(n, ms=700):
            box = b.locator(".dm-row").nth(n).bounding_box(); x, y = box["x"] + 60, box["y"] + 20; cdp = cb.new_cdp_session(b)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]}); time.sleep(ms / 1000); cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); time.sleep(.3)
        hold(1); ok(b.is_visible("#dmCtx") and "u=" not in b.url, "ضغط مطوّل يفتح القائمة ولا يفتح المحادثة")
        if OUT: b.screenshot(path=OUT / "ra_menu.png")
        b.tap("#dmCtx [data-ico=pin]"); ok(until(lambda: "Sara" in b.inner_text(".dm-row") and b.locator(".dm-row-i.is-pin").count() == 1) is not None, "المثبتة صعدت")
        hold(0); b.tap("#dmCtx [data-ico=quiet]"); ok(until(lambda: b.locator(".dm-row [data-ico=quiet]").count() == 1) is not None, "كتم من القائمة")
        if OUT: time.sleep(3.5); b.screenshot(path=OUT / "ra_list.png")
        b.locator(".dm-row").nth(1).tap(); b.wait_for_selector(".dm-msg"); b.locator(".dm-bub").first.click(button="right"); b.tap(".dm-ctx-item[data-ico=report]")
        ok(until(lambda: "تم إرسال البلاغ" in b.inner_text("body")) is not None, "البلاغ أُرسل")
        # لوحة المشرف
        a.goto(B + "reports-admin.html#messages"); a.wait_for_selector("#mList .rpa-item"); t0 = a.inner_text("#mList")
        ok("رسالة مسيئة جداً" in t0 and "كلام غير لائق" in t0 and "Lina" in t0 and "@x.com" not in t0, "يصل للمشرف مع السبب"); ok(a.is_hidden("#probPanel"), "تبويب الرسائل مفتوح")
        if OUT: a.screenshot(path=OUT / "ra_admin.png"); a.set_viewport_size({"width": 390, "height": 780}); time.sleep(.3); a.screenshot(path=OUT / "ra_admin_m.png"); ok(a.evaluate("document.documentElement.scrollWidth") <= 390, "بلا تمرير أفقي"); a.set_viewport_size({"width": 1100, "height": 760})
        a.select_option(".rpa-mute-sel", "1440"); a.click("#mList .btn:has-text('كتم المرسل')"); ok(until(lambda: "مكتوم حتى" in a.inner_text("#mList")) is not None, "الكتم"); ok(api(c, "dm/send", {"peer": idb, "body": "أ"})["s"] == 403, "المكتوم لا يرسل")
        a.click("text=رفع الكتم"); until(lambda: "مكتوم حتى" not in a.inner_text("#mList"))
        a.click("#mList .btn.danger"); ok(until(lambda: a.locator("#mList .rpa-item").count() == 0) is not None, "حُذفت وأُغلق البلاغ")
        ok(until(lambda: b.locator(".dm-msg").count() == 0) is not None, "واختفت من محادثة الطالب"); a.click("[data-mdone='1']"); ok(until(lambda: "حُذفت الرسالة" in a.inner_text("#mList") or "محذوفة" in a.inner_text("#mList")) is not None, "محفوظة في المعالجة")
        # حذف المحادثة من عندي
        b.goto(B + f"dm.html?u={ida}"); b.wait_for_selector(".dm-msg"); b.tap("#dmMenuBtn"); time.sleep(.2)
        if OUT: b.screenshot(path=OUT / "ra_head.png")
        b.tap("#dmClear"); ok(until(lambda: "u=" not in b.evaluate("location.href") and b.locator(".dm-row", has_text="Sara").count() == 0) is not None, "حُذفت من عندي " + b.url[-12:] + " " + b.inner_text("#dmList")[:80]); a.goto(B + f"dm.html?u={idb}"); ok(until(lambda: a.locator(".dm-msg").count() == 1) is not None, "وبقيت عند الطرف")
        # مشاركة محاضرة
        b.goto(B + "index.html"); cid = b.evaluate("COURSES.find(c => c.lectures.some(l => l.files.length)).id"); b.goto(B + "course.html?id=" + cid); b.wait_for_selector("details.lecture"); b.locator("details.lecture").first.evaluate("e => { e.open = true; }")
        sh = b.locator(".lecture-tools .mark-btn", has_text="مشاركة").first; sh.scroll_into_view_if_needed()
        if OUT: b.screenshot(path=OUT / "ra_course.png")
        sh.click(); b.wait_for_selector(".mx-sheet-row"); time.sleep(.3)
        if OUT: b.screenshot(path=OUT / "ra_share.png")
        b.locator(".mx-sheet-row").first.tap(); ok(until(lambda: b.locator(".mx-sheet").count() == 0) is not None, "أُرسلت"); time.sleep(1.3)
        a.goto(B + "chat.html"); ok(until(lambda: a.locator(f".chat-msg a[href*='{cid}']").count() == 1) is not None, "بطاقة المحاضرة في دردشة الكورس")
        if OUT: a.screenshot(path=OUT / "ra_chat.png")
        api(c, "dm/send", {"peer": idb, "body": "مرحبا"}); time.sleep(.5); sh.click(); b.locator(".mx-sheet-row", has_text="Lina").tap(); until(lambda: b.locator(".mx-sheet").count() == 0)
        c.goto(B + f"dm.html?u={idb}"); ok(until(lambda: c.locator(f".dm-msg a[href*='{cid}']").count() == 1) is not None, "وفي الخاص عنوان ورابط")
        if OUT: c.screenshot(path=OUT / "ra_dm.png")
        # تغيير كلمة المرور
        cd = br.new_context(viewport={"width": 390, "height": 780}, has_touch=True); cd.add_init_script("try{localStorage.setItem('ms.sem','3');localStorage.setItem('ms.authed','true')}catch(e){}"); d = cd.new_page(); d.on("pageerror", lambda e: errs.append(str(e))); d.goto(B + "login.html")
        r = api(d, "auth/register", {"login": "pwuser", "name": "Pw User", "password": "old-pass-11"}); assert r["s"] in (200, 201), r
        d.goto(B + "profile.html#security"); d.wait_for_selector("#pfPwCur"); d.fill("#pfPwCur", "wrong-pass"); d.fill("#pfPwNew", "new-pass-22"); d.click(".pf-pass button[type=submit]")
        ok(until(lambda: "غير صحيحة" in d.inner_text(".pf-pass .pf-err")) is not None, "كلمة حالية خاطئة")
        if OUT: d.screenshot(path=OUT / "ra_pw.png", full_page=True)
        d.fill("#pfPwCur", "old-pass-11"); d.click(".pf-pass button[type=submit]"); ok(until(lambda: "تغيّرت" in d.inner_text("body") and d.input_value("#pfPwCur") == "") is not None, "تغيّرت كلمة المرور")
        ok(api(d, "auth/login", {"login": "pwuser", "password": "new-pass-22"})["s"] == 200, "والدخول بالجديدة")
        # متصفح يعطي 100dvh أكبر من الظاهر: خانة الكتابة تبقى داخل الجزء الظاهر
        cv = br.new_context(viewport={"width": 393, "height": 895}, has_touch=True, storage_state=cb.storage_state())
        cv.add_init_script("Object.defineProperty(window, 'visualViewport', { value: Object.assign(new EventTarget(), { height: 840, width: 393, offsetTop: 0, scale: 1 }) })")
        for path, form in (("chat.html", "#form"), (f"dm.html?u={idc}", "#form")):
            v = cv.new_page(); v.on("pageerror", lambda e: errs.append(str(e))); v.goto(B + path); v.wait_for_selector(form + ":not([hidden])"); time.sleep(.5)
            low = lambda: v.locator(form).evaluate("e => Math.round(e.getBoundingClientRect().bottom)"); ok(low() == 840, f"{path[:4]}: خانة الكتابة ظاهرة ({low()})")
            v.evaluate("visualViewport.height = 480; visualViewport.offsetTop = 20; visualViewport.dispatchEvent(new Event('resize'))"); time.sleep(.2); ok(low() == 500, f"ومع لوحة المفاتيح ({low()})")
            v.close()
        errs = [e for e in errs if "gis" not in e]; ok(not errs, "بلا أخطاء في الصفحة: " + "; ".join(errs[:3]))
        # بلاغ الخاص يُنهى من لوحة الرسائل ولا يعود بعد التحديث
        r = api(c, "dm/send", {"peer": ida, "body": "رسالة للبلاغ الثاني"}); assert r["s"] == 201, r
        a.goto(B + f"dm.html?u={idc}"); a.wait_for_selector(".dm-msg"); time.sleep(.8)
        a.locator(".dm-msg:has-text('للبلاغ الثاني') .dm-bub").first.click(button="right"); a.click(".dm-ctx-item[data-ico=report]")
        ok(until(lambda: "تم إرسال البلاغ" in a.inner_text("body")) is not None, "بلاغ ثانٍ أُرسل")
        a.goto(B + "dm.html"); a.wait_for_selector(".dm-report:has-text('للبلاغ الثاني')")
        ok(a.locator(".dm-report:has-text('للبلاغ الثاني')").count() == 1, "يظهر في لوحة الرسائل")
        a.locator(".dm-report:has-text('للبلاغ الثاني') .dm-report-btn.is-ok").click()
        ok(until(lambda: a.locator(".dm-report:has-text('للبلاغ الثاني')").count() == 0) is not None, "تمت المراجعة تُخفيه فوراً")
        a.reload(); a.wait_for_selector("#dmList"); time.sleep(1.5)
        ok(a.locator(".dm-report:has-text('للبلاغ الثاني')").count() == 0, "ولا يعود بعد التحديث")
        # كتم دائم من الواجهة يُحفظ في الأرشيف، ويظهر للطالب إشعار يبقى حتى يشاهده
        ok(api(a, "chat/mute", {"user_id": idc, "permanent": True}).get("s") == 200, "الكتم الدائم")
        c.goto(B + "dm.html"); c.wait_for_selector("#dmList")
        ok(until(lambda: c.locator(".sanction-box").count() == 1, 8) is not None, "الطالب يرى إشعار الكتم")
        c.reload(); c.wait_for_selector("#dmList"); time.sleep(1)
        ok(c.locator(".sanction-box").count() == 1, "ويبقى بعد التحديث حتى يشاهده")
        c.click(".sanction-box .btn"); ok(until(lambda: c.locator(".sanction-box").count() == 0) is not None, "يختفي بعد «فهمت»")
        c.reload(); c.wait_for_selector("#dmList"); time.sleep(1); ok(c.locator(".sanction-box").count() == 0, "ولا يعود")
        br.close()
finally:
    srv.terminate()
print("ALL OK" if not fails else f"{len(fails)} FAILED"); sys.exit(1 if fails else 0)

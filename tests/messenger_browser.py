# python3 -I tests/messenger_browser.py dm|chat [مجلد اللقطات] (يعملان معاً بالتوازي) — حسابان: وصول فوري، يكتب الآن، تفاعل، صورة، تثبيت، حذف (الخاص والدردشة)
import subprocess, sys, time, os, io, json
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
PART = sys.argv[1]; PORT = 8931 if PART == "dm" else 8932; B = f"http://localhost:{PORT}/"; OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else None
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
        if PART == "dm":
            a.goto(B + f"dm.html?u={idb}"); b.goto(B + f"dm.html?u={ida}")
            a.wait_for_selector("#msg"); time.sleep(1.5)
            a.fill("#msg", "هل نزلت محاضرة الفسلجة؟"); a.keyboard.press("Enter")
            d = until(lambda: b.locator(".dm-msg").count() == 1); ok(d is not None and d < 3, f"الخاص: وصلت خلال {d} ث")
            d = until(lambda: a.locator(".dm-tick.is-seen").count() >= 1); ok(d is not None and d < 4, f"✓✓ خلال {d} ث")
            b.locator("#msg").press_sequentially("نعم نزلت", delay=20)
            d = until(lambda: "يكتب" in a.inner_text("#dmSub")); ok(d is not None, f"يكتب الآن خلال {d} ث")
            if OUT: a.screenshot(path=OUT / "mx_typing.png")
            b.tap("#send"); until(lambda: a.locator(".dm-msg").count() == 2)
            ok(until(lambda: "يكتب" not in a.inner_text("#dmSub"), 3) is not None, "ويختفي بعد الإرسال")
            a.locator(".dm-msg:not(.is-mine) .dm-bub").first.click(button="right")
            ok(a.locator(".mx-bar-b").count() == 8, "شريط التفاعل"); 
            if OUT: a.screenshot(path=OUT / "mx_menu.png")
            a.locator(".mx-bar-b").nth(1).click()
            ok(until(lambda: b.locator(".is-mine .mx-rx-b").count() == 1) is not None, "التفاعل وصل")
            a.evaluate("""() => new Promise(r => { const c = document.createElement('canvas'); c.width = 2400; c.height = 1500; const g = c.getContext('2d');
              const q = g.createLinearGradient(0,0,2400,1500); q.addColorStop(0,'#168C8C'); q.addColorStop(1,'#17324D'); g.fillStyle = q; g.fillRect(0,0,2400,1500); g.fillStyle='#fff'; g.font='200px sans-serif'; g.fillText('ECG',300,800);
              c.toBlob(x => { const f = new File([x],'p.png',{type:'image/png'}), dt = new DataTransfer(); dt.items.add(f); document.getElementById('msg').dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true})); r(); }); })""")
            a.wait_for_selector(".mx-comp"); a.fill(".mx-comp-cap", "تخطيط القلب"); a.click(".mx-comp-go")
            d = until(lambda: b.locator(".mx-photo img").evaluate("i => i.complete && i.naturalWidth") == 1280, 8); ok(d is not None, f"الصورة وصلت مصغّرة خلال {d} ث")
            time.sleep(1); ok(a.locator(".mx-photo").count() == 1 and b.locator(".mx-photo").count() == 1, "صورة واحدة بلا تكرار")
            b.tap(".mx-photo"); ok(b.locator(".mx-view img").count() == 1, "عرض كامل")
            b.tap(".mx-view-x"); ok(b.locator(".mx-view").count() == 0, "وتُغلق")
            a.locator(".dm-msg .dm-bub").first.click(button="right"); a.click(".dm-ctx-item[data-ico=pin]")
            ok(until(lambda: b.is_visible("#pinBar") and "الفسلجة" in b.inner_text("#pinBar")) is not None, "المثبتة ظهرت للطرف")
            if OUT: a.screenshot(path=OUT / "mx_dm_a.png"); b.screenshot(path=OUT / "mx_dm_b.png")
            # القائمة على الهاتف تتحدث فوراً
            b.goto(B + "dm.html"); b.wait_for_selector(".dm-row"); time.sleep(1)
            a.fill("#msg", "رسالة للقائمة"); a.keyboard.press("Enter")
            ok(until(lambda: "رسالة للقائمة" in b.inner_text("#dmList"), 4) is not None, "القائمة تتحدث فوراً")
        else:
            # ===== الدردشة =====
            a.goto(B + "chat.html"); b.goto(B + "chat.html"); a.wait_for_selector("#form:not([hidden])"); b.wait_for_selector("#form:not([hidden])"); time.sleep(1.5)
            ok(a.locator("#rooms button").count() >= 1, "الغرف")
            a.fill("#msg", "تذكير: امتحان الجهاز الهضمي يوم الأحد"); a.keyboard.press("Enter")
            d = until(lambda: b.locator(".chat-msg").count() == 1); ok(d is not None and d < 3, f"الدردشة: وصلت خلال {d} ث")
            b.locator("#msg").press_sequentially("شكراً", delay=20)
            ok(until(lambda: "يكتب" in a.inner_text("#roomSub")) is not None, "يكتب الآن في الغرفة"); b.tap("#send")
            until(lambda: a.locator(".chat-msg").count() == 2)
            a.locator(".chat-msg .chat-bubble").nth(1).click(button="right"); a.locator(".mx-bar-b").first.click()
            ok(until(lambda: b.locator(".chat-msg.is-mine .mx-rx-b").count() == 1) is not None, "تفاعل الغرفة")
            a.locator(".chat-msg .chat-bubble").first.click(button="right"); a.click(".chat-ctx-row[data-ico=pin]")
            ok(until(lambda: b.is_visible("#pinBar")) is not None, "التثبيت في الغرفة"); ok(b.locator(".mx-pin-x").count() == 0, "الطالب لا يرى زر إلغاء التثبيت")
            with b.expect_file_chooser() as fc:
                b.tap("#attachBtn"); b.locator(".chat-sheet-row").first.tap()
            png = ca.new_page(); png.set_content("<body style='background:linear-gradient(#fa0,#c36);height:100vh'>"); shot = png.screenshot(); png.close()
            fc.value.set_files({"name": "x.png", "mimeType": "image/png", "buffer": shot}); b.wait_for_selector(".mx-comp"); b.tap(".mx-comp-go")
            ok(until(lambda: a.locator(".mx-photo img").evaluate("i => i.naturalWidth") > 100, 8) is not None, "صورة الغرفة"); time.sleep(1)
            ok(b.locator(".mx-photo").count() == 1, "بلا تكرار عند المرسل")
            if OUT: a.screenshot(path=OUT / "mx_chat_a.png"); b.screenshot(path=OUT / "mx_chat_b.png")
            a.locator(".chat-msg.is-photo .chat-bubble").click(button="right", position={"x": 8, "y": 8}); a.click(".chat-ctx-row[data-ico=delete]")
            ok(until(lambda: b.locator(".mx-photo").count() == 0) is not None, "حذف المشرف للصورة يصل فوراً")
        # ===== الصوت، إعادة التوجيه، البحث (الصفحتان) =====
        M, G = (".dm-msg", "#sheet") if PART == "dm" else (".chat-msg", "#sheet")
        MENU = ".dm-ctx-item" if PART == "dm" else ".chat-ctx-row"; PG = "dm.html?u=" if PART == "dm" else "chat.html"
        if PART == "dm": b.goto(B + f"dm.html?u={ida}"); b.wait_for_selector(M)
        ok(b.is_visible("#micBtn") and not b.is_visible("#send"), "الميكروفون بدل الإرسال حين يكون الحقل فارغاً")
        b.fill("#msg", "أ"); ok(b.is_visible("#send") and not b.is_visible("#micBtn"), "والإرسال عند الكتابة"); b.fill("#msg", "")
        b.tap("#micBtn"); b.wait_for_selector(".mx-rec"); time.sleep(.5); b.tap(".mx-rec-x"); time.sleep(.4)
        ok(b.locator(".mx-rec").count() == 0 and b.locator(".mx-voice").count() == 0, "إلغاء التسجيل لا يرسل شيئاً")
        b.tap("#micBtn"); b.wait_for_selector(".mx-rec"); time.sleep(2.6)
        if OUT: b.screenshot(path=OUT / f"vf_{PART}_rec.png")
        b.tap(".mx-rec-go")
        ok(until(lambda: a.locator(".mx-voice").count() == 1, 8) is not None, "التسجيل وصل للطرف"); time.sleep(1.2)
        ok(b.locator(".mx-voice").count() == 1, "بلا تكرار عند المرسل")
        a.locator(".mx-v-b").click()
        ok(until(lambda: a.locator(".mx-voice.is-play").count() == 1 and a.locator(".mx-v-l.is-top").evaluate("e => parseFloat(getComputedStyle(e).getPropertyValue('--p'))") > 5) is not None, "يعمل التشغيل ويتقدم")
        ok(until(lambda: a.locator(".mx-voice.is-on").count() == 0, 6) is not None and a.locator(".mx-voice.is-bad").count() == 0, "ينتهي ويعود إلى أوله")
        # إعادة التوجيه من القائمة
        def menu(pg, ico): pg.locator(M).last.locator(".dm-bub, .chat-bubble").click(button="right", position={"x": 6, "y": 6}); pg.click(f"{MENU}[data-ico={ico}]")
        n0 = a.locator(M).count(); menu(a, "forward"); a.wait_for_selector(".mx-sheet-row"); ok(a.locator(".mx-sheet-row").count() >= 1, "قائمة الوجهات")
        if OUT: a.screenshot(path=OUT / f"vf_{PART}_fwd_a.png")
        time.sleep(1.3)
        if PART == "dm": a.locator(".mx-sheet-row", has_text="Omar").click()
        else: a.locator(".mx-sheet-row", has_text=a.inner_text("#roomTitle")).first.click()
        ok(until(lambda: a.locator(".mx-sheet").count() == 0 and a.locator(M).count() == n0 + 1) is not None, "أُعيد التوجيه وظهر"); ok(until(lambda: b.locator(".mx-fw").count() == 1 and b.locator(".mx-voice").count() == 2) is not None, "ووصل بعلامة «مُعاد توجيهها»")
        # البحث والقفز إلى رسالة أقدم من المحمَّل
        time.sleep(1.3); a.evaluate("""async (o) => { for (let i = 0; i < 4; i++) { await fetch('api/' + o.k + '/send', { method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify({ ...o.t, body: i ? 'رسالة ' + i : 'أين ملف الكيمياء الحياتيّة؟' }) }); await new Promise(r => setTimeout(r, 1300)); } }""", {"k": "dm" if PART == "dm" else "chat", "t": {"peer": idb} if PART == "dm" else {"room": int(a.evaluate("document.querySelector('#rooms [aria-selected=true]')?.dataset.id || 3"))}})
        b.tap("#findBtn"); b.fill("#findBar input", "الكيمياء الحياتيه")
        ok(until(lambda: b.locator(".mx-find-b").count() == 1) is not None, "البحث يجد الرسالة")
        if OUT: b.screenshot(path=OUT / f"vf_{PART}_find.png")
        b.tap(".mx-find-b"); ok(until(lambda: b.locator(M + ".flash").count() == 1, 3) is not None, "وينتقل إليها")
        b.fill("#findBar input", "zzz"); ok(until(lambda: "لا نتائج" in b.inner_text(".mx-find-res")) is not None, "لا نتائج"); b.tap(".mx-find-x"); ok(not b.is_visible("#findBar"), "إغلاق البحث")
        if OUT:
            b.locator("#log").evaluate("e => e.scrollTop = e.scrollHeight"); b.locator(".mx-voice").first.scroll_into_view_if_needed(); b.screenshot(path=OUT / f"vf_{PART}_b.png")
            for w in (320, 390):
                b.set_viewport_size({"width": w, "height": 700}); time.sleep(.4); ok(b.evaluate("document.documentElement.scrollWidth <= innerWidth") and b.evaluate("(() => { const p = document.querySelector('.chat-top, .dm-head'); return p.scrollWidth <= p.clientWidth + 1 })()"), f"العرض {w}")
                b.screenshot(path=OUT / f"vf_{PART}_{w}.png")
            b.evaluate("document.documentElement.dataset.theme='dark'"); time.sleep(.3); b.screenshot(path=OUT / f"vf_{PART}_dark.png"); a.screenshot(path=OUT / f"vf_{PART}_a.png")
        ok(not errs, "بلا أخطاء جافاسكربت " + "; ".join(errs[:3]))
        br.close()
finally:
    srv.kill()
print("FAILED: " + str(len(fails)) if fails else "ALL OK"); sys.exit(1 if fails else 0)

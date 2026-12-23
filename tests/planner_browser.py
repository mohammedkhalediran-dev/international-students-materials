"""فحص مخطط الدراسة (workspace.html?view=planner): python3 -I tests/planner_browser.py [مجلد اللقطات]
الوقت مثبّت على الأربعاء 2026-12-23 الساعة 14:05 حتى تكون النتائج ثابتة."""
import datetime as D, json, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
PORT = 8976; B = f"http://localhost:{PORT}/"; bad = []
NOW = D.date(2026, 12, 23); day = lambda n: (NOW + D.timedelta(days=n)).isoformat()
def ok(c, m):
    print("OK  " if c else "FAIL", m)
    if not c: bad.append(m)
OLD = [{"id": "1", "title": "<b>قديمة</b>", "course": "medical-immunology", "date": day(-1), "time": "18:00", "duration": 45, "kind": "study", "done": False},
       {"id": "2", "title": "جلسة اليوم", "course": "", "date": day(0), "time": "16:00", "duration": 75, "kind": "revision", "done": False}]
def run():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/opt/pw-browsers/chromium")
        def page(signed, W=440, H=894, lang="ar", seed=None):
            c = b.new_context(viewport={"width": W, "height": H}, has_touch=True, service_workers="block", timezone_id="Asia/Baghdad"); c.set_default_timeout(5000)
            js = f"if(!localStorage.getItem('ms.guest')){{localStorage.setItem('ms.guest','1');localStorage.setItem('ms.sem','3');localStorage.setItem('ms.lang','\"{lang}\"');"
            for k, v in (seed or {}).items(): js += f"localStorage.setItem('{k}',{json.dumps(json.dumps(v))});"
            if signed:
                js += "localStorage.setItem('ms.authed','1');"
                c.route("**/api/exams", lambda r: r.fulfill(json={"ok": True, "items": [{"id": 1, "subject": "Head & Neck", "kind": "practical", "date": day(2), "start": "09:00", "room": "3"}]}))
                c.route("**/api/timetable?**", lambda r: r.fulfill(json={"ok": True, "items": [{"date": day(0), "start": "08:30", "end": "10:00", "subject": "Immunology", "state": "normal"}, {"date": day(0), "start": "15:00", "end": "15:30", "subject": "Physiology", "state": "cancelled"}]}))
                c.route("**/api/auth/me", lambda r: r.fulfill(json={"ok": True, "user": {"id": 1, "name": "م", "email": "a@b.c", "role": "student"}, "data": {}}))
            c.add_init_script(js + "}"); g = c.new_page(); g.clock.install(time=D.datetime(2026, 12, 23, 11, 5, tzinfo=D.timezone.utc)); g.on("pageerror", lambda e: ok(False, "خطأ في الصفحة: " + str(e)))
            g.goto(B + "workspace.html?view=planner"); g.wait_for_selector(".pl-day h2"); return g
        S = lambda g, k="ms.planner": g.evaluate("k => MS.load(k, null)", k)

        # ---- بيانات قديمة بالصيغة السابقة
        g = page(True, seed={"ms.planner": OLD, "ms.tasks": [{"id": "t", "title": "مهمة", "done": False}], "ms.focus": {"remaining": 2700, "end": None}})
        ok(g.locator(".pl-d").count() == 7 and "سبت" in g.locator(".pl-d").first.inner_text() and g.locator(".pl-d.is-now b").inner_text() == "23", "سبعة أيام من السبت، واليوم مميّز")
        ok(g.locator(".pl-week").bounding_box()["height"] < 190, "الأسبوع كله في شريط واحد على الهاتف")
        ok("جلسة اليوم" in g.locator(".pl-list").inner_text() and "17:15" in g.locator(".pl-time").first.inner_text(), "الجلسة القديمة تظهر بوقت بدايتها ونهايتها")
        ok("محاضرة جامعية واحدة" in g.locator(".pl-uni").inner_text(), "المحاضرة الجامعية الملغاة لا تُعدّ")
        ok(g.locator(".pl-ring b").inner_text() == "45:00", "مؤقت محفوظ بالصيغة القديمة")
        ok(g.locator(".pl-guest").count() == 0, "لا تنبيه «على هذا الجهاز» لصاحب الحساب")
        # ما لم يُنجز: نقل وتراجع
        g.get_by_role("button", name="انقل إلى اليوم").click(); ok([s["date"] for s in S(g)] == [day(0), day(0)], "نقل ما لم يُنجز إلى اليوم")
        ok(g.locator(".pl-list b, .pl-list bdi").first.inner_text() and "<b>قديمة</b>" in g.locator(".pl-list").inner_text(), "العنوان يُعرض نصاً")
        g.get_by_role("button", name="تراجع").click(); ok([s["date"] for s in S(g)] == [day(-1), day(0)], "التراجع يعيدها إلى يومها")
        # إضافة، والتنبيه من التداخل
        g.locator(".pl-add").click(); sh = g.locator(".pl-sheet"); ok(sh.is_visible() and sh.locator("input[type=time]").input_value() == "17:15", "الوقت المقترح بعد آخر جلسة")
        g.get_by_role("button", name="حفظ الجلسة").click(); ok("اختر مادة" in sh.locator(".pl-err").inner_text() and len(S(g)) == 2, "لا تُحفظ جلسة بلا عنوان")
        sh.locator("select").first.select_option("medical-immunology"); ok(sh.locator("input[type=text]").input_value() == "المناعة الطبية", "العنوان يُملأ من المادة")
        sh.locator("select").nth(1).select_option("1"); auto = sh.locator("input[type=text]").input_value(); ok(auto not in ("", "المناعة الطبية"), "ثم من المحاضرة")
        sh.locator("input[type=text]").fill("عنواني"); sh.locator("select").nth(1).select_option(""); ok(sh.locator("input[type=text]").input_value() == "عنواني", "ما كتبه الطالب لا يُستبدل")
        sh.locator("select").nth(1).select_option("1"); sh.locator("input[type=time]").fill("16:30"); sh.locator("input[type=time]").dispatch_event("change")
        ok("جلسة اليوم" in sh.locator(".pl-warn").inner_text(), "تنبيه عند تداخل الوقت")
        sh.locator("input[type=time]").fill("09:00"); sh.locator("input[type=time]").dispatch_event("change"); ok("Immunology" in sh.locator(".pl-warn").inner_text(), "ومع محاضرة جامعية")
        sh.locator("input[type=time]").fill("20:00"); sh.locator("input[type=time]").dispatch_event("change"); ok(not sh.locator(".pl-warn").is_visible(), "ويختفي حين لا تداخل")
        sh.locator("input[type=date]").fill(day(1)); sh.get_by_role("radio", name=re.compile("ساعة.ونصف")).check(); g.get_by_role("button", name="حفظ الجلسة").click()
        n = S(g)[-1]; ok({k: n[k] for k in ("title", "course", "date", "time", "duration", "kind", "done", "lec")} == {"title": "عنواني", "course": "medical-immunology", "date": day(1), "time": "20:00", "duration": 90, "kind": "study", "done": False, "lec": 1}, "الجلسة محفوظة بالصيغة نفسها")
        ok(g.locator(".pl-d.is-on b").inner_text() == "24" and g.locator(".pl-open").get_attribute("href").endswith("#lec-1"), "الانتقال إلى يومها، ورابط المحاضرة")
        # تعديل ثم حذف بضغطتين
        g.locator(".pl-main").first.click(); ok(sh.locator("h2").inner_text() == "تعديل الجلسة", "الضغط على الجلسة يفتح تعديلها")
        sh.get_by_role("radio", name="مراجعة").check(); g.get_by_role("button", name="حفظ الجلسة").click(); ok(S(g)[-1]["kind"] == "revision" and S(g)[-1]["id"] == n["id"] and len(S(g)) == 3, "التعديل في مكانه")
        g.locator(".pl-main").first.click(); g.locator(".pl-del").click(); ok(len(S(g)) == 3, "الحذف يطلب ضغطة ثانية"); g.locator(".pl-del").click(); ok(len(S(g)) == 2 and not sh.is_visible(), "حُذفت")
        # امتحان الجامعة في يومه
        g.locator(".pl-d").nth(6).click(); ok("Head & Neck" in g.locator(".pl-row.is-exam").inner_text() and g.locator(".pl-row.is-exam a").get_attribute("href") == "exams.html", "امتحان الجامعة يظهر في يومه")
        # الأسابيع: الأزرار والسحب
        g.locator(".pl-step.is-next").click(); ok("26" in g.locator(".pl-range").inner_text() and g.locator(".pl-today").is_visible(), "الأسبوع التالي")
        swipe = """dx => { const h = document.querySelector('.pl-week'), t = (x, k) => new TouchEvent(k, { bubbles: true, touches: k === 'touchend' ? [] : [new Touch({ identifier: 1, target: h, clientX: x, clientY: 200 })], changedTouches: [new Touch({ identifier: 1, target: h, clientX: x, clientY: 200 })] });
          h.dispatchEvent(t(200, 'touchstart')); h.dispatchEvent(t(200 + dx, 'touchend')); }"""
        g.evaluate(swipe, 90); ok(g.locator(".pl-d b").first.inner_text() == "2", "السحب إلى اليمين يفتح التالي بالعربية"); g.locator(".pl-today").click()
        ok(g.locator(".pl-d.is-on b").inner_text() == "23" and not g.locator(".pl-today").is_visible(), "زر اليوم يعود")
        # الإنجاز
        g.locator(".pl-list .pl-check").click(); ok(S(g)[1]["done"] is True and g.evaluate("document.activeElement.getAttribute('aria-checked')") == "true", "علامة الإنجاز تبقي التركيز عليها")
        ok("أُنجز 1 من 2" in g.locator(".pl-score").inner_text(), "ملخص الأسبوع"); g.locator(".pl-list .pl-check").click()
        # التركيز على جلسة ثم انتهاء الوقت
        g.locator(".pl-play").click(); ok(g.locator(".pl-live").is_visible() and "جلسة اليوم" in g.locator(".pl-live").inner_text(), "وقت الجلسة يعمل فوق الجدول"); g.clock.run_for(61000)
        lv = g.locator(".pl-live b").inner_text(); ok("73:50" <= lv <= "74:00", "العدّ يمشي " + lv); g.locator(".pl-live button").click(); fz = g.locator(".pl-live b").text_content(); g.clock.run_for(5000); ok(g.locator(".pl-ring b").inner_text() == fz and not g.locator(".pl-live").is_visible(), "الإيقاف المؤقت")
        g.locator(".pl-go .btn-primary").click(); g.reload(); g.wait_for_selector(".pl-day h2"); ok(g.locator(".pl-live").is_visible(), "يستمر بعد إعادة التحميل"); g.clock.fast_forward("01:20:00"); g.clock.run_for(1500)
        ok(S(g)[1]["done"] is True and S(g, "ms.focus")["end"] is None, "عند انتهاء الوقت تُعلَّم الجلسة منجزة")
        # المهام
        g.locator(".pl-new input").fill("مهمة جديدة"); g.locator(".pl-new input").press("Enter"); ok([t["title"] for t in S(g, "ms.tasks")] == ["مهمة", "مهمة جديدة"], "إضافة مهمة")
        g.locator(".pl-tasks .pl-check").first.click(); ok(g.locator(".pl-tasks > ul li").count() == 1 and "(1)" in g.locator(".pl-tasks summary").inner_text(), "المنجزة تنتقل إلى قسمها المطوي")
        g.locator(".pl-tasks .pl-x").first.click(); ok(len(S(g, "ms.tasks")) == 1, "حذف مهمة")

        # ---- زائر بلا بيانات: اقتراح من محاضراته
        g = page(False); ok("على هذا الجهاز فقط" in g.locator(".pl-guest").inner_text(), "الزائر يعرف أن المخطط على جهازه")
        k = g.locator(".pl-sug").count(); ok(1 <= k <= 3, "اقتراح محاضرات غير مقروءة"); title = g.locator(".pl-sug strong").first.inner_text(); g.locator(".pl-sug").first.click(); g.get_by_role("button", name="حفظ الجلسة").click()
        ok(S(g)[0]["title"] == title[:120] and S(g)[0]["lec"] >= 1 and S(g)[0]["time"] == "15:00", "الاقتراح يصير جلسة بضغطتين")

        # ---- المقاسات واللغات: لا تمرير أفقي، وأزرار بحجم اللمس، ولا نص عربي في الإنجليزية
        for W, H, lang in ((320, 640, "ar"), (360, 740, "en"), (440, 894, "fa"), (820, 1180, "ar"), (1280, 800, "en")):
            g = page(True, W, H, lang, {"ms.planner": [dict(OLD[1], title="Renal", course="medical-immunology", lec=1)], "ms.tasks": [{"id": "t", "title": "Task", "done": False}]}); g.clock.run_for(1200)
            ok(g.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"{W} {lang}: لا تمرير أفقي")
            small = g.evaluate("[...document.querySelectorAll('.pl button, .pl a:not(.pl-open), .pl .field')].filter(e => e.offsetParent && (e.offsetHeight < 44 || e.offsetWidth < (e.matches('.pl-d') ? 36 : 38))).map(e => e.className + e.offsetWidth + 'x' + e.offsetHeight)"); ok(not small, f"{W} {lang}: حجم اللمس {small or ''}")
            if lang == "en": ok(not g.evaluate("/[\\u0600-\\u06FF]/.test(document.querySelector('.pl').innerText)"), f"{W} en: لا عربية")
            g.locator(".pl-add").click(); time.sleep(.5); sv = g.locator(".pl-act .btn-primary").bounding_box(); ok(sv["y"] + sv["height"] <= H, f"{W} {lang}: زر الحفظ ظاهر بلا تمرير")
            if len(sys.argv) > 1: g.screenshot(path=f"{sys.argv[1]}/planner_{W}_{lang}.png")
        b.close()
srv = subprocess.Popen(["node", "--no-warnings", "tests/dev_server.mjs", str(PORT)], stdout=subprocess.DEVNULL)
try: time.sleep(1.5); run()
finally: srv.terminate()
print("ALL OK" if not bad else f"{len(bad)} FAILED"); sys.exit(bool(bad))

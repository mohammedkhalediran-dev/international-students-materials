# python3 -I tests/bank_browser.py [مجلد اللقطات] — بنك الأسئلة: القائمة، الاختبار، الاستئناف، المراجعة (ببيانات tests/fixtures/bank)
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(__file__))); import guest_mode  # noqa: E402
import subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent; FX = ROOT / "tests/fixtures/bank"
PORT = 8957; B = f"http://localhost:{PORT}/"; OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else None
srv = subprocess.Popen(["node", "--no-warnings", str(ROOT / "tests/dev_server.mjs"), str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL)
fails = []; errs = []
def ok(c, m):
    print(("PASS " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)
try:
    time.sleep(1.5)
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path="/opt/pw-browsers/chromium")
        def page(lang="ar", theme="light", data=True, w=440, h=956, extra=""):
            c = br.new_context(viewport={"width": w, "height": h}, has_touch=True, service_workers="block"); c.set_default_timeout(6000)
            c.add_init_script(f"try{{localStorage.setItem('ms.sem','3');localStorage.setItem('ms.lang',JSON.stringify('{lang}'));localStorage.setItem('ms.theme',JSON.stringify('{theme}'))}}catch(e){{}}" + extra)
            if data:
                c.route("**/data/bank/*.js*", lambda r: r.fulfill(path=FX / r.request.url.split("?")[0].split("/")[-1], content_type="application/javascript"))
                c.route("**/files/sample.pdf", lambda r: r.fulfill(path=FX / "files/sample.pdf", content_type="application/pdf"))
            else:
                c.route("**/data/bank/index.js*", lambda r: r.fulfill(body="window.BANK_INDEX = [];", content_type="application/javascript"))
            g = c.new_page(); g.on("pageerror", lambda e: errs.append(f"{lang}{w}: {e}")); return g
        flat = lambda g: g.evaluate("document.documentElement.scrollWidth <= innerWidth")
        def shot(g, n):
            if OUT: time.sleep(.5); g.screenshot(path=OUT / (n + ".png"))
        URL = B + "workspace.html?view=questions"
        v = page(data=False); v.goto(URL); v.wait_for_selector(".workspace-grid")
        ok(v.locator(".bank-section").count() == 0, "بلا ملفات: التدريب القديم كما هو ولا أقسام فارغة")
        v = page(); v.goto(URL); v.wait_for_selector(".bank-file")
        ok("أسئلة السنوات السابقة" in v.inner_text("h1:visible"), "عنوان الصفحة"); ok(v.locator(".bank-file").count() == 1 and v.locator(".bank-tab").count() == 2, "تبويبان: الجامعة وعلوم پایه"); ok(flat(v), "بلا تمرير أفقي (القائمة)"); shot(v, "bank_list")
        v.click(".bank-tab >> nth=1"); ok("وزاري تجريبي" in v.inner_text(".bank-results") and "2025" in v.inner_text(".bank-results"), "علوم پایه حسب السنة")
        v.click(".bank-tab >> nth=0"); v.fill(".bank-search", "zzz"); ok(v.locator(".bank-file").count() == 0 and v.locator(".bank-none").count() == 1, "بحث بلا نتيجة")
        v.fill(".bank-search", "تجريبى"); ok(v.locator(".bank-file").count() == 1, "البحث يتسامح مع الإملاء")
        v.goto(URL + "&set=lectures"); v.wait_for_selector(".workspace-grid"); ok(True, "أسئلة المحاضرات تعمل")
        v.goto(URL + "&set=nope"); v.wait_for_selector(".bank-file"); ok(True, "ملف غير معروف: ترجع القائمة")
        v.goto(URL + "&set=sample-course"); v.wait_for_selector(".bank-start")
        ok(v.get_attribute(".bank-original", "href") == "files/sample.pdf", "رابط الملف الأصلي"); shot(v, "bank_set")
        v.click(".bank-start"); v.wait_for_selector(".exam-opt")
        txt = lambda: v.inner_text(".exam-sheet")
        ok("Sample question 1?" in txt() and v.locator(".exam-ar, .exam-why").count() == 0, "أثناء الحل: إنجليزي فقط بلا ترجمة ولا شرح")
        ok(v.locator(".exam-confirm").is_disabled(), "لا تأكيد بلا اختيار")
        v.click(".exam-strike >> nth=3"); ok(v.locator(".exam-row.is-struck").count() == 1, "شطب خيار")
        v.click(".exam-opt >> nth=0"); ok(v.locator(".is-correct, .is-wrong, .exam-why").count() == 0 and v.locator(".exam-row.is-picked").count() == 1, "الاختيار لا يكشف شيئاً")
        v.click(".bank-flag"); ok(v.locator(".bank-num.is-flag").count() == 1, "تعليم السؤال"); ok(flat(v), "بلا تمرير أفقي (الامتحان)"); shot(v, "bank_exam")
        v.click(".exam-confirm")
        ok(v.locator(".exam-row.is-correct").count() == 1 and "سؤال تجريبي 1" in txt() and "شرح السؤال 1" in txt(), "بعد التأكيد: الصحيح والترجمة والشرح"); shot(v, "bank_answer")
        v.click(".exam-opt >> nth=1", force=True); ok(v.locator(".exam-row.is-wrong").count() == 0, "الجواب المؤكَّد لا يتغير")
        v.click(".exam-next"); ok("Sample question 2?" in txt() and v.locator(".exam-why").count() == 0, "التالي")
        v.click(".exam-toggle"); v.click(".bank-num >> nth=2"); ok("Sample question 3?" in txt(), "القفز من القائمة")
        v.reload(); v.wait_for_selector(".bank-start"); v.click(".bank-resume"); v.wait_for_selector(".exam-opt")
        ok("Sample question 3?" in txt() and v.locator(".bank-num.is-right").count() == 1, "الاستئناف")
        v.keyboard.press("a"); v.locator(".exam-stem").focus(); v.keyboard.press("Enter"); ok(v.locator(".exam-why").count() == 1, "لوحة المفاتيح")
        v.click(".exam-exit"); ok(v.locator(".exam").count() == 0, "الخروج يغلق الشاشة"); v.goto(URL); v.wait_for_selector(".bank-continue"); ok("ملف تجريبي" in v.inner_text(".bank-continue"), "بطاقة أكمل من حيث توقفت"); v.goto(URL + "&set=sample-course"); v.wait_for_selector(".bank-resume"); v.click(".bank-resume"); v.wait_for_selector(".exam-why")
        v.click(".exam-toggle")
        msg = []
        v.once("dialog", lambda d: (msg.append(d.message), d.dismiss())); v.click(".bank-submit"); ok(len(msg) == 1 and v.locator(".exam").count() == 1, "متروك: يسأل قبل الإنهاء")
        v.once("dialog", lambda d: d.accept()); v.click(".bank-submit"); v.wait_for_selector(".score-number")
        ok(v.locator(".exam").count() == 0, "شاشة الامتحان أُغلقت")
        ok(v.inner_text(".score-number").replace(" ", "") == "1/3", "النتيجة"); ok(v.locator(".bank-review").count() == 3, "مراجعة كل الأسئلة")
        ok("شرح السؤال 2" in v.inner_text(".bank-review >> nth=1"), "الشرح"); ok("غير مراجَع" in v.inner_text(".bank-review >> nth=2") and "غير مراجَع" not in v.inner_text(".bank-review >> nth=0"), "وسم الجواب غير المراجَع")
        ok(flat(v), "بلا تمرير أفقي (المراجعة)"); shot(v, "bank_result")
        v.click(".bank-retry"); v.wait_for_selector(".exam-opt"); v.click(".exam-toggle"); ok(v.locator(".bank-num").count() == 1 and "Sample question 3?" in v.inner_text(".exam-sheet"), "أخطائي فقط"); v.click(".bank-num >> nth=0"); v.click(".exam-exit")
        v.goto(URL); v.wait_for_selector(".bank-file"); ok("1 / 3" in v.inner_text(".bank-file >> nth=0"), "أفضل نتيجة")
        o = page(extra=";localStorage.setItem('ms.sem','1')"); o.goto(URL + "&set=sample-course"); o.wait_for_selector(".bank-tabs")
        ok(o.locator(".bank-start").count() == 0, "ملف كورس آخر لا يُفتح برابطه")
        o.click(".bank-tab >> nth=0"); ok(o.locator(".bank-file").count() == 0, "أسئلة الجامعة لكورسها فقط")
        o.click(".bank-tab >> nth=1"); ok(o.locator(".bank-file").count() == 1, "علوم پایه تظهر لكل الكورسات")
        o = page(extra=";localStorage.removeItem('ms.sem')"); o.goto(URL); o.wait_for_selector(".bank-tabs"); o.click(".bank-tab >> nth=0")
        ok(o.locator(".bank-file").count() == 0 and o.locator(".bank-choose").count() == 1, "بلا كورس: يُطلب اختياره")
        v.goto(B + "workspace.html?view=results"); v.wait_for_selector(".result-row"); ok(v.locator(".result-row a[href*='set=sample-course']").count() == 1, "النتائج تعيد إلى الملف")
        v.goto(URL + "&set=sample-ministry"); v.wait_for_selector(".bank-scope"); ok(v.locator(".bank-scope option").count() == 3, "كامل أو حسب المادة")
        v.select_option(".bank-scope", "Physiology"); v.click(".bank-start"); v.wait_for_selector(".exam-opt"); ok(v.locator(".bank-num").count() == 1, "أسئلة المادة فقط")
        ok("Sample passage text." in v.inner_text(".bank-passage") and v.locator(".exam-ar").count() == 0, "نص القراءة، والترجمة مخفية قبل الجواب")
        v.click(".exam-opt >> nth=2"); v.click(".exam-confirm")
        r = v.inner_text(".exam-sheet"); ok("نص قراءة تجريبي." in r and "سؤال تجريبي 3" in r and "ملاحظة تجريبية" in r, "بعد الجواب: الترجمة والملاحظة")
        v.click(".exam-next"); v.wait_for_selector(".bank-review"); ok(True, "آخر سؤال: عرض النتيجة")
        w = page(w=1280, h=800); w.goto(URL + "&set=sample-course"); w.wait_for_selector(".bank-start"); w.click(".bank-start"); w.wait_for_selector(".exam-nav")
        ok(w.locator(".exam-nav").is_visible() and flat(w), "اللابتوب: القائمة ظاهرة بجانب السؤال"); w.click(".exam-opt >> nth=2"); w.click(".exam-confirm"); shot(w, "bank_wide")
        v = page(extra=";Storage.prototype.setItem=function(){throw new Error('quota')}"); v.goto(URL + "&set=sample-course"); v.wait_for_selector(".bank-start"); v.click(".bank-start")
        for i in range(3): v.click(".exam-opt >> nth=0"); v.click(".exam-confirm"); v.click(".exam-next")
        v.wait_for_selector(".score-number"); ok(True, "امتلاء التخزين لا يوقف الاختبار")
        for lang, theme in (("en", "dark"), ("fa", "light")):
            v = page(lang=lang, theme=theme); v.goto(URL + "&set=sample-course"); v.wait_for_selector(".bank-start"); v.click(".bank-start"); v.click(".exam-opt >> nth=1"); v.click(".exam-confirm"); ok(flat(v), f"{lang}: بلا تمرير أفقي"); time.sleep(.5); ok(v.inner_text(".exam-stem-ar") == "سؤال تجريبي 1؟", f"{lang}: نص السؤال العربي كما هو"); shot(v, f"bank_exam_{lang}")
        br.close()
finally:
    srv.terminate()
ok(not errs, "بلا أخطاء في الصفحة " + str(errs[:3]))
print("bank browser " + ("FAILED" if fails else "OK")); sys.exit(1 if fails else 0)

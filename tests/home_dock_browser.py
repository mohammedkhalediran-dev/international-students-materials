# python3 -I tests/home_dock_browser.py [مجلد اللقطات] — الرئيسية المختصرة، الشريط السفلي، لوحة «ابحث واسأل»، وأدوات الدراسة
import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(__file__))); import guest_mode  # noqa: E402
import subprocess, sys, time, json
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
PORT = 8944; B = f"http://localhost:{PORT}/"; OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else None
srv = subprocess.Popen(["node", "--no-warnings", str(ROOT / "tests/dev_server.mjs"), str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL)
fails = []; errs = []
def ok(c, m):
    print(("PASS " if c else "FAIL ") + m, flush=True)
    if not c: fails.append(m)
def shot(p, n):
    if OUT: time.sleep(.7); p.screenshot(path=OUT / (n + ".png"))
try:
    time.sleep(1.5)
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path="/opt/pw-browsers/chromium")
        def page(w, h, lang="ar", theme="dark", touch=True):
            c = br.new_context(viewport={"width": w, "height": h}, has_touch=touch, service_workers="block"); c.set_default_timeout(6000)
            c.add_init_script(f"try{{localStorage.setItem('ms.sem','3');localStorage.setItem('ms.lang',JSON.stringify('{lang}'));localStorage.setItem('ms.theme',JSON.stringify('{theme}'))}}catch(e){{}}")
            c.route("**/api/tools/config", lambda r: r.fulfill(json={"speedAnatomy": {"url": "anatomy/", "available": True}}))
            g = c.new_page(); g.on("pageerror", lambda e: errs.append(f"{lang}{w}: {e}")); return g
        H = lambda g, s: g.locator(s).first.evaluate("e => Math.round(e.getBoundingClientRect().height)")
        flat = lambda g: g.evaluate("document.documentElement.scrollWidth <= innerWidth")
        v = page(393, 852); v.goto(B + "index.html"); v.wait_for_selector("#speedAnatomyCard:not([hidden])"); v.wait_for_selector(".mobile-dock a")
        # بيانات كافية لاختبار الصف الأفقي
        v.evaluate("""() => { const l = document.getElementById('latestList'), k = l.querySelector('.latest-item'); if (!k) return; const T = ['session 1 English. Dr(Azizi)', 'مستند ممسوح ضوئيًا 3', 'آداب پزشکی جلسه وانكليسي ١،٢. Dr(Ramezani)', 'A']; for (let i = l.children.length; i < 6; i++) { const c = k.cloneNode(true); c.querySelector('.latest-name').textContent = T[i % 4]; l.appendChild(c); } }""")
        shot(v, "hd_home"); ok(flat(v), "بلا تمرير أفقي للصفحة")
        ok(H(v, "#latest") <= 190, f"أحدث المحاضرات قصيرة ({H(v, '#latest')})"); ok(v.evaluate("(l => l.scrollWidth > l.clientWidth)(document.getElementById('latestList'))"), "تُسحب أفقياً")
        ok(H(v, '.mobile-dock') == 48 and v.evaluate("document.querySelector('.is-ask .ico').getBoundingClientRect().height") == 42 and H(v, '.footer') <= 60, f"الشريط {H(v, '.mobile-dock')} والتذييل {H(v, '.footer')}")
        ok(v.locator(".tool-tile").count() == 1 and v.is_visible("#speedAnatomyCard") and v.is_hidden("#aiLaunch"), "بقي المختبر وحده في الرئيسية")
        ok(v.locator(".mobile-dock a[aria-current]").count() == 1, "الرئيسية مميّزة")
        v.evaluate("scrollTo(0, 9e9)"); shot(v, "hd_home2")
        ok(v.evaluate("document.querySelector('.footer').getBoundingClientRect().bottom <= document.querySelector('.mobile-dock').getBoundingClientRect().top + 1"), "التذييل لا يختفي خلف الشريط")
        # ابحث واسأل
        v.locator(".mobile-dock .is-ask").tap(); v.wait_for_selector(".q-ask-panel[open]"); ok(v.evaluate("document.activeElement.className") == "q-in", "الحقل جاهز للكتابة"); shot(v, "hd_ask0")
        v.fill(".q-in", "مناع"); ok(v.locator(".q-row[href*='medical-immunology']").count() >= 1, "المادة تظهر أثناء الكتابة"); shot(v, "hd_ask1")
        v.keyboard.press("Enter"); ok(v.is_visible(".q-ask-panel"), "اسم مادة: النتائج تبقى"); v.tap(".q-x"); ok(v.is_hidden(".q-ask-panel"), "تُغلق")
        sent = []; v.context.route("**/api/assistant*", lambda r: (sent.append(r.request.post_data or ""), r.fulfill(status=200, json={"ok": True, "answer": "جواب", "items": []}))[1])
        v.locator(".mobile-dock .is-ask").tap(); v.fill(".q-in", "ما الفرق بين IgG و IgM؟"); v.keyboard.press("Enter"); v.wait_for_url("**/assistant.html*"); time.sleep(1.5)
        ok(sum("IgG" in x for x in sent) == 1 or "IgG" in v.inner_text("#aiRoot"), "السؤال وصل إلى المساعد"); shot(v, "hd_asked")
        n = len(sent); v.reload(); time.sleep(1.2); ok(not any("IgG" in x for x in sent[n:]), "لا يُعاد إرساله")
        # الأدوات
        v.goto(B + "dafter.html"); v.locator(".mobile-dock a[href*='view=tools']").tap(); v.wait_for_selector(".q-sheet[open]"); ok(v.locator(".q-sheet .qt").count() == 6, "ست أدوات"); ok(v.evaluate("document.activeElement.tagName") == "H2", "لا إطار على زر الإغلاق عند الفتح"); shot(v, "hd_tools")
        # السحب إلى الأسفل يغلق اللوحة، والسحب القصير يعيدها
        drag = "(n) => { const d = document.querySelector('.q-sheet'), T = (y) => [new Touch({identifier: 1, target: d, clientX: 200, clientY: y})], f = (k, y) => d.dispatchEvent(new TouchEvent(k, {touches: k === 'touchend' ? [] : T(y), changedTouches: T(y), cancelable: true, bubbles: true})); f('touchstart', 500); f('touchmove', 500 + n); return new Promise(r => setTimeout(() => { f('touchend', 500 + n); r(); }, 300)); }"
        v.evaluate(drag, 40); time.sleep(.4); ok(v.locator(".q-sheet[open]").count() == 1, "سحب قصير: تبقى"); v.evaluate(drag, 160); time.sleep(.4); ok(v.locator(".q-sheet[open]").count() == 0, "سحب إلى الأسفل: تُغلق")
        # البطاقات ترسم بيانات الطالب
        v.evaluate("""() => { const d = new Date(), i = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); MS.save('ms.planner', [{id: 'a', title: '<b>المناعة</b>', date: i, time: '18:30', done: false}]); MS.save('ms.quizHistory', [{correct: 8, total: 10}]); }""")
        v.locator(".mobile-dock a[href*='view=tools']").tap(); w = v.inner_text(".q-sheet"); ok("<b>المناعة</b> · 18:30" in w and "80%" in w and v.locator(".qt-week .is-now.has").count() == 1, "المخطط والنتيجة من بيانات الطالب، والنص نص")
        v.locator(".q-sheet a[href*='view=planner']").tap(); v.wait_for_url("**view=planner"); ok("أدوات" in v.inner_text(".mobile-dock a[aria-current]"), "الأدوات مميّزة في صفحاتها")
        v.goto(B + "index.html#tools"); v.wait_for_url("**view=tools"); ok(v.locator("main .qt").count() == 6 and "أدوات الدراسة" in v.inner_text("#viewTitle"), "صفحة الأدوات والرابط القديم")
        for u in ("chat.html", "semester.html?id=3", "exams.html", "timetable.html"):
            v.goto(B + u); time.sleep(.4); ok(flat(v) and v.locator(".mobile-dock").count() == 1 and v.locator("#menuBtn .ico").count() == 1, u + ": الشريط والقائمة موجودان وبلا تمرير أفقي")
        # هاتف كبير بحساب مسجّل وجدول فارغ (مقاس هاتف محمد 440×894 بلا شريط الحالة): كل الرئيسية تقريباً في شاشة واحدة
        g = page(440, 894); q = g.context.request; hd = {"content-type": "application/json", "origin": B[:-1]}
        tok = q.get(B + "__test/token?email=m@x.com&sub=m&name=Mona").text(); assert q.post(B + "api/auth/google", data=json.dumps({"credential": tok}), headers=hd).ok
        q.put(B + "api/sync", data=json.dumps({"items": {"ms.sem": {"v": 3, "t": int(time.time() * 1000)}}}), headers=hd)
        g.goto(B + "index.html"); g.wait_for_selector("#ttHome.is-empty:not([hidden])"); g.wait_for_selector("#speedAnatomyCard:not([hidden])"); time.sleep(.6); shot(g, "hd_440")
        ok(H(g, "#ttHome .tt-panel") <= 66 and flat(g), f"الجدول الفارغ سطر واحد ({H(g, '#ttHome .tt-panel')})")
        ok(g.evaluate("document.getElementById('speedAnatomyCard').getBoundingClientRect().bottom <= document.querySelector('.mobile-dock').getBoundingClientRect().top + 8"), "المختبر ظاهر في الشاشة الأولى")
        ok(g.get_by_role("button", name="إخفاء الجدول").count() == 1 and g.get_by_role("link", name="عرض الأسبوع كامل").count() == 1, "الزران بأسمائهما لقارئ الشاشة")
        # القائمة الجانبية بلا تكرار: لا شيء مما في الشريط السفلي أو أدوات الدراسة، وكلها ظاهرة بلا تمرير
        g.tap("#menuBtn"); time.sleep(1.2); shot(g, "hd_menu")
        ids = g.evaluate("[...document.querySelectorAll('#sidebar .nav-link')].filter(a => a.offsetParent).map(a => a.dataset.nav)")
        ok(ids == ["courses", "dm", "professors", "settings", "help", "report"], f"القائمة على الهاتف {ids}")
        ok(g.evaluate("(s => s.scrollHeight <= s.clientHeight + 1)(document.querySelector('.sb-scroll'))") and g.is_visible(".sb-auth-action.is-out"), "القائمة كلها في شاشة واحدة ومعها الخروج")
        ok(g.evaluate("!document.querySelector('#sidebar').textContent.match(/المخطط|بنك الأسئلة|المفضلة|نتائج|درجاتي/)"), "بلا تكرار أدوات الدراسة"); g.tap("#sbClose"); time.sleep(.7)
        g.tap("#ttHide"); ok(g.is_visible(".tt-restore"), "الإخفاء والاسترجاع")
        for lang, w, th in (("en", 360, "light"), ("fa", 393, "light")):
            g = page(w, 780, lang, th); g.goto(B + "index.html"); g.wait_for_selector(".mobile-dock a"); time.sleep(.5); shot(g, "hd_" + lang)
            ok(flat(g) and g.evaluate("[...document.querySelectorAll('.mobile-dock a')].every(a => a.scrollWidth <= a.clientWidth + 1)"), lang + ": الأسماء داخل أزرارها")
            g.locator(".mobile-dock .is-ask").tap(); t = g.inner_text(".q-ask-panel"); g.tap(".q-x"); g.locator(".mobile-dock a[href*='view=tools']").tap(); t += g.inner_text(".q-sheet")
            ok(lang == "fa" or not any("\u0600" <= ch <= "\u06ff" for ch in t), lang + ": مترجمة"); shot(g, "hd_tools_" + lang)
        for w, h in ((820, 1180), (1280, 800)):
            d = page(w, h, theme="light"); d.goto(B + "index.html"); d.wait_for_selector("#speedAnatomyCard:not([hidden])"); shot(d, f"hd_{w}")
            ok(flat(d) and d.is_visible("#aiLaunch") and d.is_visible("#speedAnatomyCard"), f"{w}: المساعد والمختبر ظاهران"); d.locator("#lab").scroll_into_view_if_needed(); shot(d, f"hd_{w}b")
        errs = [e for e in errs if "gis" not in e and "Transition was" not in e]; ok(not errs, "بلا أخطاء في الصفحة " + " | ".join(errs)); br.close()
finally: srv.terminate()
print("ALL OK" if not fails else f"{len(fails)} FAILED"); sys.exit(bool(fails))

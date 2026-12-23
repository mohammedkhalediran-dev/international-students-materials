/* js/quick.js — زرا الشريط السفلي على الهاتف (بطلب محمد 2026-12-23):
   «ابحث واسأل»: لوحة واحدة بحقل واحد؛ النتائج تظهر أثناء الكتابة، والسؤال نفسه يُرسل إلى المساعد الذكي (assistant.html).
   «أدوات الدراسة»: لوحة سفلية فيها الأدوات التي كانت في الرئيسية. القائمة TOOLS نفسها ترسم workspace.html?view=tools. */
(function () {
  "use strict";
  if (!window.MS) return;
  var MS = window.MS, el = MS.el;
  function t(s) { return window.I18N && I18N.t ? I18N.t(s) : s; }
  function name(c) { return MS.lang === "en" ? c.name : MS.lang === "fa" ? (c.nameFa || c.name) : c.nameAr; }

  var TOOLS = [
    ["calendar", "مخطط الدراسة", "نظّم دراستك خطوة بخطوة", "workspace.html?view=planner"],
    ["help", "بنك الأسئلة", "تدرّب على أسئلة محاضراتك", "workspace.html?view=questions"],
    ["star", "المفضلة", "موادك المحفوظة", "workspace.html?view=favorites"],
    ["bell", "التقويم والامتحانات", "مواعيد امتحاناتك القادمة", "exams.html"],
    ["chart", "نتائج التدريب", "نتائجك في بنك الأسئلة", "workspace.html?view=results"],
    ["cap", "درجاتي الجامعية", "درجاتك ومعدلك في كل كورس", "grades.html"]
  ];
  function toolGrid(withText) {
    var g = el("div", withText ? "tool-tiles" : "q-tools");
    TOOLS.forEach(function (x) {
      var a = el("a", withText ? "tool-tile card" : "q-tool"), i = el("span", "tile"), w = el("div");
      a.href = x[3]; i.appendChild(MS.icon(x[0], 22)); a.appendChild(i);
      w.appendChild(el(withText ? "h3" : "strong", "", t(x[1]))); if (withText) w.appendChild(el("p", "", t(x[2])));
      a.appendChild(w); g.appendChild(a);
    });
    return g;
  }

  /* نافذة <dialog>: تحبس التركيز وتُغلق بـEsc وبالضغط خارجها */
  function panel(cls, label) {
    var d = el("dialog", "q-panel " + cls), box = el("div", "q-box"), x = el("button", "q-x"); d.setAttribute("aria-label", t(label));
    x.type = "button"; x.setAttribute("aria-label", t("إغلاق")); x.appendChild(MS.icon("close", 20));
    x.addEventListener("click", function () { d.close(); });
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    d.addEventListener("close", function () { document.documentElement.classList.remove("q-open"); });
    d.appendChild(box); document.body.appendChild(d);
    return { d: d, box: box, x: x, show: function () { document.documentElement.classList.add("q-open"); if (!d.open) d.showModal(); } };
  }

  /* ---------- أدوات الدراسة ---------- */
  var tp = null;
  function openTools() {
    if (!tp) {
      tp = panel("q-sheet", "أدوات الدراسة");
      var h = el("div", "q-head"); h.appendChild(el("h2", "", t("أدوات الدراسة"))); h.appendChild(tp.x);
      tp.box.appendChild(h); tp.box.appendChild(toolGrid(false));
    }
    tp.show();
  }

  /* ---------- ابحث واسأل ---------- */
  var ap = null, input, out, KEY_ASK = "ms.askNow";
  function ask(q) { // السؤال ينتقل مرة واحدة إلى صفحة المساعد (لا في الرابط حتى لا يُرسل سؤال من رابط خارجي)
    try { if (q) sessionStorage.setItem(KEY_ASK, q); } catch (e) { /* تُفتح الصفحة بلا السؤال */ }
    location.href = "assistant.html";
  }
  function isQuestion(q) { return /[؟?]/.test(q) || q.split(/\s+/).length > 3; }
  function find(q) {
    var n = MS.norm(q), r = { subjects: [], lectures: [] };
    if (n.length < 2 || typeof COURSES === "undefined") return r;
    COURSES.forEach(function (c) {
      if (MS.norm([c.name, c.nameAr, c.nameFa, c.code].concat((c.professors || []).map(function (p) { return p.name; })).join(" ")).indexOf(n) >= 0) r.subjects.push(c);
      c.lectures.forEach(function (l) { if (MS.norm([l.title, l.pron].join(" ")).indexOf(n) >= 0) r.lectures.push({ c: c, l: l }); });
    });
    return r;
  }
  function row(ico, title, sub, href) {
    var a = el(href ? "a" : "button", "q-row"), i = el("span", "q-ico"), w = el("span", "q-row-t"), s = el("strong", "", title);
    if (href) a.href = href; else a.type = "button";
    s.dir = "auto"; i.appendChild(MS.icon(ico, 20)); w.appendChild(s); if (sub) w.appendChild(el("small", "", sub));
    a.appendChild(i); a.appendChild(w); return a;
  }
  function draw() {
    var q = input.value.trim(), r = find(q), a; out.textContent = "";
    if (!q) {
      [["calendar", "ماذا أراجع اليوم؟"], ["bell", "متى امتحاني القادم؟"], ["list", "ابنِ لي خطة مذاكرة"]].forEach(function (x) {
        a = row(x[0], t(x[1])); a.addEventListener("click", function () { ask(t(x[1])); }); out.appendChild(a);
      });
      a = row("spark", t("افتح المساعد الذكي"), t("محادثاتك وأدواته كلها"), "assistant.html"); out.appendChild(a);
      return;
    }
    a = row("spark", t("اسأل المساعد الذكي"), q); a.classList.add("q-ask"); a.addEventListener("click", function () { ask(q); }); out.appendChild(a);
    if (r.subjects.length) { out.appendChild(el("h3", "q-cap", t("المواد الدراسية"))); r.subjects.slice(0, 4).forEach(function (c) { out.appendChild(row("book", name(c), MS.lang === "en" ? "" : c.name, "course.html?id=" + encodeURIComponent(c.id))); }); }
    if (r.lectures.length) { out.appendChild(el("h3", "q-cap", t("المحاضرات"))); r.lectures.slice(0, 6).forEach(function (x) { out.appendChild(row("file", x.l.title, name(x.c), "course.html?id=" + encodeURIComponent(x.c.id) + "#lec-" + x.l.number)); }); }
    if (r.subjects.length > 4 || r.lectures.length > 6) out.appendChild(row("search", t("كل نتائج البحث"), "", "workspace.html?view=search&q=" + encodeURIComponent(q)));
    else if (!r.subjects.length && !r.lectures.length) out.appendChild(el("p", "q-none", t("لا مادة ولا محاضرة بهذا الاسم. اضغط على سؤالك ليجيبك المساعد.")));
  }
  function openAsk() {
    if (!ap) {
      ap = panel("q-ask-panel", "ابحث أو اسأل");
      var f = el("form", "q-form"), ic = el("span", "q-form-i"); ic.appendChild(MS.icon("search", 20));
      input = el("input", "q-in"); input.type = "search"; input.autocomplete = "off"; input.maxLength = 500; input.dir = "auto"; input.enterKeyHint = "go";
      input.placeholder = t("ابحث في موادك أو اسأل المساعد"); input.setAttribute("aria-label", input.placeholder);
      out = el("div", "q-out");
      f.appendChild(ic); f.appendChild(input); f.appendChild(ap.x); ap.box.appendChild(f); ap.box.appendChild(out);
      input.addEventListener("input", draw);
      f.addEventListener("submit", function (e) {
        e.preventDefault(); var q = input.value.trim(); if (!q) return;
        var r = find(q); if (!isQuestion(q) && (r.subjects.length || r.lectures.length)) input.blur(); else ask(q); // اسم مادة: النتائج ظاهرة. سؤال: إلى المساعد
      });
      // لوحة المفاتيح لا تغطي النتائج: الارتفاع = الجزء الظاهر من الشاشة
      var vv = window.visualViewport, fit = function () { if (ap.d.open && vv.scale < 1.02) { ap.d.style.setProperty("--q-h", Math.round(vv.height) + "px"); ap.d.style.setProperty("--q-top", Math.max(0, Math.round(vv.offsetTop)) + "px"); } };
      if (vv) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); ap.fit = fit; }
    }
    ap.show(); if (ap.fit) ap.fit(); draw(); input.focus({ preventScroll: true }); input.select();
  }

  MS.quick = { ask: openAsk, tools: openTools };
  (window.MEDIXA_VIEWS = window.MEDIXA_VIEWS || {}).tools = function (ctx) { ctx.root.appendChild(toolGrid(true)); };
})();

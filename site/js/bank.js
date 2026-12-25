/* بنك الأسئلة داخل workspace.html?view=questions: ملفات المواد والوزاري (site/data/bank) واختبار كل ملف.
   بلا ملفات يبقى تدريب المحاضرات (js/questions.js) كما كان. */
(function () {
  "use strict";
  var practice = window.MEDIXA_VIEWS.questions, Core = window.BankCore;
  var LIMIT = 100; // عدد النتائج المحفوظة (كما في تدريب المحاضرات)

  window.MEDIXA_VIEWS.questions = function (w) {
    var root = w.root, el = w.el, t = w.t, button = w.button;
    // أسئلة علوم پایه للجميع. أسئلة الجامعة لطلاب كورسها فقط (MS.course لا يرى إلا مواد الكورس المختار، ومن لم يختر لا يرى منها شيئاً)
    var index = window.BANK_INDEX || [], mine = MS.myCourseOnly;
    var sets = index.filter(function (s) { return s.section === "ministry" || (mine && MS.course(s.courseId)); });
    var wanted = new URLSearchParams(location.search).get("set");
    if (!index.length || wanted === "lectures") return practice(w);
    var set = sets.filter(function (s) { return s.id === wanted; })[0];
    if (set) open(set); else list();

    function title(s) { return s.title[MS.lang] || s.title.ar; }
    function history() { var h = MS.load("ms.quizHistory", []); return Array.isArray(h) ? h : []; }
    function url(id) { return "workspace.html?view=questions&set=" + encodeURIComponent(id); }
    function count(n) { return n + " " + t("سؤالاً", "questions", "سؤال"); }
    // نص من الملف: لا يمسّه مترجم الواجهة (i18n)
    function dir(node, d) { node.setAttribute("dir", d); node.setAttribute("data-i18n-skip", ""); return node; }
    function bi(tag, cls, o) { // إنجليزي وتحته العربي
      var box = el(tag, cls);
      box.appendChild(dir(el("span", "bank-en", o.en), "ltr"));
      box.appendChild(dir(el("span", "bank-ar", o.ar), "rtl"));
      return box;
    }

    // نص القراءة (قسم الإنجليزي): يظهر فوق كل سؤال منه
    function passage(q) {
      var box = el("div", "bank-passage");
      box.appendChild(dir(el("p", "bank-en", q.passage.en), "ltr"));
      box.appendChild(dir(el("p", "bank-ar", q.passage.ar), "rtl"));
      return box;
    }

    function best(id) { return Core.best(history(), id); }
    function answeredIn(id) { var p = MS.load(progressKey({ id: id }), null); return p && p.answers ? Object.keys(p.answers).length : 0; }
    function num(n) { return dir(el("b", "", String(n)), "ltr"); }
    function stat(n, label) { var box = el("div", "bank-stat"); box.appendChild(num(n)); box.appendChild(el("span", "", label)); return box; }
    // رأس الصفحة بهوية Medixa (يحلّ محل رأس أدوات الدراسة العام)
    function hero(eyebrow, heading, lead, stats) {
      document.body.classList.add("bank-page");
      var box = el("header", "bank-hero-top");
      box.appendChild(el("p", "bank-eyebrow", eyebrow));
      box.appendChild(el("h1", "", heading));
      if (lead) box.appendChild(el("p", "bank-lead", lead));
      var row = el("div", "bank-stats");
      stats.forEach(function (x) { row.appendChild(stat(x[0], x[1])); });
      box.appendChild(row);
      return box;
    }
    function bar(p) { var b = el("div", "bar"), f = el("i"); f.style.setProperty("--p", p + "%"); b.appendChild(f); return b; }

    function fileCard(s, hue) {
      var a = el("a", "bank-file"); a.href = url(s.id);
      var tile = el("span", "bank-tile bank-hue-" + hue);
      tile.appendChild(num(s.year || s.count));
      tile.appendChild(el("small", "", s.year ? t("دورة", "Year", "دوره") : t("سؤال", "questions", "سؤال")));
      var info = el("span", "bank-file-info"), b = best(s.id), done = answeredIn(s.id);
      info.appendChild(el("strong", "", title(s)));
      var meta = el("span", "bank-meta");
      meta.appendChild(el("span", "", count(s.count)));
      var state = done ? [t("قيد الحل", "In progress", "در حال حل"), "is-doing"] : b ? [t("أنجزت", "Completed", "تمام شده"), "is-done"] : [t("لم تبدأ", "Not started", "شروع نشده"), ""];
      meta.appendChild(el("span", "bank-state " + state[1], state[0]));
      if (b) meta.appendChild(dir(el("span", "bank-best", "★ " + b.correct + " / " + b.total), "ltr"));
      info.appendChild(meta);
      if (done) info.appendChild(bar(Math.round(done / s.count * 100)));
      a.appendChild(tile); a.appendChild(info); a.appendChild(MS.icon("arrow", 20));
      return a;
    }

    function list() {
      root.textContent = "";
      var page = el("div", "bank-home");
      var uni = sets.filter(function (s) { return s.section === "course"; });
      var min = sets.filter(function (s) { return s.section === "ministry"; });
      var total = sets.reduce(function (n, s) { return n + s.count; }, 0);
      page.appendChild(hero(t("بنك الأسئلة", "Question bank", "بانک سؤال"), t("أسئلة السنوات السابقة", "Past years' questions", "سؤال‌های سال‌های قبل"),
        t("أسئلة امتحانات الجامعة وعلوم پایه من السنوات السابقة، تحلّها بالإنجليزي ويظهر بعد كل جواب الترجمة والشرح.", "Past university and Oloom Payeh exam questions: solve in English, with translation and explanation after each answer.", "سؤال‌های امتحان‌های سال‌های قبل دانشگاه و علوم پایه: به انگلیسی حل کنید؛ ترجمه و توضیح پس از هر پاسخ."),
        [[sets.length, t("الملفات", "files", "فایل")], [total, t("الأسئلة", "questions", "سؤال")], [sets.filter(function (s) { return best(s.id); }).length, t("أنجزتها", "completed", "تمام‌شده")]]));

      // آخر ملف لم يكتمل
      var doing = sets.filter(function (s) { return answeredIn(s.id); }).sort(function (x, y) {
        return ((MS.load(progressKey(y), null) || {}).at || 0) - ((MS.load(progressKey(x), null) || {}).at || 0);
      })[0];
      if (doing) {
        var next = el("a", "bank-continue"); next.href = url(doing.id);
        next.appendChild(el("small", "", t("أكمل من حيث توقفت", "Continue where you stopped", "ادامه از همان‌جا")));
        next.appendChild(el("strong", "", title(doing)));
        next.appendChild(bar(Math.round(answeredIn(doing.id) / doing.count * 100)));
        next.appendChild(dir(el("span", "", answeredIn(doing.id) + " / " + doing.count), "ltr"));
        page.appendChild(next);
      }

      var search = el("input", "bank-search"); search.type = "search";
      search.placeholder = t("ابحث عن مادة أو ملف أو أستاذ…", "Search a course, file or teacher…", "جست‌وجوی درس، فایل یا استاد…");
      search.setAttribute("aria-label", search.placeholder);
      page.appendChild(search);

      var tabs = el("div", "bank-tabs"); tabs.setAttribute("role", "tablist");
      var chips = el("div", "bank-chips"), results = el("div", "bank-results");
      var tab = MS.load("ms.bankTab", "course") === "ministry" ? "ministry" : "course", chip = "";
      var sem = mine && (MS.ALL_SEMESTERS || []).filter(function (x) { return x.id === mine; })[0];
      var semName = sem ? t(sem.name, sem.nameEn, sem.name) : "";
      [["course", t("أسئلة الجامعة", "University exams", "سؤال‌های دانشگاه"), uni], ["ministry", t("أسئلة علوم پایه", "Oloom Payeh exams", "سؤال‌های علوم پایه"), min]].forEach(function (x) {
        var b = button("", function () { tab = x[0]; chip = ""; MS.save("ms.bankTab", tab); draw(); }, "bank-tab");
        b.setAttribute("role", "tab"); b.dataset.tab = x[0];
        var label = el("span", "bank-tab-label");
        label.appendChild(el("strong", "", x[1]));
        label.appendChild(el("small", "", x[0] === "ministry" ? t("لكل الكورسات", "For all semesters", "برای همه ترم‌ها") : semName || t("حسب كورسك", "By your semester", "بر اساس ترم شما")));
        b.appendChild(label); b.appendChild(num(x[2].length)); tabs.appendChild(b);
      });
      page.appendChild(tabs); page.appendChild(chips); page.appendChild(results);

      // مفتاح التصفية: المادة لأسئلة الجامعة، والسنة لعلوم پایه
      function key(s) { return s.section === "ministry" ? String(s.year) : s.courseId; }
      function haystack(s) {
        var c = s.courseId && MS.course(s.courseId), parts = [s.title.ar, s.title.en, s.title.fa, s.year];
        if (c) parts.push(c.name, c.nameAr, c.nameFa, c.field, (c.professors || []).map(function (p) { return p.name || p; }).join(" "));
        return parts.join(" ");
      }
      function group(heading, sub, items, hue) {
        var box = el("section", "bank-section");
        var head = el("div", "bank-group");
        head.appendChild(el("h2", "", heading)); head.appendChild(el("span", "", sub));
        box.appendChild(head);
        var cards = el("div", "bank-cards");
        items.forEach(function (s) { cards.appendChild(fileCard(s, hue)); });
        box.appendChild(cards); results.appendChild(box);
      }
      function files(n) { return n + " " + t("ملف", "files", "فایل"); }
      function draw() {
        Array.prototype.forEach.call(tabs.children, function (b) { b.setAttribute("aria-selected", String(b.dataset.tab === tab)); });
        var q = search.value, items = (tab === "course" ? uni : min);
        var keys = []; items.forEach(function (s) { var k = key(s); if (k && keys.indexOf(k) < 0) keys.push(k); });
        keys.sort().reverse();
        chips.textContent = ""; chips.hidden = keys.length < 2;
        if (keys.length > 1) [""].concat(keys).forEach(function (k) {
          var label = !k ? t("الكل", "All", "همه") : tab === "ministry" ? k : w.name(MS.course(k));
          var b = button(label, function () { chip = k; draw(); }, "bank-chip");
          b.setAttribute("aria-pressed", String(chip === k)); chips.appendChild(b);
        });
        items = items.filter(function (s) { return (!chip || key(s) === chip) && Core.match(haystack(s), q); });
        results.textContent = "";
        if (tab === "course" && !mine) {
          results.appendChild(el("p", "bank-none", t("أسئلة الجامعة تظهر حسب كورسك.", "University questions are shown for your semester.", "سؤال‌های دانشگاه بر اساس ترم شما نمایش داده می‌شوند.")));
          results.appendChild(button(t("اختر كورسك", "Choose your semester", "ترم خود را انتخاب کنید"), function () { MS.chooseCourse(); }, "btn btn-primary bank-choose"));
          return;
        }
        if (!items.length) {
          results.appendChild(el("p", "bank-none", q ? t("لا يوجد ملف بهذا البحث.", "No file matches your search.", "فایلی پیدا نشد.") : t("لا توجد ملفات في هذا القسم بعد.", "No files here yet.", "هنوز فایلی نیست.")));
          return;
        }
        if (tab === "ministry") {
          keys.forEach(function (year, n) {
            var part = items.filter(function (s) { return key(s) === year; });
            if (part.length) group(t("امتحانات ", "Exams ", "آزمون‌های ") + year, files(part.length), part, n % 4 + 1);
          });
        } else {
          var ids = []; items.forEach(function (s) { if (ids.indexOf(s.courseId) < 0) ids.push(s.courseId); });
          ids.forEach(function (id, n) {
            var part = items.filter(function (s) { return s.courseId === id; });
            group(w.name(MS.course(id)), files(part.length), part, n % 4 + 1);
          });
        }
      }
      search.addEventListener("input", draw);
      draw();

      var lectures = el("a", "bank-lectures"); lectures.href = url("lectures");
      lectures.appendChild(el("strong", "", t("تدرّب على أسئلة محاضراتك", "Practice your lecture questions", "تمرین سؤال‌های جلسه‌ها")));
      lectures.appendChild(MS.icon("arrow", 20));
      page.appendChild(lectures);
      root.appendChild(page);
    }

    function load(s, done) {
      if (window.BANK && window.BANK[s.id]) return done(window.BANK[s.id]);
      var tag = document.createElement("script");
      tag.src = "data/bank/" + s.id + ".js?v=" + (s.v || 1);
      tag.onload = function () { done((window.BANK || {})[s.id] || []); };
      tag.onerror = function () {
        tag.remove(); root.textContent = "";
        w.empty(t("تعذر تحميل الأسئلة", "Could not load the questions", "بارگیری سؤال‌ها ممکن نشد"), t("تأكد من الإنترنت ثم أعد المحاولة.", "Check your connection and try again.", "اتصال را بررسی و دوباره امتحان کنید."));
        root.appendChild(button(t("إعادة المحاولة", "Try again", "تلاش دوباره"), function () { open(s); }, "btn btn-primary"));
      };
      document.head.appendChild(tag);
    }

    function open(s) {
      root.textContent = ""; $title(title(s));
      load(s, function (all) {
        if (all.length) setPage(s, all);
      });
    }
    function $title(text) { w.$("viewTitle").textContent = text; }

    function progressKey(s) { return "ms.bankProgress." + s.id; }

    function setPage(s, all) {
      root.textContent = ""; window.scrollTo(0, 0);
      var page = el("div", "bank-home"), c = s.courseId && MS.course(s.courseId), b = best(s.id), groups = Core.subjects(all);
      var stats = [[all.length, t("سؤالاً", "questions", "سؤال")], [b ? b.correct + " / " + b.total : "—", t("أفضل نتيجة", "best score", "بهترین نتیجه")]];
      if (groups.length > 1) stats.push([groups.length, t("مادة", "subjects", "درس")]);
      page.appendChild(hero(c ? t("أسئلة الجامعة السابقة", "Past university exams", "سؤال‌های قبلی دانشگاه") + " · " + w.name(c) : t("أسئلة علوم پایه السابقة", "Past Oloom Payeh exams", "سؤال‌های قبلی علوم پایه"), title(s), "", stats));
      var card = el("section", "card workspace-card bank-card");
      var pdf = w.link(t("الملف الأصلي", "Original file", "فایل اصلی"), s.pdf, "btn btn-secondary bank-original");
      pdf.target = "_blank"; pdf.rel = "noopener";
      var scope = null;
      if (groups.length > 1) {
        scope = w.select(t("ماذا تحل؟", "What to solve", "کدام بخش؟"), [["", t("الامتحان كاملاً", "Whole exam", "کل آزمون")]].concat(groups.map(function (g) {
          return [g.subject.en, (g.subject[MS.lang] || g.subject.ar) + " (" + g.questions.length + ")"];
        })));
        scope.classList.add("bank-scope"); card.appendChild(scope);
      }
      function pick(key) { return key ? all.filter(function (q) { return q.subject && q.subject.en === key; }) : all; }
      var actions = el("div", "workspace-toolbar");
      var saved = MS.load(progressKey(s), null);
      if (saved && saved.answers && Object.keys(saved.answers).length) {
        actions.appendChild(button(t("أكمل من حيث توقفت", "Continue where you stopped", "ادامه از همان‌جا"), function () {
          var qs = pick(saved.scope);
          exam(s, all, qs.length ? qs : all, saved.scope, saved);
        }, "btn btn-primary bank-resume"));
      }
      actions.appendChild(button(t("ابدأ الاختبار", "Start the test", "شروع آزمون"), function () {
        var key = scope ? scope.value : "";
        exam(s, all, pick(key), key, null);
      }, "btn " + (actions.childElementCount ? "btn-secondary" : "btn-primary") + " bank-start"));
      actions.appendChild(pdf);
      card.appendChild(actions);
      card.appendChild(w.link(t("كل ملفات البنك", "All question files", "همه فایل‌ها"), "workspace.html?view=questions"));
      page.appendChild(card); root.appendChild(page);
    }

    var close = function () {}; // يغلق شاشة الامتحان المفتوحة
    function clock(sec) {
      var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, x = sec % 60;
      return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (x < 10 ? "0" : "") + x;
    }
    function letter(k) { return String.fromCharCode(65 + k); }
    var ICONS = { close: "M6 6l12 12M18 6L6 18", flag: "M5 21V4h13l-3 4 3 4H5", grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", back: "M15 5l-7 7 7 7", bolt: "M13 3L5 14h6l-1 7 8-11h-6z" };
    function icon(name) {
      var ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), path = document.createElementNS(ns, "path");
      svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("class", "exam-icon");
      path.setAttribute("d", ICONS[name]); svg.appendChild(path); return svg;
    }
    // حلقة تقدّم: نسبة p وفي وسطها نص
    function ring(p, text) {
      var r = el("span", "exam-ring"); r.style.setProperty("--p", p + "%");
      r.appendChild(dir(el("span", "", text), "ltr")); return r;
    }

    // شاشة امتحان كاملة: إنجليزي فقط أثناء الحل، وبعد تأكيد كل سؤال يظهر الصحيح والترجمة والشرح.
    // saved = تقدّم محفوظ للاستئناف؛ keep = false عند إعادة الأخطاء (لا يُحفظ ولا يدخل في أفضل نتيجة)
    function exam(s, all, qs, scope, saved, retry) {
      close();
      var st = Core.restore(saved, qs), i = st.index, started = Date.now() - ((saved && saved.seconds) || 0) * 1000, keep = !retry;
      var pick = {}, struck = {}, navOpen = false; // اختيار لم يُؤكَّد وخيارات مشطوبة: لا يُحفظان
      var streak = (saved && saved.streak) || 0, fresh = null; // إجابات صحيحة متتالية، والسؤال المؤكَّد للتو (للحركة)
      var screen = el("div", "exam"); screen.setAttribute("dir", "ltr");
      var top = el("header", "exam-top"), body = el("div", "exam-body"), foot = el("footer", "exam-foot");
      var side = el("aside", "exam-nav"), main = el("div", "exam-main");
      var time = dir(el("span", "exam-time"), "ltr"), primary, skip;
      body.appendChild(side); body.appendChild(main);
      screen.appendChild(top); screen.appendChild(body); screen.appendChild(foot);
      document.body.appendChild(screen); document.body.classList.add("exam-open");
      function seconds() { return Math.round((Date.now() - started) / 1000); }
      function tick() { time.textContent = clock(seconds()); }
      var timer = setInterval(tick, 1000); tick();
      close = function () {
        clearInterval(timer); document.removeEventListener("keydown", keys);
        screen.remove(); document.body.classList.remove("exam-open"); close = function () {};
      };
      function persist() {
        if (keep) MS.save(progressKey(s), { answers: st.answers, flags: st.flags, index: i, scope: scope, seconds: seconds(), streak: streak, at: Date.now() });
      }
      function go(n) { i = n; navOpen = false; persist(); draw(true); }
      function choose(k) {
        var q = qs[i];
        if (st.answers[q.id] !== undefined) return;
        pick[q.id] = k;
        if (struck[q.id]) delete struck[q.id][k];
        draw();
      }
      function confirmAnswer() {
        var q = qs[i];
        if (st.answers[q.id] !== undefined || pick[q.id] === undefined) return;
        st.answers[q.id] = pick[q.id];
        streak = pick[q.id] === q.answer ? streak + 1 : 0; fresh = q.id; persist(); draw(); fresh = null;
      }
      function advance() { if (i < qs.length - 1) go(i + 1); else submit(); }
      function keys(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var k = "abcd".indexOf(e.key.toLowerCase());
        if (k < 0) k = "1234".indexOf(e.key);
        if (k >= 0 && k < qs[i].options.length) { e.preventDefault(); choose(k); }
        else if (e.key === "Enter" && !(e.target.closest && e.target.closest("button, a"))) {
          e.preventDefault(); if (st.answers[qs[i].id] === undefined) confirmAnswer(); else advance();
        }
      }
      document.addEventListener("keydown", keys);
      function btn(label, fn, cls) { return button(label, fn, cls || "exam-btn"); }
      function iconBtn(name, label, fn, cls) {
        var b = btn("", fn, cls); b.appendChild(icon(name)); b.setAttribute("aria-label", label); return b;
      }
      function arabic(text) { return dir(el("p", "exam-ar", text), "rtl"); }

      function draw(move) {
        var q = qs[i], mine = st.answers[q.id], done = mine !== undefined, keepScroll = main.scrollTop;
        var right = 0, wrong = 0;
        qs.forEach(function (x) { var a = st.answers[x.id]; if (a !== undefined) { if (a === x.answer) right++; else wrong++; } });

        top.textContent = "";
        top.appendChild(iconBtn("close", t("خروج", "Exit", "خروج"), function () { persist(); close(); setPage(s, all); }, "exam-round exam-exit"));
        top.appendChild(ring(Math.round((right + wrong) / qs.length * 100), String(i + 1)));
        var head = el("div", "exam-head");
        var name = el("strong", "exam-title", q.subject ? q.subject.en : title(s)); name.setAttribute("dir", "auto"); name.setAttribute("data-i18n-skip", ""); head.appendChild(name);
        var sub = el("span", "exam-sub");
        sub.appendChild(dir(el("span", "exam-count", (i + 1) + " / " + qs.length), "ltr")); sub.appendChild(time);
        var score = dir(el("span", "exam-score"), "ltr");
        score.appendChild(el("b", "", "✓ " + right)); score.appendChild(el("b", "", "✕ " + wrong));
        sub.appendChild(score); head.appendChild(sub); top.appendChild(head);
        var chain = dir(el("span", "exam-streak"), "ltr");
        chain.title = t("إجابات صحيحة متتالية", "Correct answers in a row", "پاسخ‌های درست پیاپی");
        chain.setAttribute("aria-label", chain.title + ": " + streak);
        chain.appendChild(icon("bolt")); chain.appendChild(el("b", "", String(streak))); top.appendChild(chain);

        side.textContent = ""; side.classList.toggle("is-open", navOpen);
        var grid = el("div", "bank-grid");
        qs.forEach(function (x, n) {
          var a = st.answers[x.id];
          var cls = "bank-num" + (n === i ? " is-now" : "") + (a === undefined ? "" : a === x.answer ? " is-right" : " is-miss") + (st.flags[x.id] ? " is-flag" : "");
          var b = button(String(n + 1), function () { go(n); }, cls);
          if (n === i) b.setAttribute("aria-current", "true");
          grid.appendChild(b);
        });
        side.appendChild(el("p", "exam-nav-title", t("الأسئلة", "Questions", "سؤال‌ها")));
        side.appendChild(grid);
        side.appendChild(btn(t("إنهاء الامتحان", "End exam", "پایان آزمون"), submit, "exam-btn exam-end bank-submit"));

        main.textContent = "";
        var sheet = el("article", "exam-sheet" + (done ? " is-answered" : "") + (move ? " is-new" : "") + (fresh === q.id ? " is-fresh" : ""));
        var card = el("div", "exam-card"); sheet.appendChild(card);
        if (q.image) { var img = el("img", "bank-image"); img.src = q.image; img.alt = ""; card.appendChild(img); }
        if (q.passage) {
          var passageBox = el("div", "bank-passage");
          passageBox.appendChild(dir(el("p", "bank-en", q.passage.en), "ltr"));
          if (done) passageBox.appendChild(arabic(q.passage.ar));
          card.appendChild(passageBox);
        }
        var stem = dir(el("h2", "exam-stem", q.en), "ltr"); stem.tabIndex = -1; card.appendChild(stem);
        if (done) { var tr = arabic(q.ar); tr.classList.add("exam-stem-ar"); card.appendChild(tr); }
        var options = el("div", "exam-options");
        q.options.forEach(function (o, k) {
          var on = (done ? mine : pick[q.id]) === k, out = !!(struck[q.id] && struck[q.id][k]);
          var state = done ? (k === q.answer ? " is-correct" : on ? " is-wrong" : "") : (on ? " is-picked" : "") + (out ? " is-struck" : "");
          var row = el("div", "exam-row" + state);
          var b = button("", function () { choose(k); }, "exam-opt");
          b.setAttribute("aria-pressed", String(on));
          if (done) b.setAttribute("aria-disabled", "true");
          b.appendChild(el("b", "exam-letter", letter(k)));
          var text = el("span", "exam-text");
          text.appendChild(dir(el("span", "bank-en", o.en), "ltr"));
          if (done) text.appendChild(dir(el("span", "exam-ar", o.ar), "rtl"));
          b.appendChild(text);
          if (done && (k === q.answer || on)) b.appendChild(el("small", "exam-tag", k === q.answer ? (on ? "✓ " + t("جوابك صحيح", "Your answer", "پاسخ درست شما") : "✓ " + t("الصحيح", "Correct", "درست")) : "✕ " + t("جوابك", "Yours", "پاسخ شما")));
          row.appendChild(b);
          if (!done) {
            var x = button("", function () {
              struck[q.id] = struck[q.id] || {};
              if (struck[q.id][k]) delete struck[q.id][k]; else { struck[q.id][k] = true; if (pick[q.id] === k) delete pick[q.id]; }
              draw();
            }, "exam-strike");
            x.appendChild(el("s", "", "abc"));
            x.setAttribute("aria-pressed", String(out));
            x.setAttribute("aria-label", t("اشطب الخيار ", "Strike out option ", "خط زدن گزینه ") + letter(k));
            row.appendChild(x);
          }
          options.appendChild(row);
        });
        sheet.appendChild(options);
        if (done) {
          var why = el("section", "exam-why"); why.setAttribute("dir", "rtl");
          why.appendChild(el("h3", "", t("الشرح", "Explanation", "توضیح")));
          why.appendChild(dir(el("p", "", q.why), "rtl"));
          if (q.note) why.appendChild(dir(el("p", "bank-note", q.note), "rtl"));
          if (!q.verified) why.appendChild(el("p", "bank-unverified", t("الجواب غير مراجَع: لا يوجد مفتاح رسمي لهذا السؤال.", "Unverified answer: there is no official key for this question.", "پاسخ بازبینی نشده: کلید رسمی ندارد.")));
          sheet.appendChild(why);
        }
        main.appendChild(sheet);

        foot.textContent = "";
        if (done) {
          var good = mine === q.answer;
          var verdict = el("p", "exam-verdict " + (good ? "is-right" : "is-miss"), good ? "✓ " + t("إجابة صحيحة", "Correct", "پاسخ درست") : "✕ " + t("خطأ، الصحيح: ", "Incorrect. Answer: ", "نادرست. پاسخ: ") + letter(q.answer));
          verdict.setAttribute("role", "status"); foot.appendChild(verdict);
        }
        var prev = iconBtn("back", t("السابق", "Previous", "قبلی"), function () { go(i - 1); }, "exam-tool exam-prev");
        prev.disabled = i === 0; foot.appendChild(prev);
        var flag = iconBtn("flag", t("علّم السؤال للمراجعة", "Mark for review", "نشان برای مرور"), function () {
          if (st.flags[q.id]) delete st.flags[q.id]; else st.flags[q.id] = true;
          persist(); draw();
        }, "exam-tool bank-flag");
        flag.setAttribute("aria-pressed", String(!!st.flags[q.id]));
        foot.appendChild(flag);
        var toggle = iconBtn("grid", t("قائمة الأسئلة", "Question list", "فهرست سؤال‌ها"), function () { navOpen = !navOpen; draw(); }, "exam-tool exam-toggle");
        toggle.setAttribute("aria-expanded", String(navOpen));
        foot.appendChild(toggle);
        if (done) {
          primary = btn(i < qs.length - 1 ? t("السؤال التالي", "Next question", "سؤال بعدی") : t("عرض النتيجة", "Show result", "نمایش نتیجه"), advance, "exam-btn exam-primary exam-next");
        } else {
          if (i < qs.length - 1) { skip = btn(t("تخطَّ", "Skip", "رد کردن"), function () { go(i + 1); }, "exam-btn exam-skip"); foot.appendChild(skip); }
          primary = btn(t("تأكيد الإجابة", "Submit answer", "ثبت پاسخ"), confirmAnswer, "exam-btn exam-primary exam-confirm");
          primary.disabled = pick[q.id] === undefined;
        }
        foot.appendChild(primary);

        var now = grid.children[i]; side.scrollTop = Math.max(0, now.offsetTop - side.clientHeight / 2);
        if (move) { main.scrollTop = 0; stem.focus({ preventScroll: true }); } else main.scrollTop = keepScroll;
      }
      function submit() {
        var g = Core.grade(qs, st.answers);
        if (g.blank && !confirm(t("أسئلة بلا جواب: ", "Unanswered questions: ", "سؤال‌های بی‌پاسخ: ") + g.blank + "\n" + t("إنهاء الآن؟", "End now?", "الان پایان یابد؟"))) return;
        if (keep) {
          var h = history();
          // أسئلة مادة واحدة من الوزاري لا تُحسب «أفضل نتيجة» للامتحان كله
          h.push({ at: new Date().toISOString(), set: scope ? s.id + ":" + scope : s.id, title: title(s), correct: g.correct, total: g.total, seconds: seconds() });
          MS.save("ms.quizHistory", h.slice(-LIMIT));
          MS.save(progressKey(s), null);
        }
        close();
        result(s, all, qs, st.answers, g);
      }
      draw(true);
    }

    function result(s, all, qs, answers, g) {
      root.textContent = ""; window.scrollTo(0, 0);
      var card = el("section", "question-body card workspace-card bank-card");
      var hero = el("div", "bank-hero"), percent = Math.round(g.correct / g.total * 100);
      hero.appendChild(ring(percent, percent + "%"));
      hero.appendChild(el("h2", "", t("نتيجتك", "Your score", "نتیجه شما")));
      hero.appendChild(dir(el("div", "score-number", g.correct + " / " + g.total), "ltr"));
      card.appendChild(hero);
      card.appendChild(el("p", "subtle", t("خطأ: ", "Wrong: ", "نادرست: ") + g.wrong.length + " · " + t("متروك: ", "Unanswered: ", "بی‌پاسخ: ") + g.blank));
      var actions = el("div", "workspace-toolbar");
      if (g.wrong.length) actions.appendChild(button(t("أعد أخطائي فقط", "Retry my mistakes", "فقط اشتباه‌ها"), function () {
        exam(s, all, qs.filter(function (q) { return g.wrong.indexOf(q.id) >= 0; }), "", null, true);
      }, "btn btn-primary bank-retry"));
      actions.appendChild(button(t("رجوع إلى الملف", "Back to the file", "بازگشت"), function () { setPage(s, all); }));
      card.appendChild(actions);
      var groups = Core.subjects(qs);
      if (groups.length > 1) groups.forEach(function (gr) {
        var part = Core.grade(gr.questions, answers), row = el("div", "bank-subject");
        row.appendChild(el("span", "", gr.subject[MS.lang] || gr.subject.ar));
        row.appendChild(dir(el("span", "", part.correct + " / " + part.total), "ltr"));
        var bar = el("div", "bar"), fill = el("i");
        fill.style.setProperty("--p", Math.round(part.correct / part.total * 100) + "%");
        bar.appendChild(fill); row.appendChild(bar); card.appendChild(row);
      });
      root.appendChild(card);
      qs.forEach(function (q, n) {
        var a = answers[q.id], right = a === q.answer;
        var box = el("article", "card workspace-card bank-card bank-review");
        box.appendChild(el("p", "bank-verdict " + (right ? "is-right" : "is-miss"), (n + 1) + " — " + (a === undefined ? t("لم تُجب", "Not answered", "بی‌پاسخ") : right ? t("صحيح", "Correct", "درست") : t("خطأ", "Wrong", "نادرست"))));
        if (q.image) { var img = el("img", "bank-image"); img.src = q.image; img.alt = ""; img.loading = "lazy"; box.appendChild(img); }
        if (q.passage) box.appendChild(passage(q));
        box.appendChild(bi("h3", "quiz-statement bank-q", q));
        var options = el("div", "quiz-options");
        q.options.forEach(function (o, k) {
          var row = el("div", "quiz-option" + (k === q.answer ? " is-correct" : k === a ? " is-wrong" : ""));
          row.appendChild(el("b", "", String.fromCharCode(65 + k)));
          row.appendChild(bi("span", "bank-opt", o));
          if (k === a) row.appendChild(el("small", "bank-mine", t("جوابك", "Yours", "پاسخ شما")));
          options.appendChild(row);
        });
        box.appendChild(options);
        var why = el("div", "quiz-feedback");
        why.appendChild(el("strong", "", t("الشرح", "Explanation", "توضیح")));
        why.appendChild(dir(el("p", "", q.why), "rtl"));
        if (q.note) why.appendChild(dir(el("p", "bank-note", q.note), "rtl"));
        if (!q.verified) why.appendChild(el("p", "bank-unverified", t("الجواب غير مراجَع: لا يوجد مفتاح رسمي لهذا السؤال.", "Unverified answer: there is no official key for this question.", "پاسخ بازبینی نشده: کلید رسمی ندارد.")));
        box.appendChild(why); root.appendChild(box);
      });
    }
  };
})();

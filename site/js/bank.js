/* بنك الأسئلة داخل workspace.html?view=questions: ملفات المواد والوزاري (site/data/bank) واختبار كل ملف.
   بلا ملفات يبقى تدريب المحاضرات (js/questions.js) كما كان. */
(function () {
  "use strict";
  var practice = window.MEDIXA_VIEWS.questions, Core = window.BankCore;
  var LIMIT = 100; // عدد النتائج المحفوظة (كما في تدريب المحاضرات)

  window.MEDIXA_VIEWS.questions = function (w) {
    var root = w.root, el = w.el, t = w.t, button = w.button;
    var sets = (window.BANK_INDEX || []).filter(function (s) { return s.section === "ministry" || MS.course(s.courseId); });
    var wanted = new URLSearchParams(location.search).get("set");
    if (!sets.length || wanted === "lectures") return practice(w);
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

    function list() {
      var h = history();
      function section(heading, items) {
        if (!items.length) return;
        var box = el("section", "bank-section");
        box.appendChild(el("h2", "study-sub", heading));
        var cards = el("div", "latest-stack");
        items.forEach(function (s) {
          var a = el("a", "latest-item"); a.href = url(s.id);
          var info = el("div", "latest-main"), c = s.courseId && MS.course(s.courseId), b = Core.best(h, s.id);
          info.appendChild(el("strong", "latest-name", title(s)));
          info.appendChild(el("p", "latest-sub", (c ? w.name(c) + " · " : "") + count(s.count)));
          a.appendChild(info);
          if (b) a.appendChild(dir(el("span", "latest-date", b.correct + " / " + b.total), "ltr"));
          a.appendChild(MS.icon("arrow", 20));
          cards.appendChild(a);
        });
        box.appendChild(cards); root.appendChild(box);
      }
      section(t("ملفات المواد", "Course files", "فایل‌های درس‌ها"), sets.filter(function (s) { return s.section === "course"; }));
      section(t("الوزاري — علوم پایه", "Ministry exams — Oloom Payeh", "آزمون علوم پایه"), sets.filter(function (s) { return s.section === "ministry"; }));
      var last = el("section", "bank-section");
      last.appendChild(el("h2", "study-sub", t("أسئلة المحاضرات", "Lecture questions", "سؤال‌های جلسه‌ها")));
      last.appendChild(w.link(t("تدرّب على أسئلة محاضراتك", "Practice your lecture questions", "تمرین سؤال‌های جلسه‌ها"), url("lectures"), "btn btn-secondary"));
      root.appendChild(last);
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
      var card = el("section", "card workspace-card bank-card"), c = s.courseId && MS.course(s.courseId);
      card.appendChild(el("p", "subtle", (c ? w.name(c) + " · " : "") + count(all.length)));
      var b = Core.best(history(), s.id);
      if (b) card.appendChild(el("p", "subtle", t("أفضل نتيجة: ", "Best score: ", "بهترین نتیجه: ") + b.correct + " / " + b.total));
      var pdf = w.link(t("الملف الأصلي", "Original file", "فایل اصلی"), s.pdf, "btn btn-secondary bank-original");
      pdf.target = "_blank"; pdf.rel = "noopener";
      var groups = Core.subjects(all), scope = null;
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
      root.appendChild(card);
    }

    // saved = تقدّم محفوظ للاستئناف؛ keep = false عند إعادة الأخطاء (لا يُحفظ ولا يدخل في أفضل نتيجة)
    function exam(s, all, qs, scope, saved, retry) {
      var st = Core.restore(saved, qs), i = st.index, started = Date.now() - ((saved && saved.seconds) || 0) * 1000, keep = !retry;
      function persist() {
        if (keep) MS.save(progressKey(s), { answers: st.answers, flags: st.flags, index: i, scope: scope, seconds: Math.round((Date.now() - started) / 1000) });
      }
      function draw(move) {
        root.textContent = "";
        var q = qs[i], card = el("section", "question-body card workspace-card bank-card");
        var meta = el("div", "question-meta");
        meta.appendChild(el("strong", "", t("السؤال ", "Question ", "سؤال ") + (i + 1) + " / " + qs.length));
        var flag = button(st.flags[q.id] ? t("أزل علامة الشك", "Unflag", "حذف نشان") : t("أشك فيه", "Flag it", "شک دارم"), function () {
          if (st.flags[q.id]) delete st.flags[q.id]; else st.flags[q.id] = true;
          persist(); draw();
        }, "btn btn-secondary btn-sm bank-flag");
        flag.setAttribute("aria-pressed", String(!!st.flags[q.id]));
        meta.appendChild(flag); card.appendChild(meta);
        var bar = el("div", "bar"), fill = el("i");
        fill.style.setProperty("--p", Math.round(Object.keys(st.answers).length / qs.length * 100) + "%");
        bar.appendChild(fill); card.appendChild(bar);
        if (q.image) { var img = el("img", "bank-image"); img.src = q.image; img.alt = ""; card.appendChild(img); }
        if (q.noAr) card.classList.add("bank-no-ar");
        if (q.passage) card.appendChild(passage(q));
        var head = bi("h2", "quiz-statement bank-q", q); head.tabIndex = -1; card.appendChild(head);
        var options = el("div", "quiz-options");
        q.options.forEach(function (o, k) {
          var on = st.answers[q.id] === k;
          var b = button("", function () { st.answers[q.id] = k; persist(); draw(); }, "quiz-option" + (on ? " is-picked" : ""));
          b.setAttribute("aria-pressed", String(on));
          b.appendChild(el("b", "", String.fromCharCode(65 + k)));
          b.appendChild(bi("span", "bank-opt", o));
          options.appendChild(b);
        });
        card.appendChild(options);
        var nav = el("div", "workspace-toolbar bank-nav");
        var prev = button(t("السابق", "Previous", "قبلی"), function () { i--; persist(); draw(true); });
        var next = button(t("التالي", "Next", "بعدی"), function () { i++; persist(); draw(true); });
        prev.disabled = i === 0; next.disabled = i === qs.length - 1;
        nav.appendChild(prev); nav.appendChild(next);
        nav.appendChild(button(t("تسليم", "Submit", "تحویل"), submit, "btn btn-primary bank-submit"));
        card.appendChild(nav);
        var grid = el("div", "bank-grid");
        qs.forEach(function (x, n) {
          var cls = "bank-num" + (n === i ? " is-now" : "") + (st.answers[x.id] !== undefined ? " is-done" : "") + (st.flags[x.id] ? " is-flag" : "");
          var b = button(String(n + 1), function () { i = n; persist(); draw(true); }, cls);
          if (n === i) b.setAttribute("aria-current", "true");
          grid.appendChild(b);
        });
        card.appendChild(grid);
        root.appendChild(card);
        var now = grid.children[i]; grid.scrollTop = Math.max(0, now.offsetTop - grid.offsetTop - grid.clientHeight / 2);
        if (move) { window.scrollTo(0, 0); head.focus({ preventScroll: true }); }
      }
      function submit() {
        var g = Core.grade(qs, st.answers);
        if (g.blank && !confirm(t("أسئلة بلا جواب: ", "Unanswered questions: ", "سؤال‌های بی‌پاسخ: ") + g.blank + "\n" + t("تسليم الآن؟", "Submit now?", "الان تحویل داده شود؟"))) return;
        if (keep) {
          var h = history();
          // أسئلة مادة واحدة من الوزاري لا تُحسب «أفضل نتيجة» للامتحان كله
          h.push({ at: new Date().toISOString(), set: scope ? s.id + ":" + scope : s.id, title: title(s), correct: g.correct, total: g.total, seconds: Math.round((Date.now() - started) / 1000) });
          MS.save("ms.quizHistory", h.slice(-LIMIT));
          MS.save(progressKey(s), null);
        }
        result(s, all, qs, st.answers, g);
      }
      draw(true);
    }

    function result(s, all, qs, answers, g) {
      root.textContent = ""; window.scrollTo(0, 0);
      var card = el("section", "question-body card workspace-card bank-card");
      card.appendChild(el("h2", "", t("نتيجتك", "Your score", "نتیجه شما")));
      card.appendChild(dir(el("div", "score-number", g.correct + " / " + g.total), "ltr"));
      card.appendChild(el("p", "subtle", t("خطأ: ", "Wrong: ", "نادرست: ") + g.wrong.length + " · " + t("متروك: ", "Unanswered: ", "بی‌پاسخ: ") + g.blank));
      var actions = el("div", "workspace-toolbar");
      if (g.wrong.length) actions.appendChild(button(t("أعد أخطائي فقط", "Retry my mistakes", "فقط اشتباه‌ها"), function () {
        exam(s, all, qs.filter(function (q) { return g.wrong.indexOf(q.id) >= 0; }), "", null, true);
      }, "btn btn-primary bank-retry"));
      actions.appendChild(button(t("رجوع إلى الملف", "Back to the file", "بازگشت"), function () { setPage(s, all); }));
      card.appendChild(actions); root.appendChild(card);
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

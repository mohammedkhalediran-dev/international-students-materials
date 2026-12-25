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

    var close = function () {}; // يغلق شاشة الامتحان المفتوحة
    function clock(sec) {
      var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, x = sec % 60;
      return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (x < 10 ? "0" : "") + x;
    }
    function letter(k) { return String.fromCharCode(65 + k); }

    // شاشة امتحان كاملة: إنجليزي فقط أثناء الحل، وبعد تأكيد كل سؤال يظهر الصحيح والترجمة والشرح.
    // saved = تقدّم محفوظ للاستئناف؛ keep = false عند إعادة الأخطاء (لا يُحفظ ولا يدخل في أفضل نتيجة)
    function exam(s, all, qs, scope, saved, retry) {
      close();
      var st = Core.restore(saved, qs), i = st.index, started = Date.now() - ((saved && saved.seconds) || 0) * 1000, keep = !retry;
      var pick = {}, struck = {}, navOpen = false; // اختيار لم يُؤكَّد وخيارات مشطوبة: لا يُحفظان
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
        if (keep) MS.save(progressKey(s), { answers: st.answers, flags: st.flags, index: i, scope: scope, seconds: seconds() });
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
        st.answers[q.id] = pick[q.id]; persist(); draw();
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
      function arabic(text) { return dir(el("p", "exam-ar", text), "rtl"); }

      function draw(move) {
        var q = qs[i], mine = st.answers[q.id], done = mine !== undefined, keepScroll = main.scrollTop;
        var right = 0, wrong = 0;
        qs.forEach(function (x) { var a = st.answers[x.id]; if (a !== undefined) { if (a === x.answer) right++; else wrong++; } });

        top.textContent = "";
        top.appendChild(btn(t("خروج", "Exit", "خروج"), function () { persist(); close(); setPage(s, all); }, "exam-btn exam-exit"));
        var head = el("div", "exam-head");
        head.appendChild(el("strong", "exam-count", t("السؤال ", "Question ", "سؤال ") + (i + 1) + " / " + qs.length));
        var name = el("span", "exam-title", title(s)); name.setAttribute("dir", "auto"); head.appendChild(name);
        top.appendChild(head);
        var score = dir(el("span", "exam-score"), "ltr");
        score.appendChild(el("b", "is-right", "✓ " + right)); score.appendChild(el("b", "is-miss", "✕ " + wrong));
        top.appendChild(score); top.appendChild(time);
        var flag = btn("⚑", function () {
          if (st.flags[q.id]) delete st.flags[q.id]; else st.flags[q.id] = true;
          persist(); draw();
        }, "exam-btn bank-flag");
        flag.setAttribute("aria-pressed", String(!!st.flags[q.id]));
        flag.setAttribute("aria-label", t("علّم السؤال للمراجعة", "Mark for review", "نشان برای مرور"));
        top.appendChild(flag);
        var line = el("i", "exam-progress");
        line.style.setProperty("--p", Math.round((right + wrong) / qs.length * 100) + "%");
        top.appendChild(line);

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
        var sheet = el("article", "exam-sheet" + (done ? " is-answered" : ""));
        if (q.subject) sheet.appendChild(dir(el("p", "exam-subject", q.subject.en), "ltr"));
        if (q.image) { var img = el("img", "bank-image"); img.src = q.image; img.alt = ""; sheet.appendChild(img); }
        if (q.passage) {
          var passageBox = el("div", "bank-passage");
          passageBox.appendChild(dir(el("p", "bank-en", q.passage.en), "ltr"));
          if (done) passageBox.appendChild(arabic(q.passage.ar));
          sheet.appendChild(passageBox);
        }
        var stem = dir(el("h2", "exam-stem", q.en), "ltr"); stem.tabIndex = -1; sheet.appendChild(stem);
        if (done) { var tr = arabic(q.ar); tr.classList.add("exam-stem-ar"); sheet.appendChild(tr); }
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
        var prev = btn(t("السابق", "Previous", "قبلی"), function () { go(i - 1); }, "exam-btn exam-prev");
        prev.disabled = i === 0; foot.appendChild(prev);
        var toggle = btn("▦ " + (i + 1) + "/" + qs.length, function () { navOpen = !navOpen; draw(); }, "exam-btn exam-toggle");
        toggle.setAttribute("aria-expanded", String(navOpen));
        toggle.setAttribute("aria-label", t("قائمة الأسئلة", "Question list", "فهرست سؤال‌ها"));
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
      card.appendChild(el("h2", "", t("نتيجتك", "Your score", "نتیجه شما")));
      card.appendChild(dir(el("div", "score-number", g.correct + " / " + g.total), "ltr"));
      card.appendChild(dir(el("p", "bank-percent", Math.round(g.correct / g.total * 100) + "%"), "ltr"));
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

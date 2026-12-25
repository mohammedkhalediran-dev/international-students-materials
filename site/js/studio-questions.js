/* أسئلة الصفحة: تظهر بجانب صفحة المحاضرة أسئلة علوم پایه والسنوات السابقة التي جاءت منها (2026-12-25، بطلب محمد).
   البيانات مخزنة في data/qlinks، بلا أي طلب من نموذج. يعمل في القارئ (pdf-notes.html) وفي عارض صفحة المادة. */
(function () {
  "use strict";
  var LANG = (function () { try { return localStorage.getItem("ms.lang") || "ar"; } catch (e) { return "ar"; } })();
  function L(ar, en, fa) { return LANG === "en" ? en : LANG === "fa" ? fa : ar; }

  var loaded = {};
  function script(src) {
    if (!loaded[src]) {
      loaded[src] = new Promise(function (ok, fail) {
        var s = document.createElement("script");
        s.src = src; s.onload = ok;
        s.onerror = function () { delete loaded[src]; s.remove(); fail(new Error(src)); };
        document.head.appendChild(s);
      });
    }
    return loaded[src];
  }

  /* مفتاح المحاضرة ومسار الملف من رابط PDF، أو null إن لم يُربط */
  function match(url) {
    var path;
    try { path = decodeURIComponent(new URL(url, location.href).pathname); } catch (e) { return null; }
    var list = window.QLINKS_INDEX || [];
    for (var i = 0; i < list.length; i++) {
      for (var j = 0; j < list[i].files.length; j++) {
        var f = list[i].files[j], tail = (f.indexOf("api/file/") === 0 ? "/" : "/files/") + f;
        if (path.slice(-tail.length) === tail) return { entry: list[i], file: f };
      }
    }
    return null;
  }

  /* صفحة ← أسئلتها، الوزاري أولاً */
  function byPage(links, file, past, banks) {
    var fid = Object.keys(links.files).filter(function (k) { return links.files[k] === file; })[0];
    var out = {};
    function add(at, q) {
      at.forEach(function (a) {
        if (a.file !== fid) return;
        (out[a.page] = out[a.page] || []).push(q);
      });
    }
    function fromBank(list, tag) {
      (list || []).forEach(function (m) {
        var q = (banks[m.bank] || []).filter(function (x) { return x.id === m.id; })[0];
        if (!q) return;
        add(m.at, {
          uid: m.bank + ":" + m.id, tag: tag, en: q.en, ar: q.ar,
          options: q.options.map(function (o) { return { en: o.en, ar: o.ar }; }), answer: q.answer, why: q.why
        });
      });
    }
    fromBank(links.ministry, L("علوم پایه", "Olum Payeh", "علوم پایه"));
    fromBank(links.course, L("سنوات سابقة", "Past exams", "سال‌های قبل"));
    (links.past || []).forEach(function (p) {
      var q = past.filter(function (x) { return x.q === p.q; })[0];
      if (!q) return;
      add(p.at, {
        uid: "past:" + p.n, tag: L("سنوات سابقة", "Past exams", "سال‌های قبل"), en: q.q, ar: p.ar,
        options: q.options.map(function (o, i) { return { en: o, ar: p.arOptions && p.arOptions[i] }; }), answer: q.answer, why: q.why
      });
    });
    return out;
  }

  function load(m) {
    var key = m.entry.key, v = "?v=q" + m.entry.v;
    return script("data/qlinks/" + key + ".js" + v).then(function () {
      var links = window.QLINKS[key];
      var banks = (links.ministry || []).concat(links.course || []).map(function (x) { return x.bank; }).filter(function (b, i, a) { return a.indexOf(b) === i; });
      var need = banks.map(function (b) { return script("data/bank/" + b + ".js" + v); });
      if ((links.past || []).length) need.push(script("data/study/" + key + ".js" + v));
      return Promise.all(need).then(function () {
        var study = window.STUDY && window.STUDY[key];
        var exam = study && study.topics.filter(function (t) { return t.id === "exam"; })[0];
        return byPage(links, m.file, exam ? exam.quiz : [], window.BANK || {});
      });
    });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function btn(cls, text, on) {
    var b = el("button", cls, text);
    b.type = "button"; b.onclick = on;
    return b;
  }
  function line(cls, text, dir) {
    var n = el("p", cls, text);
    n.dir = dir;
    return n;
  }

  /* الصفحة الأكثر ظهوراً داخل box */
  function visiblePage(box) {
    var clip = box.getBoundingClientRect();
    var top = Math.max(0, clip.top), bottom = Math.min(window.innerHeight, clip.bottom);
    var best = 0, seen = 0;
    var pages = box.querySelectorAll(".page[data-page], .viewer-page[data-page]");
    for (var i = 0; i < pages.length; i++) {
      var r = pages[i].getBoundingClientRect();
      var v = Math.min(r.bottom, bottom) - Math.max(r.top, top);
      if (v > seen + 1) { seen = v; best = +pages[i].dataset.page; }
      else if (seen && r.top > bottom) break;
    }
    return best;
  }

  var current = null; // التركيب الحالي (واحد في الصفحة)

  function mount(box, host, map) {
    var answers = {}, page = 0, index = 0, open = false, frame = 0;
    var chip = btn("qs-chip", "", function () { open = true; index = 0; render(); });
    var panel = el("section", "qs-panel");
    chip.hidden = true; panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", L("أسئلة هذه الصفحة", "Questions from this page", "سؤال‌های این صفحه"));
    panel.dir = LANG === "en" ? "ltr" : "rtl";
    host.appendChild(chip); host.appendChild(panel);

    function close() { open = false; render(); chip.focus(); }

    function render() {
      var list = map[page] || [];
      chip.hidden = open || !list.length;
      chip.textContent = L("أسئلة هذه الصفحة", "Page questions", "سؤال‌های این صفحه") + " · " + list.length;
      panel.hidden = !open;
      if (!open) return;
      panel.textContent = "";
      var head = el("div", "qs-head");
      head.appendChild(el("b", "", L("صفحة", "Page", "صفحه") + " " + page));
      if (list.length) head.appendChild(el("span", "qs-count", (index + 1) + " / " + list.length));
      var x = btn("qs-x", "✕", close);
      x.setAttribute("aria-label", L("إغلاق", "Close", "بستن"));
      head.appendChild(x);
      panel.appendChild(head);
      if (!list.length) {
        panel.appendChild(el("p", "qs-empty", L("لا أسئلة من هذه الصفحة.", "No questions from this page.", "سؤالی از این صفحه نیست.")));
        return;
      }
      var q = list[Math.min(index, list.length - 1)];
      var picked = answers[q.uid];
      var done = picked != null;
      var body = el("div", "qs-body");
      body.appendChild(el("span", "qs-tag", q.tag));
      body.appendChild(line("qs-q", q.en, "ltr"));
      if (done && q.ar) body.appendChild(line("qs-ar", q.ar, "rtl"));
      q.options.forEach(function (o, i) {
        var state = !done ? "" : i === q.answer ? " is-right" : i === picked ? " is-wrong" : "";
        var b = btn("qs-opt" + state, "", function () {
          if (answers[q.uid] != null) return;
          answers[q.uid] = i;
          render();
        });
        b.appendChild(line("qs-en", (state === " is-right" ? "✓ " : state === " is-wrong" ? "✗ " : "") + o.en, "ltr"));
        if (done && o.ar) b.appendChild(line("qs-ar", o.ar, "rtl"));
        b.disabled = done;
        body.appendChild(b);
      });
      if (done && q.why) body.appendChild(line("qs-why", q.why, "rtl"));
      panel.appendChild(body);
      if (list.length > 1) {
        var nav = el("div", "qs-nav");
        var prev = btn("qs-step", L("السابق", "Previous", "قبلی"), function () { index--; render(); });
        var next = btn("qs-step", L("التالي", "Next", "بعدی"), function () { index++; render(); });
        prev.disabled = index === 0; next.disabled = index >= list.length - 1;
        nav.appendChild(prev); nav.appendChild(next);
        panel.appendChild(nav);
      }
    }

    function update() {
      frame = 0;
      var p = visiblePage(box);
      if (p && p !== page) { page = p; index = 0; render(); }
    }
    function schedule() { if (!frame) frame = window.requestAnimationFrame(update); }
    function onKey(e) { if (e.key === "Escape" && open) { e.preventDefault(); e.stopPropagation(); close(); } }

    document.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    panel.addEventListener("keydown", onKey);
    var timer = window.setInterval(update, 800); // التكبير ورسم الصفحات لا يطلقان حدث تمرير
    update();

    return function () {
      window.clearInterval(timer);
      if (frame) window.cancelAnimationFrame(frame);
      document.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
      chip.remove(); panel.remove();
    };
  }

  var ticket = 0;
  function detach() {
    ticket++;
    if (current) { current(); current = null; }
  }
  /* box: حاوية الصفحات. host: أين يوضع الزر واللوحة */
  function attach(url, box, host) {
    detach();
    var mine = ticket;
    return script("data/qlinks/index.js?v=q2").then(function () {
      var m = match(url);
      if (!m) return;
      return load(m).then(function (map) {
        if (mine !== ticket || !Object.keys(map).length) return;
        current = mount(box, host, map);
      });
    }).catch(function () { /* بلا أسئلة: القارئ يعمل كما هو */ });
  }

  window.MedixaQuestions = { attach: attach, detach: detach, match: match, byPage: byPage };

  var params = new URLSearchParams(location.search);
  var reader = document.getElementById("pages");
  if (reader && params.get("file") && params.get("embed") !== "1") attach(params.get("file"), reader, document.body);
})();

/* js/ai-chat.js — المساعد الذكي.
   AIChat.mount(عنصر, opts) أو AIChat.popup(زر, opts).
   opts: title, note, placeholder, courseName, lectureTitle, context (ملخص نصي)، file (رابط PDF المحاضرة)، picker (قائمة اختيار المحاضرة).
   - يقرأ ملف PDF المختار في المتصفح (pdf.js) ويرسل الصفحات الأقرب للسؤال مع أرقامها، فيذكر الجواب رقم الصفحة.
   - «اختبرني» و«بطاقات» تصنع أسئلة من الملف، وتُحفظ في أدوات الدراسة لهذا الملف (قارئ PDF) على هذا الجهاز ثم تُزامَن مع الحساب.
   - الخادم يضيف بيانات المنصة (المواد، الجدول، الامتحانات، التبليغات، التقدّم) حسب صلاحية الطالب. */
(function () {
  "use strict";
  var LATIN = /([A-Za-z][A-Za-z0-9'’\-\/ ]*[A-Za-z0-9])/;
  var PDFJS = new URL("vendor/pdfjs/", location.href).href;
  var BUDGET = 13000;
  var T = function (s) { return window.I18N && I18N.t ? I18N.t(s) : s; };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function lang() { try { return JSON.parse(localStorage.getItem("ms.lang")) || "ar"; } catch (e) { return "ar"; } }

  /* نص عادي ← عقد DOM: المصطلحات اللاتينية في عناصر مستقلة حتى لا يختلط الاتجاه */
  function plain(parent, text) {
    text.split(LATIN).forEach(function (part, i) {
      if (!part) return;
      if (i % 2) parent.appendChild(el("span", "en", part));
      else parent.appendChild(document.createTextNode(part));
    });
  }
  function inline(parent, text) {
    text.split(/(\*\*[^*]+\*\*)/).forEach(function (seg) {
      if (!seg) return;
      if (/^\*\*[^*]+\*\*$/.test(seg)) { var s = el("strong"); plain(s, seg.slice(2, -2)); parent.appendChild(s); }
      else plain(parent, seg);
    });
  }
  function render(box, text) {
    box.textContent = "";
    var list = null;
    text.split("\n").forEach(function (raw) {
      var line = raw.trim();
      if (!line || /^-{3,}$/.test(line)) { list = null; return; }
      var li = /^(?:[*-]|\d+[.)])\s+(.*)$/.exec(line);
      if (li) {
        if (!list) { list = el("ul", "ai-list"); box.appendChild(list); }
        inline(list.appendChild(el("li")), li[1]);
        return;
      }
      list = null;
      var h = /^#{1,6}\s+(.*)$/.exec(line);
      var p = el("p", h ? "ai-h" : "ai-p");
      inline(p, h ? h[1] : line);
      box.appendChild(p);
    });
  }

  /* ---------- ملفات المحاضرات ---------- */
  function isPdf(f) { return f && !f.external && (/\.pdf$/i.test(f.path || f.url || "") || /api\/file\//.test(f.url || "")); }
  function fileHref(f) { return f.url || (typeof SITE !== "undefined" ? SITE.filesBase : "files/") + String(f.path).split("/").map(encodeURIComponent).join("/"); }
  function lectureFiles() {
    var out = [];
    (typeof COURSES !== "undefined" ? COURSES : []).forEach(function (c) {
      (c.lectures || []).forEach(function (l) {
        if (l.draft) return;
        var f = (l.files || []).filter(function (x) { return !x.draft && isPdf(x); })[0];
        if (f) out.push({ course: c.name, courseId: c.id, number: l.number, title: l.title || "", url: fileHref(f) });
      });
    });
    return out;
  }

  /* ---------- قراءة PDF ---------- */
  var textCache = {};
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return new Promise(function (ok, fail) {
      var s = document.createElement("script");
      s.src = PDFJS + "pdf.min.js";
      s.onload = function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js"; ok(window.pdfjsLib); };
      s.onerror = function () { fail(new Error("pdfjs")); };
      document.head.appendChild(s);
    });
  }
  function pdfText(url) {
    if (textCache[url]) return textCache[url];
    textCache[url] = loadPdfJs().then(function (lib) {
      return lib.getDocument({ url: new URL(url, location.href).href, disableFontFace: true, isEvalSupported: false }).promise;
    }).then(function (doc) {
      var n = Math.min(doc.numPages, 150), pages = [], i = 0;
      function next() {
        if (++i > n) return pages;
        return doc.getPage(i).then(function (pg) { return pg.getTextContent(); }).then(function (tc) {
          var t = tc.items.map(function (x) { return x.str; }).join(" ").replace(/\s+/g, " ").trim();
          if (t) pages.push({ p: i, t: t });
          return next();
        });
      }
      return next();
    });
    textCache[url].catch(function () { delete textCache[url]; });
    return textCache[url];
  }
  /* الصفحات الأقرب للسؤال أولاً حتى سقف الحجم؛ بلا تطابق (سؤال عربي عن ملف إنجليزي) تُرسل كل الصفحات مختصرة بالتساوي */
  var STOP = /^(the|and|for|with|what|which|from|that|this|are|how|why|ما|ماذا|هل|كيف|لماذا|في|من|على|عن|الى|إلى|هو|هي|اشرح|لي)$/i;
  function pickPages(pages, question, whole) {
    if (!pages.length) return [];
    var total = pages.reduce(function (n, x) { return n + x.t.length; }, 0);
    if (total <= BUDGET) return pages;
    var words = String(question || "").toLowerCase().split(/[^a-z0-9؀-ۿ]+/).filter(function (w) { return w.length > 2 && !STOP.test(w); });
    var scored = pages.map(function (x) {
      var low = x.t.toLowerCase(), s = 0;
      words.forEach(function (w) { var i = low.indexOf(w); while (i !== -1) { s++; i = low.indexOf(w, i + w.length); } });
      return { x: x, s: s };
    });
    if (!whole && scored.some(function (y) { return y.s > 0; })) {
      var out = [], used = 0;
      scored.sort(function (a, b) { return b.s - a.s; }).forEach(function (y) {
        if (!y.s || used >= BUDGET) return;
        var t = y.x.t.slice(0, Math.min(3000, BUDGET - used)); used += t.length; out.push({ p: y.x.p, t: t });
      });
      return out.sort(function (a, b) { return a.p - b.p; });
    }
    var share = Math.max(120, Math.floor(BUDGET / pages.length));
    return pages.map(function (x) { return { p: x.p, t: x.t.slice(0, share) }; });
  }

  /* ---------- الحفظ في أدوات الدراسة لملف PDF (نفس مخزن قارئ PDF: medixa.study.v1) ---------- */
  function uid() { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random(); }
  function saveToStudy(url, mode, items) {
    var key = "medixa.study.v1:" + new URL(url, location.href).href, data;
    try {
      var raw = localStorage.getItem(key);
      data = raw === null ? {} : JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data)) return false; // تالف: لا نكتب فوقه
    } catch (e) { return false; }
    ["masks", "cards", "notes", "quiz", "maps"].forEach(function (k) { if (!Array.isArray(data[k])) data[k] = []; });
    items.forEach(function (it) {
      var page = it.page || 1;
      if (mode === "cards") data.cards.push({ id: uid(), question: it.q, answer: it.a, page: page, source: "ai" });
      else {
        var q = { id: uid(), question: it.q, options: it.options.slice(), correct: it.correct, page: page, source: "ai" };
        if (it.why) q.explanation = it.why;
        data.quiz.push(q);
      }
    });
    try { var s = JSON.stringify(data); localStorage.setItem(key, s); return localStorage.getItem(key) === s; } catch (e) { return false; }
  }

  function mount(root, opts) {
    opts = opts || {};
    root.hidden = false;
    var history = [];
    var current = opts.file ? { url: opts.file, course: opts.courseName || "", title: opts.lectureTitle || "" } : null;
    var card = el("div", "ai-card");
    card.appendChild(el("h2", "ai-title", T(opts.title || "اسأل عن هذه المحاضرة")));
    var note = el("p", "ai-note", T(opts.note || "الإجابات من نص المحاضرة، وقد تخطئ. راجع الملف للتأكد."));
    card.appendChild(note);

    var pick = null;
    if (opts.picker) {
      var files = lectureFiles();
      if (files.length) {
        var lab = el("label", "ai-label", T("المحاضرة (اختياري): يجيب من ملفها مع رقم الصفحة"));
        pick = el("select", "field ai-pick");
        pick.id = "aiPick"; lab.htmlFor = "aiPick";
        pick.appendChild(el("option", "", T("بلا محاضرة: سؤال عام أو عن المنصة")));
        var groups = {};
        files.forEach(function (f, i) {
          var g = groups[f.courseId];
          if (!g) { g = groups[f.courseId] = el("optgroup"); g.label = f.course; pick.appendChild(g); }
          var o = el("option", "", f.number + (f.title ? " — " + f.title : ""));
          o.value = String(i); g.appendChild(o);
        });
        pick.addEventListener("change", function () {
          current = pick.value === "" ? null : files[Number(pick.value)];
          if (current) pdfText(current.url).catch(function () {}); // نبدأ القراءة مبكراً
          sync();
        });
        card.appendChild(lab); card.appendChild(pick);
      }
    }

    var actions = el("div", "ai-actions");
    function act(label, fn) { var b = el("button", "btn btn-secondary btn-sm", T(label)); b.type = "button"; b.addEventListener("click", fn); actions.appendChild(b); return b; }
    var bQuiz = act("اختبرني من المحاضرة", function () { ask(T("اصنع 5 أسئلة اختيار من متعدد من هذه المحاضرة."), "quiz"); });
    var bCards = act("بطاقات مراجعة", function () { ask(T("اصنع 8 بطاقات مراجعة من هذه المحاضرة."), "cards"); });
    if (opts.picker) act("ماذا أراجع اليوم؟", function () { ask(T("ماذا أراجع اليوم؟"), "ask"); });
    card.appendChild(actions);

    var log = el("div", "ai-log");
    log.setAttribute("aria-live", "polite");
    var form = el("form", "ai-form");
    var label = el("label", "ai-label", T("اكتب سؤالك"));
    var input = el("textarea", "field ai-input");
    input.rows = 2; input.maxLength = 500;
    input.id = "aiQuestion" + Math.floor(Math.random() * 1e6); label.htmlFor = input.id;
    if (opts.placeholder) input.placeholder = T(opts.placeholder);
    var send = el("button", "btn btn-primary", T("إرسال"));
    send.type = "submit";
    form.appendChild(label); form.appendChild(input); form.appendChild(send);
    card.appendChild(log); card.appendChild(form);
    root.appendChild(card);

    function hasLecture() { return !!(current || opts.context); }
    function sync() { bQuiz.disabled = bCards.disabled = !hasLecture(); }
    sync();

    function add(cls, text) {
      var m = el("div", "ai-msg " + cls);
      if (text) m.appendChild(document.createTextNode(text));
      log.appendChild(m);
      log.scrollTop = log.scrollHeight;
      return m;
    }
    function fail(m, text) { m.className = "ai-msg ai-err"; m.textContent = text; }

    function showItems(box, mode, items) {
      box.textContent = "";
      box.classList.add("ai-items");
      items.forEach(function (it, n) {
        var c = el("div", "ai-q");
        var head = el("p", "ai-qh", (n + 1) + ". " + it.q); head.dir = "auto"; c.appendChild(head);
        if (mode === "cards") {
          var d = el("details", "ai-ans"); var s = el("summary", "", T("أظهر الجواب")); d.appendChild(s);
          var p = el("p", "ai-p", it.a); p.dir = "auto"; d.appendChild(p); c.appendChild(d);
        } else {
          var opts_ = el("div", "ai-opts"), why = el("p", "ai-why");
          why.hidden = true;
          it.options.forEach(function (o, i) {
            var b = el("button", "ai-opt", o); b.type = "button"; b.dir = "auto";
            b.addEventListener("click", function () {
              if (c.dataset.done) return; c.dataset.done = "1";
              b.classList.add(i === it.correct ? "is-right" : "is-wrong");
              opts_.children[it.correct].classList.add("is-right");
              why.hidden = false;
            });
            opts_.appendChild(b);
          });
          c.appendChild(opts_);
          plain(why, (it.why ? it.why : ""));
          c.appendChild(why);
        }
        if (it.page) c.appendChild(el("small", "ai-page", T("صفحة الجواب في الملف:") + " " + it.page));
        box.appendChild(c);
      });
      if (current && current.url) {
        var row = el("div", "ai-save");
        var sv = el("button", "btn btn-primary btn-sm", T("احفظها في أدوات الدراسة لهذا الملف")); sv.type = "button";
        var openA = el("a", "btn btn-secondary btn-sm", T("افتح الملف في القارئ"));
        openA.href = "pdf-notes.html?file=" + encodeURIComponent(current.url);
        sv.addEventListener("click", function () {
          var done = saveToStudy(current.url, mode, items);
          sv.disabled = true;
          sv.textContent = done ? T("حُفظت ✓ تجدها في أدوات الدراسة داخل القارئ") : T("تعذّر الحفظ على هذا الجهاز");
        });
        row.appendChild(sv); row.appendChild(openA); box.appendChild(row);
      }
    }

    /* المصادر: المحاضرات والصفحات التي اعتمد عليها الجواب (روابط تفتح المادة) */
    function showSources(box, list) {
      if (!list || !list.length) return;
      var seen = {}, wrap = el("div", "ai-sources");
      wrap.appendChild(el("span", "ai-sources-h", T("المصادر:")));
      list.forEach(function (s) {
        var label = s.site ? T("دليل Medixa") : s.course + (s.number ? " · " + T("محاضرة") + " " + s.number : "") + (s.page ? " · " + T("ص") + " " + s.page : "");
        if (seen[label]) return; seen[label] = 1;
        var a = el("a", "ai-src", label); a.href = s.href; if (s.title) a.title = s.title;
        wrap.appendChild(a);
      });
      box.appendChild(wrap);
    }
    function finish(res) {
      var wait = res.wait || waitNow;
      if (res.ok && res.j.items) showItems(wait, res.mode || modeNow, res.j.items);
      else if (res.ok && res.j.answer) {
        render(wait, String(res.j.answer));
        showSources(wait, res.j.sources);
        history.push({ role: "user", content: res.q || qNow }, { role: "assistant", content: String(res.j.answer) });
        history = history.slice(-6);
      } else if (res.status === 401) {
        wait.className = "ai-msg ai-err"; wait.textContent = "";
        var a = el("a", "", T("سجّل الدخول لتستخدم المساعد الذكي"));
        a.href = "login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search);
        wait.appendChild(a);
      } else fail(wait, res.j.message || T("حدث خطأ، حاول مرة أخرى."));
      if (res.j && res.j.quota) note.textContent = T("المتبقي اليوم:") + " " + res.j.quota.remaining + " / " + res.j.quota.limit;
    }
    /* البث: نعرض الكلمات فور وصولها (بدل انتظار الجواب كاملاً) */
    function readStream(r, wait, q) {
      var reader = r.body.getReader(), dec = new TextDecoder(), buf = "", text = "", sources = null, end = null, queued = false, closed = false;
      function paint() { queued = false; if (closed) return; render(wait, text); log.scrollTop = log.scrollHeight; }
      function onEvent(o) {
        if (o.sources) sources = o.sources;
        else if (typeof o.d === "string") { text += o.d; if (!queued) { queued = true; (window.requestAnimationFrame || setTimeout)(paint); } }
        else if (o.reset) text = "";
        else if (o.done || o.error) end = o;
      }
      function pump() {
        return reader.read().then(function (x) {
          if (!x.done) {
            buf += dec.decode(x.value, { stream: true });
            var i;
            while ((i = buf.indexOf("\n\n")) !== -1) {
              var line = buf.slice(0, i).trim(); buf = buf.slice(i + 2);
              if (line.indexOf("data:") === 0) { try { onEvent(JSON.parse(line.slice(5))); } catch (e) { /* سطر ناقص */ } }
            }
            return pump();
          }
          closed = true; // الرسم النهائي في finish (مع المصادر)
          if (end && end.done && text) finish({ ok: true, status: 200, j: { answer: text, sources: sources, quota: end.quota }, wait: wait, q: q });
          else finish({ ok: false, status: 502, j: { message: end && end.message, quota: end && end.quota }, wait: wait });
        });
      }
      return pump();
    }

    var waitNow = null, modeNow = "ask", qNow = "";
    function ask(q, mode) {
      if (!q || send.disabled) return;
      add("ai-user").appendChild(document.createTextNode(q));
      send.disabled = true;
      var wait = add("ai-bot", current ? T("أقرأ ملف المحاضرة…") : T("جارٍ التفكير…"));
      waitNow = wait; modeNow = mode; qNow = q;
      var pagesP = current ? pdfText(current.url).then(function (pg) { return pickPages(pg, q, mode !== "ask"); }, function () { return null; }) : Promise.resolve(null);
      pagesP.then(function (pages) {
        if (current && !pages) wait.textContent = T("تعذّرت قراءة الملف؛ سأجيب بلا نصه.");
        else if (current && !pages.length) wait.textContent = T("هذا الملف صور بلا نص قابل للقراءة؛ سأجيب بلا نصه.");
        else wait.textContent = T("جارٍ التفكير…");
        var streamIt = mode === "ask" && !!(window.ReadableStream && window.TextDecoder);
        return fetch("api/assistant/ask", {
          method: "POST", credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: q, mode: mode, lang: lang(), stream: streamIt,
            courseName: current ? current.course : opts.courseName,
            lectureTitle: current ? current.title : opts.lectureTitle,
            pages: pages || [], context: pages && pages.length ? "" : opts.context,
            history: mode === "ask" ? history : []
          })
        });
      })
        .then(function (r) {
          if (r.ok && r.body && /event-stream/.test(r.headers.get("content-type") || "")) return readStream(r, wait, q);
          return r.json().catch(function () { return {}; }).then(function (j) { finish({ ok: r.ok, status: r.status, j: j, wait: wait, mode: mode, q: q }); });
        })
        .catch(function () { fail(wait, T("تعذر الاتصال، تحقق من الإنترنت.")); })
        .then(function () { send.disabled = false; log.scrollTop = log.scrollHeight; });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = input.value.trim();
      if (!q) return;
      input.value = "";
      ask(q, "ask");
    });
  }

  /* نافذة منبثقة: الزر trigger يفتحها، والصندوق يُبنى عند أول فتح */
  function popup(trigger, opts) {
    if (!trigger) return;
    var overlay = null;
    function build() {
      overlay = el("div", "ai-modal"); overlay.hidden = true;
      var dlg = el("div", "ai-dialog");
      dlg.setAttribute("role", "dialog"); dlg.setAttribute("aria-modal", "true");
      dlg.setAttribute("aria-label", opts.title || T("المساعد الذكي"));
      var close = el("button", "ai-close", "✕"); close.type = "button"; close.setAttribute("aria-label", T("إغلاق"));
      var host = el("div", "ai-host");
      dlg.appendChild(close); dlg.appendChild(host); overlay.appendChild(dlg);
      var o = typeof opts.get === "function" ? Object.assign({}, opts, opts.get()) : opts;
      (o.host || document.body).appendChild(overlay); // host: داخل <dialog> العارض حتى تظهر النافذة فوقه
      mount(host, o);
      close.addEventListener("click", hide);
      overlay.addEventListener("click", function (e) { if (e.target === overlay) hide(); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && overlay && !overlay.hidden) hide(); });
    }
    function show() {
      if (overlay && opts.get) { overlay.remove(); overlay = null; } // ملف مختلف كل مرة (عارض المادة)
      if (!overlay) build();
      overlay.hidden = false; document.body.classList.add("ai-modal-open");
      var t = overlay.querySelector("textarea"); if (t) setTimeout(function () { t.focus(); }, 60);
    }
    function hide() { overlay.hidden = true; document.body.classList.remove("ai-modal-open"); trigger.focus(); }
    trigger.addEventListener("click", function (e) { e.preventDefault(); show(); });
  }

  window.AIChat = { mount: mount, popup: popup, _pickPages: pickPages, _saveToStudy: saveToStudy };
})();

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
  function cells(line) { return line.replace(/^\||\|$/g, "").split("|").map(function (c) { return c.trim(); }); }
  function render(box, text) {
    box.textContent = "";
    var list = null, table = null;
    text.split("\n").forEach(function (raw) {
      var line = raw.trim();
      /* جدول ماركداون: | a | b | ثم سطر |---|---| */
      if (/^\|.*\|$/.test(line)) {
        list = null;
        if (/^\|[\s:|-]+\|$/.test(line)) return;
        if (!table) { var wrap = el("div", "ai-table"); table = el("table"); wrap.appendChild(table); box.appendChild(wrap); table._head = true; }
        var tr = el("tr");
        cells(line).forEach(function (c) { var td = el(table._head ? "th" : "td"); td.dir = "auto"; inline(td, c); tr.appendChild(td); });
        table.appendChild(tr); table._head = false;
        return;
      }
      table = null;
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
  /* صورة صفحة من ملف المحاضرة (للأشكال والجداول): pdf.js يرسمها ثم JPEG صغير */
  var docCache = {};
  function pdfDoc(url) {
    if (!docCache[url]) {
      docCache[url] = loadPdfJs().then(function (lib) { return lib.getDocument({ url: new URL(url, location.href).href, disableFontFace: true, isEvalSupported: false }).promise; });
      docCache[url].catch(function () { delete docCache[url]; });
    }
    return docCache[url];
  }
  function pageImage(url, n) {
    return pdfDoc(url).then(function (doc) {
      if (n < 1 || n > doc.numPages) return null;
      return doc.getPage(n).then(function (pg) {
        var v1 = pg.getViewport({ scale: 1 }), scale = Math.min(2, MAX_SIDE / Math.max(v1.width, v1.height));
        var vp = pg.getViewport({ scale: scale }), c = document.createElement("canvas");
        c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        return pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise.then(function () { return c.toDataURL("image/jpeg", 0.75); });
      });
    });
  }
  /* يطلب الطالب شكلاً أو جدولاً في صفحة محددة: «ما الشكل في صفحة 4» */
  var FIG = /(صور|شكل|جدول|مخطط|رسم|figure|fig\.?|table|diagram|image|chart|graph)/i;
  function pageAsked(q) {
    var m = /(?:صفحة|الصفحة|ص|page|p\.?)\s*(\d{1,3})/i.exec(String(q || ""));
    return m && FIG.test(q) ? Number(m[1]) : 0;
  }
  /* صورة من الجهاز: تصغير إلى 1280 بكسل JPEG حتى تبقى صغيرة */
  var MAX_SIDE = 1280;
  function shrinkImage(file) {
    return new Promise(function (ok, fail) {
      var r = new FileReader();
      r.onerror = function () { fail(new Error("read")); };
      r.onload = function () {
        var img = new Image();
        img.onerror = function () { fail(new Error("img")); };
        img.onload = function () {
          var k = Math.min(1, MAX_SIDE / Math.max(img.width, img.height)), c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
          var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          var q = 0.75, out = c.toDataURL("image/jpeg", q);
          while (out.length > 1500000 && q > 0.4) { q -= 0.15; out = c.toDataURL("image/jpeg", q); }
          ok(out);
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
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
    var bSheet = act("ورقة مذاكرة", function () { ask(T("اكتب لي ورقة مذاكرة لهذه المحاضرة."), "sheet"); });
    if (opts.picker) act("ماذا أراجع اليوم؟", function () { ask(T("ماذا أراجع اليوم؟"), "ask"); });
    /* وضع المعلّم: خطة تغطي كل محاضرات المادة حتى الامتحان (بلا ملف محدد حتى يعمل الوكيل على المادة كلها) */
    if (opts.picker) act("خطة مذاكرة للمادة", function () {
      ask(current ? T("ابنِ لي خطة مذاكرة تغطي كل محاضرات مادة ") + current.course + T(" حتى الامتحان.") : T("ابنِ لي خطة مذاكرة تغطي كل محاضرات موادي حتى الامتحان."), "ask", { noFile: true });
    });
    card.appendChild(actions);

    /* المحادثات: جديدة أو سابقة محفوظة في حسابك */
    var conv = null;
    var bar = el("div", "ai-bar");
    var bNew = el("button", "btn btn-secondary btn-sm", T("محادثة جديدة")); bNew.type = "button";
    var past = el("select", "field ai-past"); past.setAttribute("aria-label", T("المحادثات السابقة"));
    past.appendChild(el("option", "", T("المحادثات السابقة")));
    bar.appendChild(bNew); bar.appendChild(past);
    card.appendChild(bar);
    var pastLoaded = false;
    function loadPast() {
      if (pastLoaded) return; pastLoaded = true;
      fetch("api/assistant/conversations", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : { items: [] }; }).then(function (j) {
        (j.items || []).forEach(function (c) { var o = el("option", "", c.title || T("محادثة")); o.value = c.id; past.appendChild(o); });
      }).catch(function () { pastLoaded = false; });
    }
    past.addEventListener("focus", loadPast); past.addEventListener("pointerdown", loadPast);
    bNew.addEventListener("click", function () { if (busy) return; conv = null; history = []; log.textContent = ""; past.value = ""; input.focus(); });
    past.addEventListener("change", function () {
      if (!past.value || busy) return;
      var id = past.value;
      fetch("api/assistant/conversations/" + encodeURIComponent(id), { credentials: "same-origin" }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j.ok) return;
        conv = id; history = []; log.textContent = "";
        (j.messages || []).forEach(function (m) {
          if (m.role === "user") add("ai-user").appendChild(document.createTextNode(m.content));
          else { var b = add("ai-bot"); var body = el("div", "ai-body"); b.appendChild(body); render(body, m.content); showSources(b, m.sources); tools(b, m.content); }
        });
      });
    });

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
    var stop = el("button", "btn btn-secondary ai-stop", T("إيقاف")); stop.type = "button"; stop.hidden = true;
    /* إرفاق صورة: سؤال امتحان أو شكل أو جدول من الكاميرا أو المعرض */
    var picked = null;
    var fileIn = el("input"); fileIn.type = "file"; fileIn.accept = "image/*"; fileIn.hidden = true;
    var clip_ = el("button", "btn btn-secondary ai-attach", "📎"); clip_.type = "button";
    clip_.title = T("أرفق صورة"); clip_.setAttribute("aria-label", T("أرفق صورة"));
    var chip = el("div", "ai-pic"); chip.hidden = true;
    function clearPic() { picked = null; chip.hidden = true; chip.textContent = ""; fileIn.value = ""; }
    clip_.addEventListener("click", function () { if (!busy) fileIn.click(); });
    fileIn.addEventListener("change", function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      if (!/^image\//.test(f.type)) { clearPic(); return; }
      shrinkImage(f).then(function (url) {
        picked = url; chip.textContent = "";
        var im = el("img"); im.src = url; im.alt = T("الصورة المرفقة"); chip.appendChild(im);
        var x = el("button", "ai-pic-x", "✕"); x.type = "button"; x.setAttribute("aria-label", T("احذف الصورة"));
        x.addEventListener("click", clearPic); chip.appendChild(x);
        chip.hidden = false; input.focus();
      }, function () { clearPic(); });
    });
    form.appendChild(label); form.appendChild(chip); form.appendChild(input); form.appendChild(fileIn);
    var btnRow = el("div", "ai-row"); btnRow.appendChild(send); btnRow.appendChild(stop); btnRow.appendChild(clip_); form.appendChild(btnRow);
    var busy = false, ctl = null;
    stop.addEventListener("click", function () { if (ctl) ctl.abort(); });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : send.click(); } });
    card.appendChild(log); card.appendChild(form);
    root.appendChild(card);

    function hasLecture() { return !!(current || opts.context); }
    function sync() { bQuiz.disabled = bCards.disabled = bSheet.disabled = !hasLecture(); }
    sync();

    function add(cls, text) {
      var m = el("div", "ai-msg " + cls);
      if (text) m.appendChild(document.createTextNode(text));
      log.appendChild(m);
      log.scrollTop = log.scrollHeight;
      return m;
    }
    function fail(m, text) { m.className = "ai-msg ai-err"; m.textContent = text; }

    function showItems(box, mode, items, fileUrl) {
      var fileNow = fileUrl ? { url: new URL(fileUrl, location.href).href } : current;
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
      if (fileNow && fileNow.url) {
        var row = el("div", "ai-save");
        var sv = el("button", "btn btn-primary btn-sm", T("احفظها في أدوات الدراسة لهذا الملف")); sv.type = "button";
        var openA = el("a", "btn btn-secondary btn-sm", T("افتح الملف في القارئ"));
        openA.href = "pdf-notes.html?file=" + encodeURIComponent(fileNow.url);
        sv.addEventListener("click", function () {
          var done = saveToStudy(fileNow.url, mode, items);
          sv.disabled = true;
          sv.textContent = done ? T("حُفظت ✓ تجدها في أدوات الدراسة داخل القارئ") : T("تعذّر الحفظ على هذا الجهاز");
        });
        row.appendChild(sv); row.appendChild(openA); box.appendChild(row);
      }
    }

    /* المصادر: المحاضرات والصفحات التي اعتمد عليها الجواب (روابط تفتح المادة) */
    function showSources(box, list) {
      var old = box.querySelector(".ai-sources"); if (old) old.remove();
      if (!list || !list.length) return;
      var seen = {}, wrap = el("div", "ai-sources");
      wrap.appendChild(el("span", "ai-sources-h", T("المصادر:")));
      list.forEach(function (s) {
        var label = s.site ? T("دليل Medixa") : s.course + (s.number ? " · " + T("محاضرة") + " " + s.number : "") + (s.page ? " · " + T("ص") + " " + s.page : "");
        if (seen[label]) return; seen[label] = 1;
        var a = el("a", "ai-src", (s.n ? "م" + s.n + " · " : "") + label); a.href = s.href; if (s.title) a.title = s.title;
        wrap.appendChild(a);
      });
      box.appendChild(wrap);
    }
    /* أدوات تحت الجواب: نسخ، واقتراحات تكمل الحديث عن المحاضرة المذكورة */
    function tools(box, text, sources) {
      var row = el("div", "ai-tools");
      var cp = el("button", "ai-chip", T("نسخ")); cp.type = "button";
      cp.addEventListener("click", function () {
        var ok = function () { cp.textContent = T("نُسخ ✓"); setTimeout(function () { cp.textContent = T("نسخ"); }, 1500); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () {}); 
      });
      row.appendChild(cp);
      var lec = (sources || []).filter(function (s) { return !s.site && s.number; })[0];
      if (lec) {
        var name = lec.course + " — " + T("محاضرة") + " " + lec.number;
        [["اختبرني عليها", "اختبرني بخمسة أسئلة على "], ["لخّصها", "لخّص لي "]].forEach(function (x) {
          var c = el("button", "ai-chip", T(x[0])); c.type = "button"; c.title = name;
          c.addEventListener("click", function () { ask(T(x[1]) + name + (lec.title ? ": " + lec.title : ""), "ask"); });
          row.appendChild(c);
        });
      }
      box.appendChild(row);
    }
    /* ورقة المذاكرة: تُعرض كاملة مع نسخ و«اختبرني عليها» */
    function showSheet(box, text, src) {
      box.textContent = "";
      var name = src ? src.course + (src.number ? " — " + T("محاضرة") + " " + src.number : "") : "";
      box.appendChild(el("p", "ai-sheet-h", T("ورقة مذاكرة") + (name ? ": " + name : "")));
      var body = el("div", "ai-body"); box.appendChild(body); render(body, String(text || ""));
      var row = el("div", "ai-tools");
      var cp = el("button", "ai-chip", T("نسخ")); cp.type = "button";
      cp.addEventListener("click", function () {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { cp.textContent = T("نُسخ ✓"); }, function () {});
      });
      row.appendChild(cp);
      if (name) {
        var qz = el("button", "ai-chip", T("اختبرني عليها")); qz.type = "button";
        qz.addEventListener("click", function () { ask(T("اختبرني بخمسة أسئلة مثل أسئلة الدكتور على ") + name, "ask"); });
        row.appendChild(qz);
      }
      box.appendChild(row);
    }
    /* خطوات الوكيل: ما يفعله الآن (يبحث، يقرأ، يصنع اختباراً) */
    function stepLine(stepsBox, st) {
      var key = st.tool + "|" + (st.what || "");
      var line = stepsBox.querySelector('[data-k="' + key.replace(/"/g, "") + '"]:not(.is-done)');
      if (!line) {
        line = el("div", "ai-step"); line.dataset.k = key.replace(/"/g, "");
        line.appendChild(el("span", "ai-step-dot"));
        var t = el("span", "ai-step-t"); plain(t, T(st.label) + (st.what ? ": " + st.what : "")); line.appendChild(t);
        stepsBox.appendChild(line); stepsBox.hidden = false;
      }
      if (st.state === "done") { line.classList.add("is-done"); if (st.info) line.appendChild(el("small", "ai-step-i", st.info)); }
    }

    function finishJson(res, wait, mode, q) {
      if (res.ok && res.j.items) showItems(wait, mode, res.j.items);
      else if (res.ok && res.j.answer && mode === "sheet") {
        wait.classList.add("ai-sheet");
        showSheet(wait, String(res.j.answer), current ? { course: current.course, number: current.number, title: current.title } : null);
      }
      else if (res.ok && res.j.answer) {
        wait.textContent = "";
        var body = el("div", "ai-body"); wait.appendChild(body);
        render(body, String(res.j.answer));
        showSources(wait, res.j.sources); tools(wait, String(res.j.answer), res.j.sources);
        history.push({ role: "user", content: q }, { role: "assistant", content: String(res.j.answer) });
        history = history.slice(-6);
      } else if (res.status === 401) {
        wait.className = "ai-msg ai-err"; wait.textContent = "";
        var a = el("a", "", T("سجّل الدخول لتستخدم المساعد الذكي"));
        a.href = "login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search);
        wait.appendChild(a);
      } else fail(wait, res.j.message || T("حدث خطأ، حاول مرة أخرى."));
      if (res.j && res.j.quota) note.textContent = T("المتبقي اليوم:") + " " + res.j.quota.remaining + " / " + res.j.quota.limit;
    }

    /* البث: الخطوات والكلمات تظهر فور وصولها */
    function readStream(r, wait, q) {
      var reader = r.body.getReader(), dec = new TextDecoder(), buf = "", text = "", sources = null, end = null, queued = false, closed = false;
      wait.textContent = "";
      var stepsBox = el("div", "ai-steps"); stepsBox.hidden = true; wait.appendChild(stepsBox);
      var body = el("div", "ai-body ai-typing"); wait.appendChild(body);
      body.appendChild(el("span", "ai-dots", T("جارٍ التفكير…")));
      function paint() { queued = false; if (closed) return; render(body, text); log.scrollTop = log.scrollHeight; }
      function onEvent(o) {
        if (o.sources) { sources = o.sources; }
        else if (o.step) { stepLine(stepsBox, o.step); log.scrollTop = log.scrollHeight; }
        else if (o.quiz) {
          var qb = el("div", "ai-msg ai-bot");
          log.insertBefore(qb, wait.nextSibling);
          showItems(qb, o.quiz.mode, o.quiz.items, o.quiz.file);
        }
        else if (o.sheet) {
          var sb = el("div", "ai-msg ai-bot ai-sheet");
          log.insertBefore(sb, wait.nextSibling);
          showSheet(sb, o.sheet.text, o.sheet.source);
        }
        else if (typeof o.d === "string") { text += o.d; if (!queued) { queued = true; (window.requestAnimationFrame || setTimeout)(paint); } }
        else if (o.reset) { text = ""; if (!queued) { queued = true; (window.requestAnimationFrame || setTimeout)(paint); } }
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
          closed = true; body.classList.remove("ai-typing");
          if (end && end.done && text) {
            render(body, text); showSources(wait, sources); tools(wait, text, sources);
            if (end.conversation) conv = end.conversation;
            history.push({ role: "user", content: q }, { role: "assistant", content: text }); history = history.slice(-6);
          } else fail(wait, (end && end.message) || T("حدث خطأ، حاول مرة أخرى."));
          if (end && end.quota) note.textContent = T("المتبقي اليوم:") + " " + end.quota.remaining + " / " + end.quota.limit;
        }, function (err) {
          closed = true; body.classList.remove("ai-typing");
          if (err && err.name === "AbortError") { render(body, text); body.appendChild(el("p", "ai-note", T("أوقفتَ الجواب."))); }
          else throw err;
        });
      }
      return pump();
    }

    function setBusy(on) {
      busy = on; send.disabled = on; send.hidden = on; stop.hidden = !on;
      bNew.disabled = past.disabled = clip_.disabled = on;
    }
    function ask(q, mode, how) {
      if (busy) return;
      var file = how && how.noFile ? null : current;
      var img = mode === "ask" ? picked : null;
      if (!q && !img) return;
      if (!q) q = T("اشرح لي ما في هذه الصورة.");
      var ub = add("ai-user"); ub.appendChild(document.createTextNode(q));
      if (img) { var th = el("img", "ai-user-pic"); th.src = img; th.alt = T("الصورة المرفقة"); ub.appendChild(th); clearPic(); }
      setBusy(true);
      var wait = add("ai-bot", file ? T("أقرأ ملف المحاضرة…") : T("جارٍ التفكير…"));
      ctl = window.AbortController ? new AbortController() : null;
      var pagesP = file ? pdfText(file.url).then(function (pg) { return pickPages(pg, q, mode !== "ask"); }, function () { return null; }) : Promise.resolve(null);
      var pageNo = !img && file && mode === "ask" ? pageAsked(q) : 0;
      var imgP = pageNo ? pageImage(file.url, pageNo).catch(function () { return null; }) : Promise.resolve(img);
      Promise.all([pagesP, imgP]).then(function (got) {
        var pages = got[0]; img = got[1];
        if (file && !pages) wait.textContent = T("تعذّرت قراءة الملف؛ سأجيب بلا نصه.");
        else if (file && !pages.length) wait.textContent = T("هذا الملف صور بلا نص قابل للقراءة؛ سأجيب بلا نصه.");
        else wait.textContent = T("جارٍ التفكير…");
        var streamIt = mode === "ask" && !!(window.ReadableStream && window.TextDecoder);
        return fetch("api/assistant/ask", {
          method: "POST", credentials: "same-origin", signal: ctl ? ctl.signal : undefined,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: q, mode: mode, lang: lang(), stream: streamIt, conversation: mode === "ask" ? conv : null,
            courseName: file ? file.course : (how && how.noFile ? "" : opts.courseName),
            lectureTitle: file ? file.title : opts.lectureTitle,
            pages: pages || [], context: (pages && pages.length) || (how && how.noFile) ? "" : opts.context,
            history: mode === "ask" ? history : [],
            image: img || undefined
          })
        });
      })
        .then(function (r) {
          if (r.ok && r.body && /event-stream/.test(r.headers.get("content-type") || "")) return readStream(r, wait, q);
          return r.json().catch(function () { return {}; }).then(function (j) { finishJson({ ok: r.ok, status: r.status, j: j }, wait, mode, q); });
        })
        .catch(function (err) {
          if (err && err.name === "AbortError") { if (!wait.querySelector(".ai-body")) fail(wait, T("أوقفتَ الجواب.")); }
          else fail(wait, T("تعذر الاتصال، تحقق من الإنترنت."));
        })
        .then(function () { ctl = null; setBusy(false); log.scrollTop = log.scrollHeight; });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = input.value.trim();
      if (!q && !picked) return;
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

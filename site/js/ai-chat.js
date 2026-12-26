/* js/ai-chat.js — المساعد الذكي.
   AIChat.mount(عنصر, opts) أو AIChat.popup(زر, opts).
   opts: title, note, placeholder, courseName, lectureTitle, context (ملخص نصي)، file (رابط PDF المحاضرة)، picker (قائمة اختيار المحاضرة).
   داخل قارئ PDF (assistant.html?in=reader): page() = رقم الصفحة الظاهرة، وsave(mode, items) = الحفظ عبر مخزن القارئ المفتوح.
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
  // لغة شرح المساعد: الإنجليزية افتراضياً، أو العربية مع المصطلحات. تُحفظ في حساب الطالب (ms.explain)
  function explainSet() { try { var v = JSON.parse(localStorage.getItem("ms.explain")); return v === "ar" || v === "en" ? v : undefined; } catch (e) { return undefined; } } // ما اختاره الطالب فعلاً
  function explainLang() { return explainSet() === "en" ? "en" : "ar"; } // العربية ما لم يختر الإنجليزية (مهارات التدريس)
  // وضع المعرفة: محاضراتي فقط، أو المعرفة الطبية العامة، أو الاثنان (الافتراضي). يلتزم به الخادم أيضاً
  var KMODE_LABEL = { source: "محاضراتي فقط", medical: "المعرفة الطبية", both: "محاضراتي + المعرفة الطبية" };
  // المساعد الجديد للمشرف وحده حتى يُقاس (والخادم يخبر بقية الحسابات المفتوحة لها في قائمة المحادثات)
  var EXPLAIN_LABEL = { en: "English", ar: "العربية مع المصطلحات" };
  var v14On = false;
  function kmode() { try { var v = JSON.parse(localStorage.getItem("ms.kmode")); return KMODE_LABEL[v] ? v : "both"; } catch (e) { return "both"; } }
  function setKmode(v) { try { localStorage.setItem("ms.kmode", JSON.stringify(KMODE_LABEL[v] ? v : "both")); } catch (e) { /* لا شيء */ } }
  function setExplain(v) { v = v === "ar" ? "ar" : "en"; if (window.MS && MS.save) MS.save("ms.explain", v); else try { localStorage.setItem("ms.explain", JSON.stringify(v)); } catch (e) { /* لا شيء */ } }

  /* نص عادي ← عقد DOM: المصطلحات اللاتينية في عناصر مستقلة حتى لا يختلط الاتجاه */
  function plain(parent, text) {
    text.split(LATIN).forEach(function (part, i) {
      if (!part) return;
      if (i % 2) parent.appendChild(el("span", "en", part));
      else parent.appendChild(document.createTextNode(part));
    });
  }
  function inline(parent, text) {
    // **غامق**، و*مائل* (كانت النجمة المفردة تظهر كما هي)، ورموز $…$ الرياضية تُكتب نصاً عادياً
    text = text.replace(/\$([^$\n]{1,40})\$/g, function (m, x) { return x.replace(/\\pi\s*/g, "π").replace(/[_{}\\]/g, ""); });
    text.split(/(\*\*[^*]+\*\*|(?:^|(?<=[\s(]))\*[^*\s][^*]*[^*\s]\*(?=[\s).,:;!?،]|$))/).forEach(function (seg) {
      if (!seg) return;
      if (/^\*\*[^*]+\*\*$/.test(seg)) { var s = el("strong"); plain(s, seg.slice(2, -2)); parent.appendChild(s); }
      else if (/^\*[^*]+\*$/.test(seg)) { var em = el("em"); plain(em, seg.slice(1, -1)); parent.appendChild(em); }
      else plain(parent, seg);
    });
  }
  function cells(line) { return line.replace(/^\||\|$/g, "").split("|").map(function (c) { return c.trim(); }); }
  function render(box, text) {
    box.textContent = "";
    // جواب إنجليزي في أغلبه: يُكتب من اليسار إلى اليمين
    var lat = (text.match(/[A-Za-z]/g) || []).length, arc = (text.match(/[\u0600-\u06FF]/g) || []).length;
    var ltr = lat > 40 && lat > arc * 2;
    box.dir = ltr ? "ltr" : ""; box.classList.toggle("ai-ltr", ltr);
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
      // «> جملة من الملف»: اقتباس (الخادم دقّقه بنص الصفحة قبل وصوله)
      var bq = /^>\s?(.*)$/.exec(line);
      if (bq) {
        list = null; if (!bq[1]) return;
        var qt = el("blockquote", "ai-quote"); qt.dir = "auto"; inline(qt, bq[1]); box.appendChild(qt); return;
      }
      var li = /^(?:[*-]|\d+[.)])\s+(.*)$/.exec(line);
      if (li) {
        if (!list) { list = el("ul", "ai-list"); box.appendChild(list); }
        var item = list.appendChild(el("li"));
        // نقطة فرعية (مسافتان أو أكثر قبل الشرطة) تظهر تحت أصلها بإزاحة
        if (/^(?: {2,}|\t)/.test(raw) && list.children.length > 1) item.className = "ai-sub";
        inline(item, li[1]);
        return;
      }
      list = null;
      var h = /^#{1,6}\s+(.*)$/.exec(line);
      if (h) { var hh = el("p", "ai-h"); inline(hh, h[1]); box.appendChild(hh); return; }
      var bare = line.replace(/\*\*/g, "");
      // سطر المصطلح الإنجليزي وحده: يظهر بارزاً من اليسار إلى اليمين
      if (!ltr && !ARABIC.test(bare) && /[A-Za-z]/.test(bare) && bare.length <= 90) { var tm = el("p", "ai-p ai-term"); tm.dir = "ltr"; tm.lang = "en"; tm.textContent = bare; box.appendChild(tm); return; }
      // سطور بعنوان (النطق، الشرح، حيلة الحفظ…): العنوان شارة صغيرة، وحيلة الحفظ في صندوق مميز
      var lb = LABELS.exec(bare) || LABELS_EN.exec(bare);
      if (lb) {
        var kind = /النطق|pronunc/i.test(lb[1]) ? "say" : /حيل|تذك|trick|mnemonic|remember/i.test(lb[1]) ? "tip" : /ملاحظ|انتب|note|careful/i.test(lb[1]) ? "note" : /مثال|example/i.test(lb[1]) ? "ex" : "def";
        var lp = el("p", "ai-p ai-lab ai-lab-" + kind); lp.dir = ltr ? "ltr" : "rtl";
        lp.appendChild(el("span", "ai-lbl", lb[1]));
        inline(lp, line.replace(/^\**[^:：]*[:：]\**\s*/, ""));
        box.appendChild(lp); return;
      }
      var p = el("p", "ai-p");
      inline(p, line);
      box.appendChild(p);
    });
    cites(box);
  }
  var ARABIC = /[\u0600-\u06FF]/;
  var LABELS = /^(النطق|الشرح|حيلة الحفظ|حيلة للحفظ|الحيلة|تذكّر|تذكر|ملاحظة|انتبه|مثال|التعريف)\s*[:：]/;
  var LABELS_EN = /^(Pronunciation|Memory trick|Mnemonic|Remember|Note|Careful|Example|Definition|Explanation)\s*:/i;
  /* «(م1، ص 2)» داخل الجواب ← شارة صغيرة واضحة */
  var CITE = /\((م\d+)\s*[،,]\s*(ص\s*\d+)\)/;
  function cites(box) {
    if (!document.createTreeWalker) return;
    var w = document.createTreeWalker(box, 4), nodes = [], n;
    while ((n = w.nextNode())) if (CITE.test(n.nodeValue)) nodes.push(n);
    nodes.forEach(function (t) {
      var parts = t.nodeValue.split(/\((م\d+)\s*[،,]\s*(ص\s*\d+)\)/), frag = document.createDocumentFragment();
      for (var i = 0; i < parts.length; i += 3) {
        if (parts[i]) frag.appendChild(document.createTextNode(parts[i]));
        if (i + 2 < parts.length) {
          // الشارة والنقطة بعدها في سطر واحد، فلا تبقى النقطة وحدها في أول السطر التالي
          var chip = el("span", "ai-cite", box.classList.contains("ai-ltr") ? "S" + parts[i + 1].replace(/\D/g, "") + " · p. " + parts[i + 2].replace(/\D/g, "") : parts[i + 1] + " · " + parts[i + 2].replace(/\s+/, " "));
          var nx = parts[i + 3] || "", pm = /^[.،,؛:!؟]+/.exec(nx);
          if (pm) { var keep = el("span", "ai-cite-w"); keep.appendChild(chip); keep.appendChild(document.createTextNode(pm[0])); frag.appendChild(keep); parts[i + 3] = nx.slice(pm[0].length); }
          else frag.appendChild(chip);
        }
      }
      t.parentNode.replaceChild(frag, t);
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
        var pdfs = (l.files || []).filter(function (x) { return !x.draft && isPdf(x); });
        // محاضرة لها شرح مخزّن: ملفها المشروح أولاً، لأن أرقام الصفحات في الشرح أرقام صفحاته
        var f = (l.deepFile && pdfs.filter(function (x) { return x.path === l.deepFile || String(x.url || "").indexOf("api/file/" + l.deepFile) >= 0; })[0]) || pdfs[0];
        if (!f) return;
        // محاضرة بعدة ملفات (مبيض، وخصية، وبول في محاضرة واحدة): كل ملف سطر، وإلا لا يصل الطالب إلى غير الأول
        [f].concat(pdfs.filter(function (x) { return x !== f; })).forEach(function (x) {
          out.push({ course: c.name, courseId: c.id, number: l.number, title: String(l.title || "").replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").trim(), part: pdfs.length > 1 ? String(x.label || "").trim() : "", url: fileHref(x) }); // علامات اتجاه مخفية في بعض العناوين
        });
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
  function pageNamed(q) {
    var m = /(?:صفحة|الصفحة|ص|page|p\.?)\s*(\d{1,3})/i.exec(String(q || ""));
    return m ? Number(m[1]) : 0;
  }
  function pageAsked(q) { return FIG.test(q) ? pageNamed(q) : 0; }

  /* ---------- الشرح المخزّن: «اشرح لي الصفحة 5» من ملف له شرح مكتوب ومراجع مسبقاً ----------
     يُعرض من data/study/<المادة>-<رقم المحاضرة>.js بلا طلب إلى الخادم، فلا ينتظر الطالب ولا يُحتسب من حدّه اليومي.
     المحاضرة تعلن ملفها المشروح في courses.js بـ deepFile (معرّف الملف المرفوع)، لأن أرقام الصفحات أرقام صفحاته. */
  var STORED_ASK = /(اشرح|إشرح|اشرحي|شرح|فهّمني|فهمني|افهمني|درّسني|درسني|علّمني|علمني|explain|teach)/i;
  // deepFile معرّف ملف مرفوع، أو مسار ملف في files/ (محاضرة ملفاتها في المستودع، مثل المحاضرة الأولى من الكلية)
  function deepIs(url, df) {
    url = String(url || ""); if (!df) return false;
    if (String(df).indexOf("/") < 0) return (/api\/file\/([\w-]+)/.exec(url) || [])[1] === df;
    var enc = String(df).split("/").map(encodeURIComponent).join("/"), u = url.split(/[?#]/)[0];
    return u.slice(-enc.length - 1) === "/" + enc || u.slice(-String(df).length - 1) === "/" + df;
  }
  function storedLecture(url) {
    var hit = null;
    if (!url || typeof COURSES === "undefined") return null;
    COURSES.forEach(function (c) { (c.lectures || []).forEach(function (l) { if (l.study && deepIs(url, l.deepFile)) hit = { key: c.id + "-" + l.number, id: c.id, number: l.number }; }); });
    return hit;
  }
  function loadStudy(key) {
    return new Promise(function (done) {
      if (window.STUDY && window.STUDY[key]) { done(window.STUDY[key]); return; }
      var app = document.querySelector('script[src*="js/app.js"]');
      var ver = app && /[?&]v=([\w.-]+)/.exec(app.getAttribute("src"));
      var s = document.createElement("script");
      s.src = "data/study/" + key + ".js" + (ver ? "?v=" + ver[1] : "");
      s.onload = function () { done((window.STUDY && window.STUDY[key]) || null); };
      s.onerror = function () { done(null); };
      document.head.appendChild(s);
    });
  }
  /* مواضيع الصفحة n، ومن كل موضوع معلومات تلك الصفحة (والمعلومة بلا رقم صفحة تخص صفحات موضوعها كلها) */
  function pageTopics(data, n) {
    return ((data && data.topics) || []).filter(function (t) { return (t.pages || []).indexOf(n) >= 0; }).map(function (t) {
      return { t: t, facts: (t.facts || []).filter(function (f) { return !f.page || f.page === n; }) };
    }).filter(function (x) { return x.facts.length; });
  }
  var STORED_LINES = [["why", "لماذا يحدث هذا"], ["steps", "خطوة خطوة"], ["clinical", "سريرياً"], ["confuse", "لا تخلط"], ["exam", "في الامتحان"]];
  function enLine(cls, text) { var p = el("p", cls, text); p.dir = "ltr"; p.lang = "en"; return p; }
  function arLine(tag, cls, text) { var p = el(tag, cls, text); p.dir = "rtl"; return p; }
  function renderStored(box, tops, n, lec, data) {
    box.classList.add("ai-stored");
    box.appendChild(arLine("p", "ai-st-head", "شرح الصفحة " + n + " من ملف المحاضرة"));
    var mark = !!(data && data.markAdd);
    box.appendChild(arLine("p", "ai-st-note", mark ? "شرح مكتوب مسبقاً لهذا الملف، فيظهر فوراً ولا يُحتسب من حدّك اليومي. الجملة الإنجليزية ومعناها من الملف، وما عليه «إضافة» تفسير من خارجه." : "مكتوب ومراجع مسبقاً من ملف الدكتور وكتاب جايتون، فيظهر فوراً ولا يُحتسب من حدّك اليومي."));
    tops.forEach(function (x) {
      var sec = el("section", "ai-st-topic");
      sec.appendChild(enLine("ai-st-term", x.t.term));
      sec.appendChild(arLine("p", "ai-st-title", x.t.title));
      x.facts.forEach(function (f) {
        var card = el("div", "ai-st-fact");
        card.appendChild(enLine("ai-st-en", f.en));
        card.appendChild(arLine("p", "ai-st-ar", f.ar));
        if (f.src === "guyton" || f.check) {
          var tags = el("p", "ai-st-tags");
          if (f.src === "guyton") tags.appendChild(el("span", "ai-st-tag", "فيها إضافة من جايتون"));
          if (f.check) tags.appendChild(el("span", "ai-st-tag is-check", "فيها شرح من خارج الملفين"));
          card.appendChild(tags);
        }
        STORED_LINES.forEach(function (k) {
          var v = f[k[0]];
          if (!v) return;
          var d = el("div", "ai-st-line ai-st-" + k[0]);
          var lb = arLine("span", "ai-st-label", k[1]);
          if (mark && (f.own || []).indexOf(k[0]) < 0) lb.appendChild(el("span", "ai-st-add", "إضافة")); // ليس من ملف المحاضرة
          d.appendChild(lb);
          if (Array.isArray(v)) { var ol = arLine("ol", "ai-st-steps", null); v.forEach(function (s) { ol.appendChild(arLine("li", "", s)); }); d.appendChild(ol); }
          else d.appendChild(arLine("p", "", v));
          card.appendChild(d);
        });
        var tr = el("div", "ai-st-line ai-st-trick");
        tr.appendChild(arLine("span", "ai-st-label", "حيلة الحفظ"));
        tr.appendChild(arLine("p", "", f.trick));
        card.appendChild(tr);
        sec.appendChild(card);
      });
      (x.t.quiz || []).slice(0, 3).forEach(function (qz) {
        var det = el("details", "ai-st-quiz");
        var sum = el("summary", "", qz.q); sum.dir = "ltr"; sum.lang = "en"; det.appendChild(sum);
        var ol = el("ol", "ai-st-opts"); ol.dir = "ltr"; ol.type = "A";
        qz.options.forEach(function (o) { ol.appendChild(el("li", "", o)); });
        det.appendChild(ol);
        det.appendChild(arLine("p", "ai-st-label", "الجواب"));
        det.appendChild(enLine("ai-st-en", qz.options[qz.answer]));
        det.appendChild(arLine("p", "ai-st-ar", qz.why));
        sec.appendChild(det);
      });
      box.appendChild(sec);
    });
    var a = el("a", "ai-st-more", "افتح المحاضرة كاملة في «ذاكرها خطوة بخطوة»");
    a.href = "study.html?id=" + encodeURIComponent(lec.id) + "&lec=" + lec.number;
    a.dir = "rtl";
    box.appendChild(a);
  }
  function storedSummary(tops, n) {
    return ("شرحت الصفحة " + n + " من الشرح المخزّن: " + tops.map(function (x) { return x.t.title + ". " + x.facts.map(function (f) { return f.ar; }).join(" "); }).join(" ")).slice(0, 1500);
  }
  /* سؤال عربي بلا رقم صفحة («ليش يقل الصوديوم بالقطعة القريبة؟») لا يطابق نص الملف الإنجليزي؛ الشرح المخزّن بالعربية،
     فنجد منه الموضوع الأقرب وصفحاته بدل إعادة صفحات السؤال السابق */
  var ST_STOP = /^(ليش|لماذا|ليه|لازم|يكون|تكون|شنو|شو|ماهو|ماهي|اشرح|الشرح|شرح|اعد|اعيد|كمل|فهمني|افهمني|عن|في|من|الى|على|هذا|هذه|ذلك|كيف|متى|وين|اين|اكو|هل|يعني|بس|مثل|حتى|اذا|لو|عند|بين|مع|كل|بعد|قبل|كثير|قليل|يصير|صار|يحدث|يحصل|قطع|قطعه|جزء|منطقه|what|why|how|the|and|for|with|from|does|this|that|explain)$/;
  function stNorm(x) { return String(x || "").toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه"); }
  // أسماء أجزاء الكلية بالعامية والفصحى ← كلمة المصطلح الإنجليزي في الشرح المخزّن
  var ST_SYN = [[/قريب|داني/, "proximal"], [/بعيد|قاصي/, "distal"], [/هنل/, "henle"], [/بيني|مقحم/, "intercalated"], [/رئيسي/, "principal"], [/عتب/, "threshold"], [/البوم|بومين/, "albumin"], [/رينين/, "renin"], [/انجيوتنس|انجيوتينس/, "angiotensin"], [/غلوكوز|كلوكوز|جلوكوز/, "glucose"], [/كرياتينين/, "creatinine"], [/بوتاسيوم/, "potassium"], [/مجمع|جامع/, "collecting"], [/كبيب/, "glomerul"], [/تصفي[ةه]|تصفيه|كليرنس/, "clearance"], [/ثيازيد/, "thiazide"], [/الدوستيرون|الدستيرون/, "aldosterone"], [/الحد الاقصى|اقصى نقل/, "maximum"]];
  function stWords(q) {
    var t = stNorm(q), out = t.split(/[^a-z0-9\u0621-\u064a]+/).map(function (w) { return w.replace(/^(وال|بال|كال|فال|لل|ال)(?=.{3,})/, "").replace(/(ه|ات|ين|ون)$/, function (m, x, i, str) { return str.length - m.length >= 3 ? "" : m; }); })
      .filter(function (w, i, a) { return w.length >= 3 && !ST_STOP.test(w) && a.indexOf(w) === i; });
    ST_SYN.forEach(function (s) { if (s[0].test(t) && out.indexOf(s[1]) < 0) out.push(s[1]); });
    return out;
  }
  /* محرك الشرح العميق: الصفحة التي قبل المطلوبة والتي بعدها، وعنوان القسم (أقرب شريحة عنوان قبلها) */
  function pageAround(all, got) {
    if (!all || !got || !got.length || got.length > 4) return {};
    var lo = Math.min.apply(null, got.map(function (x) { return x.p; })), hi = Math.max.apply(null, got.map(function (x) { return x.p; }));
    var before = all.filter(function (x) { return x.p < lo; }), after = all.filter(function (x) { return x.p > hi; });
    var head = before.slice(-6).reverse().filter(function (x) { return x.t.length < 90; })[0];
    return { around: before.slice(-1).concat(after.slice(0, 1)), section: head ? head.t : "" };
  }
  function storedPages(data, q) {
    var words = stWords(q), tops = (data && data.topics) || [], syn = ST_SYN.map(function (x) { return x[1]; }); // مصطلح الجزء المذكور يزن أكثر
    if (!words.length || !tops.length) return [];
    var blobs = tops.map(function (t) { return { t: t, head: stNorm(t.term + " " + t.title), body: stNorm((t.facts || []).map(function (f) { return [f.en, f.ar, f.why].join(" "); }).join(" ")) }; });
    // الكلمة الموجودة في كل المواضيع (امتصاص، صوديوم) لا تميّز؛ النادرة وكلمة العنوان تزن أكثر
    var idf = {}; words.forEach(function (w) { var df = blobs.filter(function (b) { return b.head.indexOf(w) !== -1 || b.body.indexOf(w) !== -1; }).length; idf[w] = df ? Math.log((blobs.length + 1) / df) : 0; });
    var best = null;
    blobs.forEach(function (b) {
      var hits = 0, sc = 0;
      words.forEach(function (w) { var inH = b.head.indexOf(w) !== -1, inB = b.body.indexOf(w) !== -1; if (inH || inB) { hits++; sc += idf[w] * (inH ? 2 : 1) * (syn.indexOf(w) >= 0 ? 1.5 : 1); } });
      var headHit = words.some(function (w) { return idf[w] > 1 && b.head.indexOf(w) !== -1; });
      if ((hits >= 2 || headHit) && sc > 0.5 && (!best || sc > best.sc + 1e-9 || (Math.abs(sc - best.sc) < 1e-9 && hits > best.hits))) best = { sc: sc, hits: hits, pages: b.t.pages || [] };
    });
    return best ? best.pages.slice(0, 4) : [];
  }
  /* السؤال العادي عن ملف له شرح مخزّن («ليش يقل الترشيح؟»): نرسل مع صفحات الملف شرح ميدكسا المراجع لتلك الصفحات،
     فيبني المساعد جوابه عليه (الآلية والسريري وما يُخلط به وحيلة الحفظ) بدل أن يعيد صياغة سطور الشريحة. */
  function storedContext(data, pages) {
    var nums = (pages || []).map(function (x) { return x.p; }), seen = {}, out = [];
    // الموضوع الذي يغطي أكثر الصفحات المختارة أولاً (الأنبوب القريب يغطي 10-12، وجيرانه صفحة واحدة)، فلا يقطعه الحد
    var tops = ((data && data.topics) || []).map(function (t) { return { t: t, c: (t.pages || []).filter(function (p) { return nums.indexOf(p) >= 0; }).length }; })
      .filter(function (x) { return x.c; }).sort(function (a, b) { return b.c - a.c; });
    tops.forEach(function (tc) {
      var n = nums.filter(function (p) { return (tc.t.pages || []).indexOf(p) >= 0; })[0];
      [{ t: tc.t, facts: (tc.t.facts || []).filter(function (f) { return !f.page || nums.indexOf(f.page) >= 0; }) }].forEach(function (x) {
        x.facts.forEach(function (f) {
          var k = x.t.id + "|" + (f.en || "").slice(0, 40);
          if (seen[k]) return; seen[k] = 1;
          var lines = ["[ص " + (f.page || n) + "] " + x.t.term + " — " + (f.en || ""), "الشرح: " + (f.ar || "")];
          [["why", "لماذا: "], ["steps", "خطوة خطوة: "], ["clinical", "سريرياً: "], ["confuse", "لا تخلط: "], ["exam", "في الامتحان: "]].forEach(function (k) {
            var v = f[k[0]];
            if (v) lines.push(k[1] + (Array.isArray(v) ? v.join(" ← ") : v) + (data.markAdd && (f.own || []).indexOf(k[0]) < 0 ? " (إضافة)" : ""));
          });
          if (f.trick) lines.push("حيلة الحفظ: " + f.trick);
          out.push(lines.join("\n"));
        });
      });
    });
    return out.join("\n\n").slice(0, 5000);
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
  // هل في السؤال كلمة من نص الملف؟ (بلاها pickPages يوزّع الميزانية على كل الصفحات)
  function pickHit(pages, question) {
    var total = pages.reduce(function (n, x) { return n + x.t.length; }, 0);
    if (total <= BUDGET) return true;
    var words = String(question || "").toLowerCase().split(/[^a-z0-9؀-ۿ]+/).filter(function (w) { return w.length > 2 && !STOP.test(w); });
    return pages.some(function (x) { var low = x.t.toLowerCase(); return words.some(function (w) { return low.indexOf(w) !== -1; }); });
  }
  function pickPages(pages, question, whole) {
    if (!pages.length) return [];
    var total = pages.reduce(function (n, x) { return n + x.t.length; }, 0);
    if (total <= BUDGET) return pages;
    var named = pageNamed(question);
    var words = String(question || "").toLowerCase().split(/[^a-z0-9؀-ۿ]+/).filter(function (w) { return w.length > 2 && !STOP.test(w); });
    var scored = pages.map(function (x) {
      var low = x.t.toLowerCase(), s = 0;
      words.forEach(function (w) { var i = low.indexOf(w); while (i !== -1) { s++; i = low.indexOf(w, i + w.length); } });
      return { x: x, s: x.p === named ? 1e6 : s }; // الصفحة المذكورة في السؤال أولاً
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
  /* session-parts: جلسة المذاكرة تمر على الملف أجزاءً متتالية، كل جزء صفحات متجاورة حتى نحو 4500 حرف (أربع صفحات على الأكثر)،
     والصفحات بلا نص تُتخطى. كل جزء طلب واحد. */
  function sessionParts(pages, budget, most) {
    budget = budget || 4500; most = most || 4;
    var parts = [], cur = [], used = 0;
    (pages || []).forEach(function (x) {
      var t = String(x && x.t || "").trim();
      if (t.length < 40) return;
      t = t.slice(0, budget);
      if (cur.length && (used + t.length > budget || cur.length >= most)) { parts.push(cur); cur = []; used = 0; }
      cur.push({ p: x.p, t: t }); used += t.length;
    });
    if (cur.length) parts.push(cur);
    return parts.slice(0, 40);
  }
  /* /session-parts */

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

  /* ---------- أيقونات صغيرة (SVG) ---------- */
  var ICONS = {
    menu: "M4 6h16M4 12h16M4 18h10",
    edit: "M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4",
    plus: "M12 5v14M5 12h14",
    send: "M12 19V5M5 12l7-7 7 7",
    stop: "M7 7h10v10H7z",
    close: "M6 6l12 12M18 6L6 18",
    search: "M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4",
    dots: "M5 12h.01M12 12h.01M19 12h.01",
    pin: "M9 4h6l-1 6 4 3H6l4-3-1-6zM12 13v7",
    trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
    book: "M5 4h10a3 3 0 013 3v13H8a3 3 0 01-3-3V4zM5 17a3 3 0 013-3h10",
    image: "M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4M15 9h.01",
    quiz: "M9 9a3 3 0 115 2c-1 1-2 1.5-2 3M12 17h.01M12 3a9 9 0 100 18 9 9 0 000-18z",
    cards: "M4 7h12v12H4zM8 3h12v12",
    sheet: "M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3",
    plan: "M4 6h16v14H4zM4 10h16M9 3v4M15 3v4",
    past: "M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z",
    today: "M5 12l4 4 10-10",
    back: "M15 6l-6 6 6 6",
    copy: "M9 9h11v11H9zM5 15H4V4h11v1",
    up: "M7 11v9H4v-9h3zM7 11l4-7c1.5 0 2.5 1 2 3l-1 3h6c1 0 2 1 1.7 2.2l-1.8 6.6c-.2.7-.9 1.2-1.6 1.2H7",
    down: "M7 13V4H4v9h3zM7 13l4 7c1.5 0 2.5-1 2-3l-1-3h6c1 0 2-1 1.7-2.2l-1.8-6.6C17.7 4.5 17 4 16.3 4H7",
    down2: "M12 5v14M6 13l6 6 6-6",
    chev: "M6 9l6 6 6-6",
    redo: "M20 12a8 8 0 11-2.3-5.7M20 4v5h-5",
    mistakes: "M12 3a9 9 0 100 18 9 9 0 000-18zM9 9l6 6M15 9l-6 6",
    check: "M4 12l5 5L20 6",
    gauge: "M4 18a8 8 0 1116 0M12 18l4-5",
    alert: "M12 8v5M12 16.5h.01M12 3a9 9 0 100 18 9 9 0 000-18z",
    arrow: "M15 6l-6 6 6 6",
    spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6",
    chat: "M5 5h14v10H9l-4 4V5z",
    bulb: "M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z",
    home: "M4 11l8-7 8 7M6 10v10h12V10"
  };
  function ico(name) {
    var ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "ai-ico");
    p.setAttribute("d", ICONS[name] || ""); s.appendChild(p); return s;
  }
  function iconBtn(name, label, cls) {
    var b = el("button", "ai-ib" + (cls ? " " + cls : "")); b.type = "button";
    b.setAttribute("aria-label", T(label)); b.title = T(label); b.appendChild(ico(name)); return b;
  }
  function isAdmin() {
    try { var u = JSON.parse(localStorage.getItem("ms.userCache") || "null"); return !!(u && u.role === "admin"); } catch (e) { return false; }
  }
  /* نقاط الضعف: كل خطأ في اختبار يُحفظ في حساب الطالب، وكل إجابة صحيحة تُحتسب في مراجعته (إجابتان ← أُتقن) */
  function noteAnswer(it, right, file, course) {
    if (!it || !it.options) return;
    fetch("api/assistant/mistakes", {
      method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ item: { q: it.q, options: it.options, correct: it.correct, why: it.why || "", page: it.page || null }, right: right, file: file || it.file || null, course: course || it.course || null })
    }).catch(function () {});
  }
  function firstName() {
    try { var u = JSON.parse(localStorage.getItem("ms.userCache") || "null"); return u && u.name ? String(u.name).split(" ")[0] : ""; } catch (e) { return ""; }
  }
  /* تجميع المحادثات حسب التاريخ مثل القوائم المعتادة: اليوم، أمس، آخر 7 أيام، أقدم */
  function dayGroup(ts, now) {
    var d = new Date(ts), n = new Date(now);
    var start = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
    if (ts >= start) return "اليوم";
    if (ts >= start - 864e5) return "أمس";
    if (ts >= start - 7 * 864e5) return "آخر 7 أيام";
    return d.getFullYear() === n.getFullYear() ? "هذا العام" : "أقدم";
  }

  function mount(root, opts) {
    opts = opts || {};
    root.hidden = false;
    var history = [];
    // جواب من بيانات الطالب الخاصة (درجاته ورسائله): لا يرجع إلى أي نموذج في الأسئلة التالية
    var PRIV_STUB = "[جواب من بيانات ميدكسا الخاصة بالطالب، عُرض له ولا يُرسل هنا]";
    var current = opts.file ? { url: opts.file, course: opts.courseName || "", title: opts.lectureTitle || "" } : null;
    var lastPick = null; // صفحات السؤال السابق من الملف نفسه، لـ«اعد الشرح» و«كمل»
    var conv = null, busy = false, ctl = null, picked = null, convs = [], convsLoaded = false, gen = 0;
    // جواب جارٍ ثم «محادثة جديدة» أو فتح محادثة أخرى: نوقفه ولا نترك نتيجته تدخل المحادثة الجديدة
    function dropCurrent() { setQueued(null); if (!busy) return; gen++; if (ctl) ctl.abort(); ctl = null; setBusy(false); }
    var queued = null;
    function setQueued(q) {
      queued = q || null; queuedBox.textContent = "";
      if (queued) {
        queuedBox.appendChild(el("span", "ai-queued-h", T("يُرسل بعد الجواب:")));
        var qt = el("span", "ai-queued-t", queued); qt.dir = "auto"; queuedBox.appendChild(qt);
        var qx = el("button", "ai-queued-x"); qx.type = "button"; qx.setAttribute("aria-label", T("إلغاء السؤال المنتظر")); qx.title = T("إلغاء"); qx.appendChild(ico("close"));
        qx.addEventListener("click", function () { var back = queued; setQueued(null); if (!input.value.trim()) { input.value = back; grow(); } focusInput(); });
        queuedBox.appendChild(qx);
      }
      queuedBox.hidden = !queued; busyRow.hidden = stop.hidden && queuedBox.hidden;
    }
    function flushQueued() { if (!queued || busy) return; var q = queued; setQueued(null); ask(q, "ask"); }

    /* ===== الهيكل: قائمة المحادثات + المحادثة ===== */
    var app = el("div", "ai-app" + (opts.full ? " ai-full" : ""));
    var side = el("aside", "ai-side"); side.setAttribute("aria-label", T("المحادثات"));
    var scrim = el("div", "ai-scrim");
    var main = el("section", "ai-main");
    app.appendChild(side); app.appendChild(scrim); app.appendChild(main);
    root.appendChild(app);

    // القائمة الجانبية
    var sideHead = el("div", "ai-side-head");
    var brand = el("div", "ai-brand"); brand.appendChild(el("span", "ai-mark", "M")); brand.appendChild(el("strong", "", T("مساعد Medixa")));
    var sideClose = iconBtn("close", "إغلاق القائمة", "ai-side-x");
    sideHead.appendChild(brand); sideHead.appendChild(sideClose);
    var newBtn = el("button", "ai-new"); newBtn.type = "button"; newBtn.appendChild(ico("edit")); newBtn.appendChild(el("span", "", T("محادثة جديدة")));
    var searchWrap = el("label", "ai-search"); searchWrap.appendChild(ico("search"));
    var search = el("input"); search.type = "search"; search.placeholder = T("ابحث في محادثاتك"); search.setAttribute("aria-label", T("ابحث في محادثاتك"));
    searchWrap.appendChild(search);
    var list = el("div", "ai-convs"); list.setAttribute("role", "list");
    side.appendChild(sideHead); side.appendChild(newBtn); side.appendChild(searchWrap); side.appendChild(list);
    if (isAdmin()) {
      var adminBtn = el("button", "ai-admin"); adminBtn.type = "button"; adminBtn.appendChild(ico("gauge")); adminBtn.appendChild(el("span", "", T("أدوات المشرف")));
      adminBtn.addEventListener("click", function (e) { e.stopPropagation(); openSide(false); showMenu(true, e.detail === 0, "admin"); });
      side.appendChild(adminBtn);
    }
    var me = firstName();
    if (me || opts.home) {
      var foot = el("div", "ai-side-foot");
      if (me) { var av = el("span", "ai-av", me.charAt(0)); foot.appendChild(av); var nm = el("span", "ai-me", me); nm.dir = "auto"; foot.appendChild(nm); }
      if (opts.home) { var hm = el("a", "ai-ib ai-side-home"); hm.href = opts.home; hm.setAttribute("aria-label", T("الرئيسية")); hm.title = T("الرئيسية"); hm.appendChild(ico("home")); foot.appendChild(hm); }
      side.appendChild(foot);
    }

    // الرأس
    var top = el("div", "ai-top");
    var histBtn = iconBtn("menu", "المحادثات السابقة", "ai-hist");
    var titleEl = el("div", "ai-ttl"); titleEl.dir = "auto"; titleEl.setAttribute("data-brand", T("مساعد Medixa"));
    var newTop = iconBtn("edit", "محادثة جديدة", "ai-new-top");
    if (opts.home) { var homeA = el("a", "ai-ib ai-home"); homeA.href = opts.home; homeA.setAttribute("aria-label", T("الرئيسية")); homeA.title = T("الرئيسية"); homeA.appendChild(ico("back")); top.appendChild(homeA); }
    top.appendChild(histBtn); top.appendChild(titleEl); top.appendChild(newTop);
    main.appendChild(top);

    // المحادثة
    var scroller = el("div", "ai-scroll");
    var hero = el("div", "ai-hero");
    var greet = el("div", "ai-greet");
    greet.appendChild(el("span", "ai-mark ai-mark-lg", "M"));
    var h = new Date().getHours(), name = firstName();
    var hello = el("h2", "ai-hello", (h >= 5 && h < 12 ? T("صباح الخير") : T("مساء الخير")) + (name ? T("، ") + name : ""));
    hello.dir = "auto";
    greet.appendChild(hello);
    hero.appendChild(greet);
    var sub = el("p", "ai-sub", opts.lectureTitle ? T("اسألني عن هذه المحاضرة:") + " " + opts.lectureTitle : T(opts.placeholderHero || "كيف أساعدك في مذاكرتك اليوم؟"));
    sub.dir = "auto";
    hero.appendChild(sub);
    // نقطة البداية: بطاقات سريعة + آخر المحادثات (تحت صندوق الكتابة في الشاشة الواسعة، وتحت التحية في الهاتف)
    var starters = el("div", "ai-start");
    var sugg = el("div", "ai-sugg");
    var recent = el("div", "ai-recent"); recent.hidden = true;
    starters.appendChild(sugg); starters.appendChild(recent);
    hero.appendChild(starters);
    var log = el("div", "ai-log"); log.setAttribute("aria-live", "polite");
    scroller.appendChild(hero); scroller.appendChild(log);
    main.appendChild(scroller);

    // صندوق الكتابة
    var dock = el("div", "ai-dock");
    var ctxRow = el("div", "ai-ctx");
    var lecChip = el("div", "ai-lec"); lecChip.hidden = true;
    var chip = el("div", "ai-pic"); chip.hidden = true;
    ctxRow.appendChild(chip);
    var form = el("form", "ai-form ai-composer");
    var label = el("label", "ai-label ai-sr", T("اكتب سؤالك"));
    var input = el("textarea", "ai-input");
    input.rows = 1; input.maxLength = 500; input.dir = "auto";
    input.id = "aiQuestion" + Math.floor(Math.random() * 1e6); label.htmlFor = input.id;
    input.placeholder = T(opts.placeholder || "اسأل أي سؤال في موادك…");
    var toolsBtn = iconBtn("plus", "الأدوات", "ai-plus"); toolsBtn.setAttribute("aria-haspopup", "menu"); toolsBtn.setAttribute("aria-expanded", "false");
    var send = el("button", "ai-send"); send.type = "submit"; send.setAttribute("aria-label", T("إرسال")); send.title = T("إرسال"); send.appendChild(ico("send"));
    // زر الإيقاف في مكان مستقل فوق صندوق الكتابة، فلا يُضغط بدل «إرسال» (زر الإرسال يبقى في مكانه أثناء الجواب)
    var busyRow = el("div", "ai-busy"); busyRow.hidden = true;
    var stop = el("button", "ai-stop"); stop.type = "button"; stop.setAttribute("aria-label", T("إيقاف الجواب")); stop.appendChild(ico("stop")); stop.appendChild(el("span", "", T("إيقاف الجواب"))); stop.hidden = true;
    // سؤال كُتب أثناء الجواب: ينتظر ويُرسل بعده، ويمكن إلغاؤه
    var queuedBox = el("div", "ai-queued"); queuedBox.hidden = true; queuedBox.setAttribute("role", "status");
    busyRow.appendChild(stop); busyRow.appendChild(queuedBox);
    var fileIn = el("input"); fileIn.type = "file"; fileIn.accept = "image/*"; fileIn.hidden = true;
    form.appendChild(label); form.appendChild(input); form.appendChild(toolsBtn); form.appendChild(lecChip); form.appendChild(send); form.appendChild(fileIn);
    var note = el("p", "ai-note", T(opts.note || "قد يخطئ المساعد؛ راجع الملف للتأكد."));
    // الوضع الحالي ظاهر دائماً، والضغط عليه يفتح القائمة لتغييره
    var modeBtn = el("button", "ai-mode"); modeBtn.type = "button";
    function showMode() { modeBtn.textContent = T("المصدر: ") + T(KMODE_LABEL[kmode()]); modeBtn.setAttribute("aria-label", T("مصدر المعرفة: ") + T(KMODE_LABEL[kmode()]) + T("، اضغط للتغيير")); }
    showMode();
    modeBtn.hidden = !(isAdmin() || v14On);
    modeBtn.addEventListener("click", function (e) { e.stopPropagation(); if (menu.hidden || view !== "answer") showMenu(true, e.detail === 0, "answer"); else showMenu(false); });
    dock.appendChild(busyRow); dock.appendChild(ctxRow); dock.appendChild(form); dock.appendChild(modeBtn); dock.appendChild(note);
    main.appendChild(dock);

    // قائمة الأدوات (زر +)
    var menu = el("div", "ai-menu"); menu.setAttribute("role", "menu"); menu.hidden = true;
    main.appendChild(menu);
    // اختيار المحاضرة
    var pickSheet = el("div", "ai-pickbox"); pickSheet.hidden = true;
    main.appendChild(pickSheet);

    // نتبع الجواب للأسفل فقط إن كان الطالب عند آخر الصفحة؛ إن صعد ليقرأ لا نسحبه، ويظهر زر «إلى الأسفل»
    function nearEnd() { return scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 140; }
    function toEnd(force) { if (force === true || nearEnd()) scroller.scrollTop = scroller.scrollHeight; jumpShow(); }
    var jump = el("button", "ai-jump"); jump.type = "button"; jump.setAttribute("aria-label", T("إلى آخر المحادثة")); jump.title = T("إلى آخر المحادثة"); jump.appendChild(ico("down2")); jump.hidden = true;
    main.appendChild(jump);
    function jumpShow() { jump.hidden = app.classList.contains("ai-empty") || nearEnd(); }
    jump.addEventListener("click", function () { scroller.scrollTop = scroller.scrollHeight; jumpShow(); });
    /* طلب زيادة حد الأسئلة: نص حالته، وزر الطلب حين تنفد الأسئلة. المشرف وحده يقرر */
    function reqText(r) {
      if (!r) return "";
      if (r.status === "open") return T("أُرسل طلبك لزيادة الحد، وينتظر قرار المشرف.");
      if (r.status === "approved") return r.open ? T("قُبل طلبك: أسئلتك الآن بلا حد شخصي.") : T("قُبل طلبك: صار حدك") + " " + r.granted + " " + T("سؤالاً يومياً.");
      return T("لم يُقبل طلب زيادة الحد هذه المرة، ويبقى حدك كما هو.");
    }
    function limitAsk(m, j) {
      var box = el("div", "ai-limit-req"); box.dir = "auto";
      if (j.request) { box.appendChild(el("p", "ai-limit-st", reqText(j.request))); m.appendChild(box); return; }
      if (!j.can_request) return;
      var b = el("button", "ai-chip ai-limit-btn", T("اطلب زيادة حد الأسئلة")); b.type = "button";
      var st = el("p", "ai-limit-st", T("يصل طلبك إلى المشرف، وهو يقرر. لا يتغير حدك قبل قراره."));
      b.addEventListener("click", function () {
        b.disabled = true; st.textContent = T("أرسل الطلب…");
        fetch("api/assistant/limit-request", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: "{}" })
          .then(function (r) { return r.json().catch(function () { return {}; }); })
          .then(function (r) {
            if (r && r.ok && r.request) { b.remove(); st.textContent = reqText(r.request); }
            else { b.disabled = false; st.textContent = (r && r.message) || T("تعذر إرسال الطلب، حاول مرة أخرى."); }
          }, function () { b.disabled = false; st.textContent = T("تعذر الاتصال، تحقق من الإنترنت."); });
      });
      box.appendChild(b); box.appendChild(st); m.appendChild(box);
    }
    // قرار المشرف في طلب حديث: يظهر سطراً واحداً تحت مربع الكتابة مرة واحدة
    function checkRequest() {
      if (!window.fetch) return;
      fetch("api/assistant/limit-request", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        var r = j && j.request; if (!r) return;
        var key = "ms.aiLimitSeen", seen = ""; try { seen = localStorage.getItem(key) || ""; } catch (e) { /* خاص */ }
        if (r.status === "open" || (r.handled_at && r.handled_at > Date.now() - 3 * 864e5 && seen !== String(r.id))) {
          note.textContent = reqText(r); note.classList.toggle("is-quota", r.status === "refused");
          if (r.status !== "open") try { localStorage.setItem(key, String(r.id)); } catch (e) { /* خاص */ }
        }
      }).catch(function () { /* بلا اتصال */ });
    }
    setTimeout(checkRequest, 0);
    function setQuota(q) { if (!q) return; if (q.open) { note.textContent = T("أسئلتك اليوم بلا حد شخصي"); note.classList.remove("is-quota"); return; } note.textContent = T("المتبقي اليوم:") + " " + q.remaining + " / " + q.limit; note.classList.toggle("is-quota", q.remaining <= 5); }
    function hasLecture() { return !!(current || opts.context); }
    function showHero(on) { hero.hidden = !on; starters.hidden = !on; app.classList.toggle("ai-empty", on); if (on) drawRecent(); }
    /* آخر المحادثات في شاشة البداية: تكمل من حيث توقفت بضغطة */
    function drawRecent() {
      recent.textContent = "";
      var items = convs.filter(function (c) { return c.id !== conv; }).slice(0, 3);
      recent.hidden = !items.length;
      if (!items.length) return;
      recent.appendChild(el("div", "ai-recent-h", T("تابع من حيث توقفت")));
      var now = Date.now();
      items.forEach(function (c) {
        var b = el("button", "ai-recent-it"); b.type = "button";
        b.appendChild(ico("chat"));
        var t = el("span", "ai-recent-t", c.title || T("محادثة")); t.dir = "auto"; b.appendChild(t);
        b.appendChild(el("small", "ai-recent-d", T(dayGroup(c.updated_at, now))));
        b.addEventListener("click", function () { openConv(c.id, c.title); });
        recent.appendChild(b);
      });
    }

    /* ===== العرض حسب العرض المتاح: عمود جانبي ثابت في الشاشات الواسعة، ودرج في الضيقة ===== */
    function layout() {
      var w = root.getBoundingClientRect().width || window.innerWidth;
      app.classList.toggle("ai-wide", w >= 860);
      app.classList.toggle("ai-mid", w >= 700);
      var mw = main.getBoundingClientRect().width || w;
      app.classList.toggle("ai-roomy", mw >= 880);
      // البطاقات السريعة تحت صندوق الكتابة حين يكون في وسط الشاشة
      var wantAfterDock = app.classList.contains("ai-mid");
      // المصادر مفتوحة بجانب الجواب في الشاشة الواسعة، ومطوية في سطر واحد في الهاتف
      [].forEach.call(log.querySelectorAll("details.ai-sources"), function (d) { if (app.classList.contains("ai-roomy")) d.open = true; });
      if (wantAfterDock && starters.parentNode !== main) main.insertBefore(starters, dock.nextSibling);
      else if (!wantAfterDock && starters.parentNode !== hero) hero.appendChild(starters);
    }
    layout();
    if (window.ResizeObserver) new ResizeObserver(layout).observe(root); else window.addEventListener("resize", layout);
    function openSide(on) {
      app.classList.toggle("ai-side-open", on);
      histBtn.setAttribute("aria-expanded", on ? "true" : "false");
      if (on) { loadConvs(); setTimeout(function () { search.focus(); }, 60); }
    }
    histBtn.addEventListener("click", function () {
      if (app.classList.contains("ai-wide")) { app.classList.toggle("ai-side-hidden"); layout(); }
      else openSide(!app.classList.contains("ai-side-open"));
      loadConvs();
    });
    scroller.addEventListener("scroll", function () { top.classList.toggle("is-scrolled", scroller.scrollTop > 4); jumpShow(); }, { passive: true });
    sideClose.addEventListener("click", function () { openSide(false); });
    scrim.addEventListener("click", function () { openSide(false); });
    if (opts.full) loadConvs();

    /* ===== المحادثات المحفوظة: القائمة، البحث، إعادة التسمية، التثبيت، الحذف ===== */
    var searchTimer = null;
    function loadConvs(q) {
      if (convsLoaded && q === undefined) return;
      convsLoaded = true;
      return fetch("api/assistant/conversations" + (q ? "?q=" + encodeURIComponent(q) : ""), { credentials: "same-origin" })
        .then(function (r) { return r.ok ? r.json() : { items: [] }; })
        .then(function (j) { if (j && j.v14 && !v14On) { v14On = true; modeBtn.hidden = false; } if (q === undefined || q === search.value.trim()) { if (!q) { convs = j.items || []; if (!hero.hidden) drawRecent(); } drawConvs(j.items || [], q); } })
        .catch(function () { convsLoaded = false; });
    }
    search.addEventListener("input", function () {
      clearTimeout(searchTimer);
      var q = search.value.trim();
      searchTimer = setTimeout(function () { if (q) loadConvs(q); else drawConvs(convs); }, 220);
    });
    function drawConvs(items, q) {
      list.textContent = "";
      if (!items.length) { list.appendChild(el("p", "ai-convs-empty", q ? T("لا نتائج.") : T("محادثاتك تظهر هنا."))); return; }
      var now = Date.now(), last = null;
      items = items.slice().sort(function (a, b) { return (!!b.pinned - !!a.pinned) || (b.updated_at - a.updated_at); });
      items.forEach(function (c) {
        var g = c.pinned ? "المثبّتة" : dayGroup(c.updated_at, now);
        if (g !== last) { list.appendChild(el("div", "ai-convs-h", T(g))); last = g; }
        list.appendChild(convRow(c));
      });
    }
    function convRow(c) {
      var row = el("div", "ai-conv" + (c.id === conv ? " is-on" : "")); row.setAttribute("role", "listitem"); row.dataset.id = c.id;
      var open = el("button", "ai-conv-open"); open.type = "button";
      var t = el("span", "ai-conv-t", c.title || T("محادثة")); t.dir = "auto"; open.appendChild(t);
      if (c.hit) { var hit = el("small", "ai-conv-hit", c.hit); hit.dir = "auto"; open.appendChild(hit); }
      if (c.pinned) { var pi = ico("pin"); pi.classList.add("ai-conv-pin"); open.appendChild(pi); }
      var more = iconBtn("dots", "خيارات المحادثة", "ai-conv-more");
      row.appendChild(open); row.appendChild(more);
      open.addEventListener("click", function () { openConv(c.id, c.title); });
      more.addEventListener("click", function (e) { e.stopPropagation(); rowMenu(row, c); });
      return row;
    }
    function closeRowMenus() { [].forEach.call(list.querySelectorAll(".ai-conv-menu"), function (m) { m.remove(); }); }
    function rowMenu(row, c) {
      var had = row.querySelector(".ai-conv-menu"); closeRowMenus(); if (had) return;
      var m = el("div", "ai-conv-menu"); m.setAttribute("role", "menu");
      function item(icon, label, fn, cls) { var b = el("button", "ai-mi" + (cls ? " " + cls : "")); b.type = "button"; b.setAttribute("role", "menuitem"); b.appendChild(ico(icon)); b.appendChild(el("span", "", T(label))); b.addEventListener("click", fn); m.appendChild(b); return b; }
      item("edit", "إعادة التسمية", function () { closeRowMenus(); renameRow(row, c); });
      item("pin", c.pinned ? "إلغاء التثبيت" : "تثبيت", function () {
        closeRowMenus(); patchConv(c.id, { pinned: !c.pinned }).then(function () { c.pinned = !c.pinned; convs.sort(function (a, b) { return (b.pinned - a.pinned) || (b.updated_at - a.updated_at); }); drawConvs(convs); });
      });
      var del = item("trash", "حذف", function () {
        if (!del.classList.contains("is-confirm")) { del.classList.add("is-confirm"); del.lastChild.textContent = T("اضغط مرة أخرى للحذف"); return; }
        closeRowMenus();
        fetch("api/assistant/conversations/" + encodeURIComponent(c.id), { method: "DELETE", credentials: "same-origin" }).then(function (r) {
          if (!r.ok) return;
          convs = convs.filter(function (x) { return x.id !== c.id; }); drawConvs(convs);
          if (conv === c.id) newChat();
        });
      }, "ai-mi-danger");
      row.appendChild(m);
    }
    document.addEventListener("click", function (e) { if (!e.target.closest || !e.target.closest(".ai-conv")) closeRowMenus(); });
    function patchConv(id, body) {
      return fetch("api/assistant/conversations/" + encodeURIComponent(id), { method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        .then(function (r) { if (!r.ok) throw new Error("patch"); return r.json(); });
    }
    function renameRow(row, c) {
      var inp = el("input", "ai-rename"); inp.value = c.title || ""; inp.maxLength = 80; inp.dir = "auto"; inp.setAttribute("aria-label", T("اسم المحادثة"));
      var open = row.querySelector(".ai-conv-open"); open.hidden = true; row.insertBefore(inp, open);
      inp.focus(); inp.select();
      var done = false;
      function finish(save) {
        if (done) return; done = true;
        var v = inp.value.replace(/\s+/g, " ").trim();
        inp.remove(); open.hidden = false;
        if (!save || !v || v === c.title) return;
        patchConv(c.id, { title: v }).then(function () { c.title = v; row.querySelector(".ai-conv-t").textContent = v; if (conv === c.id) titleEl.textContent = v; });
      }
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); finish(true); } else if (e.key === "Escape") finish(false); });
      inp.addEventListener("blur", function () { finish(true); });
    }
    function markOn() { [].forEach.call(list.querySelectorAll(".ai-conv"), function (r) { r.classList.toggle("is-on", r.dataset.id === conv); }); }
    function setUrl() {
      if (!opts.full || !window.history || !window.history.replaceState) return;
      var u = new URL(location.href);
      if (conv) u.searchParams.set("c", conv); else u.searchParams.delete("c");
      window.history.replaceState(null, "", u.pathname.split("/").pop() + u.search + u.hash);
    }
    function newChat() {
      dropCurrent();
      conv = null; history = []; lastPick = null; log.textContent = ""; titleEl.textContent = "";
      showHero(true); markOn(); setUrl(); openSide(false);
      focusInput();
    }
    newBtn.addEventListener("click", newChat); newTop.addEventListener("click", newChat);
    function openConv(id, title) {
      dropCurrent(); lastPick = null;
      var mine = ++gen;
      openSide(false);
      return fetch("api/assistant/conversations/" + encodeURIComponent(id), { credentials: "same-origin" }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j.ok || mine !== gen) return;
        conv = id; history = []; log.textContent = ""; titleEl.textContent = j.title || title || "";
        var ms = j.messages || [], lastQ = "", lastU = null;
        ms.forEach(function (m, i) {
          if (m.role === "user") { var u = add("ai-user"); u.dir = "auto"; u.appendChild(document.createTextNode(m.content)); lastQ = m.content; lastU = u; }
          else {
            var b = add("ai-bot"); var body = el("div", "ai-body"); b.appendChild(body); render(body, m.content); showSources(b, m.sources);
            tools(b, m.content, m.sources, { mid: m.id, rating: m.rating, priv: !!m.priv, deep: !!m.deep, q: i === ms.length - 1 && lastQ && !/ \[صورة\]$/.test(lastQ) ? lastQ : "" });
          }
        });
        if (lastU && ms.length && ms[ms.length - 1].role === "assistant" && !/ \[صورة\]$/.test(lastQ)) editable(lastU, lastQ);
        showHero(!log.children.length); markOn(); setUrl(); toEnd(true);
      }).catch(function () {});
    }
    function onConv(id, q) {
      if (!id) return;
      if (id === conv && convs.some(function (c) { return c.id === id; })) { touchConv(id); return; }
      conv = id; setUrl();
      if (!titleEl.textContent) titleEl.textContent = String(q || "").replace(/\s+/g, " ").slice(0, 70);
      convs = convs.filter(function (c) { return c.id !== id; });
      convs.unshift({ id: id, title: titleEl.textContent, updated_at: Date.now(), pinned: false });
      convs.sort(function (a, b) { return (b.pinned - a.pinned) || (b.updated_at - a.updated_at); });
      if (convsLoaded) drawConvs(convs); markOn();
    }
    function touchConv(id) {
      var c = convs.filter(function (x) { return x.id === id; })[0];
      if (!c) return; c.updated_at = Date.now();
      convs.sort(function (a, b) { return (b.pinned - a.pinned) || (b.updated_at - a.updated_at); });
      if (convsLoaded && !search.value.trim()) drawConvs(convs);
    }

    /* ===== الأدوات خلف زر واحد ===== */
    var files = opts.picker ? lectureFiles() : [];
    function menuHead(text) { menu.appendChild(el("div", "ai-menu-h", T(text))); }
    /* القائمة قصيرة عمداً (طلب محمد 2026-12-23: «تفاصيل كثيرة ومعقدة جداً على الطلاب»): ما يُستعمل الآن فقط، والباقي في صفحتين داخلها
       («مذاكرتي» وإعدادات الجواب). لا صفوف معطّلة: أدوات المحاضرة تظهر بعد اختيارها. أدوات المشرف في القائمة الجانبية وحدها. */
    var view = "";
    function menuItem(icon, label, hint, fn, o) {
      o = o || {};
      var b = el("button", "ai-mi"); b.type = "button"; b.setAttribute("role", o.checked == null ? "menuitem" : "menuitemradio");
      b.appendChild(ico(icon));
      var tx = el("span", "ai-mi-t"); tx.appendChild(el("span", "", T(label))); if (o.sub) tx.appendChild(el("small", "", o.sub)); if (hint) b.title = T(hint);
      b.appendChild(tx);
      if (o.checked != null) { b.setAttribute("aria-checked", o.checked ? "true" : "false"); if (o.checked) { var ck = ico("check"); ck.classList.add("ai-mi-end"); b.appendChild(ck); } }
      if (o.open) { var ar = ico("arrow"); ar.classList.add("ai-mi-end", "ai-mi-go"); b.appendChild(ar); }
      b.addEventListener("click", function (e) {
        if (o.open) { e.stopPropagation(); showMenu(true, e.detail === 0, o.open); return; } // تبقى مفتوحة وتنتقل إلى الصفحة الداخلية
        showMenu(false); fn();
      });
      menu.appendChild(b);
      return b;
    }
    function menuBack(title) {
      var b = el("button", "ai-mi ai-mi-back"); b.type = "button"; b.setAttribute("role", "menuitem"); b.setAttribute("aria-label", T("رجوع"));
      var ar = ico("arrow"); ar.classList.add("ai-mi-prev"); b.appendChild(ar); b.appendChild(el("strong", "", T(title)));
      b.addEventListener("click", function (e) { e.stopPropagation(); showMenu(true, e.detail === 0); });
      menu.appendChild(b);
    }
    function modesOn() { return isAdmin() || v14On; }
    function buildMenu() {
      menu.textContent = "";
      if (view === "study") return studyMenu();
      if (view === "answer") return answerMenu();
      if (view === "admin" && isAdmin()) return adminMenu();
      var lec = hasLecture(), ex = T(EXPLAIN_LABEL[explainLang()]);
      if (lec) {
        if (opts.page) menuItem("book", "اشرح الصفحة التي أمامي", "", askPage);
        menuItem("quiz", "اختبرني من المحاضرة", "", function () { ask(T("اصنع 5 أسئلة اختيار من متعدد من هذه المحاضرة."), "quiz"); });
        menuItem("cards", "بطاقات مراجعة", "", function () { ask(T("اصنع 8 بطاقات مراجعة من هذه المحاضرة."), "cards"); });
        menuItem("sheet", "ورقة مذاكرة", "المصطلح والشرح وحيلة الحفظ", function () { ask(T("اكتب لي ورقة مذاكرة لهذه المحاضرة."), "sheet"); });
        if (current && modesOn()) menuItem("plan", "جلسة مذاكرة", "يشرح المحاضرة جزءاً جزءاً، ويختبرك، ويعيد عليك ما أخطأت فيه", startSession);
        menu.appendChild(el("div", "ai-menu-sep"));
      }
      if (files.length) menuItem("book", current ? "غيّر المحاضرة" : "اختر محاضرة", "يجيب من ملفها مع رقم الصفحة", openPicker, { sub: lec ? "" : T("ثم اختبار أو بطاقات أو ورقة مذاكرة منها") });
      menuItem("image", "أرفق صورة", "سؤال امتحان أو شكل أو جدول", function () { fileIn.click(); });
      if (opts.picker) menuItem("plan", "مذاكرتي", "", null, { open: "study" });
      else menuItem("mistakes", "راجع أخطائي", "الأسئلة التي أخطأت فيها", reviewMistakes);
      menuItem("chat", modesOn() ? "المصدر ولغة الشرح" : "لغة الشرح", "", null, { open: "answer", sub: ex });
    }
    function studyMenu() {
      menuBack("مذاكرتي");
      menuItem("today", "ماذا أراجع اليوم؟", "", function () { ask(T("ماذا أراجع اليوم؟"), "ask", { noFile: true }); });
      menuItem("mistakes", "راجع أخطائي", "الأسئلة التي أخطأت فيها", reviewMistakes);
      menuItem("plan", "خطة مذاكرة للمادة", "تغطي كل المحاضرات حتى الامتحان", function () {
        ask(current ? T("ابنِ لي خطة مذاكرة تغطي كل محاضرات مادة ") + current.course + T(" حتى الامتحان.") : T("ابنِ لي خطة مذاكرة تغطي كل محاضرات موادي حتى الامتحان."), "ask", { noFile: true });
      });
      menuItem("past", "أسئلة الأساتذة السابقة", "ماذا يُسأل عادة", function () {
        ask(current ? T("ماذا يسأل الأساتذة عادة في مادة ") + current.course + T("؟") : T("ماذا يسأل الأساتذة عادة في موادي؟"), "ask", { noFile: true });
      });
    }
    function answerMenu() {
      menuBack(modesOn() ? "المصدر ولغة الشرح" : "لغة الشرح");
      if (modesOn()) {
        menuHead("من أين يجيب؟");
        var km = kmode();
        [["both", "ما في محاضراتك أولاً، ثم المعرفة الطبية في قسم منفصل"], ["source", "يجيب من المحاضرات المرفوعة فقط، ويقول إن لم يجد"], ["medical", "المعرفة الطبية العامة، بلا بحث في المحاضرات"]].forEach(function (m) {
          menuItem("book", KMODE_LABEL[m[0]], m[1], function () { setKmode(m[0]); showMode(); }, { checked: km === m[0] });
        });
        menuHead("لغة الشرح");
      }
      var ex = explainLang();
      menuItem("chat", EXPLAIN_LABEL.en, "الشرح كله بالإنجليزية", function () { setExplain("en"); }, { checked: ex === "en" });
      menuItem("chat", EXPLAIN_LABEL.ar, "المصطلح الإنجليزي وتحته الشرح العربي", function () { setExplain("ar"); }, { checked: ex === "ar" });
    }
    /* أدوات المشرف: تُفتح من زرها في القائمة الجانبية (adminBtn)، ولا تظهر بين صفوف الطالب */
    function adminMenu() {
      menu.appendChild(el("div", "ai-menu-h", T("أدوات المشرف")));
      menuItem("gauge", "فحص جودة المساعد", "للمشرف: أسئلة من محاضرات حقيقية", runCheck);
      menuItem("gauge", "افحص المساعد على النماذج الحقيقية", "للمشرف: كل نموذج، ثم 7 محادثات مثل محادثات الطلاب", runRealCheck);
      menuItem("search", "افحص البحث في المحاضرات", "للمشرف: 9 أسئلة من محاضراتك، هل تأتي الصفحة الصحيحة بين أول 3 نتائج؟ (لا يستهلك حصة الطلاب)", runRetrieval);
      menuItem("gauge", "قارن النماذج على أسئلة طبية", "للمشرف: أسئلة سهلة وصعبة وعربية ومن محاضراتك، على كل نموذج مجاني", runMedCompare);
      menuItem("book", "اقرأ الملفات المصوّرة", "للمشرف: ملف ملف، تراجع النص ثم تحفظه أو تستبعده", runOcr);
      menuItem("gauge", "حدود الأسئلة للطلاب", "للمشرف: حد يومي أعلى أو مفتوح لطالب بعينه، والباقون على الحد العام", runLimits);
    }
    /* حدود الأسئلة (المشرف): يبحث عن طالب بالاسم أو @اسم المستخدم ويضبط حده اليومي. الخادم وحده يقرر ويتحقق أن الطالب مشرف */
    function runLimits() {
      if (busy) return;
      showHero(false);
      var b = add("ai-bot", T("جارٍ التحميل…")), q = "";
      function limCall(u, body) {
        return fetch(u, body ? { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : { credentials: "same-origin" })
          .then(function (r) { return r.json().catch(function () { return { ok: false, error: "HTTP " + r.status }; }); });
      }
      function stateOf(x, base) { return x.open ? T("مفتوح") : (x.daily || base) + " " + T("سؤالاً يومياً") + (x.custom ? "" : " (" + T("الحد العام") + ")"); }
      function rowOf(x, base, max) {
        var li = el("li", x.custom ? "is-pass" : "");
        var h = el("p", "ai-eval-q", x.name + (x.username ? " · @" + x.username : "")); h.dir = "auto"; li.appendChild(h);
        var st = el("small", "", stateOf(x, base) + " · " + T("اليوم") + " " + x.used); li.appendChild(st);
        var row = el("div", "ai-acts"); row.style.flexWrap = "wrap"; row.style.gap = "6px"; row.style.marginInlineStart = "0"; li.appendChild(row);
        function set(body, label) {
          return ocrChip(label, function () {
            st.textContent = T("انتظر…");
            limCall("api/assistant/limits", Object.assign({ user_id: x.id }, body)).then(function (r) {
              if (!r || !r.ok) { st.textContent = T("تعذر") + ": " + ((r && (r.message || r.error)) || "error"); return; }
              x.open = r.open; x.daily = r.open ? null : r.daily; x.custom = r.custom;
              li.className = x.custom ? "is-pass" : ""; st.textContent = stateOf(x, base) + " · " + T("اليوم") + " " + x.used;
            }, function () { st.textContent = T("تعذر الاتصال"); });
          });
        }
        row.appendChild(set({ reset: true }, T("الحد العام") + " " + base));
        [60, 100, 200].forEach(function (n) { if (n <= max) row.appendChild(set({ daily: n }, String(n))); });
        row.appendChild(set({ open: true }, "مفتوح"));
        return li;
      }
      function draw() {
        limCall("api/assistant/limits" + (q ? "?q=" + encodeURIComponent(q) : "")).then(function (j) {
          b.textContent = "";
          if (!j || !j.ok) { fail(b, (j && (j.message || j.error)) || T("حدث خطأ، حاول مرة أخرى.")); return; }
          b.appendChild(el("p", "ai-sheet-h", T("حدود الأسئلة") + " · " + T("الحد العام") + " " + j.base));
          b.appendChild(el("small", "", T("«مفتوح» يلغي حد الطالب وحده، وتبقى الحصة المجانية اليومية للموقع كله كما هي.")));
          var f = el("input", "ai-pick-q"); f.type = "search"; f.value = q; f.placeholder = T("ابحث عن طالب بالاسم أو @اسم المستخدم"); f.setAttribute("aria-label", T("ابحث عن طالب"));
          f.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); q = f.value.trim(); draw(); } });
          b.appendChild(f);
          if (q) {
            var ul = el("ul", "ai-eval"); b.appendChild(ul);
            if (!j.found.length) ul.appendChild(el("li", "", q.length < 2 ? T("اكتب حرفين على الأقل") : T("لا يوجد طالب بهذا الاسم")));
            j.found.forEach(function (x) { ul.appendChild(rowOf(x, j.base, j.max)); });
          }
          var open = (j.requests || []).filter(function (x) { return x.status === "open"; });
          if (open.length) {
            b.appendChild(el("p", "ai-sheet-h", T("طلبات زيادة الحد") + " (" + open.length + ")"));
            var ulr = el("ul", "ai-eval"); b.appendChild(ulr);
            open.forEach(function (x) {
              var li = el("li", "");
              var h = el("p", "ai-eval-q", x.name + (x.username ? " · @" + x.username : "")); h.dir = "auto"; li.appendChild(h);
              if (x.note) { var nt = el("p", "ai-eval-x", x.note); nt.dir = "auto"; li.appendChild(nt); }
              var st = el("small", "", T("نفدت أسئلته اليوم ويطلب حداً أعلى")); li.appendChild(st);
              var row = el("div", "ai-acts"); row.style.flexWrap = "wrap"; row.style.gap = "6px"; row.style.marginInlineStart = "0"; li.appendChild(row);
              function decide(body, label) {
                return ocrChip(label, function () {
                  st.textContent = T("انتظر…");
                  limCall("api/assistant/limits", Object.assign({ request_id: x.id }, body)).then(function (r) {
                    if (!r || !r.ok) { st.textContent = T("تعذر") + ": " + ((r && (r.message || r.error)) || "error"); return; }
                    row.remove(); li.className = r.request.status === "approved" ? "is-pass" : "is-fail";
                    st.textContent = r.request.status === "approved" ? T("قُبل") + ": " + (r.request.open ? T("مفتوح") : r.request.granted + " " + T("سؤالاً يومياً")) : T("رُفض، وبقي حده كما هو");
                  }, function () { st.textContent = T("تعذر الاتصال"); });
                });
              }
              [60, 100, 200].forEach(function (n) { if (n <= j.max) row.appendChild(decide({ decision: "approve", daily: n }, T("اقبل") + " " + n)); });
              row.appendChild(decide({ decision: "approve", open: true }, T("اقبل مفتوحاً")));
              row.appendChild(decide({ decision: "refuse" }, T("ارفض")));
              ulr.appendChild(li);
            });
          }
          b.appendChild(el("p", "ai-sheet-h", T("طلاب بحد خاص") + " (" + j.limits.length + ")"));
          var ul2 = el("ul", "ai-eval"); b.appendChild(ul2);
          if (!j.limits.length) ul2.appendChild(el("li", "", T("لا أحد بعد: الجميع على الحد العام")));
          j.limits.forEach(function (x) { ul2.appendChild(rowOf(x, j.base, j.max)); });
          toEnd();
        }, function () { fail(b, T("تعذر الاتصال، تحقق من الإنترنت.")); });
      }
      draw();
    }
    /* جلسة مذاكرة يقودها المساعد (المشرف ومن في ASSISTANT_V14_USERS أولاً): يشرح جزءاً من الملف، ثم سؤالان عنه،
       ثم الجزء التالي. الأخطاء تُحفظ في «راجع أخطائي» كالاختبار العادي، وفي النهاية تُعاد أسئلة الأجزاء التي أخطأ فيها بلا طلب جديد. */
    function startSession() {
      if (busy || !current) return;
      showMenu(false); showHero(false);
      var file = current;
      var ub = add("ai-user"); ub.dir = "auto"; ub.appendChild(document.createTextNode(T("جلسة مذاكرة") + ": " + (file.title || "")));
      var wait = add("ai-bot ai-pending", T("أقرأ ملف المحاضرة…"));
      setBusy(true); toEnd(true);
      pdfText(file.url).then(function (pg) {
        setBusy(false);
        var parts = sessionParts(pg || []);
        if (!parts.length) { fail(wait, T("هذا الملف صور بلا نص قابل للقراءة، فلا أستطيع بناء جلسة منه.")); return; }
        wait.remove();
        sessionStep({ file: file, parts: parts, k: 0, missed: [], wrong: [], right: 0, total: 0 });
      }, function () { setBusy(false); fail(wait, T("تعذّرت قراءة الملف.")); });
    }
    function sessionStep(ss) {
      if (busy) return;
      var n = ss.k + 1, of = ss.parts.length, pages = ss.parts[ss.k];
      var head = T("الجزء") + " " + n + " " + T("من") + " " + of + " · " + (pages.length > 1 ? T("الصفحات") + " " + pages[0].p + " " + T("إلى") + " " + pages[pages.length - 1].p : T("الصفحة") + " " + pages[0].p); // «1–3» تنقلب في سطر عربي
      var wait = add("ai-bot ai-pending", head + "…");
      setBusy(true); toEnd(true);
      fetch("api/assistant/ask", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "session", question: "", lang: lang(), explain: explainSet(), courseName: ss.file.course, lectureTitle: ss.file.title, pages: pages, part: { n: n, of: of }, missed: ss.missed.slice(-4) })
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }, function () { return { ok: false, j: {} }; }); })
        .then(function (res) {
          setBusy(false);
          wait.classList.remove("ai-pending");
          if (res.j && res.j.quota) setQuota(res.j.quota);
          if (!res.ok || !res.j.explain) {
            if (res.j && res.j.error === "quota") { fail(wait, res.j.message); limitAsk(wait, res.j); return; }
            wait._retry = function () { if (wait.parentNode) wait.remove(); sessionStep(ss); };
            fail(wait, (res.j && res.j.message) || T("حدث خطأ، حاول مرة أخرى."));
            return;
          }
          wait.textContent = "";
          wait.appendChild(el("p", "ai-sheet-h", head));
          if (res.j.title) { var tt = el("p", "ai-sheet-h", String(res.j.title)); tt.dir = "auto"; wait.appendChild(tt); } // العنوان الإنجليزي في سطر وحده
          var body = el("div", "ai-body"); wait.appendChild(body); render(body, String(res.j.explain));
          var qb = add("ai-bot");
          showItems(qb, "quiz", res.j.items, ss.file.url, { course: ss.file.courseId, noSave: true, onAnswer: function (it, right) {
            ss.total++; if (right) ss.right++; else { ss.missed.push(it.q); ss.wrong.push(it); }
          } });
          var row = el("div", "ai-save");
          if (n < of) {
            var go = el("button", "btn btn-primary btn-sm", T("الجزء التالي") + " (" + (n + 1) + " " + T("من") + " " + of + ")"); go.type = "button";
            go.addEventListener("click", function () { if (busy) return; row.remove(); ss.k++; sessionStep(ss); });
            row.appendChild(go);
          }
          var end = el("button", n < of ? "btn btn-secondary btn-sm" : "btn btn-primary btn-sm", T("أنهِ الجلسة")); end.type = "button";
          end.addEventListener("click", function () { if (busy) return; row.remove(); sessionEnd(ss); });
          row.appendChild(end);
          qb.appendChild(row);
          toEnd();
        }).catch(function () { setBusy(false); wait.classList.remove("ai-pending"); wait._retry = function () { if (wait.parentNode) wait.remove(); sessionStep(ss); }; fail(wait, T("تعذّر الاتصال. حاول مرة أخرى.")); });
    }
    function sessionEnd(ss) {
      var b = add("ai-bot");
      b.appendChild(el("p", "ai-sheet-h", T("انتهت جلسة المذاكرة")));
      b.appendChild(el("p", "ai-p", T("الأجزاء") + ": " + (ss.k + 1) + " " + T("من") + " " + ss.parts.length + " · " + T("أجبت صحيحاً عن") + " " + ss.right + " " + T("من") + " " + ss.total));
      if (ss.wrong.length) {
        b.appendChild(el("p", "ai-p", T("هذه الأسئلة التي أخطأت فيها، أجب عنها مرة أخرى:")));
        showItems(add("ai-bot"), "quiz", ss.wrong.slice(), ss.file.url, { review: true, course: ss.file.courseId, noSave: true });
      } else if (ss.total) b.appendChild(el("p", "ai-p", T("لم تخطئ في أي سؤال في هذه الجلسة.")));
      var row = el("div", "ai-save"), mb = el("button", "btn btn-secondary btn-sm", T("راجع كل أخطائي")); mb.type = "button";
      mb.addEventListener("click", reviewMistakes); row.appendChild(mb);
      add("ai-bot").appendChild(row);
      toEnd();
    }
    function reviewMistakes() {
      if (busy) return;
      showHero(false);
      var b = add("ai-bot", T("جارٍ التحميل…"));
      fetch("api/assistant/mistakes?limit=10" + (current && current.courseId ? "&course=" + encodeURIComponent(current.courseId) : ""), { credentials: "same-origin" })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
        .then(function (res) {
          if (res.status === 401) { b.textContent = T("سجّل الدخول لتستخدم المساعد الذكي"); return; }
          if (!res.ok) { fail(b, T("حدث خطأ، حاول مرة أخرى.")); return; }
          if (!res.j.items.length) { b.textContent = T("لا توجد أخطاء محفوظة. كل سؤال تخطئ فيه في الاختبارات يُحفظ هنا لتراجعه، ويختفي بعد أن تجيبه صحيحاً مرتين."); return; }
          var f = res.j.items[0].file;
          showItems(b, "quiz", res.j.items, f && res.j.items.every(function (x) { return x.file === f; }) ? f : null, { review: true });
        })
        .catch(function () { fail(b, T("تعذر الاتصال، تحقق من الإنترنت.")); })
        .then(toEnd);
    }
    /* فحص الجودة (المشرف): أسئلة من نص المحاضرات المفهرسة على النماذج الحقيقية، والتحقق من المصدر والصفحة */
    function runCheck() {
      if (busy) return;
      showHero(false); setBusy(true);
      var b = add("ai-bot", T("أُجري الفحص على النماذج الحقيقية… قد يستغرق دقيقة."));
      fetch("api/assistant/eval?n=4", { method: "POST", credentials: "same-origin" })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j.ok) { fail(b, j.message || T("حدث خطأ، حاول مرة أخرى.")); return; }
          b.textContent = "";
          var sm = j.summary;
          b.appendChild(el("p", "ai-sheet-h", T("فحص الجودة") + ": " + T("من المحاضرات") + " " + sm.lecture.pass + "/" + sm.lecture.total + " · " + T("خارجها") + " " + sm.outside.pass + "/" + sm.outside.total + " · " + Math.round(sm.avgMs / 100) / 10 + " " + T("ث")));
          if (!j.indexed) b.appendChild(el("p", "ai-note", T("لا توجد محاضرات مفهرسة بعد لفحصها.")));
          var ul = el("ul", "ai-eval");
          j.cases.forEach(function (c) {
            var li = el("li", c.pass ? "is-pass" : "is-fail");
            var why = c.error ? c.error : c.kind === "outside" ? (c.refused ? T("رفض صريح") : T("أجاب بلا مصدر من المحاضرات")) :
              !c.answered ? T("لا جواب") : !c.cited ? T("بلا مصدر") : !c.sameLecture ? T("مصدر من محاضرة أخرى") : !c.mentions ? T("لم يذكر المصطلح") : c.samePage ? T("المصدر والصفحة صحيحان") : T("المحاضرة صحيحة والصفحة مختلفة");
            var h = el("p", "ai-eval-q", (c.pass ? "✓ " : "✗ ") + c.question); h.dir = "auto"; li.appendChild(h);
            li.appendChild(el("small", "", why + " · " + (c.via || "—") + " · " + Math.round((c.ms || 0) / 100) / 10 + " " + T("ث")));
            if (c.excerpt) { var ex = el("p", "ai-eval-x", c.excerpt); ex.dir = "auto"; li.appendChild(ex); }
            ul.appendChild(li);
          });
          b.appendChild(ul);
        })
        .catch(function () { fail(b, T("تعذر الاتصال، تحقق من الإنترنت.")); })
        .then(function () { setBusy(false); toEnd(); });
    }
    /* فحص حقيقي (المشرف): أولاً طلب صغير لكل نموذج (هل يجيب؟ بعد كم ثانية؟ ما الخطأ؟)، ثم محادثات كاملة واحدة بعد الأخرى.
       كل نتيجة تُحفظ في الخادم، وتظهر هنا كاملة. */
    function post(u) { return fetch(u, { method: "POST", credentials: "same-origin" }).then(function (r) { return r.json(); }); }
    // مثل post، لكن الرد غير المقروء يعود برقم HTTP وأول النص بدل «تعذر الاتصال» وحده
    function postRaw(u) {
      return fetch(u, { method: "POST", credentials: "same-origin" }).then(function (r) {
        return r.text().then(function (t) { try { return JSON.parse(t); } catch (e) { return { ok: false, error: "HTTP " + r.status + " · " + t.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160) }; } });
      });
    }
    function sec(ms) { return ms == null ? "—" : Math.round(ms / 100) / 10 + " " + T("ث"); }
    function attText(a) {
      return [a.provider || a.p, a.model || a.m, a.status || a.s ? "HTTP " + (a.status || a.s) : "", a.first != null ? T("أول كلمة") + " " + sec(a.first) : "", a.ms != null ? T("المجموع") + " " + sec(a.ms) : "", a.why || a.w || ""].filter(Boolean).join(" · ");
    }
    /* مقارنة النماذج (المشرف): كل نموذج وحده، سؤال واحد لكل طلب. النموذج الأبطأ من الحد يُوقف ولا يُكمل.
       الصحيح يُحسب فقط حين أجاب النموذج المطلوب نفسه (لا نموذج احتياطي). */
    /* فحص البحث (المشرف): البحث وحده بلا نموذج محادثة، فلا يستهلك حصة Gemini أو Groq */
    function runRetrieval() {
      if (busy) return;
      showHero(false); setBusy(true);
      var b = add("ai-bot", T("أفحص البحث في المحاضرات…"));
      post("api/assistant/eval?set=retrieval").then(function (j) {
        b.textContent = "";
        if (!j || !j.ok) { b.textContent = T("تعذّر الفحص") + ": " + ((j && j.error) || ""); return; }
        b.appendChild(el("b", "", T("البحث") + ": " + j.passed + " / " + j.total));
        var ul = el("ul", "ai-cmp");
        (j.rows || []).forEach(function (x) {
          var li = el("li", "", (x.ok ? "✓ " : "✗ ") + x.id + (x.weak ? " · " + T("ضعيف") : "") + (x.reranked ? "" : " · " + T("بلا ترتيب")));
          var d = el("small", "", x.error ? x.error : (x.top || []).map(function (r) { return r.course + " " + T("ص") + " " + r.page; }).join("، ")); d.dir = "auto"; li.appendChild(d);
          ul.appendChild(li);
        });
        b.appendChild(ul);
      }).catch(function (e) { b.textContent = T("تعذّر الفحص") + ": " + String(e && e.message || e); }).then(function () { setBusy(false); });
    }
    function runMedCompare() {
      if (busy) return;
      showHero(false); setBusy(true);
      var b = add("ai-bot", T("أقارن النماذج على أسئلة طبية…"));
      // ?cmp=نموذج1,نموذج2 في رابط الصفحة: يفحص هذه النماذج وحدها، و&cmpn=1 سؤالاً واحداً لكل منها
      // &lvl=arterms: أسئلة المصطلحات بالعربية (هل يستعمل ترجمة خاطئة؟)
      var qs = new URLSearchParams(location.search), only = qs.get("cmp") || "", cmpn = Number(qs.get("cmpn")) || 0, lvl = qs.get("lvl") || "";
      post("api/assistant/eval?set=medtargets" + (only ? "&only=" + encodeURIComponent(only) : "") + (lvl ? "&level=" + encodeURIComponent(lvl) : "")).then(function (j) {
        if (!j || !j.ok) { fail(b, (j && j.message) || T("حدث خطأ، حاول مرة أخرى.")); return; }
        b.textContent = "";
        b.appendChild(el("p", "ai-sheet-h", T("مقارنة النماذج") + " · " + j.questions + " " + T("أسئلة")));
        var ul = el("ul", "ai-eval"); b.appendChild(ul);
        var i = 0, total = j.list.length, slow = j.slow_ms || 30000;
        function nextTarget() {
          if (i >= j.targets.length) return Promise.resolve();
          var tg = j.targets[i++], k = 0, items = [], stop = "", lim = Math.min(total, tg.limit || total, cmpn || total);
          var li = el("li", "", tg.id + " …"); li.dir = "ltr"; ul.appendChild(li); toEnd();
          function draw(done) {
            li.textContent = "";
            var ok = items.filter(function (x) { return x.correct; }).length, own = items.filter(function (x) { return x.matched && !x.error; });
            var avg = own.length ? Math.round(own.reduce(function (s, x) { return s + x.ms; }, 0) / own.length) : null;
            var mis = items.filter(function (x) { return x.via && !x.matched; }).length;
            li.className = done ? (ok >= Math.ceil(lim * 0.75) && !stop ? "is-pass" : "is-fail") : "";
            var h = el("p", "ai-eval-q", tg.id + " · " + ok + "/" + items.length + (done ? "" : " …") + " · " + (avg != null ? sec(avg) : "—") + (mis ? " · " + T("أجاب نموذج آخر") + " " + mis : "")); h.dir = "ltr"; li.appendChild(h);
            if (stop) li.appendChild(el("small", "", T("أُوقف") + ": " + stop));
            var wrong = items.filter(function (x) { return !x.correct; });
            if (done && wrong.length) { var d = el("small", "", T("أخطأ أو لم يُجب") + ": " + wrong.map(function (x) { return x.id + (x.error ? " (" + (x.why || x.error) + ")" : x.arterm ? " (" + (x.wrong || []).join(", ") + ")" : x.letter ? " (" + x.letter + ")" : ""); }).join("، ")); d.dir = "auto"; li.appendChild(d); }
          }
          function nextQ() {
            if (k >= lim || stop) { draw(true); return nextTarget(); }
            var q = j.list[k++].id;
            return postRaw("api/assistant/eval?set=med&target=" + encodeURIComponent(tg.id) + "&qid=" + encodeURIComponent(q)).then(function (r) {
              if (!r || !r.ok) { stop = String((r && (r.message || r.error)) || "error").slice(0, 300); return nextQ(); }
              if (r.skipped) { stop = r.skipped; return nextQ(); }
              var it = (r.items || [])[0];
              if (it) { items.push(it); if (it.ms > slow) stop = T("أبطأ من") + " " + sec(slow); }
              draw(false); toEnd();
              return nextQ();
            }, function () { stop = T("تعذر الاتصال"); return nextQ(); });
          }
          return nextQ();
        }
        return nextTarget();
      }).catch(function () { fail(b, T("تعذر الاتصال، تحقق من الإنترنت.")); })
        .then(function () { setBusy(false); toEnd(); });
    }
    /* قراءة الملفات المصوّرة (المشرف): كل قراءة طلب واحد ينتظره المشرف. النص لا يصل للطلاب إلا بعد «احفظ».
       «استبعد» يخرج الملف من الفهرس، و«أوقف الكل» يخرج كل ما قُرئ بالصور. */
    function ocrCall(u, method) {
      return fetch(u, { method: method || "GET", credentials: "same-origin" }).then(function (r) {
        return r.text().then(function (t) { try { return JSON.parse(t); } catch (e) { return { ok: false, error: "HTTP " + r.status + " · " + String(t).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160) }; } });
      });
    }
    function ocrChip(text, fn) { var c = el("button", "ai-chip", T(text)); c.type = "button"; c.addEventListener("click", fn); return c; }
    function ocrState(d) {
      if (d.staged) return T("قُرئ وينتظر مراجعتك");
      if (d.error === "ocr") return T("محفوظ في الفهرس") + " · " + d.pages + " " + T("صفحة");
      if (d.error === "ocr_excluded") return T("مستبعد");
      if (d.error === "no_text_ocr") return T("قُرئ بلا نص");
      return T("بلا نص");
    }
    function ocrReportText(r) {
      var rp = r.report || r;
      return [T("صفحات الملف") + " " + (rp.filePages != null ? rp.filePages : "—"), T("قُرئ") + " " + rp.pagesRead, rp.missing && rp.missing.length ? T("ناقصة") + ": " + rp.missing.join("، ") : "", rp.thin && rp.thin.length ? T("شبه فارغة") + ": " + rp.thin.join("، ") : "", rp.chars + " " + T("حرفاً"), rp.truncated ? T("انقطع قبل النهاية") : "", r.ms != null ? sec(r.ms) : ""].filter(Boolean).join(" · ");
    }
    function runOcr() {
      if (busy) return;
      showHero(false);
      var b = add("ai-bot", T("أجلب الملفات المصوّرة…"));
      function draw() {
        return ocrCall("api/assistant/kb/ocr").then(function (j) {
          b.textContent = "";
          if (!j || !j.ok) { fail(b, (j && (j.message || j.error)) || T("حدث خطأ، حاول مرة أخرى.")); return; }
          b.appendChild(el("p", "ai-sheet-h", T("الملفات المصوّرة") + " · " + T("قراءات اليوم") + " " + j.readsToday + "/" + j.cap + (j.ready ? "" : " · " + T("مفتاح Gemini غير مضبوط"))));
          var ul = el("ul", "ai-eval"); b.appendChild(ul);
          j.docs.forEach(function (d) {
            var li = el("li", d.error === "ocr" ? "is-pass" : d.error === "ocr_excluded" ? "is-fail" : "");
            var h = el("p", "ai-eval-q", d.courseId + " · " + d.number + " · " + d.title); h.dir = "auto"; li.appendChild(h);
            var st = el("small", "", ocrState(d)); li.appendChild(st);
            var out = el("div", ""); li.appendChild(out);
            var row = el("div", "ai-acts"); row.style.flexWrap = "wrap"; row.style.gap = "6px"; row.style.marginInlineStart = "0"; li.appendChild(row);
            function act(what, label) {
              return ocrChip(label, function () {
                if (busy) return;
                setBusy(true); st.textContent = T("انتظر…") + (what === "read" ? " " + T("القراءة قد تأخذ دقيقة أو دقيقتين") : "");
                ocrCall("api/assistant/kb/ocr?id=" + encodeURIComponent(d.id) + "&do=" + what, "POST").then(function (r) {
                  setBusy(false);
                  if (!r || !r.ok) { st.textContent = T("تعذر") + ": " + ((r && (r.message || r.error)) || "error"); return; }
                  if (what === "read") {
                    d.staged = { at: Date.now() };
                    st.textContent = ocrReportText(r);
                    var det = el("details", ""); det.appendChild(el("summary", "", T("عينة من كل صفحة")));
                    (r.report.samples || []).forEach(function (x) { var pp = el("p", "", (x.p != null ? T("ص") + " " + x.p + " (" + x.n + "): " : "") + x.head); pp.dir = "auto"; det.appendChild(pp); });
                    out.textContent = ""; out.appendChild(det); buttons();
                    return;
                  }
                  draw();
                }, function () { setBusy(false); st.textContent = T("تعذر الاتصال"); });
              });
            }
            function buttons() {
              row.textContent = "";
              if (d.staged) { row.appendChild(act("save", "احفظ في الفهرس")); row.appendChild(act("exclude", "استبعد")); row.appendChild(act("read", "اقرأ من جديد")); }
              else if (d.error === "ocr") row.appendChild(act("exclude", "استبعد"));
              else row.appendChild(act("read", "اقرأ"));
            }
            buttons(); ul.appendChild(li);
          });
          var off = ocrChip("أوقف الكل: أخرج كل ما قُرئ بالصور من الفهرس", function () {
            if (off.dataset.sure !== "1") { off.dataset.sure = "1"; off.textContent = T("اضغط مرة أخرى للتأكيد"); return; }
            ocrCall("api/assistant/kb/ocr?do=off", "POST").then(function () { draw(); });
          });
          var p = el("p", ""); p.appendChild(off); b.appendChild(p); toEnd();
        }, function () { fail(b, T("تعذر الاتصال، تحقق من الإنترنت.")); });
      }
      draw();
    }
    function runRealCheck() {
      if (busy) return;
      showHero(false); setBusy(true);
      var b = add("ai-bot", T("أفحص كل نموذج أولاً…"));
      post("api/assistant/eval?set=probe").then(function (j) {
        b.textContent = "";
        if (!j.ok) { fail(b, j.message || T("حدث خطأ، حاول مرة أخرى.")); return null; }
        b.appendChild(el("p", "ai-sheet-h", T("النماذج") + ": " + (j.providers || []).join("، ")));
        var ul = el("ul", "ai-eval");
        j.rows.forEach(function (r) {
          var good = !!(r.text && r.text.trim());
          var li = el("li", good ? "is-pass" : "is-fail");
          var h = el("p", "ai-eval-q", (good ? "✓ " : "✗ ") + r.provider + " · " + r.model + (r.served && r.served !== r.model ? " → " + r.served : "") + " · " + (r.stream ? T("بالبث") : T("بلا بث"))); h.dir = "ltr"; li.appendChild(h);
          var d = el("small", "", [r.status ? "HTTP " + r.status : "", r.first != null ? T("أول كلمة") + " " + sec(r.first) : "", T("المجموع") + " " + sec(r.ms), r.why || ""].filter(Boolean).join(" · ")); d.dir = "auto"; li.appendChild(d);
          if (r.text) { var x = el("p", "ai-eval-x", r.text); x.dir = "auto"; li.appendChild(x); }
          ul.appendChild(li);
        });
        b.appendChild(ul);
        return post("api/assistant/eval?set=cases");
      }).then(function (cs) {
        if (!cs || !cs.ok) return;
        var i = 0;
        function next() {
          if (i >= cs.cases.length) return Promise.resolve();
          var c = cs.cases[i++];
          var box = add("ai-bot", T("محادثة") + " " + i + "/" + cs.cases.length + "…");
          toEnd();
          return post("api/assistant/eval?set=check&case=" + encodeURIComponent(c.id)).then(function (r) {
            box.textContent = "";
            box.appendChild(el("p", "ai-sheet-h", T("محادثة") + " " + i + "/" + cs.cases.length));
            (r.turns || []).forEach(function (t) {
              var q = el("p", "ai-eval-q", "« " + t.q + " »"); q.dir = "auto"; box.appendChild(q);
              var meta = el("small", "", (t.error ? t.error + " · " : "") + (t.model || t.via || "—") + " · " + sec(t.ms) + (t.attempts && t.attempts.length > 1 ? " · " + T("قبله:") + " " + t.attempts.slice(0, -1).map(attText).join(" | ") : (t.fails && t.fails.length ? " · " + T("قبله:") + " " + t.fails.join(" | ") : ""))); meta.dir = "auto"; box.appendChild(meta);
              var body = el("div", "ai-body"); render(body, t.a || "—"); box.appendChild(body);
            });
          }).catch(function () { fail(box, T("تعذر الاتصال، تحقق من الإنترنت.")); }).then(next);
        }
        return next();
      }).catch(function () { fail(b, T("تعذر الاتصال، تحقق من الإنترنت.")); })
        .then(function () { setBusy(false); toEnd(); });
    }
    function showMenu(on, byKey, page) {
      view = (on && page) || "";
      if (on) {
        buildMenu(); menu.scrollTop = 0;
        app.style.setProperty("--ai-menu-b", Math.max(8, main.clientHeight - form.offsetTop + 8) + "px"); // فوق صندوق الكتابة مباشرة، لا فوقه
      }
      menu.hidden = !on; toolsBtn.setAttribute("aria-expanded", on ? "true" : "false");
      if (on && byKey) { var f = menu.querySelector(".ai-mi"); if (f) f.focus(); } // بلوحة المفاتيح فقط
    }
    toolsBtn.addEventListener("click", function (e) { e.stopPropagation(); showMenu(menu.hidden, e.detail === 0); });
    document.addEventListener("click", function (e) { if (!menu.hidden && !menu.contains(e.target)) showMenu(false); });
    root.addEventListener("keydown", function (e) { if (e.key === "Escape") { if (!menu.hidden) { showMenu(false); toolsBtn.focus(); } else if (!pickSheet.hidden) pickClose(); else if (app.classList.contains("ai-side-open")) openSide(false); } });

    // اقتراحات البداية (تختفي بعد أول سؤال)
    function suggestion(text, fn, icon, hue) {
      var b = el("button", "ai-sg hue-" + (hue || 2)); b.type = "button"; b.dir = "auto";
      var tile = el("span", "ai-sg-i"); tile.appendChild(ico(icon || "spark")); b.appendChild(tile);
      b.appendChild(el("span", "ai-sg-t", T(text)));
      b.addEventListener("click", fn); sugg.appendChild(b);
    }
    function askPage() { ask(T("اشرح لي الصفحة") + " " + opts.page(), "ask"); }
    function buildSugg() {
      sugg.textContent = "";
      if (hasLecture()) {
        if (opts.page) suggestion("اشرح الصفحة التي أمامي", askPage, "book", 5);
        suggestion("لخّص لي هذه المحاضرة", function () { ask(T("اكتب لي ورقة مذاكرة لهذه المحاضرة."), "sheet"); }, "sheet", 2);
        suggestion("اختبرني بخمسة أسئلة", function () { ask(T("اصنع 5 أسئلة اختيار من متعدد من هذه المحاضرة."), "quiz"); }, "quiz", 4);
        suggestion("بطاقات مراجعة", function () { ask(T("اصنع 8 بطاقات مراجعة من هذه المحاضرة."), "cards"); }, "cards", 3);
        suggestion("ما أهم ما في هذه المحاضرة للامتحان؟", function () { ask(T("ما أهم ما في هذه المحاضرة للامتحان؟"), "ask"); }, "past", 1);
      } else {
        suggestion("ماذا أراجع اليوم؟", function () { ask(T("ماذا أراجع اليوم؟"), "ask"); }, "today", 2);
        suggestion("متى امتحاني القادم؟", function () { ask(T("متى امتحاني القادم؟"), "ask"); }, "plan", 1);
        if (opts.picker) suggestion("ابنِ لي خطة مذاكرة", function () { ask(T("ابنِ لي خطة مذاكرة تغطي كل محاضرات موادي حتى الامتحان."), "ask", { noFile: true }); }, "sheet", 4);
        suggestion("راجع أخطائي", reviewMistakes, "mistakes", 3);
      }
    }

    // اختيار المحاضرة: قائمة بحث بدل قائمة منسدلة طويلة
    function openPicker() {
      pickSheet.textContent = "";
      var head = el("div", "ai-pick-head");
      var f = el("input", "ai-pick-q"); f.type = "search"; f.placeholder = T("ابحث عن محاضرة"); f.setAttribute("aria-label", T("ابحث عن محاضرة"));
      var x = iconBtn("close", "إغلاق", "ai-pick-x");
      head.appendChild(f); head.appendChild(x);
      var box = el("div", "ai-pick-list");
      pickSheet.appendChild(head); pickSheet.appendChild(box);
      function draw() {
        box.textContent = "";
        var q = f.value.trim().toLowerCase(), last = null;
        if (current && !q) {
          var none = el("button", "ai-pick-it ai-pick-none", T("بلا محاضرة: سؤال عام أو عن المنصة")); none.type = "button";
          none.addEventListener("click", function () { setLecture(null); pickClose(); }); box.appendChild(none);
        }
        files.forEach(function (it) {
          var label = it.number + (it.title ? " — " + it.title : "") + (it.part ? " · " + it.part : "");
          if (q && (it.course + " " + label).toLowerCase().indexOf(q) === -1) return;
          if (it.course !== last) { box.appendChild(el("div", "ai-pick-h", it.course)); last = it.course; }
          var b = el("button", "ai-pick-it" + (current && current.url === it.url ? " is-on" : "")); b.type = "button"; b.dir = "auto";
          plain(b, label);
          b.addEventListener("click", function () { setLecture(it); pickClose(); });
          box.appendChild(b);
        });
        if (!box.children.length) box.appendChild(el("p", "ai-convs-empty", T("لا نتائج.")));
      }
      f.addEventListener("input", draw); x.addEventListener("click", pickClose);
      draw(); pickSheet.hidden = false; f.focus();
    }
    function pickClose() { pickSheet.hidden = true; focusInput(); }
    function setLecture(it) {
      current = it;
      lecChip.textContent = "";
      lecChip.hidden = !it;
      if (it) {
        pdfText(it.url).catch(function () {}); // نبدأ القراءة مبكراً
        lecChip.appendChild(ico("book"));
        var t = el("span", "ai-lec-t"); t.dir = "auto"; plain(t, [it.course, it.number].filter(function (x) { return x || x === 0; }).join(" · ") + (it.title ? (it.course || it.number ? " — " : "") + it.title : "") + (it.part ? " · " + it.part : "")); lecChip.appendChild(t);
        if (opts.picker) { var rm = iconBtn("close", "بلا محاضرة", "ai-lec-x"); rm.addEventListener("click", function () { setLecture(null); }); lecChip.appendChild(rm); }
      }
      buildSugg();
    }
    if (current) setLecture(current); else buildSugg();

    /* إرفاق صورة: سؤال امتحان أو شكل أو جدول من الكاميرا أو المعرض */
    function clearPic() { picked = null; chip.hidden = true; chip.textContent = ""; fileIn.value = ""; }
    fileIn.addEventListener("change", function () {
      var f = fileIn.files && fileIn.files[0]; if (!f) return;
      if (!/^image\//.test(f.type)) { clearPic(); return; }
      shrinkImage(f).then(function (url) {
        picked = url; chip.textContent = "";
        var im = el("img"); im.src = url; im.alt = T("الصورة المرفقة"); chip.appendChild(im);
        var x = el("button", "ai-pic-x", "✕"); x.type = "button"; x.setAttribute("aria-label", T("احذف الصورة"));
        x.addEventListener("click", clearPic); chip.appendChild(x);
        chip.hidden = false; focusInput();
      }, function () { clearPic(); });
    });

    /* صفحة المساعد المثبتة (pinned) على iPhone وiPad: لمس مربع السؤال الفارغ يفتح لوحة المفاتيح دون أن يزيح iOS الصفحة ليُظهره؛
       الصفحة نفسها تصغر فوق لوحة المفاتيح. مع نص مكتوب يبقى اللمس كما هو ليضع الطالب المؤشر حيث يريد. */
    function focusInput() { if (opts.pinned) input.focus({ preventScroll: true }); else input.focus(); }
    if (opts.pinned && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1))) {
      var tap = null;
      input.addEventListener("touchstart", function (e) { var t = e.touches[0]; tap = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, at: Date.now() } : null; }, { passive: true });
      input.addEventListener("touchend", function (e) {
        var t = e.changedTouches[0], a = tap; tap = null;
        if (!a || !e.cancelable || input.value || document.activeElement === input || Date.now() - a.at > 450 || Math.abs(t.clientX - a.x) > 10 || Math.abs(t.clientY - a.y) > 10) return;
        e.preventDefault(); if (!menu.hidden) showMenu(false); focusInput();
      });
    }

    // صندوق يكبر مع النص حتى حد
    function grow() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 200) + "px"; }
    input.addEventListener("input", grow);
    stop.addEventListener("click", function () { if (ctl) ctl.abort(); });
    input.addEventListener("keydown", function (e) {
      // Enter يرسل على الحاسوب؛ على الهاتف يبقى سطراً جديداً (زر الإرسال ظاهر)
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing && !(window.matchMedia && matchMedia("(pointer: coarse)").matches)) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : send.click(); }
    });
    showHero(true);

    function add(cls, text) {
      var m = el("div", "ai-msg " + cls);
      if (text) m.appendChild(document.createTextNode(text));
      log.appendChild(m);
      toEnd();
      return m;
    }
    function fail(m, text) {
      m.className = "ai-msg ai-err"; m.textContent = "";
      m.appendChild(ico("alert"));
      var t = el("span", "ai-err-t", text); t.dir = "auto"; m.appendChild(t);
      if (typeof m._retry === "function") {
        var again = el("button", "ai-retry"); again.type = "button"; again.appendChild(ico("redo")); again.appendChild(el("span", "", T("حاول مرة أخرى")));
        again.addEventListener("click", function () { if (!busy) m._retry(); });
        m.appendChild(again);
      }
    }

    function showItems(box, mode, items, fileUrl, extra) {
      extra = extra || {};
      var fileNow = fileUrl ? { url: new URL(fileUrl, location.href).href } : current;
      var fileRef = fileUrl || (current && current.url) || null, course = extra.course || (current && current.courseId) || null;
      box.textContent = "";
      box.classList.add("ai-items");
      if (extra.review) box.appendChild(el("p", "ai-sheet-h", T("مراجعة أخطائك") + " (" + items.length + ")"));
      var total = items.length, answered = 0, right = 0, LET = ["أ", "ب", "ج", "د", "هـ", "و"];
      var score = el("div", "ai-score"); score.hidden = true;
      items.forEach(function (it, n) {
        var c = el("div", "ai-q" + (mode === "cards" ? " ai-flash" : ""));
        c.appendChild(el("span", "ai-qn", (mode === "cards" ? T("بطاقة") : T("سؤال")) + " " + (n + 1) + " " + T("من") + " " + total));
        var head = el("p", "ai-qh", it.q); head.dir = "auto"; c.appendChild(head);
        if (mode === "cards") {
          var d = el("details", "ai-ans"); var s = el("summary", "", T("أظهر الجواب")); d.appendChild(s);
          var p = el("p", "ai-p", it.a); p.dir = "auto"; d.appendChild(p); c.appendChild(d);
          d.addEventListener("toggle", function () { c.classList.toggle("is-open", d.open); });
        } else {
          var opts_ = el("div", "ai-opts"), why = el("p", "ai-why"); why.dir = "auto";
          why.hidden = true;
          it.options.forEach(function (o, i) {
            var b = el("button", "ai-opt"); b.type = "button"; b.dir = "auto";
            b.appendChild(el("span", "ai-opt-l", LET[i] || String(i + 1)));
            var ot = el("span", "ai-opt-t", o); ot.dir = "auto"; b.appendChild(ot);
            b.addEventListener("click", function () {
              if (c.dataset.done) return; c.dataset.done = "1";
              b.classList.add(i === it.correct ? "is-right" : "is-wrong");
              opts_.children[it.correct].classList.add("is-right");
              c.classList.add(i === it.correct ? "is-right" : "is-wrong");
              why.hidden = false;
              noteAnswer(it, i === it.correct, fileRef, course);
              if (extra.onAnswer) extra.onAnswer(it, i === it.correct);
              answered++; if (i === it.correct) right++;
              if (answered === total) {
                score.hidden = false; score.textContent = "";
                score.appendChild(el("strong", "", T("نتيجتك:") + " " + right + " " + T("من") + " " + total));
                var bar = el("span", "ai-score-bar"), fill = el("span"); fill.style.width = Math.round(100 * right / total) + "%"; bar.appendChild(fill); score.appendChild(bar);
                score.appendChild(el("small", "", right === total ? T("ممتاز! أجبت عن كل الأسئلة صحيحاً.") : T("الأسئلة التي أخطأت فيها محفوظة في «راجع أخطائي».")));
              }
            });
            opts_.appendChild(b);
          });
          c.appendChild(opts_);
          // تلميحان متدرجان، مخفيان حتى يطلبهما الطالب قبل أن يجيب
          if (it.hints && it.hints.length) {
            var shown = 0, hb = el("button", "ai-hint", T("تلميح")); hb.type = "button";
            hb.addEventListener("click", function () {
              if (c.dataset.done || shown >= it.hints.length) return;
              var hp = el("p", "ai-why ai-hint-t"); hp.dir = "auto"; plain(hp, it.hints[shown++]); c.insertBefore(hp, hb);
              if (shown >= it.hints.length) hb.hidden = true;
            });
            opts_.addEventListener("click", function () { hb.hidden = true; });
            c.appendChild(hb);
          }
          plain(why, (it.why ? it.why : ""));
          c.appendChild(why);
        }
        if (it.page) c.appendChild(el("small", "ai-page", T("صفحة الجواب في الملف:") + " " + it.page));
        box.appendChild(c);
      });
      if (mode !== "cards") box.appendChild(score);
      if (fileNow && fileNow.url && !extra.noSave) {
        var row = el("div", "ai-save");
        var sv = el("button", "btn btn-primary btn-sm", T("احفظها في أدوات الدراسة لهذا الملف")); sv.type = "button";
        var openA = el("a", "btn btn-secondary btn-sm", T("افتح الملف في القارئ"));
        openA.href = "pdf-notes.html?file=" + encodeURIComponent(fileNow.url);
        sv.addEventListener("click", function () {
          var done = opts.save ? opts.save(mode, items) : saveToStudy(fileNow.url, mode, items);
          sv.disabled = true;
          sv.textContent = done ? T("حُفظت ✓ تجدها في أدوات الدراسة داخل القارئ") : T("تعذّر الحفظ على هذا الجهاز");
        });
        row.appendChild(sv); if (!opts.save) row.appendChild(openA); box.appendChild(row);
      }
    }

    /* لوحة الجواب: المصادر وأدوات المتابعة. بجانب الجواب في الشاشة الواسعة، وتحته في الهاتف */
    function rail(box) {
      var r = null;
      [].forEach.call(box.children, function (c) { if (c.classList.contains("ai-rail")) r = c; });
      if (!r) { r = el("aside", "ai-rail"); r.setAttribute("aria-label", T("المصادر")); box.appendChild(r); box.classList.add("has-rail"); }
      return r;
    }
    /* المصادر: المحاضرات والصفحات التي اعتمد عليها الجواب (روابط تفتح المادة) */
    function showSources(box, list) {
      var old = box.querySelector(".ai-sources"); if (old) old.remove();
      if (!list || !list.length) return;
      var seen = {}, wrap = el("details", "ai-sources");
      var h = el("summary", "ai-rail-h"); h.appendChild(ico("book")); var hc = el("span", "", T("المصادر")); h.appendChild(hc); h.appendChild(ico("chev")); wrap.appendChild(h);
      wrap.open = app.classList.contains("ai-roomy");
      list.forEach(function (s) {
        var label = s.site ? T("دليل Medixa") : s.course + (s.number ? " · " + T("محاضرة") + " " + s.number : "") + (s.page ? " · " + T("ص") + " " + s.page : "");
        if (seen[label]) return; seen[label] = 1;
        var a = el("a", "ai-src"); a.href = s.href; a.title = (s.title ? s.title + " — " : "") + label;
        if (s.n) a.appendChild(el("b", "ai-src-n", "م" + s.n));
        var tx = el("span", "ai-src-t");
        var c1 = el("span", "ai-src-c", s.site ? T("دليل Medixa") : s.course); c1.dir = "auto"; tx.appendChild(c1);
        var where = s.site ? "" : (s.number ? T("محاضرة") + " " + s.number : "") + (s.page ? (s.number ? " · " : "") + T("ص") + " " + s.page : "");
        if (where) tx.appendChild(el("span", "ai-src-w", where));
        a.appendChild(tx);
        wrap.appendChild(a);
      });
      hc.textContent = T("المصادر") + " · " + wrap.querySelectorAll(".ai-src").length;
      var r = rail(box); r.insertBefore(wrap, r.firstChild);
    }
    /* أدوات هادئة تحت الجواب: نسخ، 👍/👎، إعادة الجواب (آخر جواب فقط)، واقتراحات تكمل الحديث عن المحاضرة المذكورة */
    function tools(box, text, sources, meta) {
      meta = meta || {};
      [].forEach.call(log.querySelectorAll(".ai-bot.is-latest"), function (b) { b.classList.remove("is-latest"); });
      box.classList.add("is-latest");
      var row = el("div", "ai-tools");
      var acts = el("div", "ai-acts");
      var cp = iconBtn("copy", "نسخ", "ai-act");
      cp.addEventListener("click", function () {
        var ok = function () { cp.replaceChild(ico("check"), cp.firstChild); setTimeout(function () { cp.replaceChild(ico("copy"), cp.firstChild); }, 1500); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () {});
      });
      acts.appendChild(cp);
      if (meta.mid && conv) {
        var rate = meta.rating || 0, up = iconBtn("up", "جواب جيد", "ai-act"), down = iconBtn("down", "جواب غير جيد", "ai-act");
        var paint = function () { up.setAttribute("aria-pressed", rate === 1 ? "true" : "false"); down.setAttribute("aria-pressed", rate === -1 ? "true" : "false"); };
        var setRate = function (v) {
          var before = rate; rate = rate === v ? 0 : v; paint();
          fetch("api/assistant/conversations/" + encodeURIComponent(conv) + "/messages/" + encodeURIComponent(meta.mid), { method: "PATCH", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating: rate }) })
            .then(function (r) { if (!r.ok) throw new Error("rate"); }).catch(function () { rate = before; paint(); });
        };
        up.addEventListener("click", function () { setRate(1); }); down.addEventListener("click", function () { setRate(-1); });
        paint(); acts.appendChild(up); acts.appendChild(down);
      }
      // جواب من بيانات المنصة (درجات، آخر محاضرة، الدردشة...): لا نموذج فيه، فلا «أعد الجواب» ولا «فكّر بعمق»
      if (meta.priv) { [].forEach.call(log.querySelectorAll(".ai-regen, .ai-deep"), function (b) { b.remove(); }); }
      if (meta.q && !meta.priv) {
        [].forEach.call(log.querySelectorAll(".ai-regen"), function (b) { b.remove(); });
        var rg = iconBtn("redo", "أعد الجواب", "ai-act ai-regen");
        rg.addEventListener("click", function () { redo(box, meta.q); });
        acts.appendChild(rg);
        // «فكّر بعمق»: ثلاثة نماذج مجانية ثم جامع، ويحل الجواب الجديد محل هذا. يُحسب 3 أسئلة من الحصة
        [].forEach.call(log.querySelectorAll(".ai-deep"), function (b) { b.remove(); });
        if (modesOn() && !meta.deep) {
          var dp = el("button", "ai-deep"); dp.type = "button"; dp.title = T("ثلاثة نماذج تجيب ثم أجمع أجوبتها. يُحسب 3 أسئلة من حصتك");
          dp.appendChild(ico("spark")); dp.appendChild(el("span", "", T("فكّر بعمق")));
          dp.addEventListener("click", function () { redo(box, meta.q, false, true); });
          acts.appendChild(dp);
        }
      }
      row.appendChild(acts);
      var lec = (sources || []).filter(function (s) { return !s.site && s.number; })[0];
      if (lec) {
        var next = el("div", "ai-next");
        var nh = el("div", "ai-rail-h"); nh.appendChild(ico("spark")); nh.appendChild(el("span", "", T("تابع المذاكرة"))); next.appendChild(nh);
        var name = lec.course + " — " + T("محاضرة") + " " + lec.number;
        [["اختبرني عليها", "اختبرني بخمسة أسئلة على "], ["لخّصها", "لخّص لي "]].forEach(function (x) {
          var c = el("button", "ai-chip", T(x[0])); c.type = "button"; c.title = name;
          c.addEventListener("click", function () { ask(T(x[1]) + name + (lec.title ? ": " + lec.title : ""), "ask"); });
          next.appendChild(c);
        });
        rail(box).appendChild(next);
      }
      var rl = null; [].forEach.call(box.children, function (c) { if (c.classList.contains("ai-rail")) rl = c; });
      box.insertBefore(row, rl);
    }
    /* آخر سؤال: قلم صغير لتعديله (يُرسل من جديد ويحلّ محل الجواب القديم) */
    function editable(ub, q) {
      [].forEach.call(log.querySelectorAll(".ai-edit"), function (b) { b.remove(); });
      if (ub.querySelector(".ai-user-pic")) return;
      var b = iconBtn("edit", "عدّل السؤال", "ai-act ai-edit");
      b.addEventListener("click", function () {
        if (busy) return;
        var box = el("div", "ai-editbox");
        var ta = el("textarea", "ai-edit-in"); ta.value = q; ta.dir = "auto"; ta.rows = Math.min(6, Math.max(2, q.split("\n").length + 1)); ta.setAttribute("aria-label", T("عدّل السؤال"));
        var row = el("div", "ai-edit-row");
        var cancel = el("button", "btn btn-secondary btn-sm", T("إلغاء")); cancel.type = "button";
        var save = el("button", "btn btn-primary btn-sm", T("أرسل")); save.type = "button";
        row.appendChild(cancel); row.appendChild(save); box.appendChild(ta); box.appendChild(row);
        ub.hidden = true; ub.parentNode.insertBefore(box, ub.nextSibling);
        ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
        cancel.addEventListener("click", function () { box.remove(); ub.hidden = false; });
        var go = function () { var v = ta.value.trim(); if (!v) return; box.remove(); ub.hidden = false; redo(ub, v, true); };
        save.addEventListener("click", go);
        ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); go(); } else if (e.key === "Escape") cancel.click(); });
      });
      ub.appendChild(b);
    }
    /* إعادة آخر تبادل: يُحذف من الشاشة ومن المحادثة المحفوظة ثم يُسأل من جديد */
    function redo(fromEl, q, isUser, deep) {
      if (busy) return;
      var users = log.querySelectorAll(".ai-user"), lastU = users[users.length - 1];
      if (!lastU || (isUser && fromEl !== lastU)) return;
      while (lastU.nextSibling) lastU.nextSibling.remove();
      lastU.remove();
      if (history.length >= 2 && history[history.length - 1].role === "assistant") history = history.slice(0, -2);
      ask(q, "ask", { noFile: !current, replaceLast: true, deep: !!deep });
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
        var t = el("span", "ai-step-t"); t.appendChild(el("span", "", T(st.label)));
        if (st.what) { var w = el("bdi", "ai-step-w"); plain(w, st.what); t.appendChild(w); }
        line.appendChild(t);
        stepsBox.appendChild(line); stepsBox.hidden = false;
      }
      if (st.state === "done" && !line.classList.contains("is-done")) {
        line.classList.add("is-done"); line.replaceChild(ico("check"), line.firstChild);
        if (st.info) { var inf = el("small", "ai-step-i", st.info); inf.dir = "auto"; line.appendChild(inf); }
      }
    }

    function foldSteps(box) {
      var n = box.querySelectorAll(".ai-step").length;
      if (!n) return;
      var hd = el("button", "ai-steps-h"); hd.type = "button"; hd.setAttribute("aria-expanded", "false");
      hd.appendChild(ico("check")); hd.appendChild(el("span", "", T("خطوات البحث") + " · " + n)); hd.appendChild(ico("chev"));
      hd.addEventListener("click", function () { var open = box.classList.toggle("is-folded") === false; hd.setAttribute("aria-expanded", open ? "true" : "false"); });
      box.insertBefore(hd, box.firstChild); box.classList.add("is-folded");
    }
    function finishJson(res, wait, mode, q) {
      wait.classList.remove("ai-pending");
      if (res.ok && res.j.items) showItems(wait, mode, res.j.items);
      else if (res.ok && res.j.answer && mode === "sheet") {
        wait.classList.add("ai-sheet");
        showSheet(wait, String(res.j.answer), current ? { course: current.course, number: current.number, title: current.title } : null);
      }
      else if (res.ok && res.j.answer) {
        wait.textContent = "";
        var body = el("div", "ai-body"); wait.appendChild(body);
        render(body, String(res.j.answer));
        showSources(wait, res.j.sources); tools(wait, String(res.j.answer), res.j.sources, { q: mode === "ask" ? q : "", priv: !!(res.j.priv || res.j.via === "medixa") });
        history.push({ role: "user", content: q }, { role: "assistant", content: res.j.priv ? PRIV_STUB : String(res.j.answer) });
        history = history.slice(-6);
      } else if (res.status === 401) {
        wait.className = "ai-msg ai-err"; wait.textContent = "";
        var a = el("a", "", T("سجّل الدخول لتستخدم المساعد الذكي"));
        a.href = "login.html?next=" + encodeURIComponent(opts.back || location.pathname.split("/").pop() + location.search);
        wait.appendChild(a);
      } else if (res.j && res.j.error === "quota") { wait._retry = null; fail(wait, res.j.message); limitAsk(wait, res.j); } // إعادة المحاولة لا تفيد قبل الغد أو قرار المشرف
      else fail(wait, res.j.message || T("حدث خطأ، حاول مرة أخرى."));
      if (res.j && res.j.quota) setQuota(res.j.quota);
    }

    /* جواب لم يكتمل (أوقفه الطالب أو انقطع الاتصال أو طال): يبقى ما وصل، ويدخل الذاكرة، وزر «أكمل الجواب» */
    function keepPartial(q, text) { history.push({ role: "user", content: q }, { role: "assistant", content: text + "\n…" }); history = history.slice(-6); }
    function cutShort(m, msg, canGo) {
      var old = m.querySelector(".ai-cut"); if (old) old.remove();
      var row = el("div", "ai-cut"); row.setAttribute("role", "status");
      row.appendChild(el("span", "ai-cut-t", msg));
      if (canGo !== false) {
        var go = el("button", "ai-cut-go"); go.type = "button"; go.appendChild(ico("redo")); go.appendChild(el("span", "", T("أكمل الجواب")));
        go.addEventListener("click", function () { if (busy) return; row.remove(); ask(T("كمل من حيث توقفت"), "ask", { noFile: false }); });
        row.appendChild(go);
      }
      m.appendChild(row);
    }

    /* ما حدث في «فكّر بعمق»، بلا ادعاء أن الجواب صحيح: اتفاق النماذج لا يثبت الصواب */
    function deepLine(d) {
      if (!d) return "";
      if (d.mcq && d.agree && d.of >= 2) return d.agree === d.of ? (d.of === 3 ? T("اتفقت 3 نماذج من 3 على هذا الاختيار") : T("اتفق نموذجان من 2 على هذا الاختيار"))
        : d.agree >= 2 ? T("اتفق نموذجان من 3 على هذا الاختيار، وخالفهما الثالث") : T("اختلفت النماذج، فقارنت أجوبتها واخترت");
      return d.of >= 2 ? T("جواب مجموع من أجوبة") + " " + d.of + " " + T("نماذج") : T("أجاب نموذج واحد فقط هذه المرة");
    }
    /* البث: الخطوات والكلمات تظهر فور وصولها */
    function readStream(r, wait, q, hadPic, mine) {
      var reader = r.body.getReader(), dec = new TextDecoder(), buf = "", text = "", sources = null, end = null, queued = false, closed = false;
      // دقيقة بلا أي بيانات (الخادم يرسل نبضة كل 15 ثانية) = الاتصال معلّق: نوقفه ونقول ذلك بدل الانتظار بلا نهاية
      var slow = false, idle = null, myCtl = ctl;
      function arm() { clearTimeout(idle); idle = setTimeout(function () { slow = true; try { reader.cancel(); } catch (e) { /* مغلق */ } if (myCtl) myCtl.abort(); }, opts.idleMs || 60000); }
      arm();
      wait.textContent = ""; wait.classList.remove("ai-pending");
      var stepsBox = el("div", "ai-steps"); stepsBox.hidden = true; wait.appendChild(stepsBox);
      var body = el("div", "ai-body ai-typing"); wait.appendChild(body);
      body.appendChild(el("span", "ai-dots", T("جارٍ التفكير…")));
      function paint() { queued = false; if (closed) return; render(body, text); toEnd(); }
      function onEvent(o) {
        if (o.sources) { sources = o.sources; }
        else if (o.step) { stepLine(stepsBox, o.step); toEnd(); }
        else if (o.quiz) {
          var qb = el("div", "ai-msg ai-bot");
          log.insertBefore(qb, wait.nextSibling);
          showItems(qb, o.quiz.mode, o.quiz.items, o.quiz.file, { review: o.quiz.review, course: o.quiz.source && o.quiz.source.courseId });
        }
        else if (o.sheet) {
          var sb = el("div", "ai-msg ai-bot ai-sheet");
          log.insertBefore(sb, wait.nextSibling);
          showSheet(sb, o.sheet.text, o.sheet.source);
        }
        else if (o.deep === "thinking") { var dots = body.querySelector(".ai-dots"); if (dots) dots.textContent = T("ثلاثة نماذج تفكر في سؤالك، ثم أجمع أجوبتها…"); }
        else if (typeof o.d === "string") { text += o.d; if (!queued) { queued = true; (window.requestAnimationFrame || setTimeout)(paint); } }
        else if (o.reset) { text = ""; if (!queued) { queued = true; (window.requestAnimationFrame || setTimeout)(paint); } }
        else if (o.done || o.error) end = o;
      }
      function pump() {
        return reader.read().then(function (x) {
          if (mine !== gen) { clearTimeout(idle); return; } // المستخدم انتقل إلى محادثة أخرى
          if (!x.done) {
            arm();
            buf += dec.decode(x.value, { stream: true });
            var i;
            while ((i = buf.indexOf("\n\n")) !== -1) {
              var line = buf.slice(0, i).trim(); buf = buf.slice(i + 2);
              if (line.indexOf("data:") === 0) { try { onEvent(JSON.parse(line.slice(5))); } catch (e) { /* سطر ناقص */ } }
            }
            return pump();
          }
          closed = true; clearTimeout(idle); body.classList.remove("ai-typing");
          if (slow) { fail(wait, T("تأخر الجواب كثيراً. حاول مرة أخرى.")); return; }
          if (end && end.done && text) {
            foldSteps(stepsBox);
            render(body, text); showSources(wait, sources);
            if (end.conversation) onConv(end.conversation, q);
            if (end.deep) { var dl = el("p", "ai-deep-line"); dl.appendChild(ico("spark")); dl.appendChild(el("span", "", deepLine(end.deep))); wait.insertBefore(dl, body.nextSibling); }
            tools(wait, text, sources, { mid: end.msg, q: hadPic ? "" : q, deep: !!end.deep, priv: !!(end.priv || end.via === "medixa") });
            history.push({ role: "user", content: q }, { role: "assistant", content: end.priv ? PRIV_STUB : text }); history = history.slice(-6);
            if (end.cut) cutShort(wait, T("الجواب طويل ولم يكتمل."), true);
          } else if (!end && text.trim()) { foldSteps(stepsBox); render(body, text); keepPartial(q, text); cutShort(wait, T("انقطع الجواب قبل أن يكتمل."), true); }
          else fail(wait, (end && end.message) || T("حدث خطأ، حاول مرة أخرى."));
          if (end && end.quota) setQuota(end.quota);
        }, function (err) {
          closed = true; clearTimeout(idle); body.classList.remove("ai-typing");
          if (mine !== gen) return;
          if (slow) { fail(wait, T("تأخر الجواب كثيراً. حاول مرة أخرى.")); return; }
          if (err && err.name === "AbortError") { foldSteps(stepsBox); render(body, text); if (text.trim()) keepPartial(q, text); cutShort(wait, T("أوقفتَ الجواب قبل أن يكتمل."), !!text.trim()); }
          else if (text.trim()) { foldSteps(stepsBox); render(body, text); keepPartial(q, text); cutShort(wait, T("انقطع الجواب قبل أن يكتمل."), true); }
          else throw err;
        });
      }
      return pump();
    }


    function setBusy(on) {
      busy = on; stop.hidden = !on; busyRow.hidden = !on && queuedBox.hidden;
      send.classList.toggle("is-wait", on); send.title = T(on ? "يُرسل بعد انتهاء الجواب" : "إرسال");
      toolsBtn.disabled = on;
    }
    var storedBusy = false;
    function ask(q, mode, how) {
      if (busy || storedBusy) return;
      // «اشرح لي الصفحة N» من ملف له شرح مخزّن: يُعرض فوراً بلا خادم. لا شرح لتلك الصفحة: يكمل السؤال كالمعتاد
      var stN = mode === "ask" && !picked && current && !(how && (how.noFile || how.storedTried || how.replaceLast)) && q && STORED_ASK.test(q) ? pageNamed(q) : 0;
      var stLec = stN ? storedLecture(current.url) : null;
      if (stLec) {
        storedBusy = true;
        var stFile = current;
        loadStudy(stLec.key).then(function (data) {
          storedBusy = false;
          var tops = pageTopics(data, stN);
          if (!tops.length || current !== stFile) { ask(q, mode, Object.assign({}, how || {}, { storedTried: true })); return; }
          showMenu(false); showHero(false);
          [].forEach.call(log.querySelectorAll(".ai-edit, .ai-regen"), function (b) { b.remove(); });
          var sub = add("ai-user"); sub.dir = "auto"; sub.appendChild(document.createTextNode(q));
          var sb = add("ai-bot");
          renderStored(sb, tops, stN, stLec, data);
          toEnd(true);
          history.push({ role: "user", content: q }, { role: "assistant", content: storedSummary(tops, stN) });
          history = history.slice(-6);
          // «اعد الشرح» بعده يذهب إلى المساعد بصفحة الشرح نفسها
          pdfText(stFile.url).then(function (pg) { lastPick = { url: stFile.url, pages: (pg || []).filter(function (x) { return x.p === stN; }) }; }, function () { /* لا شيء */ });
        });
        return;
      }
      showMenu(false);
      var noFile = !!(how && how.noFile);
      var file = noFile ? null : current;
      var img = mode === "ask" ? picked : null;
      if (!q && !img) return;
      if (!q) q = T("اشرح لي ما في هذه الصورة.");
      showHero(false);
      var ub = add("ai-user"); ub.dir = "auto"; ub.appendChild(document.createTextNode(q));
      if (img) { var th = el("img", "ai-user-pic"); th.src = img; th.alt = T("الصورة المرفقة"); ub.appendChild(th); clearPic(); }
      [].forEach.call(log.querySelectorAll(".ai-edit, .ai-regen"), function (b) { b.remove(); });
      var replaceLast = !!(how && how.replaceLast) && mode === "ask";
      setBusy(true);
      var mine = ++gen;
      var deep = !!(how && how.deep) && mode === "ask" && !img;
      var wait = add("ai-bot ai-pending", file ? T("أقرأ ملف المحاضرة…") : deep ? T("ثلاثة نماذج تفكر في سؤالك، ثم أجمع أجوبتها…") : T("جارٍ التفكير…"));
      toEnd(true);
      // خطأ في الاتصال أو تأخر: زر «حاول مرة أخرى» يعيد السؤال نفسه (لا يُحفظ شيء في المحادثة قبل نجاح الجواب)
      if (!img) wait._retry = function () { if (ub.parentNode) ub.remove(); if (wait.parentNode) wait.remove(); ask(q, mode, how); };
      toEnd();
      ctl = window.AbortController ? new AbortController() : null;
      // «اعد الشرح» و«كمل» بلا رقم صفحة ولا كلمة من الملف: نرسل صفحات السؤال السابق نفسها (كانت تصل كل الصفحات مقطوعة إلى 300 حرف، فقال «الصفحة 1 غير موجودة»)
      var near = {};
      var pagesP = file ? pdfText(file.url).then(function (pg) {
        var got = pickPages(pg, q, mode !== "ask"), loose = mode === "ask" && !pageNamed(q) && !pickHit(pg, q);
        var stL = loose && (isAdmin() || v14On) ? storedLecture(file.url) : null; // لحسابك وحسابات التجربة أولاً، مثل 77
        var byStored = stL ? loadStudy(stL.key).then(function (d) { var ps = d ? storedPages(d, q) : []; return ps.length ? pg.filter(function (x) { return ps.indexOf(x.p) >= 0; }) : null; }, function () { return null; }) : Promise.resolve(null);
        return byStored.then(function (sp) {
          if (sp && sp.length) got = sp;
          else if (loose && lastPick && lastPick.url === file.url) got = lastPick.pages;
          if (mode === "ask") { lastPick = { url: file.url, pages: got }; near = pageAround(pg, got); }
          return got;
        });
      }, function () { return null; }) : Promise.resolve(null);
      var pageNo = !img && file && mode === "ask" ? pageAsked(q) : 0;
      var imgP = pageNo ? pageImage(file.url, pageNo).catch(function () { return null; }) : Promise.resolve(img);
      // «اشرح لي الصفحة 7» وهي صورة بلا نص: نرسل صورتها
      if (!pageNo && !img && file && mode === "ask" && pageNamed(q)) imgP = pagesP.then(function (pg) {
        var n = pageNamed(q);
        if (!pg || pg.some(function (x) { return x.p === n && x.t.length > 40; })) return null;
        return pageImage(file.url, n).catch(function () { return null; });
      });
      var stF = file && mode === "ask" && !img && (isAdmin() || v14On) ? storedLecture(file.url) : null;
      var storedP = stF ? pagesP.then(function (pg) { return pg && pg.length ? loadStudy(stF.key).then(function (data) { return data ? storedContext(data, pg) : ""; }) : ""; }).catch(function () { return ""; }) : Promise.resolve("");
      Promise.all([pagesP, imgP, storedP]).then(function (got) {
        var pages = got[0]; img = got[1]; var stored = got[2] || "";
        if (file && !pages) wait.textContent = T("تعذّرت قراءة الملف؛ سأجيب بلا نصه.");
        else if (file && !pages.length) wait.textContent = T("هذا الملف صور بلا نص قابل للقراءة؛ سأجيب بلا نصه.");
        else wait.textContent = T("جارٍ التفكير…");
        var streamIt = mode === "ask" && !!(window.ReadableStream && window.TextDecoder);
        return fetch("api/assistant/ask", {
          method: "POST", credentials: "same-origin", signal: ctl ? ctl.signal : undefined,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: q, mode: mode, lang: lang(), explain: explainSet(), kmode: isAdmin() || v14On ? kmode() : undefined, stream: streamIt, conversation: mode === "ask" ? conv : null, replaceLast: replaceLast || undefined,
            courseName: file ? file.course : (noFile ? "" : opts.courseName),
            lectureTitle: file ? file.title : (noFile ? "" : opts.lectureTitle),
            around: near.around, section: near.section || undefined,
            pages: pages || [], context: (pages && pages.length) || noFile ? "" : opts.context, stored: stored || undefined,
            history: mode === "ask" ? history : [],
            deep: deep || undefined,
            image: img || undefined
          })
        });
      })
        .then(function (r) {
          if (mine !== gen) return;
          if (r.ok && r.body && /event-stream/.test(r.headers.get("content-type") || "")) return readStream(r, wait, q, !!img, mine);
          return r.json().catch(function () { return {}; }).then(function (j) { if (mine === gen) finishJson({ ok: r.ok, status: r.status, j: j }, wait, mode, q); });
        })
        .catch(function (err) {
          if (mine !== gen) return;
          if (err && err.name === "AbortError") { if (!wait.querySelector(".ai-body")) fail(wait, T("أوقفتَ الجواب.")); }
          else fail(wait, T("تعذر الاتصال، تحقق من الإنترنت."));
        })
        .then(function () {
          if (mine !== gen) return;
          ctl = null; setBusy(false); setTimeout(flushQueued, 0);
          if (mode === "ask" && !img && wait.querySelector(".ai-tools") && ub.parentNode) editable(ub, q);
          toEnd();
        });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = input.value.trim();
      if (!q && !picked) return;
      if (busy) { if (!q) return; input.value = ""; grow(); setQueued(queued ? queued + "\n" + q : q); return; } // الجواب يُكتب: السؤال ينتظر ولا يوقفه
      input.value = ""; grow();
      ask(q, "ask");
    });
    if (opts.conversation) openConv(opts.conversation);
    return { ask: ask, openConversation: openConv, newChat: newChat };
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

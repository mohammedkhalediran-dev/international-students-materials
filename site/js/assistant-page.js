/* js/assistant-page.js — صفحة المساعد الذكي الكاملة (assistant.html): ارتفاع يتبع لوحة المفاتيح على الهاتف، و?c=<id> يفتح محادثة محفوظة. */
(function () {
  "use strict";
  var root = document.getElementById("aiRoot");
  if (!root || !window.AIChat) return;
  /* iOS: لوحة المفاتيح تغطي الصفحة ولا تغيّر 100dvh، وقد تزيح الجزء الظاهر (offsetTop). الصفحة مثبتة (fixed في ai-modal.css)
     وتتبع الجزء الظاهر مباشرة مثل الدردشة (js/msgx.js). لا تُعد window.scrollTo هنا: مع scroll-behavior: smooth في style.css
     كان كل حدث تمرير يبدأ الحركة من جديد، فتزحف الصفحة نحو 10 ثوانٍ بعد فتح لوحة المفاتيح. */
  var vv = window.visualViewport, doc = document.documentElement, raf = 0;
  function fit() {
    raf = 0; if (vv && vv.scale > 1.02) return; // تكبير بالأصابع: لا نغيّر القياس
    var h = Math.round(vv ? vv.height : window.innerHeight); if (!h) return;
    doc.style.setProperty("--app-h", h + "px");
    doc.style.setProperty("--app-top", (vv ? Math.max(0, Math.round(vv.offsetTop)) : 0) + "px");
  }
  function ask() { if (!raf) raf = requestAnimationFrame(fit); }
  fit();
  if (vv) { vv.addEventListener("resize", ask); vv.addEventListener("scroll", ask); }
  ["resize", "orientationchange", "pageshow", "focusin", "focusout"].forEach(function (n) { window.addEventListener(n, ask); });
  // نسخة جديدة من الموقع: حين يتسلّم عامل الحفظ الجديد الصفحة نعيد تحميلها مرة واحدة (إن لم يبدأ الطالب الكتابة)،
  // فلا تبقى الواجهة القديمة المحفوظة على iPhone (تطبيق الشاشة الرئيسية بلا زر تحديث)
  if (navigator.serviceWorker && navigator.serviceWorker.controller) {
    var reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (reloaded || root.querySelector(".ai-msg")) return;
      var t = root.querySelector("textarea"); if (t && t.value.trim()) return;
      reloaded = true; location.reload();
    });
    navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update(); }).catch(function () {});
  }
  var id = null;
  try { id = new URL(location.href).searchParams.get("c"); } catch (e) {}
  if (reader()) return;
  var chat = AIChat.mount(root, {
    full: true, pinned: true, picker: true, home: "index.html",
    conversation: id && /^[A-Za-z0-9-]{8,40}$/.test(id) ? id : null,
    note: "يعرف موادك ويذكر المحاضرة والصفحة. قد يخطئ، فراجع الملف."
  });
  // سؤال كتبه الطالب في لوحة «ابحث واسأل» (js/quick.js): يُرسل مرة واحدة
  try { var now = sessionStorage.getItem("ms.askNow"); sessionStorage.removeItem("ms.askNow"); if (now && chat && !id) chat.ask(now.slice(0, 500), "ask"); } catch (e) { /* محجوب */ }

  /* داخل قارئ PDF (?in=reader، يفتحه js/studio-assistant.js في إطار): المحاضرة هي الملف المفتوح، والقارئ يعطينا
     المستند المفتوح نفسه (بلا تنزيل ثانٍ)، ورقم الصفحة الظاهرة، وحفظ الأسئلة والبطاقات في أدوات الدراسة. */
  function reader() {
    var host = null;
    try { if (window.parent !== window && new URL(location.href).searchParams.get("in") === "reader") host = window.parent.MedixaReaderAssistant; } catch (e) {}
    if (!host) return false;
    var base = document.createElement("base"); base.target = "_top"; document.head.appendChild(base); // الروابط تفتح في الصفحة كلها لا داخل الإطار
    var url = host.file, doc = host.doc(), found = null;
    if (doc) window.pdfjsLib = { getDocument: function () { return { promise: Promise.resolve(doc) }; } };
    var same = function (f) {
      try {
        var u = f.url || (SITE.filesBase || "files/") + String(f.path).split("/").map(encodeURIComponent).join("/");
        return decodeURIComponent(new URL(u, location.href).pathname) === decodeURIComponent(new URL(url, location.href).pathname);
      } catch (e) { return false; }
    };
    if (url && typeof COURSES !== "undefined") COURSES.forEach(function (c) {
      (c.lectures || []).forEach(function (l) { if (!found && (l.files || []).some(same)) found = { course: c.name, title: l.title || "" }; });
      if (!found && (c.extras || []).some(same)) found = { course: c.name, title: host.title };
    });
    AIChat.mount(root, {
      full: true, file: url || null, courseName: found ? found.course : "", lectureTitle: url ? (found && found.title) || host.title : "",
      placeholder: url ? "اسأل عن هذا الملف…" : null,
      note: url ? "يقرأ الملف ويجيب مع رقم الصفحة. قد يخطئ، فراجع الملف." : null,
      page: url ? host.page : null, save: url ? host.save : null, back: host.back
    });
    return true;
  }
})();

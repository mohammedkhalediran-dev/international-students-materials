/* js/assistant-page.js — صفحة المساعد الذكي الكاملة (assistant.html): ارتفاع يتبع لوحة المفاتيح على الهاتف، و?c=<id> يفتح محادثة محفوظة. */
(function () {
  "use strict";
  var root = document.getElementById("aiRoot");
  if (!root || !window.AIChat) return;
  // iOS: لوحة المفاتيح تغطي الصفحة ولا تغيّر 100dvh؛ نأخذ الارتفاع الظاهر فعلاً
  function fit() {
    var h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    document.documentElement.style.setProperty("--app-h", Math.round(h) + "px");
    if (window.visualViewport && window.visualViewport.offsetTop) window.scrollTo(0, 0);
  }
  fit();
  (window.visualViewport || window).addEventListener("resize", fit);
  if (window.visualViewport) window.visualViewport.addEventListener("scroll", fit);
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
  AIChat.mount(root, {
    full: true, picker: true, home: "index.html",
    conversation: id && /^[A-Za-z0-9-]{8,40}$/.test(id) ? id : null,
    note: "يعرف موادك وجدولك وامتحاناتك، ويبحث في كل المحاضرات ويذكر المحاضرة والصفحة. قد يخطئ، راجع الملف للتأكد."
  });
})();

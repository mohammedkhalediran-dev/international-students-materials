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
  var id = null;
  try { id = new URL(location.href).searchParams.get("c"); } catch (e) {}
  AIChat.mount(root, {
    full: true, picker: true, home: "index.html",
    conversation: id && /^[A-Za-z0-9-]{8,40}$/.test(id) ? id : null,
    note: "يعرف موادك وجدولك وامتحاناتك، ويبحث في كل المحاضرات ويذكر المحاضرة والصفحة. قد يخطئ، راجع الملف للتأكد."
  });
})();

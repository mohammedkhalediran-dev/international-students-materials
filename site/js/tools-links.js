/* js/tools-links.js — بطاقة «مختبر التشريح» (نسخة MEDIXA من Speed Anatomy) في أدوات الدراسة (بطلب محمد 2026-12-05).
   الرابط لا يُكتب هنا: يأتي من الخادم (/api/tools/config) الذي يقرأ إعداداً مستقلاً ويتحقق أن الرابط يفتح بلا حساب.
   الطالب يرى البطاقة فقط عندما يكون الرابط عاماً؛ المشرف يراها دائماً مع ملاحظة إن كانت لا تزال خاصة. */
(function () {
  "use strict";
  var card = document.getElementById("speedAnatomyCard");
  if (!card || !window.fetch) return;
  var NOTE = {
    private: "للمشرف فقط: الرابط خاص ولا يفتح للطلاب بعد",
    disabled: "للمشرف فقط: البطاقة موقوفة من الإعداد",
    unreachable: "للمشرف فقط: تعذّر الوصول إلى الرابط"
  };
  fetch("api/tools/config", { credentials: "same-origin", cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    var s = d && d.speedAnatomy;
    if (!s || !s.url) return;
    card.href = s.url;
    if (!s.available) {
      var n = document.createElement("small");
      n.className = "tool-note";
      n.textContent = NOTE[s.status] || ("للمشرف فقط: الرابط غير متاح للطلاب (" + s.status + ")");
      card.querySelector("div").appendChild(n);
    }
    card.hidden = false;
    if (window.I18N && I18N.apply) I18N.apply();
  }).catch(function () {});
})();

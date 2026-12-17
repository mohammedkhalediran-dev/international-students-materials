/* js/telegram-admin.js — إعداد بوت تلغرام لنقل المحاضرات (للمشرف فقط، عربي فقط مثل صفحات الإدارة) */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function msg(text, ok) { var n = $("msg"); n.textContent = text || ""; n.hidden = !text; n.className = "up-msg" + (ok ? " is-ok" : ""); }
  function line(box, text) { box.appendChild(el("p", "up-item-sub", text)); }

  function row(box, name, sub, onRemove) {
    var r = el("div", "up-item"), main = el("div", "up-item-main");
    main.appendChild(el("div", "up-item-name", name));
    if (sub) main.appendChild(el("div", "up-item-sub", sub));
    r.appendChild(main);
    var b = el("button", "btn btn-secondary btn-sm", "إزالة"); b.type = "button";
    b.addEventListener("click", onRemove);
    var acts = el("div", "up-actions"); acts.appendChild(b); r.appendChild(acts);
    box.appendChild(r);
  }
  function remove(body) {
    MSAuth.api("POST", "telegram/remove", body).then(function (r) { if (r.status === 200) load(); else msg("تعذّرت الإزالة."); });
  }

  function load() {
    MSAuth.api("GET", "telegram/status").then(function (r) {
      $("setupCard").hidden = false;
      var st = $("status"); st.textContent = "";
      if (r.status === 503) { line(st, "لم يُضبط سرّ TELEGRAM_BOT_TOKEN في Cloudflare بعد (الخطوات أدناه)."); $("setup").disabled = true; return; }
      if (r.status !== 200) { msg("تعذّر تحميل الحالة."); return; }
      var d = r.data;
      line(st, d.bot ? "البوت: @" + d.bot.username : "تعذّر الوصول إلى البوت: تأكد من الرمز.");
      line(st, d.webhook.active ? "الاستقبال مفعّل ✓" + (d.webhook.pending ? " (بانتظار " + d.webhook.pending + ")" : "") : "الاستقبال غير مفعّل: اضغط «تفعيل البوت».");
      if (d.webhook.lastError) line(st, "آخر خطأ من تلغرام: " + d.webhook.lastError);
      if (d.bot && !d.bot.readsGroups) line(st, "⚠️ وضع الخصوصية مفعّل: البوت لا يرى ملفات المجموعة. في BotFather: ‎/setprivacy ← Disable ثم أعد إضافته للمجموعة.");
      $("listCard").hidden = false;
      var c = $("chats"); c.textContent = "";
      if (!d.chats.length) line(c, "لا توجد. أضف البوت للمجموعة واكتب فيها ‎/watch 3");
      d.chats.forEach(function (x) { row(c, x.title || String(x.id), "الكورس " + x.sem, function () { remove({ chat: x.id }); }); });
      var o = $("owners"); o.textContent = "";
      if (!d.owners.length) line(o, "لا يوجد. اضغط «تفعيل البوت وربط حسابي».");
      d.owners.forEach(function (x) { row(o, x.name || String(x.id), "يصله إشعار كل ملف ويختار المادة عند الغموض", function () { remove({ owner: x.id }); }); });
    });
  }

  $("setup").addEventListener("click", function () {
    $("setup").disabled = true;
    MSAuth.api("POST", "telegram/setup", {}).then(function (r) {
      $("setup").disabled = false;
      if (r.status !== 200) { msg("تعذّر التفعيل" + (r.data && r.data.detail ? ": " + r.data.detail : ".")); return; }
      var box = $("linkBox"); box.textContent = "تم التفعيل. افتح هذا الرابط في تلغرام واضغط Start خلال 15 دقيقة: ";
      if (r.data.link) { var a = el("a", "", "ربط حسابي"); a.href = r.data.link; a.target = "_blank"; a.rel = "noopener"; box.appendChild(a); }
      box.hidden = false;
      load();
    });
  });

  MSAuth.me().then(function (u) {
    if (!u) { location.href = "login.html?next=telegram-admin.html"; return; }
    if (u.role !== "admin") { msg("هذه الصفحة للمشرف فقط."); return; }
    load();
  });
})();

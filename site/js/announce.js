/* js/announce.js — كتابة التبليغات وحذفها لممثل الدفعة والمشرفين (بالعربية فقط، مثل صفحة الرفع والإدارة) */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function msg(text, ok) { var n = $("msg"); n.textContent = text || ""; n.hidden = !text; n.className = "up-msg" + (ok ? " is-ok" : ""); }

  var me = null, SEMN = { 1: "الكورس الأول", 2: "الكورس الثاني", 3: "الكورس الثالث" };
  function render(items) {
    var box = $("list");
    box.textContent = "";
    if (!items.length) { box.appendChild(el("p", "up-hint", "لا توجد تبليغات منشورة.")); return; }
    items.forEach(function (a) {
      var row = el("div", "up-item");
      var main = el("div", "up-item-main");
      main.appendChild(el("div", "up-item-name", a.title));
      if (a.body) main.appendChild(el("div", "up-item-sub", a.body));
      main.appendChild(el("div", "up-item-sub", a.by + " · " + new Date(a.at).toLocaleDateString("ar-u-nu-latn") + " · " + (a.semester ? "لطلاب " + SEMN[a.semester] : "لكل الطلاب")));
      main.appendChild(el("div", "up-item-sub", a.expires ? (a.expired ? "انتهى في " : "ينتهي في ") + new Date(a.expires).toLocaleString("ar-u-nu-latn") : "دائم"));
      row.appendChild(main);
      var acts = el("div", "up-actions");
      var del = el("button", "btn btn-secondary btn-sm", "حذف");
      del.type = "button";
      del.addEventListener("click", function () {
        MSAuth.api("POST", "announcements/delete", { id: a.id }).then(function (r) {
          if (r.status === 200) { msg("تم الحذف.", true); load(); } else msg("تعذّر الحذف.");
        });
      });
      // الممثل يحذف تبليغات كورسه فقط (الخادم يرفض غيرها)
      if (me.role === "admin" || (a.semester && a.semester === me.scope)) acts.appendChild(del);
      row.appendChild(acts);
      box.appendChild(row);
    });
  }

  function load() {
    MSAuth.api("GET", "announcements" + (me.role === "rep" && me.scope ? "?sem=" + me.scope : "")).then(function (r) {
      if (r.status === 200) render(r.data.items || []); else msg("تعذّر تحميل التبليغات.");
    });
  }

  $("form").addEventListener("submit", function (e) {
    e.preventDefault();
    var title = $("title").value.trim();
    if (!title) { msg("اكتب عنواناً للتبليغ."); return; }
    $("send").disabled = true;
    var target = $("target").value;
    MSAuth.api("POST", "announcements", { title: title, body: $("body").value.trim(), semester: target ? Number(target) : null, duration: $("duration").value }).then(function (r) {
      $("send").disabled = false;
      if (r.status === 200) {
        $("title").value = ""; $("body").value = "";
        var reach = r.data && typeof r.data.reach === "number" ? r.data.reach : null;
        msg(reach ? "نُشر التبليغ. الأجهزة المشتركة التي يصلها إشعاره: " + reach : "نُشر التبليغ.", true);
        load();
      }
      else if (r.status === 403) msg("ليس لديك صلاحية نشر التبليغات.");
      else if (r.status === 401) location.href = "login.html?next=announce.html";
      else msg("تأكد من العنوان (حتى 120 حرفاً) والنص (حتى 2000 حرف).");
    });
  });

  MSAuth.me().then(function (u) {
    if (!u) { location.href = "login.html?next=announce.html"; return; }
    if (u.role !== "rep" && u.role !== "admin") { msg("هذه الصفحة لممثل الدفعة والمشرفين فقط."); return; }
    if (u.role === "rep" && !u.scope) { msg("لم يحدّد المشرف الكورس الذي تمثّله بعد."); return; }
    me = u;
    if (u.role === "rep") { // الممثل: لطلاب كورسه فقط (الخادم يفرضه)
      $("target").value = String(u.scope); $("target").disabled = true;
      $("targetHint").textContent = "تبليغاتك تصل إلى طلاب " + SEMN[u.scope] + " فقط."; $("targetHint").hidden = false;
    }
    $("formCard").hidden = false;
    $("listCard").hidden = false;
    load();
  });
})();

/* js/delete-account.js — زر «حذف حسابي نهائياً» في الملف الشخصي (بطلب محمد 2026-12-21). */
(function () {
  "use strict";
  var main = document.getElementById("main");
  if (!main || !window.MSAuth) return;
  var T = function (x) { return (window.MS && MS.tr) ? MS.tr(x) : x; };
  MSAuth.me().then(function (u) {
    if (!u) return;
    var sec = document.createElement("section");
    sec.className = "pf-danger";
    var h = document.createElement("h2"); h.textContent = T("حذف الحساب");
    var p = document.createElement("p");
    p.textContent = T("يحذف حسابك وكل بياناتك نهائياً: المفضلة والتقدم وكتابتك على الملفات ورسائلك. لا يمكن التراجع.");
    var go = document.createElement("button"); go.type = "button"; go.className = "tt-btn"; go.textContent = T("حذف حسابي نهائياً");
    var box = document.createElement("div"); box.hidden = true;
    var pw = document.createElement("input"); pw.type = "password"; pw.autocomplete = "current-password"; pw.placeholder = T("كلمة المرور للتأكيد");
    pw.hidden = u.method !== "password";
    var ok = document.createElement("button"); ok.type = "button"; ok.className = "tt-btn is-primary"; ok.textContent = T("تأكيد الحذف النهائي");
    var msg = document.createElement("p"); msg.className = "pf-danger-msg"; msg.setAttribute("role", "status");
    box.appendChild(pw); box.appendChild(ok);
    sec.appendChild(h); sec.appendChild(p);
    if (u.role === "admin") { var a = document.createElement("p"); a.textContent = T("حساب المشرف لا يُحذف من هنا."); sec.appendChild(a); }
    else { sec.appendChild(go); sec.appendChild(box); }
    sec.appendChild(msg);
    main.appendChild(sec);
    go.addEventListener("click", function () { box.hidden = false; go.hidden = true; if (!pw.hidden) pw.focus(); });
    ok.addEventListener("click", function () {
      msg.textContent = ""; ok.disabled = true;
      MSAuth.api("POST", "auth/delete", { confirm: true, password: pw.value }).then(function (r) {
        ok.disabled = false;
        if (r.status === 200) {
          ["ms.authed", "ms.guest", "ms.userCache", "ms.pub", "ms.sem", "ms.fav", "ms.read", "ms.last", "ms.review", "ms.study", "ms.exam", "ms.planner", "ms.tasks", "ms.focus", "ms.explain"].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { /* لا شيء */ } });
          (MSAuth.forget ? MSAuth.forget() : Promise.resolve()).then(function () { location.href = "login.html"; });
        } else msg.textContent = T(r.data && r.data.error === "bad_credentials" ? "كلمة المرور غير صحيحة." : "تعذّر حذف الحساب. حاول مرة أخرى.");
      });
    });
  });
})();

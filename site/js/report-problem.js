/* js/report-problem.js — «الإبلاغ عن مشكلة» (بطلب محمد 2026-12-21).
   الطالب (أو الزائر) يكتب المشكلة فتصل إلى لوحة الإدارة (reports-admin.html). الخادم: functions/_lib/reports.js.
   يُفتح من رابط «الإبلاغ عن مشكلة» في القائمة الجانبية (href="#report") أو بـ MedixaReport.open().
   صاحب الحساب يرى بلاغاته السابقة وحالتها وردّ المشرف. كل نص من المستخدم أو الخادم يُكتب بـ textContent فقط. */
(function () {
  "use strict";
  var CATS = [
    ["bug", "خلل تقني في الموقع"],
    ["content", "ملف أو محاضرة (ناقصة أو خاطئة)"],
    ["account", "مشكلة في الحساب أو الدخول"],
    ["suggestion", "اقتراح لتحسين المنصة"],
    ["other", "شيء آخر"]
  ];
  var CAT_SHORT = { bug: "خلل تقني", content: "ملف أو محاضرة", account: "الحساب", suggestion: "اقتراح", other: "أخرى" };
  var ERR = {
    too_short: "اكتب وصفاً أوضح للمشكلة (5 أحرف على الأقل).",
    too_long: "النص طويل جداً (الحد 2000 حرف).",
    rate_limited: "أرسلت بلاغات كثيرة. حاول بعد دقائق.",
    not_migrated: "الخدمة غير جاهزة بعد. حاول لاحقاً.",
    not_configured: "الخدمة غير جاهزة بعد. حاول لاحقاً."
  };
  function T(s) { return window.I18N && I18N.t ? I18N.t(s) : s; }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function apply() { if (window.I18N && I18N.apply) I18N.apply(); }
  function base() { var p = location.pathname; return p.slice(0, p.lastIndexOf("/") + 1); }
  function api(method, path, body) {
    var o = { method: method, credentials: "same-origin", headers: { accept: "application/json" } };
    if (body) { o.headers["content-type"] = "application/json"; o.body = JSON.stringify(body); }
    return fetch(base() + "api/" + path, o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; });
    });
  }
  function fmtDate(t) {
    try { return new Date(t).toLocaleDateString(window.I18N && I18N.lang === "en" ? "en-GB" : "ar-IQ", { day: "numeric", month: "short", year: "numeric" }); }
    catch (e) { return ""; }
  }

  var dlg, form, cat, body, contact, count, send, msg, mine, mineList, done;

  function build() {
    dlg = el("dialog", "rp-dialog"); dlg.id = "reportDialog"; dlg.setAttribute("aria-labelledby", "rpTitle");
    var head = el("div", "rp-head");
    var h = el("h2", "rp-title", "الإبلاغ عن مشكلة"); h.id = "rpTitle"; head.appendChild(h);
    var x = el("button", "rp-close"); x.type = "button"; x.setAttribute("aria-label", "إغلاق");
    x.textContent = "×";
    x.addEventListener("click", close);
    head.appendChild(x);
    dlg.appendChild(head);
    dlg.appendChild(el("p", "rp-sub", "أخبرنا بما حدث وسيصل بلاغك إلى إدارة المنصة."));

    form = el("form", "rp-form"); form.noValidate = true;
    var l1 = el("label", "rp-label", "نوع المشكلة"); l1.htmlFor = "rpCat"; form.appendChild(l1);
    cat = el("select", "field rp-field"); cat.id = "rpCat";
    CATS.forEach(function (c) { var o = el("option", null, c[1]); o.value = c[0]; cat.appendChild(o); });
    form.appendChild(cat);

    var l2 = el("label", "rp-label", "اشرح المشكلة"); l2.htmlFor = "rpBody"; form.appendChild(l2);
    body = el("textarea", "field rp-field rp-text"); body.id = "rpBody"; body.maxLength = 2000; body.rows = 5; body.required = true;
    body.placeholder = T("مثال: ملف المحاضرة 3 في مادة الكيمياء لا يفتح على الآيباد");
    form.appendChild(body);
    count = el("div", "rp-count", "0 / 2000"); form.appendChild(count);
    body.addEventListener("input", function () { count.textContent = body.value.length + " / 2000"; });

    var l3 = el("label", "rp-label", "وسيلة تواصل (اختياري)"); l3.htmlFor = "rpContact"; form.appendChild(l3);
    contact = el("input", "field rp-field"); contact.id = "rpContact"; contact.type = "text"; contact.maxLength = 120; contact.autocomplete = "off";
    contact.placeholder = T("رقم واتساب أو تلغرام أو بريد إن أردت أن نتواصل معك");
    form.appendChild(contact);

    msg = el("p", "rp-msg"); msg.setAttribute("role", "status"); msg.setAttribute("aria-live", "polite"); form.appendChild(msg);
    var row = el("div", "rp-actions");
    send = el("button", "btn btn-primary rp-send", "إرسال البلاغ"); send.type = "submit";
    var cancel = el("button", "btn btn-secondary", "إلغاء"); cancel.type = "button"; cancel.addEventListener("click", close);
    row.appendChild(send); row.appendChild(cancel);
    form.appendChild(row);
    form.addEventListener("submit", submit);
    dlg.appendChild(form);

    done = el("div", "rp-done"); done.hidden = true;
    done.appendChild(el("div", "rp-done-mark", "✓"));
    done.appendChild(el("p", "rp-done-title", "وصل بلاغك، شكراً لك"));
    done.appendChild(el("p", "rp-sub", "ستراجعه الإدارة قريباً. إن كنت مسجّلاً الدخول سترى الردّ هنا."));
    var again = el("button", "btn btn-secondary btn-sm", "إرسال بلاغ آخر"); again.type = "button";
    again.addEventListener("click", function () { done.hidden = true; form.hidden = false; body.focus(); });
    done.appendChild(again);
    dlg.appendChild(done);

    mine = el("section", "rp-mine"); mine.hidden = true;
    mine.appendChild(el("h3", "rp-mine-title", "بلاغاتي السابقة"));
    mineList = el("ul", "rp-list"); mine.appendChild(mineList);
    dlg.appendChild(mine);

    dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });
    dlg.addEventListener("close", function () { if (location.hash === "#report") history.replaceState(null, "", location.pathname + location.search); });
    document.body.appendChild(dlg);
    apply();
  }

  function setMsg(text, kind) { msg.textContent = text ? T(text) : ""; msg.className = "rp-msg" + (kind ? " is-" + kind : ""); }

  function submit(e) {
    e.preventDefault();
    var text = body.value.trim();
    if (text.length < 5) { setMsg(ERR.too_short, "error"); body.focus(); return; }
    send.disabled = true; setMsg("جارٍ الإرسال…");
    api("POST", "reports", { category: cat.value, body: text, contact: contact.value.trim(), page: location.pathname + location.search })
      .then(function (r) {
        send.disabled = false;
        if (r.ok) {
          setMsg(""); body.value = ""; contact.value = ""; count.textContent = "0 / 2000";
          form.hidden = true; done.hidden = false;
          loadMine();
        } else setMsg(ERR[r.error] || "تعذّر الإرسال. تحقق من الاتصال وحاول مجدداً.", "error");
      }, function () { send.disabled = false; setMsg("تعذّر الإرسال. تحقق من الاتصال وحاول مجدداً.", "error"); });
  }

  function loadMine() {
    api("GET", "reports/mine").then(function (r) {
      mineList.textContent = "";
      if (!r.ok || !r.reports || !r.reports.length) { mine.hidden = true; return; }
      r.reports.forEach(function (it) {
        var li = el("li", "rp-item");
        var top = el("div", "rp-item-top");
        top.appendChild(el("span", "rp-badge rp-" + (it.status === "done" ? "done" : "open"), it.status === "done" ? "تمت المعالجة" : "قيد المراجعة"));
        top.appendChild(el("span", "rp-meta", T(CAT_SHORT[it.category] || "أخرى") + " · " + fmtDate(it.created_at)));
        li.appendChild(top);
        li.appendChild(el("p", "rp-item-body", it.body));
        if (it.admin_note) {
          var rep = el("div", "rp-reply");
          rep.appendChild(el("span", "rp-reply-label", "ردّ الإدارة"));
          rep.appendChild(el("p", "rp-reply-text", it.admin_note));
          li.appendChild(rep);
        }
        mineList.appendChild(li);
      });
      mine.hidden = false;
      apply();
    }, function () { mine.hidden = true; });
  }

  function open() {
    if (!dlg) build();
    form.hidden = false; done.hidden = true; setMsg("");
    if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
    loadMine();
    setTimeout(function () { try { body.focus(); } catch (e) { /* */ } }, 50);
  }
  function close() { if (!dlg) return; if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); }

  window.MedixaReport = { open: open, close: close };

  // رابط «الإبلاغ عن مشكلة» في القائمة الجانبية (أو أي رابط ينتهي بـ #report في الصفحة نفسها)
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href$="#report"]') : null;
    if (!a) return;
    var href = a.getAttribute("href");
    if (href !== "#report" && a.pathname !== location.pathname) return; // رابط لصفحة أخرى: تفتح هناك
    e.preventDefault();
    open();
  }, true);
  // فتح مباشر من رابط (مثلاً إشعار ردّ المشرف: index.html#report)
  function fromHash() { if (location.hash === "#report") open(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fromHash); else fromHash();
  window.addEventListener("hashchange", fromHash);
})();

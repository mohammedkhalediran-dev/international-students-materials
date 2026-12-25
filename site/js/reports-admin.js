/* js/reports-admin.js — «بلاغات الطلاب» للمشرف فقط (عربي فقط مثل صفحات الإدارة). الخادم: functions/_lib/reports.js.
   كل نص كتبه الطالب أو الزائر يُكتب بـ textContent فقط. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var api = function (m, p, b) { return MSAuth.api(m, p, b); };
  var CAT = { bug: "خلل تقني", content: "ملف أو محاضرة", account: "الحساب", suggestion: "اقتراح", other: "أخرى" };
  var CAT_COLOR = { bug: "red", content: "blue", account: "purple", suggestion: "green", other: "" };
  var state = { status: "open", cat: "", items: [] };
  var NUM = new Intl.NumberFormat("ar-IQ");

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function svg(id) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("aria-hidden", "true");
    var u = document.createElementNS("http://www.w3.org/2000/svg", "use"); u.setAttribute("href", "#i-" + id); s.appendChild(u);
    return s;
  }
  var PERM_UNTIL = 253402300799000; // الكتم الدائم (انظر functions/_lib/chat.js)
  var MUTE_OPTS = [["60", "ساعة"], ["360", "6 ساعات"], ["1440", "يوم"], ["4320", "3 أيام"], ["10080", "أسبوع"], ["43200", "30 يوماً"], ["perm", "دائم"]];
  function btn(cls, icon, text) { var b = el("button", "btn " + (cls || "")); b.type = "button"; if (icon) b.appendChild(svg(icon)); b.appendChild(document.createTextNode(text)); return b; }
  function fmt(t) {
    try { return new Date(t).toLocaleString("ar-IQ", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
    catch (e) { return ""; }
  }
  var toastTimer;
  function toast(text, err) {
    var t = $("toast"); t.textContent = text; t.className = "toast" + (err ? " err" : ""); t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
  }
  function errText(r) {
    var e = r && r.data && r.data.error;
    if (r.status === 0) return "لا اتصال بالإنترنت.";
    if (e === "not_migrated") return "جدول البلاغات غير موجود بعد في قاعدة البيانات (يُنشأ تلقائياً بعد النشر).";
    if (e === "not_configured") return "قاعدة البيانات غير مربوطة.";
    return "حدث خطأ (" + (e || r.status) + ").";
  }

  /* ---------- المظهر والقائمة (مثل مركز الإدارة) ---------- */
  $("themeToggle").setAttribute("aria-pressed", String(document.documentElement.getAttribute("data-admin-theme") === "light"));
  $("themeToggle").addEventListener("click", function () {
    var light = document.documentElement.getAttribute("data-admin-theme") !== "light";
    document.documentElement.setAttribute("data-admin-theme", light ? "light" : "dark");
    $("themeToggle").setAttribute("aria-pressed", String(light));
    try { localStorage.setItem("ms.admin.theme", light ? "light" : "dark"); } catch (e) { /* لا شيء */ }
  });
  function menu(open) { $("sidebar").classList.toggle("open", open); $("scrim").hidden = !open; $("menuToggle").setAttribute("aria-expanded", String(open)); }
  $("menuToggle").addEventListener("click", function () { menu(!$("sidebar").classList.contains("open")); });
  $("scrim").addEventListener("click", function () { menu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") menu(false); });

  /* ---------- القائمة ---------- */
  function setState(text, err) { var s = $("state"); s.textContent = text || ""; s.hidden = !text; s.className = "state" + (err ? " error" : ""); }

  function load() {
    setState("جارٍ التحميل…");
    api("GET", "reports/admin?status=" + state.status).then(function (r) {
      if (r.status !== 200) { $("list").textContent = ""; setState(errText(r), true); return; }
      state.items = r.data.reports || [];
      var c = r.data.counts || {};
      $("cOpen").textContent = c.open ? "(" + NUM.format(c.open) + ")" : "";
      $("cDone").textContent = c.done ? "(" + NUM.format(c.done) + ")" : "";
      openN.problems = c.open || 0; paintCounts();
      render();
    });
  }

  function render() {
    var list = $("list"); list.textContent = "";
    var items = state.items.filter(function (it) { return !state.cat || it.category === state.cat; });
    if (!items.length) { setState(state.status === "open" ? "لا بلاغات مفتوحة الآن." : "لا بلاغات هنا."); return; }
    setState("");
    items.forEach(function (it) { list.appendChild(card(it)); });
  }

  function card(it) {
    var li = el("li", "rpa-item" + (it.status === "done" ? " is-done" : ""));
    var top = el("div", "rpa-top");
    var who = el("div", "rpa-who");
    who.appendChild(el("strong", "rpa-name", it.name || "زائر"));
    if (it.email) who.appendChild(el("span", "rpa-email ltr", it.email));
    if (!it.user_id) who.appendChild(el("span", "pill", "بلا حساب"));
    top.appendChild(who);
    var tags = el("div", "rpa-tags");
    tags.appendChild(el("span", "pill " + (CAT_COLOR[it.category] || ""), CAT[it.category] || "أخرى"));
    tags.appendChild(el("span", "pill " + (it.status === "done" ? "green" : "amber"), it.status === "done" ? "تمت المعالجة" : "مفتوح"));
    tags.appendChild(el("span", "subtle num", "#" + it.id + " · " + fmt(it.created_at)));
    top.appendChild(tags);
    li.appendChild(top);

    li.appendChild(el("p", "rpa-body", it.body));

    var meta = el("dl", "rpa-meta");
    function add(k, v, ltr) { if (!v) return; meta.appendChild(el("dt", null, k)); meta.appendChild(el("dd", ltr ? "ltr" : null, v)); }
    add("وسيلة التواصل", it.contact, false);
    add("الصفحة", it.page, true);
    add("الجهاز", it.ua, true);
    if (meta.childNodes.length) li.appendChild(meta);

    if (it.admin_note) {
      var rep = el("div", "rpa-reply");
      rep.appendChild(el("span", "rpa-reply-label", "ردّك (يراه الطالب)"));
      rep.appendChild(el("p", null, it.admin_note));
      li.appendChild(rep);
    }

    var acts = el("div", "rpa-actions");
    var toggle = btn(it.status === "done" ? "" : "primary", it.status === "done" ? "x" : "check", it.status === "done" ? "إعادة فتح" : "تمت المعالجة");
    toggle.addEventListener("click", function () { update(it.id, { status: it.status === "done" ? "open" : "done" }, toggle); });
    var noteBtn = btn("", "edit", it.admin_note ? "تعديل الردّ" : "إضافة ردّ");
    var del = btn("danger", "x", "حذف");
    del.addEventListener("click", function () {
      if (!confirm("حذف هذا البلاغ نهائياً؟")) return;
      busy(del, true);
      api("POST", "reports/admin/delete", { id: it.id }).then(function (r) {
        busy(del, false);
        if (r.status === 200) { toast("حُذف البلاغ."); load(); } else toast(errText(r), true);
      });
    });
    acts.appendChild(toggle); acts.appendChild(noteBtn); acts.appendChild(del);
    li.appendChild(acts);

    // نموذج الردّ (مخفي حتى الضغط)
    var form = el("form", "rpa-noteform"); form.hidden = true;
    var lab = el("label", "subtle", "ردّك على الطالب (يظهر له في «بلاغاتي السابقة»، وتصله إشعاراً إن فعّلها)");
    var ta = el("textarea", "field"); ta.maxLength = 1000; ta.rows = 3; ta.value = it.admin_note || "";
    ta.id = "note-" + it.id; lab.htmlFor = ta.id;
    var row = el("div", "rpa-actions");
    var save = btn("primary", "check", "حفظ الردّ"); save.type = "submit";
    var saveDone = btn("", "check", "حفظ وإغلاق البلاغ");
    var cancel = btn("", null, "إلغاء");
    row.appendChild(save); if (it.status !== "done") row.appendChild(saveDone); row.appendChild(cancel);
    form.appendChild(lab); form.appendChild(ta); form.appendChild(row);
    form.addEventListener("submit", function (e) { e.preventDefault(); update(it.id, { note: ta.value.trim() }, save); });
    saveDone.addEventListener("click", function () { update(it.id, { note: ta.value.trim(), status: "done" }, saveDone); });
    cancel.addEventListener("click", function () { form.hidden = true; noteBtn.hidden = false; });
    noteBtn.addEventListener("click", function () { form.hidden = false; noteBtn.hidden = true; ta.focus(); });
    li.appendChild(form);
    return li;
  }

  function busy(b, on) { b.disabled = on; b.setAttribute("aria-busy", String(on)); }
  function update(id, body, b) {
    body.id = id;
    busy(b, true);
    api("POST", "reports/admin/update", body).then(function (r) {
      busy(b, false);
      if (r.status === 200) { toast("تم الحفظ."); load(); } else toast(errText(r), true);
    });
  }

  [].forEach.call(document.querySelectorAll("[data-status]"), function (b) {
    b.addEventListener("click", function () {
      state.status = b.getAttribute("data-status");
      [].forEach.call(document.querySelectorAll("[data-status]"), function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      load();
    });
  });
  $("catFilter").addEventListener("change", function () { state.cat = this.value; render(); });

  /* ---------- الرسائل المُبلَّغ عنها (functions/_lib/msgreports.js) ---------- */
  var openN = { problems: 0, messages: 0 }, mDone = "0";
  var ROOM = { s1: "دردشة الكورس الأول", s2: "دردشة الكورس الثاني", s3: "دردشة الكورس الثالث" }, DONE = { done: "أُغلق بلا حذف", delete: "حُذفت الرسالة" };
  function paintCounts() {
    $("tProblems").textContent = openN.problems ? "(" + NUM.format(openN.problems) + ")" : "";
    $("tMessages").textContent = openN.messages ? "(" + NUM.format(openN.messages) + ")" : "";
    $("navCount").textContent = NUM.format(openN.problems + openN.messages);
  }
  function mSay(text, err) { var s = $("mState"); s.textContent = text || ""; s.hidden = !text; s.className = "state" + (err ? " error" : ""); }
  function loadMsgs() {
    if (!$("mList").children.length) mSay("جارٍ التحميل…");
    return api("GET", "msg/reports?done=" + mDone).then(function (r) {
      $("mList").textContent = "";
      if (r.status !== 200) { mSay(errText(r), true); return; }
      openN.messages = r.data.counts.open; paintCounts();
      mSay(r.data.items.length ? "" : mDone === "1" ? "لا بلاغات هنا." : "لا رسائل مُبلَّغ عنها الآن.");
      r.data.items.forEach(function (it) { $("mList").appendChild(msgCard(it)); });
    });
  }
  function msgCard(it) {
    var li = el("li", "rpa-item" + (it.done ? " is-done" : "")), top = el("div", "rpa-top"), who = el("div", "rpa-who"), tags = el("div", "rpa-tags"), s = it.sender;
    who.appendChild(el("strong", "rpa-name", s.name));
    if (s.muted) who.appendChild(el("span", "pill amber", s.muted >= PERM_UNTIL ? "مكتوم دائماً" : "مكتوم حتى " + fmt(s.muted)));
    tags.appendChild(el("span", "pill " + (it.kind === "dm" ? "purple" : "blue"), it.kind === "dm" ? "رسالة خاصة" : ROOM[it.room] || "دردشة"));
    if (it.deleted) tags.appendChild(el("span", "pill red", "محذوفة")); else if (it.done) tags.appendChild(el("span", "pill green", DONE[it.done] || "تمت المعالجة"));
    if (it.at) tags.appendChild(el("span", "subtle num", fmt(it.at)));
    top.appendChild(who); top.appendChild(tags); li.appendChild(top);
    var body = el("div", "rpa-body"); body.dir = "auto"; body.appendChild(el("span", null, it.text || "—"));
    if (it.media) {
      var m = el(it.voice ? "audio" : "img", "rpa-media"); if (it.voice) { m.controls = true; m.preload = "none"; } else { m.alt = "الصورة المُبلَّغ عنها"; m.loading = "lazy"; }
      m.addEventListener("error", function () { m.remove(); }); m.src = "api/msgx/photo/" + it.media; body.appendChild(m);
    }
    li.appendChild(body);
    var rs = el("ul", "rpa-why");
    it.reports.forEach(function (r) { var x = el("li"); x.appendChild(el("strong", null, r.name)); x.appendChild(document.createTextNode(": " + r.reason + " ")); x.appendChild(el("span", "subtle num", fmt(r.at))); rs.appendChild(x); });
    li.appendChild(rs);
    var acts = el("div", "rpa-actions");
    function act(b, name, said) { busy(b, true); api("POST", "msg/reports", { kind: it.kind, id: it.id, act: name }).then(function (r) { busy(b, false); if (r.status === 200) { toast(said); loadMsgs(); } else toast(errText(r), true); }); }
    if (!it.done) {
      if (!it.deleted && s.role !== "admin") { var d = btn("danger", "x", "حذف الرسالة"); d.addEventListener("click", function () { if (confirm("حذف هذه الرسالة عند الجميع؟")) act(d, "delete", "حُذفت الرسالة."); }); acts.appendChild(d); }
      var k = btn("", "check", it.deleted ? "تمت المعالجة" : "لا مخالفة"); k.addEventListener("click", function () { act(k, "done", "أُغلق البلاغ."); }); acts.appendChild(k);
    } else { var o = btn("", null, "إعادة فتح"); o.addEventListener("click", function () { act(o, "open", "أُعيد فتح البلاغ."); }); acts.appendChild(o); }
    if (s.role && s.role !== "admin") {
      if (s.muted) {
        var mu = btn("", null, "رفع الكتم");
        mu.addEventListener("click", function () { busy(mu, true); api("POST", "chat/mute", { user_id: s.id, minutes: 0 }).then(function (r) { busy(mu, false); if (r.status === 200) { toast("رُفع الكتم."); loadMsgs(); } else toast(errText(r), true); }); });
        acts.appendChild(mu);
      } else {
        // مدة الكتم: ساعات أو أيام أو دائم، ويُحفظ في الأرشيف (سجل الكتم)
        var sel = el("select", "rpa-mute-sel"); sel.setAttribute("aria-label", "مدة الكتم");
        MUTE_OPTS.forEach(function (o) { var op = el("option", "", o[1]); op.value = o[0]; sel.appendChild(op); });
        var mu2 = btn("danger", null, "كتم المرسل");
        mu2.addEventListener("click", function () {
          var v = sel.value, body = v === "perm" ? { user_id: s.id, permanent: true } : { user_id: s.id, minutes: Number(v) };
          busy(mu2, true); api("POST", "chat/mute", body).then(function (r) { busy(mu2, false); if (r.status === 200) { toast("كُتم المرسل."); loadMsgs(); } else toast(errText(r), true); });
        });
        acts.appendChild(sel); acts.appendChild(mu2);
      }
      var hist = btn("", null, "سجل الكتم"), histBox = el("div", "rpa-hist"); histBox.hidden = true;
      hist.addEventListener("click", function () {
        if (!histBox.hidden) { histBox.hidden = true; return; }
        api("GET", "chat/sanctions?user_id=" + s.id).then(function (r) {
          histBox.textContent = "";
          if (r.status !== 200) { histBox.appendChild(el("span", "subtle", errText(r))); }
          else if (!r.j.items.length) { histBox.appendChild(el("span", "subtle", "لا كتم سابق.")); }
          else r.j.items.forEach(function (h) {
            var state = h.lifted ? "رُفع" : h.perm ? "دائم" : h.until <= Date.now() ? "انتهى" : "ساري حتى " + fmt(h.until);
            histBox.appendChild(el("span", "rpa-hist-row num", fmt(h.at) + " · " + (h.perm ? "دائم" : "") + " · " + state + (h.by ? " · بواسطة " + h.by : "") + (h.seen ? " · شاهده الطالب" : "")));
          });
          histBox.hidden = false;
        });
      });
      acts.appendChild(hist); li.appendChild(histBox);
    }
    li.appendChild(acts); return li;
  }
  function tab(name) {
    $("msgPanel").hidden = name !== "messages"; $("probPanel").hidden = name === "messages";
    [].forEach.call(document.querySelectorAll("[data-tab]"), function (x) { x.setAttribute("aria-pressed", String(x.getAttribute("data-tab") === name)); });
  }
  [].forEach.call(document.querySelectorAll("[data-tab]"), function (b) { b.addEventListener("click", function () { var n = b.getAttribute("data-tab"); history.replaceState(null, "", n === "messages" ? "#messages" : location.pathname); tab(n); }); });
  [].forEach.call(document.querySelectorAll("[data-mdone]"), function (b) {
    b.addEventListener("click", function () { mDone = b.getAttribute("data-mdone"); [].forEach.call(document.querySelectorAll("[data-mdone]"), function (x) { x.setAttribute("aria-pressed", String(x === b)); }); $("mList").textContent = ""; loadMsgs(); });
  });

  /* ---------- البوابة: المشرف فقط ---------- */
  function gate(title, text, label, href) {
    $("view").hidden = true;
    $("gate").hidden = false; $("gateTitle").textContent = title; $("gateText").textContent = text;
    $("gateBtn").textContent = label; $("gateBtn").href = href;
  }
  api("GET", "auth/me").then(function (r) {
    if (r.status === 401) return gate("سجّل الدخول أولاً", "هذه الصفحة للمشرفين فقط.", "تسجيل الدخول", "login.html?next=reports-admin.html");
    if (r.status !== 200) return gate("تعذّر التحقق", errText(r), "إعادة المحاولة", "reports-admin.html");
    var u = r.data && r.data.user;
    if (!u || u.role !== "admin") return gate("هذه الصفحة للمشرفين فقط", "حسابك لا يملك صلاحية الإدارة.", "العودة إلى الموقع", "index.html");
    $("view").hidden = false; tab(location.hash === "#messages" ? "messages" : "problems");
    load(); loadMsgs();
  });
})();

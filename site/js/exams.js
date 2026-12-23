/* js/exams.js — التقويم والامتحانات (بطلب محمد 2026-10-31).
   الصلاحية تُفحص في الخادم (/api/exams)؛ هنا فقط نعرض أو نخفي. لا بيانات تجريبية: كل ما يظهر من قاعدة البيانات. */
(function () {
  "use strict";
  var t = function (s) { return window.I18N && I18N.t ? I18N.t(s) : s; };
  var lang = function () { return (document.documentElement.lang || "ar").slice(0, 2); };
  var DOW = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"]; // الأسبوع الجامعي يبدأ السبت
  var KIND = { theory: "نظري", practical: "عملي", quiz: "اختبار قصير", other: "أخرى" };
  var items = [], admin = false, view = null;
  // الكورس المعروض والمُدار: المشرف يختار، وممثل الكورس كورسه فقط (الخادم يفرض ذلك)
  var SEMV = null, SEMN = { 1: "الكورس الأول", 2: "الكورس الثاني", 3: "الكورس الثالث" };
  var q = function () { return SEMV ? "?sem=" + SEMV : ""; };

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function parse(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function locale() { return { ar: "ar-IQ-u-nu-latn", fa: "fa-IR-u-nu-latn", en: "en-GB" }[lang()] || "ar"; }
  function fmt(d, o) { try { return d.toLocaleDateString(locale(), o); } catch (e) { return iso(d); } }
  function daysFrom(s, today) { return Math.round((parse(s) - parse(today)) / 864e5); }
  function countdown(n) {
    var L = lang();
    if (n === 0) return L === "en" ? "Today" : L === "fa" ? "امروز" : "اليوم";
    if (n === 1) return L === "en" ? "Tomorrow" : L === "fa" ? "فردا" : "غداً";
    return L === "en" ? "In " + n + " days" : L === "fa" ? n + " روز دیگر" : "بعد " + n + " يوم";
  }

  /* ---------- إضافة الامتحان إلى تقويم الجهاز (ملف .ics) ---------- */
  function ics(x) {
    var d = x.date.replace(/-/g, ""), esc = function (s) { return String(s).replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n"); };
    var L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Medixa//Exams//AR", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", "UID:exam-" + x.id + "@medixa", "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z"];
    if (x.start) {
      var h = x.start.replace(":", ""), end = ("0" + ((+x.start.slice(0, 2) + 2) % 24)).slice(-2) + x.start.slice(3);
      L.push("DTSTART:" + d + "T" + h + "00", "DTEND:" + d + "T" + end + "00");
    } else {
      var nx = parse(x.date); nx.setDate(nx.getDate() + 1);
      L.push("DTSTART;VALUE=DATE:" + d, "DTEND;VALUE=DATE:" + iso(nx).replace(/-/g, ""));
    }
    L.push("SUMMARY:" + esc(x.subject + " — " + (KIND[x.kind] || KIND.other)));
    if (x.room) L.push("LOCATION:" + esc(x.room));
    if (x.note) L.push("DESCRIPTION:" + esc(x.note));
    L.push("BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:" + esc(x.subject), "END:VALARM", "END:VEVENT", "END:VCALENDAR");
    return L.join("\r\n");
  }
  function download(x) {
    var blob = new Blob([ics(x)], { type: "text/calendar;charset=utf-8" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "exam-" + x.date + ".ics";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  /* ---------- ربط الامتحان بمادته (اسم المادة الإنجليزي يحتوي كلمات الامتحان) ---------- */
  function norm(s) { return String(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim(); }
  function coursesFor(subject) {
    if (typeof COURSES === "undefined") return [];
    var words = norm(subject).split(" ").filter(function (w) { return w && w !== "and" && w !== "of" && w !== "the"; });
    if (!words.length) return [];
    return COURSES.filter(function (c) { var n = norm(c.name || ""); return words.every(function (w) { return n.indexOf(w) >= 0; }); }).slice(0, 3);
  }

  function fetchJson(url, opts) {
    return fetch(url, Object.assign({ credentials: "same-origin", cache: "no-store" }, opts || {})).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { d.__status = r.status; return d; });
    }, function () { return { __status: 0, error: "network" }; });
  }
  function post(path, body) {
    return fetchJson("api/exams/admin/" + path + q(), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  }

  /* ---------- بطاقة امتحان ---------- */
  var IC = {
    cal: '<path d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    note: '<path d="M5 4h14v12l-4 4H5z"/><path d="M15 20v-4h4M8 9h8M8 13h5"/>'
  };
  function icon(name) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "ex-ico");
    s.innerHTML = IC[name]; return s;
  }
  function card(x, today, past) {
    var c = el("article", "ex-card k-" + x.kind);
    var d = parse(x.date), dt = el("div", "ex-date");
    dt.appendChild(el("b", "", String(d.getDate())));
    dt.appendChild(el("span", "", fmt(d, { month: "short" })));
    c.appendChild(dt);

    var info = el("div", "ex-info");
    var top = el("div", "ex-top");
    var ttl = el("strong", "ex-title"); var tb = document.createElement("bdi"); tb.textContent = x.subject; ttl.appendChild(tb);
    var tag = el("div", "ex-tags");
    tag.appendChild(el("span", "ex-kind", t(KIND[x.kind] || KIND.other)));
    if (!past) { var n = daysFrom(x.date, today); tag.appendChild(el("span", "ex-count" + (n <= 3 ? " is-soon" : ""), countdown(n))); }
    top.appendChild(ttl); top.appendChild(tag);
    info.appendChild(top);

    var dl = el("dl", "ex-details");
    function row(ic, label, val) {
      var r = el("div", "ex-row" + (val ? "" : " is-empty"));
      var chip = el("span", "ex-chipico"); chip.appendChild(icon(ic)); r.appendChild(chip);
      var box = el("div", "ex-rowtxt");
      box.appendChild(el("dt", "", t(label)));
      var dd = el("dd", "", val || t("لم يُحدَّد بعد")); if (val) dd.setAttribute("dir", "auto");
      box.appendChild(dd); r.appendChild(box); dl.appendChild(r);
    }
    row("cal", "اليوم والتاريخ", fmt(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
    row("clock", "وقت البدء", x.start);
    row("pin", "مكان الامتحان", x.room);
    info.appendChild(dl);
    if (x.note) {
      var nt = el("div", "ex-note"); var ni = el("span", "ex-chipico"); ni.appendChild(icon("note")); nt.appendChild(ni);
      var nb = el("div", "ex-rowtxt"); nb.appendChild(el("dt", "", t("ملاحظات الامتحان"))); var nd = el("dd", "", x.note); nd.setAttribute("dir", "auto"); nb.appendChild(nd);
      nt.appendChild(nb); info.appendChild(nt);
    }

    var foot = el("div", "ex-foot");
    var links = el("div", "ex-links");
    coursesFor(x.subject).forEach(function (co) {
      var a = el("a", "ex-link", t("محاضرات المادة") + ": " + co.name); a.href = "course.html?id=" + encodeURIComponent(co.id); a.setAttribute("dir", "auto"); links.appendChild(a);
    });
    if (!past) { var cb = el("button", "ex-link", t("إضافة إلى التقويم")); cb.type = "button"; cb.onclick = function () { download(x); }; links.appendChild(cb); }
    foot.appendChild(links);
    if (admin) {
      var ad = el("div", "ex-admin");
      var e = el("button", "ex-btn is-sm", t("تعديل")); e.type = "button"; e.onclick = function () { openForm(x); };
      var r = el("button", "ex-btn is-sm is-danger", t("حذف")); r.type = "button"; r.onclick = function () { remove(x); };
      ad.appendChild(e); ad.appendChild(r);
      if (!past) { var m = el("button", "ex-btn is-sm", t("إرسال تذكير")); m.type = "button"; m.onclick = function () { remind(x, m); }; ad.appendChild(m); }
      foot.appendChild(ad);
    }
    if (links.childNodes.length || admin) info.appendChild(foot);
    c.appendChild(info);
    return c;
  }

  function renderLists() {
    var today = iso(new Date()), up = $("exList"), past = $("exPast");
    up.textContent = ""; past.textContent = "";
    var coming = items.filter(function (x) { return x.date >= today; });
    var gone = items.filter(function (x) { return x.date < today; }).reverse();
    if (!coming.length) up.appendChild(el("p", "ex-empty", t("لا امتحانات قادمة.")));
    coming.forEach(function (x) { up.appendChild(card(x, today, false)); });
    gone.forEach(function (x) { past.appendChild(card(x, today, true)); });
    $("exPastBox").hidden = !gone.length;
  }

  /* ---------- التقويم الشهري (الأسبوع يبدأ السبت) ---------- */
  function renderCal() {
    var cal = $("exCal"), today = iso(new Date());
    cal.textContent = "";
    var first = new Date(view.y, view.m, 1);
    $("exMonthLabel").textContent = fmt(first, { month: "long", year: "numeric" });
    DOW.forEach(function (d) { cal.appendChild(el("div", "ex-dow", t(d))); });
    var lead = (first.getDay() + 1) % 7, total = Math.ceil((lead + new Date(view.y, view.m + 1, 0).getDate()) / 7) * 7;
    var by = {};
    items.forEach(function (x) { (by[x.date] = by[x.date] || []).push(x); });
    for (var i = 0; i < total; i++) {
      var d = new Date(view.y, view.m, 1 - lead + i), key = iso(d);
      var cell = el("div", "ex-day" + (d.getMonth() !== view.m ? " is-out" : "") + (key === today ? " is-today" : ""));
      cell.appendChild(el("span", "ex-num", String(d.getDate())));
      (by[key] || []).forEach(function (x) {
        var chip = el("button", "ex-chip k-" + x.kind, x.subject);
        chip.type = "button"; chip.title = x.subject + " — " + t(KIND[x.kind] || KIND.other);
        chip.onclick = function () { if (admin) openForm(x); else document.getElementById("exList").scrollIntoView({ behavior: "smooth" }); };
        cell.appendChild(chip);
      });
      cal.appendChild(cell);
    }
  }

  /* ---------- الإضافة والتعديل والحذف (المشرف) ---------- */
  function openForm(x) {
    var f = $("exForm"); f.reset(); $("exErr").hidden = true;
    f.dataset.id = x ? x.id : ""; $("exNotifyRow").hidden = !!x;
    $("exDlgTitle").textContent = t(x ? "تعديل امتحان" : "إضافة امتحان");
    if (x) { f.subject.value = x.subject; f.kind.value = x.kind; f.date.value = x.date; f.start.value = x.start || ""; f.room.value = x.room || ""; f.note.value = x.note || ""; }
    else f.date.value = iso(new Date());
    $("exDlg").showModal();
  }
  function save(ev) {
    ev.preventDefault();
    var f = $("exForm"), id = f.dataset.id ? +f.dataset.id : null;
    var body = { subject: f.subject.value, kind: f.kind.value, date: f.date.value, start: f.start.value, room: f.room.value, note: f.note.value };
    if (id) body.id = id; else if (f.notify.checked) body.notify = true;
    post("save", body).then(function (d) {
      if (d.__status === 200 && d.ok) { $("exDlg").close(); load(); return; }
      var e = $("exErr"); e.hidden = false;
      e.textContent = t(d.error === "not_migrated" ? "الامتحانات غير مفعّلة بعد." : d.error === "bad_date" ? "التاريخ غير صحيح." : d.error === "subject_required" ? "اكتب اسم المادة." : "تعذّر الحفظ. حاول لاحقاً.");
    });
  }
  function remind(x, btn) {
    if (!window.confirm(t("إرسال تذكير بهذا الامتحان لأجهزة الطلاب؟") + "\n" + x.subject)) return;
    btn.disabled = true;
    post("remind", { id: x.id }).then(function (d) {
      btn.disabled = false;
      window.alert(d.__status === 200 && d.ok ? t("أُرسل التذكير. عدد الأجهزة:") + " " + (d.reach || 0) : t("تعذّر إرسال التذكير. حاول لاحقاً."));
    });
  }
  function remove(x) {
    if (!window.confirm(t("حذف هذا الامتحان؟") + "\n" + x.subject)) return;
    post("delete", { id: x.id }).then(function (d) { if (d.__status === 200 && d.ok) load(); else window.alert(t("تعذّر الحذف. حاول لاحقاً.")); });
  }

  function gate(kind) {
    $("exBody").hidden = true; $("exAdd").hidden = true;
    var g = $("exGate"); g.hidden = false;
    var h = g.querySelector("h2"), p = g.querySelector("p"), a = g.querySelector("a");
    if (kind === "guest") { h.textContent = t("سجّل الدخول لرؤية الامتحانات"); p.textContent = t("التقويم والامتحانات متاحان لطلاب الكورس الثالث بحساب مسجّل."); }
    else if (kind === "denied") { h.textContent = t("الامتحانات غير متاحة لحسابك"); p.textContent = t("التقويم والامتحانات متاحان لطلاب الكورس الثالث. غيّر كورسك من الإعدادات إن كان ذلك خطأ."); a.hidden = true; }
    else { h.textContent = t("تعذّر تحميل الامتحانات"); p.textContent = t(kind === "not_migrated" ? "الامتحانات غير مفعّلة بعد." : "تحقق من اتصالك ثم أعد المحاولة."); a.hidden = true; }
    if (window.I18N && I18N.apply) I18N.apply();
  }

  function load() {
    fetchJson("api/exams" + q()).then(function (d) {
      if (d.__status === 401) return gate("guest");
      if (d.__status === 403) return gate("denied");
      if (d.__status !== 200 || !d.ok) return gate(d.error === "not_migrated" ? "not_migrated" : "error");
      items = d.items || [];
      $("exBody").hidden = false; $("exGate").hidden = true;
      renderLists(); renderCal();
      if (window.I18N && I18N.apply) I18N.apply();
    });
  }

  function init() {
    var now = new Date(); view = { y: now.getFullYear(), m: now.getMonth() };
    $("exPrev").onclick = function () { view.m--; if (view.m < 0) { view.m = 11; view.y--; } renderCal(); };
    $("exNext").onclick = function () { view.m++; if (view.m > 11) { view.m = 0; view.y++; } renderCal(); };
    $("exForm").addEventListener("submit", save);
    $("exDlg").addEventListener("click", function (e) { if (e.target.hasAttribute("data-close") || e.target === $("exDlg")) $("exDlg").close(); });
    $("exAdd").onclick = function () { openForm(null); };
    fetchJson("api/exams/access").then(function (a) {
      if (a.__status !== 200) return gate("error");
      if (!a.signedIn) return gate("guest");
      if (!a.allowed) return gate("denied");
      var manage = a.manage || (a.admin ? [1, 2, 3] : []);
      admin = manage.length > 0; $("exAdd").hidden = !admin;
      var sub = $("exSem");
      if (admin) {
        SEMV = manage.indexOf(a.view) >= 0 ? a.view : manage[manage.length - 1];
        if (manage.length > 1) {
          var sel = document.createElement("select"); sel.className = "ex-semsel"; sel.setAttribute("aria-label", t("الكورس"));
          manage.forEach(function (n) { var o = document.createElement("option"); o.value = n; o.textContent = t(SEMN[n]); if (n === SEMV) o.selected = true; sel.appendChild(o); });
          sel.onchange = function () { SEMV = Number(sel.value); load(); };
          sub.replaceChildren(sel);
        } else sub.textContent = t(SEMN[SEMV]);
      } else if (a.view) sub.textContent = t(SEMN[a.view]);
      load();
    });
  }
  if (window.MS && MS.initHeader) { MS.initShared(); MS.initHeader(); } // الرأس والقائمة والشريط السفلي
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

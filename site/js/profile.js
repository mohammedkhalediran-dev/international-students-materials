/* js/profile.js — صفحة «الملف الشخصي» (إعادة بناء 2026-12-22، بطلب محمد: كل المعلومات المتوفرة في صفحة واحدة).
   المصادر: api/auth/me (الحساب)، api/profile/public (الصورة والاسم الظاهر)، api/profile/overview (الأرقام)،
   api/grades/me (اسم الجامعة والدرجات)، api/exams (الامتحان القادم)، وبيانات الدراسة المتزامنة (ms.*) عبر MS.
   لا رقم تقديري: القسم الذي لا يصل من الخادم يُخفى. رقم الجواز لا يُحفظ في الموقع أصلاً، فيظهر أنه مربوط فقط.
   نصوص هذه الصفحة بلغاتها الثلاث هنا عبر L(عربي، إنجليزي، فارسي) لأن أغلبها فيه أعداد. */
(function () {
  "use strict";
  if (!window.MS) return;
  var LANG = MS.lang || "ar", el = MS.el, $ = MS.$;
  function L(ar, en, fa) { return LANG === "en" ? en : LANG === "fa" ? fa : ar; }
  var t = function (s) { return window.I18N && I18N.t ? I18N.t(s) : s; };
  MS.initShared(); MS.initHeader();

  /* ---------- أدوات ---------- */
  function get(url) {
    return fetch(url, { credentials: "same-origin", cache: "no-store" }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { d.__status = r.status; return d; });
    }, function () { return { __status: 0, error: "network" }; });
  }
  function post(url, body) {
    return fetch(url, { method: "POST", credentials: "same-origin", cache: "no-store", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d.__status = r.status; return d; }); }, function () { return { __status: 0, error: "network" }; });
  }
  function add(parent) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]); return parent; }
  function bdi(text, cls, ltr) { var b = el("bdi", cls || "", text); if (ltr) b.dir = "ltr"; return b; }
  function btn(label, cls, fn) { var b = el("button", "tt-btn" + (cls ? " " + cls : ""), label); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; }
  function link(label, href, cls) { var a = el("a", cls || "pf-more", label); a.href = href; return a; }
  /* عدد مع معدوده بالعربية: مفرد، مثنى، جمع قلة، تمييز */
  function count(n, ar, en, fa) {
    if (LANG === "en") return n + " " + (n === 1 ? en[0] : en[1]);
    if (LANG === "fa") return n + " " + fa;
    if (n === 1) return ar[0]; if (n === 2) return ar[1];
    var r = n % 100; return n + " " + (r >= 3 && r <= 10 ? ar[2] : ar[3]);
  }
  function hours(sec) { // {n, u}
    if (sec < 3600) return { n: String(Math.round(sec / 60)), u: L("دقيقة", "min", "دقیقه") };
    return { n: String(Math.round(sec / 360) / 10), u: L("ساعة", "h", "ساعت") };
  }
  function span(sec) {
    var h = hours(sec), n = Number(h.n);
    if (LANG !== "ar" || n % 1) return h.n + " " + h.u;
    return sec < 3600 ? count(n, ["دقيقة واحدة", "دقيقتان", "دقائق", "دقيقة"]) : count(n, ["ساعة واحدة", "ساعتان", "ساعات", "ساعة"]);
  }
  function date(ms, opts) {
    var loc = LANG === "en" ? "en-GB" : LANG === "fa" ? "fa-IR-u-ca-gregory-nu-latn" : "ar-u-nu-latn";
    try { return new Date(ms).toLocaleDateString(loc, opts || { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return ""; }
  }
  function semName(id) {
    var s = (MS.ALL_SEMESTERS || []).filter(function (x) { return x.id === id; })[0];
    return s ? (LANG === "en" ? s.nameEn : t(s.name)) : "";
  }
  function courseName(c) { return LANG === "en" ? c.name : LANG === "fa" ? (c.nameFa || c.name) : (c.nameAr || c.name); }
  function card(title, icon, more) {
    var c = el("section", "pf-card"), h = el("div", "pf-card-head"), i = MS.icon(icon, 20); i.classList.add("pf-card-ico");
    return add(c, add(h, i, el("h2", "", title), more));
  }

  /* ---------- الحالة ---------- */
  var user = {}, pub = {}, grades = {}, ov = null, exam = null, editing = false;
  var root = $("pfRoot"), prof = function () { return grades.profile || {}; };
  var gradesOk = function () { return grades.__status === 200; };
  var shownName = function () { return pub.display_name || user.name || ""; };

  function gate(title, msg, login) {
    $("grStatus").textContent = ""; $("grGateTitle").textContent = t(title); $("grGateMsg").textContent = t(msg);
    $("grLogin").hidden = !login; $("grGate").hidden = false;
  }
  var msgNode = null;
  function say(text, bad) { if (!msgNode) return; msgNode.textContent = text; msgNode.classList.toggle("is-bad", !!bad); }

  /* ---------- الصورة ---------- */
  /* تصغير الصورة إلى 256×256 (قص من الوسط) JPEG، وخفض الجودة حتى يصغر حجمها */
  function shrink(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var S = 256, c = document.createElement("canvas"); c.width = c.height = S;
        var side = Math.min(img.naturalWidth, img.naturalHeight), sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2;
        var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, S, S); x.drawImage(img, sx, sy, side, side, 0, 0, S, S);
        URL.revokeObjectURL(url);
        var q = 0.86, out = c.toDataURL("image/jpeg", q);
        while (out.length > 80000 && q > 0.4) { q -= 0.1; out = c.toDataURL("image/jpeg", q); }
        out.length > 80000 ? rej(new Error("big")) : res(out);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error("bad")); };
      img.src = url;
    });
  }
  function cachePublic() { // الصورة والاسم في القائمة الجانبية (js/auth.js)
    try { localStorage.setItem("ms.pub", JSON.stringify({ n: pub.display_name || "", a: pub.has_avatar ? pub.updated_at : 0, id: user.id, at: Date.now() })); } catch (e) { /* اختياري */ }
  }
  var SLOW = L("تمهّل قليلاً ثم حاول مرة أخرى.", "Please wait a moment and try again.", "کمی صبر کنید و دوباره امتحان کنید.");
  var FAILED = L("حدث خطأ. حاول مرة أخرى.", "Something went wrong. Try again.", "خطایی رخ داد. دوباره امتحان کنید.");
  function pickPhoto() {
    var f = el("input"); f.type = "file"; f.accept = "image/*"; f.hidden = true; document.body.appendChild(f);
    f.addEventListener("change", function () {
      var file = f.files && f.files[0]; f.remove(); if (!file) return;
      say(L("جارٍ رفع الصورة…", "Uploading photo…", "در حال بارگذاری عکس…"));
      shrink(file).then(function (data) { return post("api/profile/public", { image: data }); }).then(function (d) {
        if (d.__status !== 200) return say(d.__status === 429 ? SLOW : L("تعذّر حفظ الصورة. جرّب صورة أخرى.", "Could not save the photo. Try another one.", "عکس ذخیره نشد. عکس دیگری امتحان کنید."), true);
        pub.has_avatar = true; pub.updated_at = d.updated_at; cachePublic(); render(); say(L("تم حفظ الصورة.", "Photo saved.", "عکس ذخیره شد."));
      }, function () { say(L("تعذّر قراءة الصورة. جرّب صورة أخرى.", "Could not read the photo. Try another one.", "عکس خوانده نشد. عکس دیگری امتحان کنید."), true); });
    });
    f.click();
  }
  function removePhoto() {
    post("api/profile/public", { remove: true }).then(function (d) {
      if (d.__status !== 200) return say(d.__status === 429 ? SLOW : FAILED, true);
      pub.has_avatar = false; pub.updated_at = d.updated_at; cachePublic(); render(); say(L("حُذفت الصورة.", "Photo removed.", "عکس حذف شد."));
    });
  }

  /* ---------- الرأس: الصورة والاسم والشارات وأهم الأرقام ---------- */
  function chip(text, icon, cls) { var c = el("span", "pf-chip" + (cls ? " " + cls : "")); return add(c, icon ? MS.icon(icon, 16) : null, bdi(text)); }
  function roleText() {
    if (user.role === "admin") return L("مشرف الموقع", "Site admin", "مدیر سایت");
    if (user.role === "rep") return L("ممثل الكورس", "Course representative", "نماینده ترم");
    if (user.role === "uploader") return L("رافع محاضرات", "Lecture uploader", "بارگذار جلسه‌ها");
    return L("طالب", "Student", "دانشجو");
  }
  function stat(value, unit, label, sub) {
    var s = el("div", "pf-stat"), v = el("div", "pf-stat-v"); add(v, bdi(value), unit ? el("span", "pf-stat-u", unit) : null);
    return add(s, el("div", "pf-stat-l", label), v, sub ? el("div", "pf-stat-s", sub) : null);
  }
  function reading() { // المحاضرات المقروءة في مواد الكورس الحالي
    var rows = COURSES.filter(function (c) { return c.lectures.length; }).map(function (c) { return { c: c, done: MS.progress.done(c), all: c.lectures.length }; });
    return { rows: rows, done: rows.reduce(function (n, r) { return n + r.done; }, 0), all: rows.reduce(function (n, r) { return n + r.all; }, 0) };
  }
  function terms() { // الكورس الأقدم رفعاً أولاً، كما في صفحة الدرجات
    var first = {}; (grades.batches || []).forEach(function (b) { if (!first[b.title] || b.at < first[b.title]) first[b.title] = b.at; });
    return (grades.terms || []).slice().sort(function (a, b) { return (first[a.title] || 0) - (first[b.title] || 0); });
  }
  function hero() {
    var h = el("section", "tt-panel pf-hero"), top = el("div", "pf-hero-top"), av = el("div", "pf-avatar"), face = el("span", "pf-face"), name = shownName();
    if (pub.has_avatar) { var im = el("img"); im.alt = ""; im.src = "api/avatar/" + user.id + "?v=" + pub.updated_at; face.appendChild(im); }
    else face.textContent = name.trim().charAt(0).toUpperCase() || "?";
    var cam = el("button", "pf-cam"); cam.type = "button"; cam.setAttribute("aria-label", pub.has_avatar ? L("تغيير الصورة", "Change photo", "تغییر عکس") : L("إضافة صورة", "Add photo", "افزودن عکس"));
    cam.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.4"/></svg>';
    cam.addEventListener("click", pickPhoto); add(av, face, cam);
    var who = el("div", "pf-who"), nm = el("p", "pf-name"); nm.appendChild(bdi(name || "—")); who.appendChild(nm);
    var chips = el("div", "pf-chips"), sem = MS.load("ms.sem", null);
    add(chips, chip(roleText(), user.role === "student" ? "cap" : "shield"), semName(sem) ? chip(semName(sem), "book") : null);
    if (gradesOk()) chips.appendChild(prof().complete ? chip(L("الملف مكتمل", "Profile complete", "پروفایل کامل"), "check", "is-ok") : chip(L("الملف غير مكتمل", "Profile incomplete", "پروفایل ناقص"), "", "is-wait"));
    add(top, av, who, chips); h.appendChild(top);
    msgNode = el("p", "pf-msg"); msgNode.setAttribute("role", "status"); h.appendChild(msgNode);
    var st = el("div", "pf-stats"), act = ov && ov.activity, rd = reading(), avg = terms().filter(function (x) { return x.complete; }).pop();
    if (act) {
      var s = hours(act.study);
      st.appendChild(stat(s.n, s.u, L("وقت الدراسة", "Study time", "زمان مطالعه"), L("من ", "of ", "از ") + span(act.site) + L(" على الموقع", " on the site", " در سایت")));
      st.appendChild(stat(String(act.days), L(act.days >= 3 && act.days <= 10 ? "أيام" : "يوم", act.days === 1 ? "day" : "days", "روز"), L("أيام النشاط", "Active days", "روزهای فعال"),
        act.streak > 1 ? L("متتالية الآن: ", "In a row now: ", "پشت سر هم: ") + act.streak : act.since ? L("منذ ", "Since ", "از ") + date(act.since + "T12:00:00Z", { day: "numeric", month: "long" }) : ""));
    }
    if (rd.all) st.appendChild(stat(String(rd.done), "/ " + rd.all, L("محاضرات قرأتها", "Lectures read", "جلسه‌های خوانده‌شده"), Math.round(rd.done / rd.all * 100) + "%"));
    if (avg) st.appendChild(stat(String(avg.average), "", L("آخر معدل", "Latest average", "آخرین معدل"), avg.title));
    if (st.childElementCount) h.appendChild(st);
    return h;
  }

  /* ---------- إكمال الملف: يظهر فقط لمن بقي عليه شيء ---------- */
  function todo() {
    if (!gradesOk() || prof().complete) return null;
    var c = el("section", "pf-card pf-todo"), box = el("div"); c.appendChild(box);
    MedixaProfile.mount(box, prof(), function (res) { res.__status = 200; grades = res; render(); });
    return c;
  }

  /* ---------- معلوماتي ---------- */
  function info() {
    var edit = btn(editing ? L("إغلاق", "Close", "بستن") : L("تعديل", "Edit", "ویرایش"), "pf-small", function () { editing = !editing; render(); var f = editing && $("pfDisplay"); if (f) f.focus(); });
    edit.setAttribute("aria-expanded", String(editing));
    var c = card(L("معلوماتي", "My information", "اطلاعات من"), "user", edit); c.id = "pfInfo";
    if (editing) c.appendChild(editor());
    var dl = el("dl", "pf-list"), p = prof(), sem = MS.load("ms.sem", null), acc = (ov && ov.account) || {};
    function row(label, node, extra, wide) { var r = el("div", "pf-row" + (wide ? " is-wide" : "")), dd = el("dd"); add(dd, node, extra); dl.appendChild(add(r, el("dt", "", label), dd)); }
    if (gradesOk()) row(L("الاسم في الجامعة", "University name", "نام در دانشگاه"), p.fullName ? bdi(p.fullName) : el("span", "pf-none", L("لم يُكتب بعد", "Not added yet", "هنوز ثبت نشده")));
    if (user.name && user.name !== shownName()) row(user.method === "password" ? L("اسم الحساب", "Account name", "نام حساب") : L("الاسم في Google", "Google name", "نام در Google"), bdi(user.name));
    var mail = String(user.email || "");
    if (mail) { var m = bdi("", "", true), at = mail.lastIndexOf("@"); add(m, document.createTextNode(mail.slice(0, at)), el("wbr"), document.createTextNode(mail.slice(at))); row(L("البريد الإلكتروني", "Email", "ایمیل"), m, null, true); }
    row(L("الكورس الدراسي", "Semester", "ترم تحصیلی"), semName(sem) ? bdi(semName(sem)) : el("span", "pf-none", L("لم تختر كورسك بعد", "Not chosen yet", "هنوز انتخاب نشده")), link(L("تغيير", "Change", "تغییر"), "workspace.html?view=settings"));
    if (p.code) {
      var code = p.code, cp = el("button", "pf-more", L("نسخ", "Copy", "کپی")); cp.type = "button"; cp.setAttribute("aria-label", L("نسخ رمز الطالب", "Copy student code", "کپی کد دانشجو"));
      cp.addEventListener("click", function () { if (navigator.clipboard) navigator.clipboard.writeText(code).then(function () { cp.textContent = L("نُسخ ✓", "Copied ✓", "کپی شد ✓"); }, function () { /* المتصفح منع النسخ */ }); });
      row(L("رمز الطالب", "Student code", "کد دانشجو"), bdi(code, "", true), navigator.clipboard ? cp : null);
    }
    if (gradesOk()) {
      row(L("جواز السفر", "Passport", "گذرنامه"), p.passportLinked ? el("span", "pf-ok", L("مربوط بحسابك ✓", "Linked to your account ✓", "به حساب شما وصل است ✓")) : el("span", "pf-none", L("غير مربوط", "Not linked", "وصل نشده")),
        p.passportLinked ? el("small", "", L("الرقم نفسه لا يُحفظ في الموقع", "The number itself is not stored", "خود شماره ذخیره نمی‌شود")) : null);
    }
    row(L("طريقة الدخول", "Sign-in method", "روش ورود"), el("span", "", user.method === "password" ? L("كلمة مرور", "Password", "گذرواژه") : L("حساب Google", "Google account", "حساب Google")));
    if (acc.created) row(L("عضو منذ", "Member since", "عضو از"), el("span", "", date(acc.created)));
    if (acc.lastLogin) row(L("آخر تسجيل دخول", "Last sign-in", "آخرین ورود"), el("span", "", date(acc.lastLogin)));
    if (ov && ov.sessions != null) row(L("جلسات الدخول المفتوحة", "Open sign-ins", "ورودهای باز"), el("span", "", String(ov.sessions)));
    if (ov && ov.devices != null) row(L("الإشعارات", "Notifications", "اعلان‌ها"), el("span", ov.devices ? "" : "pf-none", ov.devices
      ? L("مفعّلة على ", "On for ", "فعال در ") + count(ov.devices, ["جهاز واحد", "جهازين", "أجهزة", "جهازاً"], ["device", "devices"], "دستگاه") : L("غير مفعّلة", "Off", "غیرفعال")));
    return add(c, dl);
  }
  /* نموذج واحد وزر حفظ واحد: الاسم الظاهر واسم الجامعة، ويُرسل ما تغيّر فقط */
  function editor() {
    var f = el("form", "gr-claim pf-edit"); f.noValidate = true;
    function field(id, label, note, value, max) {
      var l = el("label", "tt-field"), i = el("input"); i.id = id; i.type = "text"; i.maxLength = max; i.value = value; i.dir = "auto"; i.autocomplete = "off";
      add(f, add(l, el("span", "", label), i, el("small", "", note))); return i;
    }
    var a = field("pfDisplay", L("الاسم الظاهر", "Display name", "نام نمایشی"), L("يراه زملاؤك في الدردشة. اتركه فارغاً ليعود اسم حسابك.", "Your classmates see it in chat. Leave it empty to use your account name.", "هم‌کلاسی‌ها آن را در گفتگو می‌بینند. برای نام حساب، خالی بگذارید."), pub.display_name || "", 30);
    a.placeholder = user.name || "";
    var b = gradesOk() && prof().complete ? field("pfFull", L("الاسم الكامل كما في الجامعة", "Full name as in the university", "نام کامل مطابق دانشگاه"), L("يطابقه المشرف عند رفع الدرجات.", "The admin matches it when uploading grades.", "مدیر هنگام ثبت نمرات آن را تطبیق می‌دهد."), prof().fullName || "", 100) : null;
    var err = el("div", "tt-err"); err.setAttribute("role", "alert"); err.hidden = true;
    var save = btn(L("حفظ التغييرات", "Save changes", "ذخیره تغییرات"), "is-primary"); save.type = "submit";
    var bar = el("div", "tt-toolbar"); add(bar, save);
    if (pub.has_avatar) bar.appendChild(btn(L("حذف الصورة", "Remove photo", "حذف عکس"), "", removePhoto));
    add(f, err, bar);
    function fail(text, input) { save.disabled = false; err.textContent = text; err.hidden = false; if (input) input.focus(); }
    f.addEventListener("submit", function (e) {
      e.preventDefault(); err.hidden = true;
      var dn = a.value.trim(), fn = b ? b.value.trim() : "";
      if (dn.length === 1) return fail(L("اكتب اسماً من حرفين على الأقل.", "Write at least two letters.", "حداقل دو حرف بنویسید."), a);
      if (b && fn.split(/\s+/).length < 2) return fail(L("اكتب اسمك الكامل كما في سجلات الجامعة، اسمان على الأقل.", "Write your full name as in the university records, at least two names.", "نام کامل خود را مطابق دانشگاه بنویسید، حداقل دو بخش."), b);
      save.disabled = true;
      var step = dn === (pub.display_name || "") ? Promise.resolve(true) : post("api/profile/public", { name: dn }).then(function (d) {
        if (d.__status !== 200) { fail(d.__status === 429 ? SLOW : d.error === "network" ? t("لا اتصال بالإنترنت.") : FAILED, a); return false; }
        pub.display_name = d.display_name; pub.updated_at = d.updated_at || pub.updated_at; cachePublic(); return true;
      });
      step.then(function (ok) {
        if (!ok || !b || fn === prof().fullName) return ok;
        return post("api/grades/profile", { full_name: fn }).then(function (d) {
          if (d.__status !== 200) { fail(d.error === "bad_name" ? L("اكتب الاسم بلا أرقام، اسمان على الأقل.", "Write the name without digits, at least two names.", "نام را بدون عدد و حداقل دو بخش بنویسید.") : d.error === "network" ? t("لا اتصال بالإنترنت.") : FAILED, b); return false; }
          grades = d; return true;
        });
      }).then(function (ok) { if (ok) { editing = false; render(); say(L("تم حفظ معلوماتك.", "Your information is saved.", "اطلاعات شما ذخیره شد.")); } });
    });
    return f;
  }

  /* ---------- الامتحان القادم ---------- */
  function nextExam() {
    if (!exam) return null;
    var KIND = { theory: L("نظري", "Theory", "نظری"), practical: L("عملي", "Practical", "عملی"), quiz: L("اختبار قصير", "Quiz", "آزمونک") };
    var c = card(L("امتحانك القادم", "Your next exam", "امتحان بعدی شما"), "calendar", link(L("كل الامتحانات", "All exams", "همه امتحانات"), "exams.html")), b = el("div", "pf-exam");
    var left = Math.round((Date.parse(exam.date + "T00:00:00Z") - Date.parse(today() + "T00:00:00Z")) / 864e5);
    var when = left === 0 ? L("اليوم", "Today", "امروز") : left === 1 ? L("غداً", "Tomorrow", "فردا") : L("بعد ", "In ", "") + count(left, ["يوم", "يومين", "أيام", "يوماً"], ["day", "days"], "روز دیگر");
    var d = el("p", "pf-exam-sub"); d.textContent = [KIND[exam.kind], date(exam.date + "T12:00:00Z", { weekday: "long", day: "numeric", month: "long" }), exam.start].filter(Boolean).join(" · ");
    add(b, add(el("p", "pf-exam-name"), bdi(exam.subject)), d, el("span", "pf-chip is-wait", when));
    return add(c, b);
  }
  function today() { var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }

  /* ---------- النشاط: آخر 14 يوماً ---------- */
  function activity() {
    var a = ov && ov.activity; if (!a || !a.days) return null;
    var c = card(L("نشاطك في آخر 14 يوماً", "Your last 14 days", "۱۴ روز اخیر شما"), "chart"), max = Math.max.apply(null, a.recent.map(function (r) { return r.site; }));
    var sum = a.recent.reduce(function (s, r) { return s + r.site; }, 0), read = el("p", "pf-read"); read.setAttribute("aria-live", "polite");
    var total = L("المجموع: ", "Total: ", "مجموع: ") + span(sum);
    read.textContent = total; c.appendChild(read);
    if (!max) { read.textContent = L("لا نشاط في هذه الأيام.", "No activity in these days.", "در این روزها فعالیتی نبوده است."); return c; }
    var plot = el("div", "pf-bars");
    a.recent.forEach(function (r, i) {
      var b = el("button", "pf-bar" + (r.site ? "" : " is-zero")), day = r.day + "T12:00:00Z", full = date(day, { weekday: "long", day: "numeric", month: "long" });
      var text = full + ": " + (r.site ? span(r.site) + (r.study ? L("، منها دراسة ", ", studying ", "، مطالعه ") + span(r.study) : "") : L("لا نشاط", "no activity", "بدون فعالیت"));
      b.type = "button"; b.setAttribute("aria-label", text);
      var f = el("i"); f.style.setProperty("--h", Math.round(r.site / max * 100) + "%"); add(b, add(el("span", "pf-bar-t"), f), el("small", i % 2 ? "" : "is-alt", String(Number(r.day.slice(8)))));
      function show() { read.textContent = text; [].forEach.call(plot.children, function (x) { x.classList.toggle("is-on", x === b); }); }
      b.addEventListener("click", show); b.addEventListener("mouseenter", show); b.addEventListener("focus", show);
      plot.appendChild(b);
    });
    plot.addEventListener("mouseleave", function () { read.textContent = total; [].forEach.call(plot.children, function (x) { x.classList.remove("is-on"); }); });
    return add(c, plot);
  }

  /* ---------- التقدم في المواد ---------- */
  function subjects() {
    var rd = reading(); if (!rd.rows.length) return null;
    var c = card(L("تقدّمك في المواد", "Progress by subject", "پیشرفت در درس‌ها"), "book"), list = el("div", "pf-subs"), rows;
    function rank(r) { return !r.done ? 2 : r.done === r.all ? 1 : 0; } // ما بدأته أولاً، ثم ما أكملته، ثم ما لم تبدأه
    rows = rd.rows.slice().sort(function (a, b) { return rank(a) - rank(b) || b.done / b.all - a.done / a.all || b.all - a.all; });
    function row(r) {
      var a = el("a", "pf-sub"), top = el("span", "pf-sub-top"), n = el("span", "pf-sub-n", r.done + " / " + r.all), bar = el("span", "pf-track"), f = el("i"); n.dir = "ltr";
      a.href = "course.html?id=" + encodeURIComponent(r.c.id); f.style.setProperty("--p", Math.round(r.done / r.all * 100) + "%");
      return add(a, add(top, bdi(courseName(r.c), "pf-sub-name"), n), add(bar, f));
    }
    rows.slice(0, 5).forEach(function (r) { list.appendChild(row(r)); }); c.appendChild(list);
    if (rows.length > 5) {
      var d = el("details", "pf-rest"), rest = el("div", "pf-subs"); rows.slice(5).forEach(function (r) { rest.appendChild(row(r)); });
      add(c, add(d, el("summary", "", L("بقية المواد", "Other subjects", "بقیه درس‌ها") + " (" + (rows.length - 5) + ")"), rest));
    }
    return c;
  }

  /* ---------- الدرجات ---------- */
  function gradesCard() {
    if (!gradesOk() || !prof().complete) return null;
    var c = card(L("درجاتي الجامعية", "University grades", "نمرات دانشگاهی"), "cap", link(L("كل الدرجات", "All grades", "همه نمرات"), "grades.html")), list = terms();
    if (!list.length) return add(c, el("p", "pf-empty", t("ملفك مكتمل. ستظهر درجاتك هنا تلقائياً عند رفعها.")));
    var g = el("div", "pf-terms");
    list.forEach(function (x) {
      var b = el("div", "pf-term"), name = el("div"); add(name, add(el("p", "pf-term-t"), bdi(x.title)), el("p", "pf-term-s", count(x.subjects, ["مادة واحدة", "مادتان", "مواد", "مادة"], ["subject", "subjects"], "درس")));
      g.appendChild(add(b, name, x.complete ? add(el("p", "pf-term-v"), el("small", "", L("المعدل", "Average", "معدل")), bdi(String(x.average))) : el("p", "pf-term-s", L("مادة بلا درجة أو غائب", "A subject has no grade or absent", "درسی بدون نمره یا غایب"))));
    });
    return add(c, g);
  }

  /* ---------- قوائم الروابط: المحتوى والمراجعة ---------- */
  function links(title, icon, rows) {
    rows = rows.filter(Boolean); if (!rows.length) return null;
    var c = card(title, icon), ul = el("ul", "pf-links");
    rows.forEach(function (r) {
      var a = el("a"), tx = el("span", "pf-link-t"); a.href = r[4]; add(tx, el("span", "", r[1]), r[3] ? el("small", "", r[3]) : null);
      ul.appendChild(add(el("li"), add(a, MS.icon(r[0], 20), tx, bdi(String(r[2]), "pf-link-n"))));
    });
    return add(c, ul);
  }
  function library() {
    var m = ov && ov.mine, review = MS.review.all(), n = Object.keys(review).reduce(function (s, k) { return s + (Array.isArray(review[k]) ? review[k].length : 0); }, 0), MB = 1048576;
    return links(L("محتواي", "My content", "محتوای من"), "file", [
      m && ["file", L("ملفاتي الخاصة", "My private files", "فایل‌های خصوصی من"), m.files, m.files ? L("استعملت ", "Used ", "استفاده: ") + (m.bytes / MB).toFixed(1) + L(" من ", " of ", " از ") + Math.round(m.limit / MB) + L(" ميغابايت", " MB", " مگابایت") : "", "dafter.html"],
      m && ["quill", L("دفاتري", "My notebooks", "دفترهای من"), m.notebooks, "", "dafter.html"],
      ov && ov.pdf != null && ["book", L("ملفات كتبت عليها", "Files you wrote on", "فایل‌هایی که رویشان نوشته‌اید"), ov.pdf, "", "dafter.html"],
      ["star", L("مواد مفضّلة", "Favorite subjects", "درس‌های مورد علاقه"), MS.favs.all().length, "", "workspace.html?view=favorites"],
      ["check", L("محاضرات للمراجعة", "Lectures to review", "جلسه‌های مرور"), n, "", "workspace.html?view=favorites&tab=review"]
    ]);
  }
  function practice() {
    var ai = ov && ov.ai, mk = ov && ov.mistakes, an = ov && ov.anatomy, h = MS.load("ms.quizHistory", []), tasks = MS.load("ms.tasks", []);
    h = Array.isArray(h) ? h : []; tasks = Array.isArray(tasks) ? tasks : [];
    var right = h.reduce(function (s, x) { return s + (Number(x.correct) || 0); }, 0), all = h.reduce(function (s, x) { return s + (Number(x.total) || 0); }, 0);
    return links(L("المراجعة والتدريب", "Review and practice", "مرور و تمرین"), "spark", [
      ai && ["chat", L("محادثات المساعد", "Assistant chats", "گفتگوهای دستیار"), ai.conversations, ai.questions ? count(ai.questions, ["سؤال واحد", "سؤالان", "أسئلة", "سؤالاً"], ["question", "questions"], "پرسش") : "", "assistant.html"],
      mk && ["help", L("أسئلة أخطأت فيها", "Questions you missed", "پرسش‌های نادرست"), mk.open, mk.solved ? L("أتقنت منها ", "Mastered: ", "یادگرفته: ") + mk.solved : "", "assistant.html"],
      ["list", L("تدريبات بنك الأسئلة", "Question bank sessions", "تمرین‌های بانک سؤال"), h.length, all ? L("إجابات صحيحة ", "Correct answers ", "پاسخ درست ") + Math.round(right / all * 100) + "%" + L("، على هذا الجهاز", ", on this device", "، در این دستگاه") : "", "workspace.html?view=results"],
      ["calendar", L("مهام لم تنتهِ", "Open tasks", "کارهای باز"), tasks.filter(function (x) { return x && !x.done; }).length, "", "workspace.html?view=planner"],
      an && ["heart", L("أجزاء تدرّبت عليها في التشريح", "Anatomy parts practised", "بخش‌های تمرین‌شده آناتومی"), an.parts, "", "anatomy/"]
    ]);
  }

  /* ---------- الرسم ---------- */
  function render() {
    $("grStatus").textContent = "";
    var grid = el("div", "pf-grid"), side = el("div", "pf-col"), main = el("div", "pf-col"), two = el("div", "pf-two");
    add(side, info(), nextExam());
    add(two, library(), practice());
    add(main, activity(), subjects(), gradesCard(), two);
    root.replaceChildren(); add(root, hero(), todo(), add(grid, side, main)); root.hidden = false;
    if (!ov || !gradesOk()) say(L("تعذّر تحميل بعض المعلومات. حدّث الصفحة لتظهر.", "Some information could not be loaded. Refresh the page.", "بخشی از اطلاعات بارگذاری نشد. صفحه را تازه کنید."), true);
  }

  Promise.all([get("api/auth/me"), get("api/grades/me"), get("api/profile/public"), get("api/profile/overview"), get("api/exams")]).then(function (r) {
    var me = r[0];
    if (me.__status === 401) return gate("سجّل الدخول لملفك الشخصي", "الملف الشخصي مرتبط بحسابك في Google.", true);
    if (me.__status !== 200) return gate("تعذّر التحميل", me.error === "network" ? "لا اتصال بالإنترنت." : "حدث خطأ. حاول مرة أخرى.", false);
    user = me.user || {}; grades = r[1]; pub = r[2].__status === 200 ? r[2] : {}; ov = r[3].__status === 200 ? r[3] : null;
    var now = today();
    exam = ((r[4].__status === 200 && r[4].items) || []).filter(function (x) { return x.date >= now; })[0] || null; // الخادم يرتّبها بالتاريخ
    render();
  });
  if (window.I18N) I18N.apply();
})();

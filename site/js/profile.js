/* js/profile.js — الملف الشخصي: بطاقة تعريفية على فكرة صورة أرسلها محمد (2026-12-22)، وتحتها الأقسام.
   البطاقة: غلاف بصورة مبنى الجامعة، والصورة والاسم واسم المستخدم والصفة، ثم الانضمام وآخر معدل، ثم المعلومات الشخصية وزر التعديل.
   كل قسم يفتح تفاصيله (#info، #username، #lectures، …) فيعمل زر الرجوع. الهاتف: شاشة واحدة في كل مرة. من 760px: القائمة بجانب التفاصيل.
   المصادر: auth/me، profile/public، profile/overview، profile/username، grades/me، exams، وبيانات الدراسة المتزامنة عبر MS.
   ما لا يصل من الخادم لا يُعرض. رقم الجواز لا يُحفظ في الموقع أصلاً. النصوص بثلاث لغات هنا عبر L(عربي، إنجليزي، فارسي). */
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
  function btn(label, cls, fn) { var b = el("button", cls || "btn btn-secondary", label); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; }
  function link(label, href, cls) { var a = el("a", cls || "pf-link", label); a.href = href; return a; }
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
  /* ---------- الحالة ---------- */
  var user = {}, pub = {}, grades = {}, ov = null, exam = null, uname = null;
  var root = $("pfRoot"), prof = function () { return grades.profile || {}; };
  var gradesOk = function () { return grades.__status === 200; };
  var shownName = function () { return pub.display_name || user.name || ""; };

  function gate(title, msg, login) {
    $("grStatus").textContent = ""; $("grGateTitle").textContent = t(title); $("grGateMsg").textContent = t(msg);
    $("grLogin").hidden = !login; $("grGate").hidden = false;
  }
  /* رسالة واحدة أسفل الشاشة لكل ما حُفظ أو تعذّر */
  var toast = el("p", "pf-toast"), toastT = 0; toast.setAttribute("role", "status"); document.body.appendChild(toast);
  function say(text, bad) { clearTimeout(toastT); toast.textContent = text; toast.classList.toggle("is-bad", !!bad); toast.classList.add("is-on"); toastT = setTimeout(function () { toast.classList.remove("is-on"); }, bad ? 6000 : 3000); }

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
        pub.has_avatar = true; pub.updated_at = d.updated_at; cachePublic(); draw(); say(L("تم حفظ الصورة.", "Photo saved.", "عکس ذخیره شد."));
      }, function () { say(L("تعذّر قراءة الصورة. جرّب صورة أخرى.", "Could not read the photo. Try another one.", "عکس خوانده نشد. عکس دیگری امتحان کنید."), true); });
    });
    f.click();
  }
  function removePhoto() {
    post("api/profile/public", { remove: true }).then(function (d) {
      if (d.__status !== 200) return say(d.__status === 429 ? SLOW : FAILED, true);
      pub.has_avatar = false; pub.updated_at = d.updated_at; cachePublic(); draw(); say(L("حُذفت الصورة.", "Photo removed.", "عکس حذف شد."));
    });
  }

  /* ---------- أرقام مشتقة ---------- */
  function today() { var d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function reading() { // المحاضرات المقروءة في مواد الكورس الحالي
    var rows = COURSES.filter(function (c) { return c.lectures.length; }).map(function (c) { return { c: c, done: MS.progress.done(c), all: c.lectures.length }; });
    return { rows: rows, done: rows.reduce(function (n, r) { return n + r.done; }, 0), all: rows.reduce(function (n, r) { return n + r.all; }, 0) };
  }
  function terms() { // الكورس الأقدم رفعاً أولاً، كما في صفحة الدرجات
    var first = {}; (grades.batches || []).forEach(function (b) { if (!first[b.title] || b.at < first[b.title]) first[b.title] = b.at; });
    return (grades.terms || []).slice().sort(function (a, b) { return (first[a.title] || 0) - (first[b.title] || 0); });
  }
  function week(k) { return ov && ov.activity ? ov.activity.recent.slice(-7).reduce(function (s, r) { return s + r[k]; }, 0) : 0; }
  function daysLeft() {
    var n = Math.round((Date.parse(exam.date + "T00:00:00Z") - Date.parse(today() + "T00:00:00Z")) / 864e5);
    return n === 0 ? L("اليوم", "Today", "امروز") : n === 1 ? L("غداً", "Tomorrow", "فردا") : L("بعد ", "In ", "") + count(n, ["يوم", "يومين", "أيام", "يوماً"], ["day", "days"], "روز دیگر");
  }
  function roleText() {
    if (user.role === "admin") return L("مشرف الموقع", "Site admin", "مدیر سایت");
    if (user.role === "rep") return L("ممثل الكورس", "Course representative", "نماینده ترم");
    if (user.role === "uploader") return L("رافع محاضرات", "Lecture uploader", "بارگذار جلسه‌ها");
    return "";
  }
  function handle(cls) { return bdi("@" + uname.username, cls, true); }
  function face(cls) {
    var f = el("span", "pf-face " + (cls || ""));
    if (pub.has_avatar) { var im = el("img"); im.alt = ""; im.src = "api/avatar/" + user.id + "?v=" + pub.updated_at; f.appendChild(im); }
    else f.textContent = shownName().trim().charAt(0).toUpperCase() || "?";
    return f;
  }

  /* ---------- البطاقة التعريفية ---------- */
  /* أيقونات لا توجد في MS.icon، بالشبكة نفسها 24×24 */
  var DRAWN = {
    camera: '<path d="M4 8.5h3.2L8.7 6h6.6l1.5 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.3" r="3.3"/>',
    pencil: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z"/><path d="M13.8 6.7l3.5 3.5"/>',
    uni: '<path d="M3.5 9.5L12 4.5l8.5 5z"/><path d="M6 9.8V17M10 9.8V17M14 9.8V17M18 9.8V17M4.5 17h15M3.5 20h17"/>',
    steth: '<path d="M6 4H4.5v5a4.5 4.5 0 0 0 9 0V4H12"/><path d="M9 13.5V16a4.5 4.5 0 0 0 9 0v-2.6"/><circle cx="18" cy="11.3" r="2.1"/>',
    badge: '<rect x="3.5" y="5.5" width="17" height="13.5" rx="2"/><circle cx="8.8" cy="11" r="1.9"/><path d="M5.9 16c.4-1.5 1.5-2.2 2.9-2.2s2.5.7 2.9 2.2M14.5 10h3.2M14.5 13.5h3.2"/>'
  };
  function icon(name, size) {
    var s = MS.icon(DRAWN[name] ? "user" : name, size); if (DRAWN[name]) s.querySelector("svg").innerHTML = DRAWN[name];
    s.setAttribute("aria-hidden", "true"); return s;
  }
  /* الموقع كله لطلاب الطب (MBBS) في جامعة بابل، فالجامعة والتخصص صحيحان لكل طالب. المرحلة (السنة) لا يعرفها الموقع فلا تُكتب. */
  var UNI = L("جامعة بابل للعلوم الطبية", "Babol University of Medical Sciences", "دانشگاه علوم پزشکی بابل"), MAJOR = L("الطب البشري", "Medicine (MBBS)", "پزشکی عمومی");
  function idCard() {
    var c = el("section", "pf-id"), cover = el("div", "pf-cover"), who = el("div", "pf-id-who"), role = roleText(), todo = gradesOk() && !prof().complete;
    c.setAttribute("aria-label", L("بطاقتك التعريفية", "Your profile card", "کارت شناسایی شما"));
    var art = el("div", "pf-cover-art"); art.setAttribute("aria-hidden", "true");
    art.innerHTML = '<img src="assets/profile-cover.webp" alt="" decoding="async"><svg class="pf-ecg" viewBox="0 0 260 80" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M0 46h58l8-9 8 15 8-6h12L108 6l17 68 13-42 8 18 8-10 7 6h99"/></svg>';
    var ph = el("button", "pf-id-photo"); ph.type = "button"; ph.setAttribute("aria-label", pub.has_avatar ? L("تغيير الصورة", "Change photo", "تغییر عکس") : L("إضافة صورة", "Add photo", "افزودن عکس"));
    add(ph, face(), add(el("span", "pf-id-cam"), icon("camera", 18))); ph.addEventListener("click", pickPhoto);
    who.appendChild(add(el("p", "pf-id-name"), bdi(shownName() || "—")));
    if (uname) who.appendChild(uname.username ? add(el("p", "pf-id-user"), handle()) : add(el("p", "pf-id-user"), link(L("اختر اسم المستخدم", "Choose a username", "نام کاربری را انتخاب کنید"), "#username", "pf-id-pick")));
    who.appendChild(add(el("p", "pf-id-role"), icon(role && user.role !== "rep" ? "shield" : "cap", 18), el("span", "", role || L("طالب", "Student", "دانشجو"))));
    add(c, add(cover, art, ph, who));

    var two = el("div", "pf-two"), avg = terms().filter(function (x) { return x.complete; }).pop();
    function tile(ic, k, v, href) { var a = el(href ? "a" : "div", "pf-tile"); if (href) a.href = href; two.appendChild(add(a, add(el("span", "pf-ic is-sq"), icon(ic, 24)), add(el("span", "pf-kv"), el("span", "pf-k", k), v))); }
    if (ov && ov.account && ov.account.created) tile("calendar", L("الانضمام إلى المنصة", "Joined", "تاریخ عضویت"), bdi(date(ov.account.created, { day: "numeric", month: LANG === "en" ? "short" : "long", year: "numeric" }), "pf-v"));
    if (gradesOk() && prof().complete) tile("chart", L("آخر معدل", "Latest average", "آخرین معدل"), avg ? bdi(String(avg.average), "pf-v is-num") : el("span", "pf-v is-none", L("لم تُرفع درجاتك بعد", "No grades yet", "هنوز نمره‌ای ثبت نشده")), "#grades");
    if (two.childElementCount) c.appendChild(two);

    var info = el("div", "pf-about"), dl = el("dl", "pf-fields"), sem = semName(MS.load("ms.sem", null)), student = !role || user.role === "rep" || !!prof().code;
    function field(ic, k, v, ltr) { if (v) dl.appendChild(add(el("div"), add(el("span", "pf-ic"), icon(ic, 22)), el("dt", "pf-k", k), add(el("dd", "pf-v"), bdi(v, "", ltr)))); }
    field("user", L("الاسم الكامل", "Full name", "نام کامل"), prof().fullName || user.name);
    if (student) field("uni", L("الجامعة", "University", "دانشگاه"), UNI);
    field("badge", L("رمز الطالب", "Student code", "کد دانشجو"), prof().code, true);
    if (student) field("steth", L("التخصص", "Degree", "رشته"), MAJOR);
    field("cap", L("الكورس الدراسي", "Semester", "ترم تحصیلی"), sem);
    var edit = link("", "#info", "pf-edit"); add(edit, icon("pencil", 20), el("span", "", todo ? L("أكمل معلوماتك", "Complete your information", "اطلاعات خود را کامل کنید") : L("تعديل المعلومات", "Edit information", "ویرایش اطلاعات")));
    add(info, add(el("h2", "pf-about-t"), icon("user", 24), el("span", "", L("المعلومات الشخصية", "Personal information", "اطلاعات شخصی")), todo ? el("span", "pf-todo", L("غير مكتملة", "Incomplete", "ناقص")) : null), dl, edit);
    c.appendChild(info);
    return c;
  }

  /* ---------- القائمة ---------- */
  var CHEV = '<svg class="pf-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  function row(label, value, href, o) {
    o = o || {};
    var a = el("a", "pf-row"), tx = el("span", "pf-row-t"); a.href = href;
    add(tx, el("span", "", label), o.sub ? bdi(o.sub, "pf-row-s") : null);
    add(a, tx, value == null || value === "" ? null : value.nodeType ? value : el("span", "pf-row-v" + (o.tone ? " is-" + o.tone : ""), String(value)));
    a.insertAdjacentHTML("beforeend", CHEV);
    if (href.charAt(0) === "#") a.dataset.v = href.slice(1);
    return a;
  }
  function group(title, rows) {
    rows = rows.filter(Boolean); if (!rows.length) return null;
    var g = el("section", "pf-group"), ul = el("ul"); rows.forEach(function (r) { ul.appendChild(add(el("li"), r)); });
    return add(g, el("h2", "pf-group-t", title), ul);
  }
  function list(open) { // open: القسم المفتوح بجانب القائمة على الشاشة العريضة؛ «المعلومات الشخصية» في البطاقة نفسها فلا تتكرر تحتها
    var rd = reading(), avg = terms().filter(function (x) { return x.complete; }).pop(), m = ov && ov.mine, mk = ov && ov.mistakes, bad = gradesOk() && !prof().complete;
    var f = document.createDocumentFragment();
    add(f, group(L("حسابي", "My account", "حساب من"), [
      open && row(L("المعلومات الشخصية", "Personal information", "اطلاعات شخصی"), bad ? L("غير مكتملة", "Incomplete", "ناقص") : "", "#info", { tone: bad ? "warn" : "" }),
      uname && row(L("اسم المستخدم", "Username", "نام کاربری"), uname.username ? handle("pf-row-v") : L("اختر اسمك", "Choose yours", "انتخاب کنید"), "#username", { tone: "link" }),
      row(L("الدخول والأمان", "Sign-in and security", "ورود و امنیت"), "", "#security")
    ]), group(L("دراستي", "My studies", "درس‌های من"), [
      exam && row(L("الامتحان القادم", "Next exam", "امتحان بعدی"), daysLeft(), "exams.html", { sub: exam.subject }),
      rd.all && row(L("المحاضرات", "Lectures", "جلسه‌ها"), rd.done + L(" من ", " of ", " از ") + rd.all, "#lectures"),
      ov && ov.activity && row(L("وقت الدراسة", "Study time", "زمان مطالعه"), week("study") ? span(week("study")) + L(" هذا الأسبوع", " this week", " در این هفته") : "", "#time"),
      gradesOk() && prof().complete && row(L("الدرجات", "Grades", "نمرات"), avg ? L("المعدل ", "Average ", "معدل ") + avg.average : "", "#grades")
    ]), group(L("أعمالي", "My work", "کارهای من"), [
      row(L("ملفاتي ودفاتري", "Files and notebooks", "فایل‌ها و دفترها"), m ? String(m.files + m.notebooks) : "", "#work"),
      row(L("المراجعة والتدريب", "Review and practice", "مرور و تمرین"), mk && mk.open ? count(mk.open, ["سؤال واحد", "سؤالان", "أسئلة", "سؤالاً"], ["question", "questions"], "پرسش") : "", "#review")
    ]));
    return f;
  }

  /* ---------- صفحات التفاصيل ---------- */
  function lead(text, sub) { var h = el("div", "pf-lead"); return add(h, el("p", "pf-lead-t", text), sub ? el("p", "pf-lead-s", sub) : null); }
  function facts(items) {
    var dl = el("dl", "pf-facts");
    items.filter(Boolean).forEach(function (x) { var dd = el("dd"); add(dd, typeof x[1] === "string" ? bdi(x[1], "", x[3]) : x[1], x[2]); dl.appendChild(add(el("div"), el("dt", "", x[0]), dd)); });
    return dl;
  }
  function plain(rows) { var ul = el("ul", "pf-plain"); rows.filter(Boolean).forEach(function (r) { ul.appendChild(add(el("li"), row(r[0], r[1], r[3], { sub: r[2] }))); }); return ul; }

  var VIEWS = {
    lectures: { title: L("المحاضرات", "Lectures", "جلسه‌ها"), draw: function (b) {
      var rd = reading(), ul = el("ul", "pf-subs"), left = rd.all - rd.done;
      if (!rd.all) return b.appendChild(el("p", "pf-note", L("لا محاضرات في كورسك بعد.", "No lectures in your semester yet.", "هنوز جلسه‌ای در ترم شما نیست.")));
      b.appendChild(lead(L("قرأت " + rd.done + " من " + rd.all + " محاضرة", rd.done + " of " + rd.all + " lectures read", rd.done + " از " + rd.all + " جلسه خوانده شده"),
        left ? L("بقي ", "Left: ", "باقی‌مانده: ") + count(left, ["محاضرة واحدة", "محاضرتان", "محاضرات", "محاضرة"], ["lecture", "lectures"], "جلسه") : L("أكملت كل محاضرات الكورس.", "You finished every lecture this semester.", "همه جلسه‌های ترم را خواندید.")));
      function rank(r) { return !r.done ? 1 : r.done === r.all ? 2 : 0; } // ما بدأته، ثم ما لم تبدأه، ثم ما أكملته
      rd.rows.sort(function (x, y) { return rank(x) - rank(y) || y.done / y.all - x.done / x.all || y.all - x.all; }).forEach(function (r) {
        var a = el("a", "pf-sub"), bar = el("span", "pf-track"), i = el("i"), n = el("span", "pf-sub-n", r.done === r.all ? L("مكتملة", "Done", "کامل") : r.done + L(" من ", " of ", " از ") + r.all);
        a.href = "course.html?id=" + encodeURIComponent(r.c.id); i.style.setProperty("--p", r.done / r.all);
        if (r.done === r.all) n.classList.add("is-done");
        ul.appendChild(add(el("li"), add(a, bdi(courseName(r.c), "pf-sub-name"), n, r.done && r.done < r.all ? add(bar, i) : null))); // الشريط لما هو قيد القراءة فقط
      });
      b.appendChild(ul);
    } },
    time: { title: L("وقت الدراسة", "Study time", "زمان مطالعه"), draw: function (b) {
      var a = ov && ov.activity; if (!a) return b.appendChild(el("p", "pf-note", FAILED));
      b.appendChild(lead(span(a.study) + L(" دراسة", " of study", " مطالعه"), L("من أصل ", "Out of ", "از ") + span(a.site) + L(" على الموقع منذ انضمامك", " on the site since you joined", " در سایت از زمان عضویت")));
      var max = Math.max.apply(null, a.recent.map(function (r) { return r.site; })), read = el("p", "pf-read"); read.setAttribute("aria-live", "polite");
      var base = L("آخر 14 يوماً", "Last 14 days", "۱۴ روز اخیر"); read.textContent = base;
      if (max) {
        var plot = el("div", "pf-bars");
        a.recent.forEach(function (r) {
          var full = date(r.day + "T12:00:00Z", { weekday: "long", day: "numeric", month: "long" }), x = el("button", "pf-bar"); x.type = "button";
          var text = full + ": " + (r.site ? L("دراسة ", "study ", "مطالعه ") + (r.study ? span(r.study) : L("لا شيء", "none", "هیچ")) + L("، على الموقع ", ", on the site ", "، در سایت ") + span(r.site) : L("لا نشاط", "no activity", "بدون فعالیت"));
          x.setAttribute("aria-label", text);
          var tr = el("span", "pf-bar-t"), s = el("i", "is-site"), d = el("i", "is-study");
          s.style.setProperty("--h", r.site / max * 100 + "%"); d.style.setProperty("--h", Math.min(r.study, r.site) / max * 100 + "%");
          add(x, add(tr, s, d), el("small", "", String(Number(r.day.slice(8)))));
          function show() { read.textContent = text; [].forEach.call(plot.children, function (y) { y.classList.toggle("is-on", y === x); }); }
          x.addEventListener("click", show); x.addEventListener("mouseenter", show); x.addEventListener("focus", show);
          plot.appendChild(x);
        });
        plot.addEventListener("mouseleave", function () { read.textContent = base; [].forEach.call(plot.children, function (y) { y.classList.remove("is-on"); }); });
        var key = el("p", "pf-key"); add(key, el("span", "is-study", L("دراسة", "Study", "مطالعه")), el("span", "is-site", L("بقية الوقت على الموقع", "Other time on the site", "بقیه زمان در سایت")));
        add(b, read, plot, key);
      }
      b.appendChild(facts([
        [L("أيام النشاط", "Active days", "روزهای فعال"), count(a.days, ["يوم واحد", "يومان", "أيام", "يوماً"], ["day", "days"], "روز")],
        [L("أيام متتالية الآن", "Days in a row now", "روزهای پیاپی"), String(a.streak)],
        a.since && [L("أول نشاط", "First activity", "اولین فعالیت"), date(a.since + "T12:00:00Z")]
      ]));
    } },
    grades: { title: L("الدرجات", "Grades", "نمرات"), draw: function (b) {
      var ls = terms();
      if (!ls.length) return b.appendChild(el("p", "pf-note", t("ملفك مكتمل. ستظهر درجاتك هنا تلقائياً عند رفعها.")));
      var ul = el("ul", "pf-terms");
      ls.slice().reverse().forEach(function (x) {
        ul.appendChild(add(el("li"), add(el("div"), add(el("p", "pf-term-t"), bdi(x.title)), el("p", "pf-term-s", count(x.subjects, ["مادة واحدة", "مادتان", "مواد", "مادة"], ["subject", "subjects"], "درس"))),
          x.complete ? add(el("p", "pf-term-v"), bdi(String(x.average))) : el("p", "pf-term-s", L("مادة بلا درجة أو غائب", "A subject has no grade or absent", "درسی بدون نمره یا غایب"))));
      });
      add(b, ul, link(L("درجات كل المواد", "Grades of every subject", "نمرات همه درس‌ها"), "grades.html", "btn btn-secondary"));
    } },
    work: { title: L("ملفاتي ودفاتري", "Files and notebooks", "فایل‌ها و دفترها"), draw: function (b) {
      var m = ov && ov.mine, rv = MS.review.all(), n = Object.keys(rv).reduce(function (s, k) { return s + (Array.isArray(rv[k]) ? rv[k].length : 0); }, 0), MB = 1048576;
      b.appendChild(plain([
        m && [L("ملفاتي الخاصة", "My private files", "فایل‌های خصوصی من"), m.files, m.files ? L("استعملت ", "Used ", "استفاده: ") + (m.bytes / MB).toFixed(1) + L(" من ", " of ", " از ") + Math.round(m.limit / MB) + L(" ميغابايت", " MB", " مگابایت") : "", "dafter.html"],
        m && [L("دفاتري", "My notebooks", "دفترهای من"), m.notebooks, "", "dafter.html"],
        ov && ov.pdf != null && [L("ملفات كتبت عليها", "Files you wrote on", "فایل‌هایی که رویشان نوشته‌اید"), ov.pdf, "", "dafter.html"],
        [L("مواد مفضّلة", "Favorite subjects", "درس‌های مورد علاقه"), MS.favs.all().length, "", "workspace.html?view=favorites"],
        [L("محاضرات للمراجعة", "Lectures to review", "جلسه‌های مرور"), n, "", "workspace.html?view=favorites&tab=review"]
      ]));
    } },
    review: { title: L("المراجعة والتدريب", "Review and practice", "مرور و تمرین"), draw: function (b) {
      var ai = ov && ov.ai, mk = ov && ov.mistakes, an = ov && ov.anatomy, h = MS.load("ms.quizHistory", []), tasks = MS.load("ms.tasks", []);
      h = Array.isArray(h) ? h : []; tasks = Array.isArray(tasks) ? tasks : [];
      var right = h.reduce(function (s, x) { return s + (Number(x.correct) || 0); }, 0), all = h.reduce(function (s, x) { return s + (Number(x.total) || 0); }, 0);
      b.appendChild(plain([
        mk && [L("أسئلة أخطأت فيها", "Questions you missed", "پرسش‌های نادرست"), mk.open, mk.solved ? L("أتقنت منها ", "Mastered: ", "یادگرفته: ") + mk.solved : "", "assistant.html"],
        [L("تدريبات بنك الأسئلة", "Question bank sessions", "تمرین‌های بانک سؤال"), h.length, all ? L("إجابات صحيحة ", "Correct: ", "پاسخ درست: ") + Math.round(right / all * 100) + "%" + L("، على هذا الجهاز", ", on this device", "، در این دستگاه") : "", "workspace.html?view=results"],
        an && [L("أجزاء تدرّبت عليها في التشريح", "Anatomy parts practised", "بخش‌های تمرین‌شده آناتومی"), an.parts, "", "anatomy/"],
        ai && [L("محادثات المساعد", "Assistant chats", "گفتگوهای دستیار"), ai.conversations, ai.questions ? count(ai.questions, ["سؤال واحد", "سؤالان", "أسئلة", "سؤالاً"], ["question", "questions"], "پرسش") : "", "assistant.html"],
        [L("مهام لم تنتهِ", "Open tasks", "کارهای باز"), tasks.filter(function (x) { return x && !x.done; }).length, "", "workspace.html?view=planner"]
      ]));
    } },
    info: { title: L("المعلومات الشخصية", "Personal information", "اطلاعات شخصی"), draw: drawInfo },
    username: { title: L("اسم المستخدم", "Username", "نام کاربری"), draw: drawUsername },
    security: { title: L("الدخول والأمان", "Sign-in and security", "ورود و امنیت"), draw: function (b) {
      var acc = (ov && ov.account) || {};
      b.appendChild(facts([
        [L("طريقة الدخول", "Sign-in method", "روش ورود"), user.method === "password" ? L("كلمة مرور", "Password", "گذرواژه") : L("حساب Google", "Google account", "حساب Google")],
        acc.lastLogin && [L("آخر تسجيل دخول", "Last sign-in", "آخرین ورود"), date(acc.lastLogin)],
        ov && ov.sessions != null && [L("جلسات الدخول المفتوحة", "Open sign-ins", "ورودهای باز"), String(ov.sessions)],
        ov && ov.devices != null && [L("الإشعارات", "Notifications", "اعلان‌ها"), ov.devices ? L("مفعّلة على ", "On for ", "فعال در ") + count(ov.devices, ["جهاز واحد", "جهازين", "أجهزة", "جهازاً"], ["device", "devices"], "دستگاه") : L("غير مفعّلة", "Off", "غیرفعال")]
      ]));
      if (danger) b.appendChild(danger); // قسم حذف الحساب من js/delete-account.js
    } }
  };

  /* ---------- المعلومات الشخصية: الصورة والاسمان بزر حفظ واحد، ثم ما لا يُعدّل من هنا ---------- */
  function input(id, label, note, value, max) {
    var w = el("div", "pf-field"), l = el("label", "", label), i = el("input", "field"), s = el("small", "", note);
    l.htmlFor = i.id = id; s.id = id + "Note"; i.setAttribute("aria-describedby", s.id); i.type = "text"; i.maxLength = max; i.value = value; i.dir = "auto"; i.autocomplete = "off";
    add(w, l, i, s); return { box: w, i: i, note: s };
  }
  function drawInfo(b) {
    var p = prof(), sem = semName(MS.load("ms.sem", null)), ph = el("div", "pf-photo"), acts = el("div", "pf-photo-a");
    add(acts, btn(pub.has_avatar ? L("تغيير الصورة", "Change photo", "تغییر عکس") : L("إضافة صورة", "Add photo", "افزودن عکس"), "btn btn-secondary", pickPhoto), pub.has_avatar ? btn(L("حذفها", "Remove", "حذف"), "pf-link", removePhoto) : null);
    b.appendChild(add(ph, face("is-sm"), acts));
    if (gradesOk() && !p.complete) { // بقي عليه اسم الجامعة أو الجواز
      var box = el("div", "tt gr pf-claim"); b.appendChild(box);
      MedixaProfile.mount(box, p, function (res) { res.__status = 200; grades = res; draw(); say(L("تم حفظ معلوماتك.", "Your information is saved.", "اطلاعات شما ذخیره شد.")); });
    }
    var f = el("form", "pf-form"); f.noValidate = true;
    var a = input("pfDisplay", L("الاسم الظاهر", "Display name", "نام نمایشی"), L("يراه زملاؤك في الدردشة والرسائل.", "Your classmates see it in chat and messages.", "هم‌کلاسی‌ها آن را در گفتگو و پیام‌ها می‌بینند."), pub.display_name || "", 30);
    a.i.placeholder = user.name || "";
    var c = gradesOk() && p.complete ? input("pfFull", L("الاسم الكامل كما في الجامعة", "Full name as in the university", "نام کامل مطابق دانشگاه"), L("يطابقه المشرف عند رفع الدرجات.", "The admin matches it when uploading grades.", "مدیر هنگام ثبت نمرات آن را تطبیق می‌دهد."), p.fullName || "", 100) : null;
    var err = el("p", "pf-err"); err.setAttribute("role", "alert"); err.hidden = true;
    var save = btn(L("حفظ", "Save", "ذخیره"), "btn btn-primary"); save.type = "submit"; save.disabled = true;
    function changed() { return a.i.value.trim() !== (pub.display_name || "") || !!c && c.i.value.trim() !== (prof().fullName || ""); }
    f.addEventListener("input", function () { save.disabled = !changed(); save.hidden = save.disabled && !p.complete; err.hidden = true; });
    save.hidden = gradesOk() && !p.complete; // زر حفظ واحد ظاهر: ما دام نموذج الإكمال معروضاً يظهر هذا عند التعديل فقط
    add(f, a.box, c && c.box, err, save); b.appendChild(f);
    function fail(text, i) { save.disabled = false; err.textContent = text; err.hidden = false; if (i) i.focus(); }
    f.addEventListener("submit", function (e) {
      e.preventDefault(); if (!changed()) return; err.hidden = true;
      var dn = a.i.value.trim(), fn = c ? c.i.value.trim() : "";
      if (dn.length === 1) return fail(L("اكتب اسماً من حرفين على الأقل.", "Write at least two letters.", "حداقل دو حرف بنویسید."), a.i);
      if (c && fn.split(/\s+/).length < 2) return fail(L("اكتب اسمك الكامل كما في سجلات الجامعة، اسمان على الأقل.", "Write your full name as in the university records, at least two names.", "نام کامل خود را مطابق دانشگاه بنویسید، حداقل دو بخش."), c.i);
      save.disabled = true;
      (dn === (pub.display_name || "") ? Promise.resolve(true) : post("api/profile/public", { name: dn }).then(function (d) {
        if (d.__status !== 200) { fail(d.__status === 429 ? SLOW : d.error === "network" ? t("لا اتصال بالإنترنت.") : FAILED, a.i); return false; }
        pub.display_name = d.display_name; pub.updated_at = d.updated_at || pub.updated_at; cachePublic(); return true;
      })).then(function (ok) {
        if (!ok || !c || fn === prof().fullName) return ok;
        return post("api/grades/profile", { full_name: fn }).then(function (d) {
          if (d.__status !== 200) { fail(d.error === "bad_name" ? L("اكتب الاسم بلا أرقام، اسمان على الأقل.", "Write the name without digits, at least two names.", "نام را بدون عدد و حداقل دو بخش بنویسید.") : d.error === "network" ? t("لا اتصال بالإنترنت.") : FAILED, c.i); return false; }
          grades = d; return true;
        });
      }).then(function (ok) { if (ok) { draw(); say(L("تم حفظ معلوماتك.", "Your information is saved.", "اطلاعات شما ذخیره شد.")); } });
    });
    var mail = String(user.email || ""), m = null, cp = null;
    if (mail) { var at = mail.lastIndexOf("@"); m = bdi("", "", true); add(m, document.createTextNode(mail.slice(0, at)), el("wbr"), document.createTextNode(mail.slice(at))); }
    if (p.code && navigator.clipboard) { cp = btn(L("نسخ", "Copy", "کپی"), "pf-link", function () { navigator.clipboard.writeText(p.code).then(function () { say(L("نُسخ رمز الطالب.", "Student code copied.", "کد دانشجو کپی شد.")); }, function () { /* المتصفح منع النسخ */ }); }); cp.setAttribute("aria-label", L("نسخ رمز الطالب", "Copy student code", "کپی کد دانشجو")); }
    b.appendChild(facts([
      m && [L("البريد الإلكتروني", "Email", "ایمیل"), m],
      user.name && user.name !== shownName() && [user.method === "password" ? L("اسم الحساب", "Account name", "نام حساب") : L("الاسم في Google", "Google name", "نام در Google"), user.name],
      [L("الكورس الدراسي", "Semester", "ترم تحصیلی"), sem || L("لم تختر كورسك بعد", "Not chosen yet", "هنوز انتخاب نشده"), link(L("تغيير", "Change", "تغییر"), "workspace.html?view=settings")],
      p.code && [L("رمز الطالب", "Student code", "کد دانشجو"), p.code, cp, true],
      gradesOk() && [L("جواز السفر", "Passport", "گذرنامه"), p.passportLinked ? L("مربوط بحسابك، والرقم نفسه لا يُحفظ", "Linked. The number itself is not stored", "وصل است؛ خود شماره ذخیره نمی‌شود") : L("غير مربوط", "Not linked", "وصل نشده")]
    ]));
  }

  /* ---------- اسم المستخدم: يُفحص أثناء الكتابة ---------- */
  function unameError(d) {
    switch (d.error) {
      case "short": return L("ثلاثة أحرف على الأقل.", "At least 3 characters.", "حداقل ۳ نویسه.");
      case "long": return L("عشرون حرفاً على الأكثر.", "At most 20 characters.", "حداکثر ۲۰ نویسه.");
      case "chars": return L("أحرف إنجليزية وأرقام ونقطة وشرطة سفلية فقط.", "Only English letters, digits, dot and underscore.", "فقط حروف انگلیسی، عدد، نقطه و زیرخط.");
      case "start": return L("يبدأ بحرف إنجليزي.", "It must start with a letter.", "باید با حرف شروع شود.");
      case "dots": return L("لا تكرر النقطة أو الشرطة، ولا تنهِ بهما الاسم.", "No repeated or final dot or underscore.", "نقطه یا زیرخط را تکرار نکنید و در پایان نگذارید.");
      case "reserved": return L("هذا الاسم محجوز للموقع.", "This name is reserved for the site.", "این نام برای سایت رزرو شده است.");
      case "taken": return L("مأخوذ. جرّب اسماً آخر.", "Taken. Try another one.", "گرفته شده. نام دیگری امتحان کنید.");
      case "wait": return L("يمكنك تغييره في ", "You can change it on ", "می‌توانید آن را تغییر دهید در ") + date(d.change_at);
      case "network": return t("لا اتصال بالإنترنت.");
      default: return FAILED;
    }
  }
  function drawUsername(b) {
    var has = uname.username, locked = uname.change_at > Date.now(), f = el("form", "pf-form"), w = el("div", "pf-field"), l = el("label", "", has ? L("اسمك الحالي", "Your current username", "نام فعلی شما") : L("اختر اسماً لك وحدك", "Choose a name that is only yours", "نامی فقط برای خودتان انتخاب کنید"));
    var box = el("div", "pf-at"), i = el("input", "field"), st = el("p", "pf-check"), seq = 0, tm = 0; f.noValidate = true;
    l.htmlFor = i.id = "pfUser"; i.type = "text"; i.dir = "ltr"; i.maxLength = 21; i.value = has; i.autocomplete = "off"; i.spellcheck = false; i.setAttribute("autocapitalize", "none"); i.setAttribute("autocorrect", "off"); i.disabled = locked;
    st.id = "pfUserState"; st.setAttribute("role", "status"); i.setAttribute("aria-describedby", st.id);
    var save = btn(L("حفظ", "Save", "ذخیره"), "btn btn-primary"); save.type = "submit"; save.disabled = true;
    function state(text, tone) { st.textContent = text; st.className = "pf-check" + (tone ? " is-" + tone : ""); i.setAttribute("aria-invalid", String(tone === "bad")); }
    function check() {
      var v = i.value.trim().replace(/^@+/, "").toLowerCase(), my = ++seq; clearTimeout(tm); save.disabled = true;
      if (!v || v === has) return state("");
      state(L("جارٍ الفحص…", "Checking…", "در حال بررسی…"));
      tm = setTimeout(function () {
        get("api/profile/username?check=" + encodeURIComponent(v)).then(function (d) {
          if (my !== seq) return;
          if (d.__status !== 200) return state(unameError(d), "bad");
          if (d.free) { save.disabled = false; state(L("متاح", "Available", "آزاد است"), "ok"); } else state(unameError({ error: d.error || "taken" }), "bad");
        });
      }, 350);
    }
    i.addEventListener("input", check);
    add(w, l, add(box, el("span", "", "@"), i), st);
    if (!has && uname.suggestions && uname.suggestions.length) {
      var sg = el("div", "pf-ideas"); sg.appendChild(el("span", "", L("متاح الآن:", "Free now:", "اکنون آزاد:")));
      uname.suggestions.forEach(function (s) { var x = btn(s, "pf-idea", function () { i.value = s; check(); i.focus(); }); x.dir = "ltr"; sg.appendChild(x); }); w.appendChild(sg);
    }
    if (locked) state(unameError({ error: "wait", change_at: uname.change_at }));
    add(f, w, locked ? null : save); b.appendChild(f);
    f.addEventListener("submit", function (e) {
      e.preventDefault(); if (save.disabled) return; save.disabled = true;
      post("api/profile/username", { name: i.value }).then(function (d) {
        if (d.__status !== 200) { if (d.error === "wait") uname.change_at = d.change_at; return state(unameError(d), "bad"); }
        uname = { username: d.username, change_at: d.change_at, suggestions: [] }; draw(); say(L("صار اسمك @", "Your username is now @", "نام شما شد @") + d.username);
      });
    });
    var ul = el("ul", "pf-rules");
    [L("يجدك به زملاؤك في الرسائل الخاصة، ولا يراه إلا من سجّل الدخول.", "Classmates can find you by it in private messages. Only signed-in people see it.", "هم‌کلاسی‌ها در پیام خصوصی با آن شما را پیدا می‌کنند و فقط کاربران واردشده آن را می‌بینند."),
      L("يمكن تغييره مرة كل 7 أيام، ويبقى الاسم القديم محجوزاً لك 30 يوماً.", "You can change it once every 7 days. The old one stays yours for 30 days.", "هر ۷ روز یک بار قابل تغییر است و نام قبلی ۳۰ روز برای شما می‌ماند."),
      user.method === "password" ? L("اسم الدخول وكلمة المرور لا يتغيران.", "Your sign-in name and password do not change.", "نام ورود و گذرواژه تغییر نمی‌کند.") : ""
    ].filter(Boolean).forEach(function (x) { ul.appendChild(el("li", "", x)); });
    b.appendChild(ul);
  }

  /* ---------- الرسم والتنقل ---------- */
  var wide = window.matchMedia("(min-width: 760px)"), danger = null, fromList = false, listY = 0;
  function view() { var v = location.hash.slice(1); if (!VIEWS[v] || (v === "username" && !uname)) v = ""; return v; }
  function draw() {
    var v = view(), side = el("div", "pf-side"), pane = el("section", "pf-pane");
    $("grStatus").textContent = ""; root.dataset.v = v;
    document.body.classList.toggle("pf-open", !!v && !wide.matches);
    var nav = el("nav", "pf-nav"); nav.setAttribute("aria-label", L("أقسام الملف الشخصي", "Profile sections", "بخش‌های پروفایل")); nav.appendChild(list(v));
    add(side, v ? null : idCard(), nav);
    if (v) {
      var cur = side.querySelector('[data-v="' + v + '"]'); if (cur) cur.setAttribute("aria-current", "page");
      var hd = el("header", "pf-pane-h"), h = el("h2", "", VIEWS[v].title), back = btn("", "pf-back", function () { if (fromList && !wide.matches) history.back(); else location.hash = ""; });
      h.id = "pfPaneT"; h.tabIndex = -1; pane.setAttribute("aria-labelledby", h.id); back.innerHTML = CHEV; back.setAttribute("aria-label", L("رجوع إلى الملف الشخصي", "Back to profile", "بازگشت به پروفایل"));
      var body = el("div", "pf-pane-b"); add(pane, add(hd, back, h), body); VIEWS[v].draw(body);
    }
    root.replaceChildren(side, pane); root.hidden = false;
  }
  function go() {
    if (location.hash.length > 1 && !VIEWS[location.hash.slice(1)]) return; // رابط «تخطَّ إلى المحتوى» وما شابهه
    var v = view(), phone = !wide.matches, calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function step() { var was = root.dataset.v; draw(); if (phone || !v || !was) window.scrollTo(0, v ? 0 : listY); }
    function focus() { var h = v && $("pfPaneT"); if (h) h.focus({ preventScroll: true }); }
    if (!phone || calm || !document.startViewTransition) { step(); return focus(); }
    document.documentElement.dataset.pfGo = v ? "in" : "out";
    document.startViewTransition(step).finished.then(function () { delete document.documentElement.dataset.pfGo; focus(); }, function () { /* أُلغي الانتقال */ });
  }
  root.addEventListener("click", function (e) { var a = e.target.closest('.pf-side a[href^="#"]'); if (a) { fromList = true; if (!root.dataset.v) listY = window.scrollY; } });
  /* قسم الحذف يضيفه delete-account.js إلى نهاية main بعد التحميل؛ مكانه «الدخول والأمان» */
  function keepDanger() { var d = document.querySelector("#main > .pf-danger"); if (!d) return; danger = d; d.remove(); if (!root.hidden && view() === "security") draw(); }
  new MutationObserver(keepDanger).observe($("main"), { childList: true }); keepDanger();

  Promise.all(["auth/me", "grades/me", "profile/public", "profile/overview", "exams", "profile/username"].map(function (x) { return get("api/" + x); })).then(function (r) {
    var me = r[0];
    if (me.__status === 401) return gate("سجّل الدخول لملفك الشخصي", "الملف الشخصي مرتبط بحسابك في Google.", true);
    if (me.__status !== 200) return gate("تعذّر التحميل", me.error === "network" ? "لا اتصال بالإنترنت." : "حدث خطأ. حاول مرة أخرى.", false);
    user = me.user || {}; grades = r[1]; pub = r[2].__status === 200 ? r[2] : {}; ov = r[3].__status === 200 ? r[3] : null; uname = r[5].__status === 200 ? r[5] : null;
    var now = today();
    exam = ((r[4].__status === 200 && r[4].items) || []).filter(function (x) { return x.date >= now; })[0] || null; // الخادم يرتّبها بالتاريخ
    draw(); window.addEventListener("hashchange", go); wide.addEventListener("change", draw);
    if (!ov || !gradesOk()) say(L("تعذّر تحميل بعض المعلومات. حدّث الصفحة لتظهر.", "Some information could not be loaded. Refresh the page.", "بخشی از اطلاعات بارگذاری نشد. صفحه را تازه کنید."), true);
  });
  if (window.I18N) I18N.apply();
})();

/* js/tour.js — جولة في المنصة (بطلب محمد 2026-12-23): عرض قصير يشرح ما في Medixa وكيف يُستخدم.
   تُفتح وحدها مرة واحدة لكل جهاز عند دخول الرئيسية (ms.tour)، ثم من زر البانر، ومن «جولة في المنصة» في القائمة، ومن صفحة المساعدة (index.html#tour).
   كل خطوة مشهد مرسوم من شاشات الموقع نفسها يؤدي حركة واحدة، ثم جملة تقول ماذا تفعل، ثم مكان الميزة (الشريط السفلي على الهاتف، أو سطر على الشاشات الأوسع).
   المشاهد أمثلة ثابتة: لا تقرأ بيانات الطالب ولا تطلب شيئاً من الخادم. النصوص بثلاث لغات في هذا الملف وحده (L).
   ms:tour-end يُطلق عند إغلاق الجولة في الصفحة نفسها؛ js/my-course.js ينتظره ليسأل عن الكورس بعد الجولة لا فوقها. */
(function () {
  "use strict";
  if (!window.MS || !document.body.classList.contains("home-page") || !window.HTMLDialogElement) return;
  var MS = window.MS, el = MS.el, root = document.documentElement, KEY = "ms.tour", VERSION = 1, CSS = "css/tour.css?v=tour173", AT = "ms.tour.at";
  function L(ar, en, fa) { return MS.lang === "en" ? en : MS.lang === "fa" ? fa : ar; }
  function still() { return (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) || root.classList.contains("reduced-motion"); }
  function has(k) { try { return !!localStorage.getItem(k); } catch (e) { return false; } }

  /* ---------- أدوات رسم المشاهد ---------- */
  function box(cls) { var n = el("div", cls), i; for (i = 1; i < arguments.length; i++) if (arguments[i]) n.appendChild(typeof arguments[i] === "string" ? document.createTextNode(arguments[i]) : arguments[i]); return n; }
  function en(tag, cls, text) { var n = el(tag, cls, text); n.lang = "en"; n.dir = "ltr"; return n; }
  function svg(cls, view, body) { var s = el("span", cls); s.innerHTML = '<svg viewBox="' + view + '" aria-hidden="true">' + body + "</svg>"; return s; }   // نصوص ثابتة من هذا الملف فقط
  function tap(cls) { return el("i", "tr-tap " + cls); }
  function book(cls, id, hue, ar, enName, fa) {
    var b = box("tr-book hue" + hue + " " + cls, el("b", "", L(ar, enName, fa))), im = el("img"); im.src = "assets/courses/" + id + ".webp"; im.alt = ""; im.decoding = "async"; b.appendChild(im); return b;
  }
  function page(cls, name, icon) { return box("tr-file " + cls, box("tr-sheet", el("i"), el("i"), el("i"), MS.icon(icon, 24)), en("b", "", name)); }

  /* ---------- المشاهد: كل مشهد لوحة 340×340 تُكبَّر كما هي، وbeats أوقات ظهور كل حركة (ميلي ثانية) ---------- */
  var KIDNEY = ["physiology-kidney", 1, "فسيولوجيا الكلية", "Kidney physiology", "فیزیولوژی کلیه"];
  function sceneHello(s) {
    s.appendChild(book.apply(null, ["b-mid"].concat(KIDNEY)));
    [["quill", 3], ["spark", 0], ["calendar", 2], ["chat", 5], ["check", 4], ["cap", 1]].forEach(function (x, i) { s.appendChild(box("tr-chip hue" + x[1] + " c" + (i + 1), MS.icon(x[0], 30))); });
  }
  function sceneDafter(s) {
    s.appendChild(box("tr-shelf",
      book.apply(null, ["is-pick"].concat(KIDNEY)),
      book("", "medical-immunology", 3, "المناعة الطبية", "Medical immunology", "ایمنی‌شناسی پزشکی"),
      book("", "physiology-respiratory", 2, "فسيولوجيا الجهاز التنفسي", "Respiratory physiology", "فیزیولوژی تنفس"),
      book("", "nutrition-principles", 4, "المبادئ العامة للتغذية", "Principles of nutrition", "اصول تغذیه")));
    s.appendChild(tap("t1"));
    s.appendChild(box("tr-lecs",
      el("h4", "", L(KIDNEY[2], KIDNEY[3], KIDNEY[4])),
      box("tr-lec", box("tr-lec-top", el("span", "tr-no", "1"), en("b", "", "Kidney functions"), box("tr-read", MS.icon("check", 18))),
        box("tr-files", page("is-wide f1", "Slides", "grid"), page("f2", "Script", "file"), page("f3", "Guyton", "book")))));
    s.appendChild(tap("t2"));
  }
  function sceneReader(s) {
    var line = en("p", "", "The "); line.appendChild(en("mark", "", "glomerulus")); line.appendChild(document.createTextNode(" filters blood plasma into "));
    line.appendChild(en("span", "tr-sel", "Bowman’s capsule")); line.appendChild(document.createTextNode("."));
    s.appendChild(box("tr-paper", en("h4", "", "Glomerular filtration"), line,
      svg("tr-fig", "0 0 260 110", '<path class="cap" d="M98 22c-34 0-56 14-56 34s22 34 56 34c14 0 24-4 32-11h58V34h-58c-8-8-18-12-32-12z"/><path class="tuft" d="M4 40h44c14 0 14-10 26-10s14 12 26 10 10 14 0 16-14-6-24-2-2 16 10 14 18 8 6 12-26-6-34-14H4"/>') ,
      svg("tr-ink", "0 0 260 110", '<path class="ring" pathLength="1" d="M88 12C50 8 24 28 26 58s36 44 70 40 48-28 42-54S120 14 80 14"/><path class="arrow" pathLength="1" d="M232 20c-24-10-56-6-84 16m2-16l-4 18 18 0"/>'),
      en("span", "tr-hand", "GFR")));
    s.appendChild(box("tr-pop", box("tr-pop-row", el("b", "", L("ترجمة", "Translate", "ترجمه")), el("b", "", L("اشرح", "Explain", "توضیح"))), box("tr-pop-out", "محفظة بومان")));
    var bar = box("tr-bar",
      svg("t-pen", "0 0 24 24", '<path d="M4 20l1-4.5L16 4.5a2 2 0 0 1 3 0l.5.5a2 2 0 0 1 0 3L8.500 19z"/><path d="M14 6.500l3.500 3.500"/>'),
      svg("t-hl", "0 0 24 24", '<path d="M9 14l-3 3 1.500 3H4M9 14l2.500 2.500 2.500.5 6-8-4-4-7.500 6z"/>'),
      svg("t-er", "0 0 24 24", '<path d="M8.500 19.500l-4-4a2 2 0 0 1 0-2.800l8-8a2 2 0 0 1 2.800 0l4 4a2 2 0 0 1 0 2.800l-8 8zM9 9l6.500 6.500M8 19.500h11"/>'),
      el("i", "tr-dot"));
    s.appendChild(bar);
  }
  function sceneAsk(s) {
    s.appendChild(box("tr-q", L("ما وظيفة الكبيبة؟", "What does the glomerulus do?", "کار گلومرول چیست؟")));
    s.appendChild(box("tr-a", el("p", "", L("ترشّح بلازما الدم إلى محفظة بومان، وهي أول خطوة في تكوين البول.", "It filters blood plasma into Bowman’s capsule. This is how urine starts.", "پلاسمای خون را به کپسول بومن تصفیه می‌کند؛ این نخستین گام ساخت ادرار است.")),
      box("tr-src", MS.icon("file", 18), el("span", "", L("المحاضرة 1، صفحة 5", "Lecture 1, page 5", "جلسهٔ ۱، صفحهٔ ۵")))));
    s.appendChild(box("tr-more", MS.icon("check", 18), el("span", "", L("اختبرني عليها", "Quiz me on it", "از من سؤال بپرس"))));
    s.appendChild(tap("t3"));
    s.appendChild(box("tr-quiz", el("b", "", L("أين يبدأ ترشيح الدم؟", "Where does filtration start?", "تصفیهٔ خون از کجا شروع می‌شود؟")),
      box("tr-opt", L("الحالب", "Ureter", "حالب")), box("tr-opt is-right", el("span", "", L("الكبيبة", "Glomerulus", "گلومرول")), MS.icon("check", 20))));
    s.appendChild(tap("t4"));
  }
  /* نماذج المختبر الحقيقية: إطارات assets/lab نفسها التي تدور في بطاقة المختبر (48 إطاراً، 8 في الصف، 184×144) */
  function sceneLab(s) {
    var cv = el("canvas", "tr-model"), cx = cv.getContext("2d"), NAMES = ["skull", "heart", "brain"], sheets = {}, name = en("span", "tr-typed", ""), i = 0, t0 = 0, raf = 0;
    cv.width = 368; cv.height = 288; s.appendChild(cv);
    s.appendChild(svg("tr-turn", "0 0 200 40", '<path d="M10 8c50 32 130 32 180 0M10 8l4 14M10 8l14 2M190 8l-4 14M190 8l-14 2"/>'));
    s.appendChild(box("tr-type", name, MS.icon("check", 22)));
    var typed = s.lastChild;
    function load(n) { if (!sheets[n]) { sheets[n] = new Image(); sheets[n].src = "assets/lab/" + n + ".webp?v=lab129"; } return sheets[n]; }
    function frame(now) {
      raf = 0; if (!s.isConnected) return;
      if (!t0) t0 = now;
      var t = (now - t0) / 1000, im = load(NAMES[i]), word = NAMES[i].charAt(0).toUpperCase() + NAMES[i].slice(1), f = still() ? 4 : Math.floor(t / 5 * 48) % 48;
      if (t > 5 && !still()) { i = (i + 1) % 3; t0 = now; load(NAMES[(i + 1) % 3]); }
      if (im.complete && im.naturalWidth) { cx.clearRect(0, 0, 368, 288); cx.globalAlpha = still() ? 1 : Math.min(1, t / .3, (5.05 - t) / .3); cx.drawImage(im, f % 8 * 184, Math.floor(f / 8) * 144, 184, 144, 0, 0, 368, 288); cx.globalAlpha = 1; }
      else if (!im.complete) t0 = now;
      var n = still() ? word.length : Math.max(0, Math.min(word.length, Math.floor((t - 1.2) / .22)));
      if (name.textContent !== word.slice(0, n)) name.textContent = word.slice(0, n);
      typed.classList.toggle("is-done", n === word.length);
      if (!still() || !im.complete) raf = requestAnimationFrame(frame);
    }
    load("heart"); raf = requestAnimationFrame(frame);
    return function () { if (raf) cancelAnimationFrame(raf); };
  }
  function sceneTools(s) {
    var d = new Date(Date.now() + 5 * 864e5), wd = ""; try { wd = d.toLocaleDateString(L("ar-IQ-u-nu-latn", "en-GB", "fa-IR-u-nu-latn"), { weekday: "long" }); } catch (e) { /* بلا اسم اليوم */ }
    var days = L(["س", "ح", "ن", "ث", "ر", "خ", "ج"], ["S", "S", "M", "T", "W", "T", "F"], ["ش", "ی", "د", "س", "چ", "پ", "ج"]), week = box("tr-week");
    days.forEach(function (x, i) { week.appendChild(el("i", i === 2 || i === 4 ? "on" : "", x)); });
    s.appendChild(box("tr-exam", box("tr-leaf", el("small", "", wd), el("b", "", String(d.getDate()))), el("strong", "", L(KIDNEY[2], KIDNEY[3], KIDNEY[4])), el("span", "", L("الامتحان بعد 5 أيام", "Exam in 5 days", "امتحان تا ۵ روز دیگر"))));
    s.appendChild(box("tr-plan", week, el("strong", "", L("خطة أسبوعك", "Your week", "برنامهٔ هفته")), el("span", "", L("جلستا مراجعة", "2 review sessions", "۲ جلسهٔ مرور"))));
    [["list", L("بنك الأسئلة", "Question bank", "بانک سؤالات"), 2], ["cap", L("درجاتي", "My grades", "نمره‌های من"), 3], ["chart", L("نتائج التدريب", "Practice results", "نتایج تمرین"), 1], ["star", L("المفضلة", "Favorites", "علاقه‌مندی‌ها"), 5]].forEach(function (x, i) {
      s.appendChild(box("tr-tool k" + (i + 1) + " hue" + x[2], MS.icon(x[0], 26), el("b", "", x[1])));
    });
  }
  function sceneChat(s) {
    s.appendChild(box("tr-room", box("tr-av", MS.icon("users", 24)), el("b", "", L("غرفة الكورس", "Course room", "گروه ترم"))));
    s.appendChild(box("tr-msg m1", L("متى تنزل محاضرة الكلية؟", "When is the kidney lecture coming?", "جلسهٔ کلیه کی می‌آید؟")));
    s.appendChild(box("tr-msg is-me m2", el("span", "", L("نزلت الآن في دفتري", "It’s in My notebook now", "همین الان در دفتر من آمد")), svg("tr-seen", "0 0 26 14", '<path d="M2 8l4 4L15 2M12 11l1 1 10-10"/>')));
    s.appendChild(box("tr-msg m3", L("شكراً، سأراجعها الليلة", "Thanks, I’ll review it tonight", "ممنون، امشب می‌خوانمش")));
    var im = el("img"); im.src = "assets/icon-192.png"; im.alt = "";
    s.appendChild(box("tr-note", im, box("", el("b", "", L("محاضرة جديدة", "New lecture", "جلسهٔ جدید")), el("span", "", L(KIDNEY[2], KIDNEY[3], KIDNEY[4])))));
  }

  /* ---------- الخطوات ----------
     dock: ترتيب الزر في الشريط السفلي (0 الرئيسية، 1 دفتري، 2 ابحث واسأل، 3 الدردشة، 4 الأدوات). at: مكانها على الشاشات الأوسع. login: تحتاج حساباً */
  function steps() {
    var MENU = L("القائمة", "Menu", "منو"), HOME = L("الرئيسية", "Home", "خانه"), DAF = L("دفتري", "My notebook", "دفتر من");
    return [
      { hue: 0, scene: sceneHello, beats: [250, 450, 600, 750, 900, 1050], title: L("كل دراستك في مكان واحد", "All your studies in one place", "همهٔ درس‌هایت یک‌جا"), text: L("جولة قصيرة تعرف منها ماذا في المنصة وكيف تستخدمها.", "A short tour of what is here and how to use it.", "گشتی کوتاه تا ببینی اینجا چه هست و چطور از آن استفاده کنی."), next: L("ابدأ الجولة", "Start the tour", "شروع گشت") },
      { hue: 1, scene: sceneDafter, beats: [900, 1500, 2700, 3600], dock: 1, at: [MENU, DAF], title: L("محاضراتك جاهزة في دفتري", "Your lectures are ready", "جلسه‌هایت آماده‌اند"), text: L("اضغط على المادة، فتجد ملفات الجامعة مرتبة حسب المحاضرة. لا تحتاج أن ترفع شيئاً.", "Tap a subject to find the university’s files, sorted by lecture. You don’t need to upload anything.", "روی درس بزن تا فایل‌های دانشگاه را به ترتیب جلسه ببینی. لازم نیست چیزی بارگذاری کنی.") },
      { hue: 2, scene: sceneReader, beats: [800, 2000, 3600, 4500], dock: 1, at: [MENU, DAF, L("أي ملف", "any file", "هر فایل")], title: L("اكتب على المحاضرة نفسها", "Write on the lecture itself", "روی خود جزوه بنویس"), text: L("افتح أي ملف، واستخدم القلم والتظليل. حدّد كلمة لتترجمها أو تطلب شرحها.", "Open any file and use the pen and highlighter. Select a word to translate it or have it explained.", "هر فایلی را باز کن و با قلم و هایلایتر کار کن. کلمه‌ای را انتخاب کن تا ترجمه یا توضیحش را ببینی."), login: L("الترجمة والشرح لمن سجّل الدخول.", "Translation and explanations need an account.", "برای ترجمه و توضیح باید وارد شوی.") },
      { hue: 3, scene: sceneAsk, beats: [500, 1300, 2600, 3400, 4300, 4900], dock: 2, at: [HOME, L("المساعد الذكي", "AI assistant", "دستیار هوشمند")], title: L("اسأل، والجواب من محاضراتك", "Ask, and get answers from your lectures", "بپرس و از جزوه‌هایت جواب بگیر"), text: L("يذكر لك المحاضرة والصفحة، ويصنع لك أسئلة تختبر بها نفسك.", "It names the lecture and page, and writes questions so you can test yourself.", "جلسه و صفحه را می‌گوید و برایت سؤال می‌سازد تا خودت را بیازمایی."), login: L("المساعد لمن سجّل الدخول.", "The assistant needs an account.", "برای دستیار باید وارد شوی.") },
      { hue: "lab", scene: sceneLab, beats: [], dock: 0, at: [HOME, L("مختبر التشريح", "Anatomy lab", "آزمایشگاه آناتومی")], title: L("شاهد التشريح بثلاثة أبعاد", "See anatomy in 3D", "آناتومی را سه‌بعدی ببین"), text: L("في الرئيسية تجد مختبر التشريح. أدِر النموذج بإصبعك، ثم اكتب اسم الجزء لتختبر نفسك.", "Open the anatomy lab from Home. Turn the model with your finger, then type a part’s name to test yourself.", "آزمایشگاه آناتومی در خانه است. مدل را با انگشت بچرخان، بعد نام هر بخش را بنویس و خودت را بیازما.") },
      { hue: 4, scene: sceneTools, beats: [300, 1300, 2300, 2500, 2700, 2900], dock: 4, at: [MENU, L("أدوات الدراسة", "Study tools", "ابزارهای مطالعه")], title: L("اعرف ما عليك قبل موعده", "Know what’s coming", "پیش از موعد باخبر باش"), text: L("امتحاناتك وخطة أسبوعك وبنك الأسئلة ودرجاتك، كلها في أدوات الدراسة.", "Your exams, weekly plan, question bank and grades are all in Study tools.", "امتحان‌ها، برنامهٔ هفته، بانک سؤالات و نمره‌هایت همه در ابزارهای مطالعه است."), login: L("الامتحانات والدرجات لمن سجّل الدخول.", "Exams and grades need an account.", "برای امتحان‌ها و نمره‌ها باید وارد شوی.") },
      { hue: 5, scene: sceneChat, beats: [500, 1600, 2700, 3900], dock: 3, at: [MENU, L("الدردشة", "Chat", "گفت‌وگو")], title: L("ابقَ على تواصل مع دفعتك", "Stay in touch with your class", "با هم‌دوره‌ای‌هایت در تماس باش"), text: L("غرفة لكورسك ورسائل خاصة، وإشعار عند نزول محاضرة جديدة.", "A room for your course, private messages, and an alert when a new lecture arrives.", "گروه ترم، پیام خصوصی، و اعلان وقتی جلسهٔ جدیدی می‌آید."), login: L("الدردشة لمن سجّل الدخول.", "Chat needs an account.", "برای گفت‌وگو باید وارد شوی.") },
      { hue: "map", map: true, title: L("من أين تبدأ؟", "Where will you start?", "از کجا شروع می‌کنی؟"), text: L("اضغط على ما تريد لتفتحه. وتعود إلى هذه الجولة من القائمة متى شئت.", "Tap anything to open it. You can replay this tour from the menu at any time.", "روی هر کدام بزن تا باز شود. این گشت همیشه در منو هست.") }
    ];
  }
  function places() {
    return [
      ["quill", 1, L("دفتري", "My notebook", "دفتر من"), "dafter.html"],
      ["spark", 3, L("المساعد الذكي", "AI assistant", "دستیار هوشمند"), "assistant.html"],
      ["heart", 5, L("مختبر التشريح", "Anatomy lab", "آزمایشگاه آناتومی"), "anatomy/"],
      ["calendar", 2, L("الامتحانات", "Exams", "امتحان‌ها"), "exams.html"],
      ["grid", 0, L("الجدول الجامعي", "Timetable", "برنامهٔ کلاس‌ها"), "timetable.html"],
      ["check", 4, L("مخطط الدراسة", "Study planner", "برنامهٔ مطالعه"), "workspace.html?view=planner"],
      ["list", 1, L("بنك الأسئلة", "Question bank", "بانک سؤالات"), "workspace.html?view=questions"],
      ["cap", 3, L("درجاتي", "My grades", "نمره‌های من"), "grades.html"],
      ["star", 2, L("المفضلة", "Favorites", "علاقه‌مندی‌ها"), "workspace.html?view=favorites"],
      ["chat", 5, L("الدردشة", "Chat", "گفت‌وگو"), "chat.html"],
      ["mail", 0, L("الرسائل الخاصة", "Private messages", "پیام خصوصی"), "dm.html"],
      ["users", 4, L("الأساتذة", "Professors", "استادان"), "workspace.html?view=professors"]
    ];
  }

  /* ---------- النافذة ---------- */
  var dlg = null, S, at = 0, ui = {}, timers = [], undo = null, ro = null;
  function btn(cls, label, fn) { var b = el("button", cls, label); b.type = "button"; b.addEventListener("click", fn); return b; }
  function seen() { MS.save(KEY, VERSION); try { sessionStorage.removeItem(AT); } catch (e) { /* محجوب */ } }
  function build() {
    S = steps();
    dlg = el("dialog", "tour"); dlg.id = "tour"; dlg.setAttribute("aria-labelledby", "trTitle"); dlg.setAttribute("data-i18n-skip", "");
    ui.stage = box("tr-stage"); ui.stage.setAttribute("aria-hidden", "true");
    ui.bar = box("tr-steps"); ui.bar.setAttribute("aria-hidden", "true"); S.forEach(function () { ui.bar.appendChild(el("i")); });
    ui.skip = btn("tr-skip", "", function () { end(); });
    ui.count = el("span", "visually-hidden"); ui.title = el("h2", "tr-title"); ui.title.id = "trTitle"; ui.title.tabIndex = -1;
    ui.text = el("p", "tr-text"); ui.login = el("p", "tr-login"); ui.where = el("p", "tr-where"); ui.map = el("nav", "tr-map"); ui.map.setAttribute("aria-label", L("أقسام المنصة", "Everything on the site", "همهٔ بخش‌ها"));
    places().forEach(function (p) { var a = el("a", "hue" + p[1]); a.href = p[3]; a.appendChild(MS.icon(p[0], 26)); a.appendChild(el("span", "", p[2])); ui.map.appendChild(a); });
    ui.prev = btn("tr-prev", "", function () { go(at - 1); }); ui.prev.setAttribute("aria-label", L("السابق", "Back", "قبلی")); ui.prev.appendChild(MS.icon("arrow", 22));
    ui.next = btn("btn btn-primary tr-next", "", function () { if (at < S.length - 1) go(at + 1); else finish(); });
    ui.copy = box("tr-copy", ui.count, ui.title, ui.text, ui.map, ui.login, ui.where);
    dlg.appendChild(box("tr-top", ui.bar, ui.skip)); dlg.appendChild(ui.stage);
    dlg.appendChild(box("tr-panel", ui.copy, box("tr-nav", ui.prev, ui.next)));
    // الشريط السفلي نفسه في مكانه، والزر الذي تفتح منه الميزة مضاء فيه
    var dock = document.querySelector(".mobile-dock");
    if (dock) {
      ui.dock = dock.cloneNode(true); ui.dock.classList.add("tr-dock"); ui.dock.setAttribute("aria-label", L("مكان الميزة في الشريط السفلي", "Where it is in the bottom bar", "جای این بخش در نوار پایین"));
      [].forEach.call(ui.dock.querySelectorAll(".dock-mark, .nav-count"), function (n) { n.remove(); });
      ui.keys = [].slice.call(ui.dock.querySelectorAll("a")); ui.keys.forEach(function (a) { a.removeAttribute("aria-current"); a.removeAttribute("aria-haspopup"); });
      dlg.appendChild(ui.dock);
    }
    dlg.addEventListener("click", function (e) { var a = e.target.closest("a[href]"); if (!a) return; seen(); if (/^index\.html$/.test(a.getAttribute("href"))) { e.preventDefault(); end(); } });
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); end(); });
    dlg.addEventListener("keydown", function (e) { var f = MS.lang === "en" ? 1 : -1; if (e.key === "ArrowRight") go(at + f); else if (e.key === "ArrowLeft") go(at - f); });
    var x0 = null, y0 = 0;
    dlg.addEventListener("touchstart", function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
    dlg.addEventListener("touchend", function (e) {
      if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      go(at + ((dx > 0) === (MS.lang !== "en") ? 1 : -1)); // العربية والفارسية: التالي يأتي من اليسار
    }, { passive: true });
    document.body.appendChild(dlg);
    if (window.ResizeObserver) { ro = new ResizeObserver(fit); ro.observe(ui.stage); } else window.addEventListener("resize", fit);
  }
  function fit() {
    var w = ui.stage.clientWidth, h = ui.stage.clientHeight - parseFloat(getComputedStyle(ui.stage).paddingTop); if (w && h > 0) ui.stage.style.setProperty("--k", Math.min(1.6, (w - 24) / 340, (h - 12) / 344).toFixed(3));
  }
  function stop() { timers.forEach(clearTimeout); timers = []; if (undo) { undo(); undo = null; } }
  /* يؤدي المشهد حركاته مرتين ثم يستقر على آخرها. مع تقليل الحركة يظهر آخر المشهد مباشرة */
  function act(sc, beats, round) {
    if (still()) { sc.classList.add("is-still"); beats.forEach(function (_, i) { sc.classList.add("b" + (i + 1)); }); return; }
    beats.forEach(function (ms, i) { timers.push(setTimeout(function () { sc.classList.add("b" + (i + 1)); }, ms)); });
    if (round || beats.length < 1 || S[at].scene === sceneHello) return;
    timers.push(setTimeout(function () {
      sc.classList.add("is-out");
      timers.push(setTimeout(function () { sc.classList.add("is-still"); beats.forEach(function (_, i) { sc.classList.remove("b" + (i + 1)); }); void sc.offsetWidth; sc.classList.remove("is-still", "is-out"); act(sc, beats, 1); }, 320));
    }, beats[beats.length - 1] + 3200));
  }
  function go(n, first) {
    if (n < 0 || n >= S.length || (n === at && !first)) return;
    var s = S[n], old = ui.stage.lastElementChild, sc = null, last = n === S.length - 1; stop();
    dlg.setAttribute("data-dir", n >= at ? "next" : "prev"); at = n;
    try { sessionStorage.setItem(AT, String(n)); } catch (e) { /* محجوب */ }
    dlg.setAttribute("data-hue", s.hue); dlg.classList.toggle("is-map", !!s.map);
    if (old) { old.className += " is-gone"; setTimeout(function () { old.remove(); }, still() ? 0 : 260); }
    if (s.scene) { sc = box("tr-scene"); undo = s.scene(sc) || null; ui.stage.appendChild(sc); fit(); act(sc, s.beats, 0); }
    [].forEach.call(ui.bar.children, function (i, k) { i.className = k < n ? "on" : k === n ? "on now" : ""; });
    ui.count.textContent = L("الخطوة " + (n + 1) + " من " + S.length, "Step " + (n + 1) + " of " + S.length, "گام " + (n + 1) + " از " + S.length);
    ui.title.textContent = s.title; ui.text.textContent = s.text;
    var guest = !has("ms.authed"); ui.login.hidden = !(s.login && guest);
    if (s.login && guest) ui.login.textContent = s.login;
    ui.where.hidden = !s.at; ui.where.textContent = "";
    if (s.at) s.at.forEach(function (x, i) { if (i) ui.where.appendChild(MS.icon("chevron", 16)); ui.where.appendChild(el(i === s.at.length - 1 ? "b" : "span", "", x)); });
    if (ui.keys) { ui.dock.classList.toggle("is-lit", s.dock !== undefined); ui.keys.forEach(function (a, i) { a.classList.toggle("is-here", i === s.dock); a.tabIndex = i === s.dock ? 0 : -1; }); }
    ui.map.hidden = !s.map; ui.prev.hidden = n === 0;
    ui.skip.textContent = last ? L("إغلاق", "Close", "بستن") : L("تخطَّ", "Skip", "رد کردن");
    ui.next.textContent = s.next || (last ? (MS.load("ms.sem", null) ? L("ابدأ من دفتري", "Go to My notebook", "رفتن به دفتر من") : L("اختر كورسك", "Choose your course", "انتخاب ترم")) : L("التالي", "Next", "بعدی"));
    ui.copy.classList.remove("in"); void ui.copy.offsetWidth; ui.copy.classList.add("in"); ui.copy.scrollTop = 0;
    if (!first) ui.title.focus({ preventScroll: true });
  }
  function finish() { if (MS.load("ms.sem", null)) { seen(); location.href = "dafter.html"; } else end(); }
  function end() {
    if (!dlg) return; stop(); seen(); if (ro) ro.disconnect(); ro = null;
    dlg.close(); dlg.remove(); dlg = null; ui = {}; at = 0; root.classList.remove("tour-open");
    if (location.hash === "#tour") history.replaceState(null, "", location.pathname + location.search);
    done();
  }
  function done() { MS.tour.pending = false; document.dispatchEvent(new CustomEvent("ms:tour-end")); }
  /* الأنماط تُحمَّل عند أول فتح فقط؛ إن تعذّر تحميلها لا تُعرض الجولة بلا شكل */
  function style(ok, bad) {
    if (document.querySelector('link[rel="stylesheet"][href="' + CSS + '"]')) return ok();
    var l = el("link"); l.rel = "stylesheet"; l.href = CSS; l.onload = ok; l.onerror = function () { l.remove(); bad(); }; document.head.appendChild(l);
  }
  function open(resume) {
    if (dlg) return;
    style(function () {
      if (dlg || (resume && document.querySelector("dialog[open]"))) return dlg ? null : done(); // نافذة أخرى سبقتها: لا نغطيها
      build(); root.classList.add("tour-open"); dlg.showModal();
      var from = 0; if (resume) try { from = Math.min(S.length - 1, Math.max(0, parseInt(sessionStorage.getItem(AT), 10) || 0)); } catch (e) { /* من البداية */ }
      go(from, true); ui.title.focus({ preventScroll: true });
    }, done);
  }

  var entered = has("ms.authed") || has("ms.guest"), asked = location.hash === "#tour";
  MS.tour = { open: function () { open(false); }, pending: entered && (asked || (!location.hash && MS.load(KEY, 0) !== VERSION)) };
  if (MS.tour.pending) { var start = function () { setTimeout(function () { open(true); }, still() ? 0 : 350); }; if (document.readyState === "complete") start(); else window.addEventListener("load", start); }
  window.addEventListener("hashchange", function () { if (location.hash === "#tour") open(false); });
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest('a[href$="#tour"]'); if (a && !e.ctrlKey && !e.metaKey) { e.preventDefault(); open(false); } });
})();

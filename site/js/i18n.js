/* js/i18n.js — واجهة ثلاثية اللغة بلا مكتبات: عربي (RTL) وفارسی (RTL) وEnglish (LTR).
   النصوص العربية تبقى في الصفحات كما هي، وتُترجم عند العرض من القاموسين EN وFA أدناه.
   لإضافة ترجمة: أضف سطراً "النص العربي": "الترجمة" في القاموس المناسب.
   ترجمة الفارسية تحتاج مراجعة متحدث أصلي قبل النشر العام. */
(function () {
  "use strict";
  var KEY = "ms.lang";
  var LANGS = { ar: "rtl", fa: "rtl", en: "ltr" };
  var lang = "ar";
  try { var s = JSON.parse(localStorage.getItem(KEY)); if (LANGS[s]) lang = s; } catch (e) {}
  var I18N = (window.I18N = { lang: lang, dir: LANGS[lang], langs: LANGS });

  var EN = {
    "حذف الحساب": "Delete account",
    "يحذف حسابك وكل بياناتك نهائياً: المفضلة والتقدم وكتابتك على الملفات ورسائلك. لا يمكن التراجع.": "This permanently deletes your account and all your data: favorites, progress, your notes on files and your messages. This cannot be undone.",
    "حذف حسابي نهائياً": "Delete my account permanently",
    "كلمة المرور للتأكيد": "Password to confirm",
    "تأكيد الحذف النهائي": "Confirm permanent deletion",
    "حساب المشرف لا يُحذف من هنا.": "The admin account cannot be deleted from here.",
    "كلمة المرور غير صحيحة.": "Incorrect password.",
    "تعذّر حذف الحساب. حاول مرة أخرى.": "Could not delete the account. Try again.",
    "الدردشة": "Chat",
    "التواصل": "Community",
    "الغرف": "Rooms",
    "اكتب رسالتك": "Write your message",
    "إبلاغ": "Report",
    "حذف": "Delete",
    "كتم 10 دقائق": "Mute for 10 minutes",
    "تم حذف هذه الرسالة.": "This message was deleted.",
    "سجّل الدخول للمشاركة في الدردشة.": "Sign in to join the chat.",
    "تمهّل قليلاً قبل الرسالة التالية.": "Please wait a moment before the next message.",
    "أنت مكتوم مؤقتاً.": "You are temporarily muted.",
    "الدردشة غير مفعّلة بعد.": "Chat is not enabled yet.",
    "تم إرسال البلاغ.": "Report sent.",
    "تم الكتم.": "User muted.",
    "اكتب سبب البلاغ": "Write the reason for the report",
    "سجّل الدخول لتستخدم المساعد الذكي": "Sign in to use the AI assistant",
    "تعذرت قراءة الأقنعة؛ البيانات القديمة محفوظة دون تغيير": "Masks could not be read; existing data is unchanged", "تغيّرت الأقنعة في نافذة أخرى؛ أعد تحميل الصفحة قبل التعديل": "Masks changed in another tab; reload before editing",
    "إلغاء البحث": "Cancel search", "تم إلغاء البحث": "Search cancelled",
    "بيانات الدراسة غير صالحة؛ لم نغيّر بياناتك القديمة": "Invalid study data; your existing data has not been changed",
    "تعذرت قراءة بعض بيانات الدراسة؛ البيانات القديمة محفوظة دون تغيير": "Some study data could not be read; existing data is unchanged",
    "وصلت إلى الحد الأقصى لأسئلة الصور؛ صدّر نسخة احتياطية قبل تنظيمها": "Image question limit reached; export a backup before organizing questions",

    "إعادة محاولة حفظ الملاحظة": "Retry saving note",
    "تعذرت قراءة الملاحظات؛ لن نستبدل البيانات القديمة": "Unable to read notes; existing data will not be overwritten",
    "توجد ملاحظات غير محفوظة؛ انسخها أو أعد محاولة حفظها قبل الاستيراد": "There are unsaved notes; copy them or retry saving before importing",
    "صيغة أو ملف مختلف أو بيانات غير صالحة": "Different format or document, or invalid data",

    "عرض المزيد": "Show more", "عرض أقل": "Show less", "تشريح": "Anatomy", "فسيولوجيا": "Physiology", "كيمياء حيوية": "Biochemistry", "مناعة": "Immunology", "تغذية": "Nutrition", "علم الأجنة": "Embryology", "علم الأنسجة": "Histology", "مساحتك لدراسة الطب": "Your space for studying medicine", "معرفة أعمق.": "Deeper knowledge.", "دراسة أذكى.": "Smarter study.", "محاضرات المواد ومصادرها في مكان واحد": "Subject lectures and resources in one place",
    "زائر": "Guest", "تقدّمك محفوظ على هذا الجهاز": "Your progress is saved on this device",
    /* القائمة الجانبية */
    "دراستي": "My study", "الكورسات والمواد": "Semesters and subjects", "متابعة القراءة": "Continue reading", "تنظيم الدراسة": "Study organizer", "طي القائمة": "Collapse menu", "توسيع القائمة": "Expand menu", "إغلاق القائمة": "Close menu", "توسيع الكورسات": "Expand semesters", "طي الكورسات": "Collapse semesters", "المساعدة": "Help", "القائمة الجانبية": "Sidebar", "مخطط الدراسة": "Study planner", "التقويم والامتحانات": "Calendar and exams", "التدريب": "Practice", "نتائج التدريب": "Practice results", "حسابي": "My account", "درجاتي الجامعية": "My university grades", "الملف الشخصي": "Profile", "الإعدادات": "Settings", "تسجيل الخروج": "Sign out", "تسجيل الدخول": "Sign in",
    "ابحث بالاسم أو الأستاذ أو المحاضرة، أو صفِّ حسب النوع.": "Search by name, professor or lecture, or filter by type.",
    "أحدث المحاضرات": "Latest lectures", "آخر ما رُفع إلى الموقع، مرتّباً حسب تاريخ الإضافة.": "The most recent uploads, sorted by date added.",
    "لم تُضف مواد هذا الكورس بعد.": "No subjects have been added to this semester yet.",
    "الكورسات": "Semesters", "الحالي": "Current", "اختر الكورس لتفتح موادّه.": "Choose a semester to open its subjects.", "البحث في المواد": "Search subjects",
    "كل المواد في مكان واحد": "All subjects in one place", "آخر الملفات المرفوعة": "Latest uploaded files", "موادك المحفوظة": "Your saved subjects",
    "تقدّمك في القراءة": "Your reading progress", "المتبقية": "remaining",
    "أدوات الطالب": "Student tools", "دفتري": "My notebook", "مسح البحث": "Clear search", "روابط التذييل": "Footer links",
    "فتح المادة": "Open subject", "مسار التنقل": "Breadcrumb",
    "رحلتك في عالم الطب تبدأ من هنا": "Your journey into medicine starts here",
    "استكشف المواد الدراسية": "Explore the subjects", "ابحث عن محاضرة": "Find a lecture",
    "الوصول السريع": "Quick access", "المواد الدراسية": "Subjects", "تصفح مواد الكورس الثالث": "Browse the third-semester subjects",
    "المحاضرات": "Lectures", "آخر المحاضرات والملفات المضافة": "Latest lectures and files added",
    "بنك الأسئلة": "Question bank", "أسئلة اختيار من متعدد للتدرّب": "Multiple-choice questions for practice",
    "التقويم الأكاديمي": "Academic calendar", "مواعيد المحاضرات والامتحانات": "Lecture and exam dates",
    "الأساتذة": "Professors", "أساتذة مواد الكورس الثالث": "Professors of the third-semester subjects",
    "عرض": "View", "قريباً": "Coming soon",
    "ابدأ من هنا": "Start here", "أساسية": "Basic", "عامة": "General", "مفضلة": "Favorites", "ابدأ": "Start",
    "مواد العلوم الطبية الأساسية ومحاضراتها.": "Basic medical sciences subjects and their lectures.",
    "المواد العامة في الكورس.": "The general subjects in the course.",
    "المواد التي أضفتها إلى المفضلة.": "Subjects you added to favorites.",
    "مواد الطلاب الدوليين": "International Students Materials",
    "مواد الطلاب": "Student Materials",
    "كل ملفات المواد في مكان واحد. اختر المادة، ثم المحاضرة، وافتح الملف.": "All files in one place. Pick a subject, then a lecture, then open the file.",
    "ملفات الكورس الثالث في مكان واحد. موقع غير رسمي من إعداد طالب.": "Third-semester files in one place. An unofficial, student-made site.",
    "موقع غير رسمي من إعداد طالب، ولا يمثل الجامعة. سيبقى هذا التنويه حتى تؤكد الجامعة الموقع رسمياً.": "Unofficial site made by a student. It does not represent the university. This notice stays until the university confirms the site.",
    "جامعة بابل للعلوم الطبية": "Babol University of Medical Sciences",
    "المدخل الرئيسي لجامعة بابل للعلوم الطبية": "Main entrance of Babol University of Medical Sciences",
    "التنقل الرئيسي": "Main navigation",
    "الرئيسية": "Home", "المواد": "Subjects", "الأساتذة": "Professors", "كيف تبدأ": "How to start",
    "آخر الملفات": "Latest files", "الأسئلة الشائعة": "FAQ", "القائمة": "Menu",
    "بحث": "Search", "اللغة": "Language", "تخطَّ إلى المحتوى": "Skip to content",
    "للطلاب الدوليين": "For international students",
    "تصفح المواد": "Browse subjects", "كيف أستخدم الموقع": "How to use the site",
    "اختصارات": "Shortcuts",
    "العلوم الطبية الأساسية": "Basic medical sciences", "المواد العامة": "General subjects",
    "المفضلة": "Favorites", "قائمة المراجعة": "Review list",
    "تابع من حيث توقفت": "Continue where you left off", "عدّاد الامتحان": "Exam countdown",
    "تاريخ الامتحان": "Exam date", "ملخص المحتوى": "Content summary",
    "مادة": "subjects", "أستاذ": "professors", "درجة الكورس كاملاً": "total semester grade", "ملف PDF": "PDF files",
    "ابحث عن مادة أو أستاذ أو محاضرة": "Search subject, professor or lecture",
    "ابحث عن مادة أو أستاذ أو رمز": "Search subject, professor or code",
    "ترتيب المواد": "Sort subjects", "الترتيب": "Sort", "الاسم": "Name", "الرمز": "Code", "تصفية المواد": "Filter subjects",
    "المحاضرات التي علّمتها": "Lectures you marked", "راجعها لاحقاً": "Review later",
    "تُحفظ على هذا الجهاز فقط.": "Saved on this device only.",
    "اضغط على اسم أستاذ لترى المواد التي يدرّسها في هذا الكورس.": "Select a professor to see the subjects they teach this semester.",
    "ثلاث خطوات من فتح الموقع إلى قراءة المحاضرة.": "Three steps from opening the site to reading a lecture.",
    "اختر المادة": "Pick a subject",
    "ابحث بالاسم أو اسم الأستاذ، أو صفِّ القائمة حسب النوع. واضغط على النجمة لتثبيت موادك المفضلة.": "Search by name or professor, or filter by type. Tap the star to pin your favorite subjects.",
    "افتح المحاضرة": "Open the lecture",
    "داخل المادة تجد المحاضرات مرتبة بالرقم. اضغط على الملف ليفتح في نافذة داخل الصفحة.": "Inside a subject, lectures are listed by number. Tap a file to open it in a window on the page.",
    "علّمها كمقروءة": "Mark it as read", "علّم كمقروءة": "Mark as read",
    "بعد القراءة اضغط": "After reading, tap", "، فيزيد شريط تقدمك في المادة وتعرف أين وصلت.": ", and your progress bar for the subject grows so you know where you are.",
    "المفضلة والتقدم وتاريخ الامتحان محفوظة على هذا الجهاز وفي هذا المتصفح فقط، ولا تنتقل إلى جهاز آخر.": "Favorites, progress and exam date are saved on this device and browser only. They do not move to another device.",
    "آخر الملفات المضافة": "Recently added files",
    "أحدث ما رُفع إلى الموقع، ليصلك الجديد دون أن تفتح كل مادة.": "The newest uploads, so you see what is new without opening every subject.",
    "هل هذا موقع رسمي من الجامعة؟": "Is this an official university site?",
    "لا. هو موقع غير رسمي أعدّه طالب لتجميع المواد في مكان واحد، وسيبقى التنويه في أعلى الصفحة حتى تؤكد الجامعة الموقع رسمياً.": "No. It is an unofficial site made by a student to gather materials in one place. The notice stays at the top until the university confirms the site.",
    "من أين تأتي الملفات ومن يرفعها؟": "Where do the files come from, and who uploads them?",
    "تُجمع الملفات من قنوات تلغرام، ويرفعها مُعدّ الموقع ومساعدان من الجامعة.": "Files are collected from Telegram channels and uploaded by the site's maker and two university assistants.",
    "كيف أفتح الملف من الآيباد أو الهاتف؟": "How do I open a file on an iPad or phone?",
    "اضغط على اسم الملف داخل المحاضرة، فيفتح في نافذة داخل الصفحة. ومن أعلى النافذة يمكنك فتحه في تبويب مستقل أو تنزيله.": "Tap the file name inside the lecture and it opens in a window on the page. From the top of that window you can open it in its own tab or download it.",
    "هل أحتاج إلى حساب أو تسجيل دخول؟": "Do I need an account or to sign in?",
    "لا يوجد تسجيل دخول حالياً. قد يتغير هذا لاحقاً إذا تقرر تقييد الوصول.": "There is no sign-in for now. This may change later if access is restricted.",
    "أين تُحفظ مفضلتي وتقدمي؟": "Where are my favorites and progress saved?",
    "على هذا الجهاز وفي هذا المتصفح فقط. لو فتحت الموقع من جهاز آخر أو مسحت بيانات المتصفح فستبدأ من جديد.": "On this device and browser only. If you open the site on another device or clear browser data, you start over.",
    "جاهز للمذاكرة؟": "Ready to study?", "اختر أول مادة وافتح محاضرتها.": "Pick your first subject and open its lecture.",
    "روابط سريعة": "Quick links", "مواد الكورس الثالث": "Semester 3 subjects",
    "لم تفتح أي مادة بعد. اختر مادة من القائمة وابدأ.": "You have not opened a subject yet. Pick one from the list to begin.",
    "اذهب إلى المواد": "Go to subjects", "تابع المادة": "Continue subject",
    "يوم واحد": "1 day", "يومان": "2 days", "باقي": "Remaining",
    "حدد التاريخ لتعرف كم يوم بقي.": "Set a date to see how many days are left.",
    "مضى موعد الامتحان.": "The exam date has passed.", "الامتحان اليوم، بالتوفيق.": "The exam is today. Good luck.",
    "مسح": "Clear", "تم مسح تاريخ الامتحان": "Exam date cleared", "تم حفظ تاريخ الامتحان": "Exam date saved",
    "الدرجة": "Grade", "نظري": "theory", "عملي": "practical",
    "إزالة من المفضلة:": "Remove from favorites:", "إضافة إلى المفضلة:": "Add to favorites:",
    "أُضيفت المادة إلى المفضلة": "Subject added to favorites", "أُزيلت المادة من المفضلة": "Subject removed from favorites",
    "قريباً": "Soon", "مقروءة": "read", "المحاضرات المطابقة": "Matching lectures",
    "لم تضف مواد إلى المفضلة بعد": "No favorites yet", "اضغط على النجمة في أي مادة لتظهر هنا.": "Tap the star on any subject to show it here.",
    "لا توجد مادة بهذا الاسم": "No subject with that name", "جرّب اسم المادة بالإنجليزية، أو اسم الأستاذ، أو رمز المادة.": "Try the subject name, the professor's name, or the subject code.",
    "النتائج:": "Results:", "الكل": "All", "المواد التي يدرّسها": "Subjects taught by", "إلغاء": "Cancel",
    /* الاختبارات التفاعلية وأسئلة السنوات السابقة والروابط */
    "الاختبارات وأسئلة السنوات السابقة": "Tests and past-year questions", "اختبارات وأسئلة سابقة": "Tests and past questions",
    "اختبار": "Quiz", "أسئلة": "Exam", "رابط": "Link", "ابدأ الاختبار": "Start the quiz", "فتح الأسئلة": "Open the questions", "فتح الرابط": "Open the link",
    "لم تُرفع ملفات بعد": "No files uploaded yet", "ستظهر هنا أحدث الملفات فور رفعها.": "The newest files will appear here as soon as they are uploaded.",
    "، موقع غير رسمي من إعداد طالب.": ", unofficial site made by a student.",
    "المادة": "Subject", "كل المواد": "All subjects", "فتح في تبويب": "Open in a tab", "تنزيل": "Download", "إغلاق": "Close",
    "عارض الملف": "File viewer", "إن لم يظهر الملف هنا، افتحه في تبويب مستقل.": "If the file does not show here, open it in its own tab.",
    "لم نجد هذه المادة": "Subject not found", "الرابط غير صحيح أو أن المادة غير موجودة": "The link is wrong or the subject does not exist",
    "الرابط غير صحيح أو أن الكورس غير موجود": "The link is wrong or the semester does not exist", "ارجع إلى الرئيسية واختر الكورس.": "Go back home and pick a semester.",
    "ارجع إلى كل المواد واختر المادة من القائمة.": "Go back to all subjects and pick one from the list.",
    "في المفضلة": "In favorites", "أضف إلى المفضلة": "Add to favorites", "شارك رابط المادة": "Share subject link",
    "تم نسخ رابط المادة": "Subject link copied", "انسخ الرابط من شريط العنوان": "Copy the link from the address bar",
    "رمز المادة": "Subject code", "درجة النظري": "Theory grade", "درجة العملي": "Practical grade", "الأستاذ": "Professor",
    "أنهيت كل محاضرات المادة": "You finished every lecture", "تقدمك محفوظ على هذا الجهاز": "Your progress is saved on this device",
    "المحاضرات": "Lectures", "لم تُرفع ملفات هذه المادة بعد": "No files for this subject yet", "ستظهر المحاضرات هنا فور رفعها.": "Lectures will appear here as soon as they are uploaded.",
    "النطق:": "Pronunciation:", "تمت القراءة": "Read", "تم تعليم المحاضرة كمقروءة": "Lecture marked as read", "أُزيل تعليم القراءة": "Read mark removed",
    "في قائمة المراجعة": "In review list", "أُضيفت المحاضرة إلى قائمة المراجعة": "Lecture added to review list", "أُزيلت من قائمة المراجعة": "Removed from review list",
    "فتح الملف": "Open file", "التنقل بين المواد": "Subject navigation", "المادة السابقة": "Previous subject", "المادة التالية": "Next subject",
    "التبديل إلى الوضع النهاري": "Switch to light mode", "التبديل إلى الوضع الليلي": "Switch to dark mode",
    "نظرة عامة على الجهاز المناعي": "Overview of the immune system",
    "المحاضرات التي علّمتها \"راجعها لاحقاً\". تُحفظ على هذا الجهاز فقط.": "Lectures you marked \"Review later\". Saved on this device only.",
    "بعد القراءة اضغط \"علّم كمقروءة\"، فيزيد شريط تقدمك في المادة وتعرف أين وصلت.": "After reading, tap \"Mark as read\" and the subject's progress bar grows, so you know where you are.",
    "جارٍ تحميل الملف…": "Loading file…",
    "صفحات الملف": "File pages", "تعذّر عرض الملف هنا. افتحه في تبويب مستقل.": "Could not show the file here. Open it in its own tab.",
    "الملف غير متاح حالياً": "This file is not available right now",
    "تعذّر تحميل بيانات المواد. حدّث الصفحة، وإن استمر الخطأ فأبلغ مُعدّ الموقع.": "Could not load the subject data. Refresh the page; if it keeps happening, tell the site's maker.",
    "وضع الدراسة": "Study mode",
    "ذاكرها خطوة بخطوة": "Study it step by step",
    "الموضوع": "Topic",
    "السؤال": "Question",
    "المواضيع": "Topics",
    "الكلمات الصعبة ونطقها": "Hard words and how to say them",
    "حيلة الحفظ": "Memory trick",
    "ابدأ الاختبار القصير": "Start the short quiz",
    "السابق": "Previous",
    "السؤال التالي": "Next question",
    "الموضوع التالي": "Next topic",
    "عرض النتيجة": "See the result",
    "إجابة صحيحة": "Correct answer",
    "إجابة خاطئة": "Wrong answer",
    "نتيجتك": "Your result",
    "الحد الأدنى للنجاح": "Minimum to pass",
    "أحسنت! أتممت المحاضرة بنتيجة جيدة.": "Well done! You completed the lecture with a good score.",
    "لم تجب عن كل الأسئلة بعد. أكمل المواضيع المتبقية.": "You have not answered every question yet. Finish the remaining topics.",
    "لم تبلغ نسبة النجاح بعد. راجع المواضيع ثم أعد الأسئلة التي أخطأت فيها.": "You have not reached the pass mark yet. Review the topics, then redo the questions you missed.",
    "الأسئلة التي أخطأت فيها": "Questions you missed",
    "راجع الموضوع": "Review the topic",
    "أعد الأسئلة التي أخطأت فيها": "Redo the questions you missed",
    "ابدأ من جديد": "Start over",
    "بدأت من جديد": "Started over",
    "ارجع إلى المادة": "Back to the subject",
    "ملف المحاضرة": "Lecture files",
    "إعادة الأخطاء": "Redoing missed questions",
    "جارٍ تحميل محتوى الدراسة…": "Loading the study content…",
    "اسأل عن هذه المحاضرة": "Ask about this lecture",
    "الكورس": "Semester", "هذه الصفحة للمشرف وممثل الكورس فقط": "This page is for admins and course representatives only", "حسابك لا يملك صلاحية إدارة الجدول.": "Your account cannot manage the timetable.", "الكورس الأول": "Semester 1", "الكورس الثاني": "Semester 2", "الكورس الثالث": "Semester 3",
    "المحاضرة (اختياري): يجيب من ملفها مع رقم الصفحة": "Lecture (optional): answers from its file with the page number",
    "بلا محاضرة: سؤال عام أو عن المنصة": "No lecture: a general or platform question",
    "اختبرني من المحاضرة": "Quiz me on the lecture",
    "بطاقات مراجعة": "Review cards",
    "ماذا أراجع اليوم؟": "What should I review today?",
    "اصنع 5 أسئلة اختيار من متعدد من هذه المحاضرة.": "Make 5 multiple-choice questions from this lecture.",
    "اصنع 8 بطاقات مراجعة من هذه المحاضرة.": "Make 8 review cards from this lecture.",
    "أظهر الجواب": "Show the answer",
    "صفحة الجواب في الملف:": "Answer page in the file:",
    "احفظها في أدوات الدراسة لهذا الملف": "Save them to this file's study tools",
    "افتح الملف في القارئ": "Open the file in the reader",
    "حُفظت ✓ تجدها في أدوات الدراسة داخل القارئ": "Saved ✓ find them in the reader's study tools",
    "تعذّر الحفظ على هذا الجهاز": "Could not save on this device",
    "أقرأ ملف المحاضرة…": "Reading the lecture file…",
    "تعذّرت قراءة الملف؛ سأجيب بلا نصه.": "Could not read the file; answering without its text.",
    "هذا الملف صور بلا نص قابل للقراءة؛ سأجيب بلا نصه.": "This file is images without readable text; answering without it.",
    "المتبقي اليوم:": "Left today:",
    "✦ اسأل المساعد عن الملف": "✦ Ask the assistant about this file",
    "اسأل المساعد عن هذا الملف": "Ask the assistant about this file",
    "يقرأ الملف ويجيب مع رقم الصفحة، وقد يخطئ. راجع الملف للتأكد.": "It reads the file and answers with the page number. It can be wrong; check the file.",
    "مثال: ما وظائف هذا الهرمون؟": "Example: what are this hormone's functions?",
    "يعرف موادك وجدولك وامتحاناتك وتقدّمك. اختر محاضرة ليجيب من ملفها مع رقم الصفحة. قد يخطئ، راجع الملف للتأكد.": "It knows your courses, timetable, exams and progress. Pick a lecture to get answers from its file with page numbers. It can be wrong; check the file.",
    "مثال: متى امتحاني القادم؟ أو اشرح لي الهرمونات الستيرويدية": "Example: when is my next exam? or explain steroid hormones",
    "المساعد الذكي": "AI assistant",
    "الرسائل الخاصة": "Private messages",
    "الإبلاغ عن مشكلة": "Report a problem",
    "خلل تقني في الموقع": "A technical bug on the site",
    "ملف أو محاضرة (ناقصة أو خاطئة)": "A file or lecture (missing or wrong)",
    "مشكلة في الحساب أو الدخول": "Account or sign-in problem",
    "اقتراح لتحسين المنصة": "A suggestion to improve the platform",
    "شيء آخر": "Something else",
    "خلل تقني": "Technical bug",
    "ملف أو محاضرة": "File or lecture",
    "الحساب": "Account",
    "اقتراح": "Suggestion",
    "أخرى": "Other",
    "اكتب وصفاً أوضح للمشكلة (5 أحرف على الأقل).": "Please describe the problem more clearly (at least 5 characters).",
    "النص طويل جداً (الحد 2000 حرف).": "The text is too long (limit 2000 characters).",
    "أرسلت بلاغات كثيرة. حاول بعد دقائق.": "You have sent too many reports. Try again in a few minutes.",
    "الخدمة غير جاهزة بعد. حاول لاحقاً.": "The service isn't ready yet. Please try later.",
    "أخبرنا بما حدث وسيصل بلاغك إلى إدارة المنصة.": "Tell us what happened and your report will reach the platform's admins.",
    "نوع المشكلة": "Problem type",
    "اشرح المشكلة": "Describe the problem",
    "مثال: ملف المحاضرة 3 في مادة الكيمياء لا يفتح على الآيباد": "Example: the lecture 3 file in Chemistry doesn't open on iPad",
    "وسيلة تواصل (اختياري)": "Contact (optional)",
    "رقم واتساب أو تلغرام أو بريد إن أردت أن نتواصل معك": "WhatsApp, Telegram or email if you'd like us to contact you",
    "إرسال البلاغ": "Send report",
    "وصل بلاغك، شكراً لك": "Your report was received, thank you",
    "ستراجعه الإدارة قريباً. إن كنت مسجّلاً الدخول سترى الردّ هنا.": "The admins will review it soon. If you're signed in, you'll see the reply here.",
    "إرسال بلاغ آخر": "Send another report",
    "بلاغاتي السابقة": "My previous reports",
    "جارٍ الإرسال…": "Sending…",
    "تعذّر الإرسال. تحقق من الاتصال وحاول مجدداً.": "Couldn't send. Check your connection and try again.",
    "تمت المعالجة": "Resolved",
    "قيد المراجعة": "Under review",
    "ردّ الإدارة": "Admin reply",
    "كل الطلاب": "All students",
    "كورسي": "My course",
    "ابحث بالاسم": "Search by name",
    "لا يوجد طالب بهذا الاسم.": "No student with this name.",
    "لا يوجد طلاب بعد.": "No students yet.",
    "محادثات بينك وبين زملائك": "Conversations between you and your classmates",
    "محادثة جديدة": "New conversation",
    "الرسائل الخاصة بين الطرفين فقط، ولا تُراجَع إلا إذا أبلغ عنها أحدهما.": "Private messages are between the two of you only and are reviewed only if one of you reports them.",
    "لا محادثات بعد.": "No conversations yet.",
    "ابدأ محادثة مع المشرف أو ممثل الدفعة أو زميل.": "Start a conversation with an admin, the batch rep or a classmate.",
    "المشرف وممثل الدفعة": "Admin and batch rep",
    "ابحث عن طالب": "Find a student",
    "اكتب حرفين من اسمه": "Type two letters of the name",
    "مشرف": "Admin",
    "ممثل الدفعة": "Batch rep",
    "طالب": "Student",
    "حظر": "Block",
    "رفع الحظر": "Unblock",
    "حظرتَ هذا الحساب. ارفع الحظر لتتراسلا.": "You blocked this account. Unblock to chat.",
    "سجّل الدخول لاستعمال الرسائل الخاصة.": "Sign in to use private messages.",
    "هذا الحساب غير متاح.": "This account is not available.",
    "لا يمكنك مراسلة هذا الحساب.": "You can't message this account.",
    "حظرتَ هذا الحساب. ارفع الحظر أولاً.": "You blocked this account. Unblock it first.",
    "بلاغات الرسائل الخاصة": "Private message reports",
    "رسالة خاصة": "Private message",
    "أنت: ": "You: ",
    "رجوع": "Back",
    "صورتك واسمك في الدردشة": "Your photo and name in the chat",
    "يراهما زملاؤك في الدردشة. لا يغيّران اسمك الحقيقي ولا درجاتك.": "Your classmates see them in the chat. They don't change your real name or your grades.",
    "اختيار صورة": "Choose a photo",
    "حذف الصورة": "Remove photo",
    "الاسم الظاهر": "Display name",
    "حفظ الاسم": "Save name",
    "جارٍ رفع الصورة…": "Uploading the photo…",
    "تم حفظ الصورة.": "Photo saved.",
    "حُذفت الصورة.": "Photo removed.",
    "تم حفظ الاسم.": "Name saved.",
    "عاد اسمك إلى اسم حساب Google.": "Your name is back to your Google account name.",
    "تمهّل قليلاً ثم حاول مرة أخرى.": "Wait a moment and try again.",
    "تعذّر حفظ الصورة. جرّب صورة أخرى.": "Could not save the photo. Try another one.",
    "تعذّر قراءة الصورة. جرّب صورة أخرى.": "Could not read the photo. Try another one.",
    "اكتب اسماً من حرفين على الأقل.": "Enter a name of at least two characters.",
    "ملفات المنصة": "Platform files",
    "كل الملفات المرفوعة: اختر ملفاً": "All uploaded files: choose one",
    "اختر ملفاً": "Choose a file",
    "ابحث عن ملف أو مادة": "Search for a file or course",
    "رد": "Reply",
    "إلغاء الرد": "Cancel reply",
    "إرفاق": "Attach",
    "ملف المحاضرة أو الملزمة": "Lecture file or handout",
    "اختر مادة ثم محاضرة": "Choose a course, then a lecture",
    "تبليغ": "Announcement",
    "من تبليغات الدفعة": "From the batch announcements",
    "جدول محاضرات غداً": "Tomorrow's lecture schedule",
    "محاضرات الغد ومواعيدها": "Tomorrow's lectures and times",
    "الجدول الأسبوعي كامل": "Full weekly schedule",
    "رابط الجدول الجامعي": "Link to the university timetable",
    "اختر المادة": "Choose a course",
    "اختر تبليغاً": "Choose an announcement",
    "لا يوجد شيء للاختيار.": "Nothing to choose.",
    "ملف محاضرة": "Lecture file",
    "الجدول الأسبوعي": "Weekly schedule",
    "إزالة المرفق": "Remove attachment",
    "المحاضرة": "Lecture",
    "اختبارات وأسئلة": "Quizzes and questions",
    "الجدول متاح لطلاب الكورس الثالث فقط.": "The timetable is for semester 3 students only.",
    "رجوع": "Back",
    "الدردشة العامة": "General chat",
    "مجموعة الدردشة": "Group chat",
    "اسأل أي سؤال في موادك الدراسية": "Ask any question about your courses",
    "الإجابات قد تخطئ، راجع ملفات المحاضرات للتأكد.": "Answers may be wrong, so check the lecture files.",
    "إغلاق": "Close",
    "اسأل أي سؤال في موادك الدراسية. الإجابات قد تخطئ، راجع ملفات المحاضرات للتأكد.": "Ask any question about your courses. Answers may be wrong, so check the lecture files.",
    "مثال: اشرح لي الفرق بين الهرمونات الستيرويدية والببتيدية": "Example: explain the difference between steroid and peptide hormones",
    "الإجابات من نص المحاضرة، وقد تخطئ. راجع الملف للتأكد.": "Answers come from the lecture text and may be wrong. Check the file to be sure.",
    "اكتب سؤالك": "Type your question",
    "إرسال": "Send",
    "جارٍ التفكير…": "Thinking…",
    "وصلت للحد اليومي من الأسئلة، عد غداً.": "You reached today's question limit. Come back tomorrow.",
    "تعذر الاتصال، تحقق من الإنترنت.": "Could not connect. Check your internet.",
    "حدث خطأ، حاول مرة أخرى.": "Something went wrong. Please try again.",
    "تعذّر تحميل محتوى الدراسة. حدّث الصفحة، وإن استمر الخطأ فأبلغ مُعدّ الموقع.": "Could not load the study content. Refresh the page; if it keeps happening, tell the site's maker.",
    "وضع الدراسة غير جاهز": "Study mode is not ready",
    "الرابط غير صحيح أو أن وضع الدراسة غير جاهز لهذه المحاضرة.": "The link is wrong or study mode is not ready for this lecture yet."
  };
  var FA = {
    "الدردشة": "گفت‌وگو",
    "التواصل": "ارتباط",
    "الغرف": "اتاق‌ها",
    "اكتب رسالتك": "پیام خود را بنویسید",
    "إبلاغ": "گزارش",
    "حذف": "حذف",
    "كتم 10 دقائق": "سکوت ۱۰ دقیقه‌ای",
    "تم حذف هذه الرسالة.": "این پیام حذف شد.",
    "سجّل الدخول للمشاركة في الدردشة.": "برای شرکت در گفت‌وگو وارد شوید.",
    "تمهّل قليلاً قبل الرسالة التالية.": "پیش از پیام بعدی کمی صبر کنید.",
    "أنت مكتوم مؤقتاً.": "شما موقتاً در سکوت هستید.",
    "الدردشة غير مفعّلة بعد.": "گفت‌وگو هنوز فعال نشده است.",
    "تم إرسال البلاغ.": "گزارش ارسال شد.",
    "تم الكتم.": "کاربر در سکوت قرار گرفت.",
    "اكتب سبب البلاغ": "دلیل گزارش را بنویسید",
    "سجّل الدخول لتستخدم المساعد الذكي": "برای استفاده از دستیار هوشمند وارد شوید",
    "تعذرت قراءة الأقنعة؛ البيانات القديمة محفوظة دون تغيير": "خواندن پوشش‌ها ممکن نیست؛ داده‌های قبلی بدون تغییر باقی مانده‌اند", "تغيّرت الأقنعة في نافذة أخرى؛ أعد تحميل الصفحة قبل التعديل": "پوشش‌ها در پنجره دیگری تغییر کرده‌اند؛ پیش از ویرایش صفحه را دوباره بارگذاری کنید",
    "إلغاء البحث": "لغو جستجو", "تم إلغاء البحث": "جستجو لغو شد",
    "بيانات الدراسة غير صالحة؛ لم نغيّر بياناتك القديمة": "داده‌های مطالعه معتبر نیستند؛ داده‌های قبلی شما تغییر نکرده‌اند",
    "تعذرت قراءة بعض بيانات الدراسة؛ البيانات القديمة محفوظة دون تغيير": "برخی داده‌های مطالعه قابل خواندن نیستند؛ داده‌های قبلی بدون تغییر باقی مانده‌اند",
    "وصلت إلى الحد الأقصى لأسئلة الصور؛ صدّر نسخة احتياطية قبل تنظيمها": "به سقف پرسش‌های تصویری رسیده‌اید؛ پیش از مرتب‌سازی یک نسخه پشتیبان صادر کنید",

    "إعادة محاولة حفظ الملاحظة": "تلاش دوباره برای ذخیره یادداشت",
    "تعذرت قراءة الملاحظات؛ لن نستبدل البيانات القديمة": "خواندن یادداشت‌ها ممکن نیست؛ داده‌های قبلی جایگزین نخواهند شد",
    "توجد ملاحظات غير محفوظة؛ انسخها أو أعد محاولة حفظها قبل الاستيراد": "یادداشت‌های ذخیره‌نشده وجود دارد؛ پیش از وارد کردن، آن‌ها را کپی کنید یا دوباره ذخیره کنید",
    "صيغة أو ملف مختلف أو بيانات غير صالحة": "قالب یا سند متفاوت است یا داده‌ها معتبر نیستند",

    "عرض المزيد": "نمایش بیشتر", "عرض أقل": "نمایش کمتر", "تشريح": "آناتومی", "فسيولوجيا": "فیزیولوژی", "كيمياء حيوية": "بیوشیمی", "مناعة": "ایمنی‌شناسی", "تغذية": "تغذیه", "علم الأجنة": "جنین‌شناسی", "علم الأنسجة": "بافت‌شناسی", "مساحتك لدراسة الطب": "فضای تو برای مطالعهٔ پزشکی", "معرفة أعمق.": "دانش عمیق‌تر.", "دراسة أذكى.": "مطالعهٔ هوشمندانه‌تر.", "محاضرات المواد ومصادرها في مكان واحد": "جلسه‌ها و منابع دروس در یک جا",
    "زائر": "مهمان", "تقدّمك محفوظ على هذا الجهاز": "پیشرفت شما روی همین دستگاه ذخیره می‌شود",
    /* القائمة الجانبية */
    "دراستي": "درس من", "الكورسات والمواد": "ترم‌ها و دروس", "متابعة القراءة": "ادامهٔ مطالعه", "تنظيم الدراسة": "سازمان‌دهی مطالعه", "طي القائمة": "جمع کردن منو", "توسيع القائمة": "باز کردن منو", "إغلاق القائمة": "بستن منو", "توسيع الكورسات": "باز کردن ترم‌ها", "طي الكورسات": "بستن ترم‌ها", "المساعدة": "راهنما", "القائمة الجانبية": "منوی کناری", "مخطط الدراسة": "برنامهٔ مطالعه", "التقويم والامتحانات": "تقویم و امتحانات", "التدريب": "تمرین", "نتائج التدريب": "نتایج تمرین", "حسابي": "حساب من", "درجاتي الجامعية": "نمرات دانشگاهی من", "الملف الشخصي": "پروفایل", "الإعدادات": "تنظیمات", "تسجيل الخروج": "خروج", "تسجيل الدخول": "ورود",
    "ابحث بالاسم أو الأستاذ أو المحاضرة، أو صفِّ حسب النوع.": "با نام درس، استاد یا جلسه جستجو کنید یا بر اساس نوع فیلتر کنید.",
    "أحدث المحاضرات": "تازه‌ترین جلسات", "آخر ما رُفع إلى الموقع، مرتّباً حسب تاريخ الإضافة.": "آخرین فایل‌های بارگذاری‌شده، به ترتیب تاریخ افزودن.",
    "الكورسات": "ترم‌ها", "الحالي": "فعلی", "اختر الكورس لتفتح موادّه.": "ترم را انتخاب کنید تا دروسش باز شود.", "البحث في المواد": "جستجوی دروس",
    "كل المواد في مكان واحد": "همهٔ دروس در یک جا", "آخر الملفات المرفوعة": "آخرین فایل‌های بارگذاری‌شده", "موادك المحفوظة": "دروس ذخیره‌شدهٔ شما",
    "تقدّمك في القراءة": "پیشرفت مطالعهٔ شما", "المتبقية": "باقی‌مانده",
    "أدوات الطالب": "ابزارهای دانشجو", "دفتري": "دفتر من", "مسح البحث": "پاک کردن جستجو", "روابط التذييل": "پیوندهای پانویس",
    "فتح المادة": "باز کردن درس", "مسار التنقل": "مسیر صفحه",
    "رحلتك في عالم الطب تبدأ من هنا": "سفر شما به دنیای پزشکی از اینجا آغاز می‌شود",
    "استكشف المواد الدراسية": "مرور دروس", "ابحث عن محاضرة": "جستجوی جلسه",
    "الوصول السريع": "دسترسی سریع", "المواد الدراسية": "دروس", "تصفح مواد الكورس الثالث": "مرور دروس ترم سوم",
    "المحاضرات": "جلسات", "آخر المحاضرات والملفات المضافة": "آخرین جلسات و فایل‌های افزوده‌شده",
    "بنك الأسئلة": "بانک سؤالات", "أسئلة اختيار من متعدد للتدرّب": "سؤالات چندگزینه‌ای برای تمرین",
    "التقويم الأكاديمي": "تقویم آموزشی", "مواعيد المحاضرات والامتحانات": "زمان کلاس‌ها و امتحان‌ها",
    "الأساتذة": "اساتید", "أساتذة مواد الكورس الثالث": "اساتید دروس ترم سوم",
    "عرض": "مشاهده", "قريباً": "به‌زودی",
    "ابدأ من هنا": "از اینجا شروع کنید", "أساسية": "پایه", "عامة": "عمومی", "مفضلة": "علاقه‌مندی", "ابدأ": "شروع",
    "مواد العلوم الطبية الأساسية ومحاضراتها.": "دروس علوم پایه پزشکی و جلسات آن‌ها.",
    "المواد العامة في الكورس.": "دروس عمومی این ترم.",
    "المواد التي أضفتها إلى المفضلة.": "درس‌هایی که به علاقه‌مندی‌ها افزوده‌اید.",
    "مواد الطلاب الدوليين": "منابع دانشجویان بین‌المللی",
    "مواد الطلاب": "منابع دانشجویان",
    "كل ملفات المواد في مكان واحد. اختر المادة، ثم المحاضرة، وافتح الملف.": "همه فایل‌های دروس در یک جا. درس را انتخاب کنید، سپس جلسه را، و فایل را باز کنید.",
    "ملفات الكورس الثالث في مكان واحد. موقع غير رسمي من إعداد طالب.": "فایل‌های ترم سوم در یک جا. سایتی غیررسمی که یک دانشجو ساخته است.",
    "موقع غير رسمي من إعداد طالب، ولا يمثل الجامعة. سيبقى هذا التنويه حتى تؤكد الجامعة الموقع رسمياً.": "این سایت غیررسمی را یک دانشجو ساخته و نماینده دانشگاه نیست. این اطلاعیه تا تأیید رسمی سایت از سوی دانشگاه باقی می‌ماند.",
    "جامعة بابل للعلوم الطبية": "دانشگاه علوم پزشکی بابل",
    "المدخل الرئيسي لجامعة بابل للعلوم الطبية": "ورودی اصلی دانشگاه علوم پزشکی بابل",
    "التنقل الرئيسي": "ناوبری اصلی",
    "الرئيسية": "خانه", "المواد": "دروس", "الأساتذة": "استادان", "كيف تبدأ": "شروع کار",
    "آخر الملفات": "آخرین فایل‌ها", "الأسئلة الشائعة": "پرسش‌های متداول", "القائمة": "منو",
    "بحث": "جستجو", "اللغة": "زبان", "تخطَّ إلى المحتوى": "رفتن به محتوا",
    "للطلاب الدوليين": "برای دانشجویان بین‌المللی",
    "تصفح المواد": "مشاهده دروس", "كيف أستخدم الموقع": "راهنمای استفاده",
    "اختصارات": "میانبرها",
    "العلوم الطبية الأساسية": "علوم پایه پزشکی", "المواد العامة": "دروس عمومی",
    "المفضلة": "علاقه‌مندی‌ها", "قائمة المراجعة": "فهرست مرور",
    "تابع من حيث توقفت": "ادامه از جایی که ماندید", "عدّاد الامتحان": "شمارش معکوس امتحان",
    "تاريخ الامتحان": "تاریخ امتحان", "ملخص المحتوى": "خلاصه محتوا",
    "مادة": "درس", "أستاذ": "استاد", "درجة الكورس كاملاً": "نمره کل ترم", "ملف PDF": "فایل PDF",
    "ابحث عن مادة أو أستاذ أو محاضرة": "جستجوی درس، استاد یا جلسه",
    "ابحث عن مادة أو أستاذ أو رمز": "جستجوی درس، استاد یا کد",
    "ترتيب المواد": "مرتب‌سازی دروس", "الترتيب": "ترتیب", "الاسم": "نام", "الرمز": "کد", "تصفية المواد": "فیلتر دروس",
    "المحاضرات التي علّمتها \"راجعها لاحقاً\". تُحفظ على هذا الجهاز فقط.": "جلسه‌هایی که «بعداً مرور کن» زده‌اید. فقط روی همین دستگاه ذخیره می‌شود.",
    "راجعها لاحقاً": "بعداً مرور کن",
    "اضغط على اسم أستاذ لترى المواد التي يدرّسها في هذا الكورس.": "روی نام یک استاد بزنید تا درس‌های او در این ترم را ببینید.",
    "ثلاث خطوات من فتح الموقع إلى قراءة المحاضرة.": "سه گام، از باز کردن سایت تا خواندن جلسه.",
    "اختر المادة": "درس را انتخاب کنید",
    "ابحث بالاسم أو اسم الأستاذ، أو صفِّ القائمة حسب النوع. واضغط على النجمة لتثبيت موادك المفضلة.": "با نام درس یا نام استاد جستجو کنید، یا فهرست را بر اساس نوع فیلتر کنید. با زدن ستاره، درس‌های مورد علاقه‌تان را نشان کنید.",
    "افتح المحاضرة": "جلسه را باز کنید",
    "داخل المادة تجد المحاضرات مرتبة بالرقم. اضغط على الملف ليفتح في نافذة داخل الصفحة.": "داخل هر درس، جلسه‌ها به ترتیب شماره آمده‌اند. روی فایل بزنید تا در پنجره‌ای داخل صفحه باز شود.",
    "علّمها كمقروءة": "علامت خوانده‌شده بزنید", "علّم كمقروءة": "علامت خوانده‌شده",
    "بعد القراءة اضغط \"علّم كمقروءة\"، فيزيد شريط تقدمك في المادة وتعرف أين وصلت.": "بعد از خواندن، «علامت خوانده‌شده» را بزنید تا نوار پیشرفت درس جلو برود و بدانید کجا هستید.",
    "المفضلة والتقدم وتاريخ الامتحان محفوظة على هذا الجهاز وفي هذا المتصفح فقط، ولا تنتقل إلى جهاز آخر.": "علاقه‌مندی‌ها، پیشرفت و تاریخ امتحان فقط روی همین دستگاه و همین مرورگر ذخیره می‌شوند و به دستگاه دیگری منتقل نمی‌شوند.",
    "آخر الملفات المضافة": "آخرین فایل‌های افزوده‌شده",
    "أحدث ما رُفع إلى الموقع، ليصلك الجديد دون أن تفتح كل مادة.": "تازه‌ترین بارگذاری‌ها، تا بدون باز کردن همه دروس از موارد جدید باخبر شوید.",
    "هل هذا موقع رسمي من الجامعة؟": "آیا این سایت رسمی دانشگاه است؟",
    "لا. هو موقع غير رسمي أعدّه طالب لتجميع المواد في مكان واحد، وسيبقى التنويه في أعلى الصفحة حتى تؤكد الجامعة الموقع رسمياً.": "خیر. این سایتی غیررسمی است که یک دانشجو برای جمع کردن منابع در یک جا ساخته است. اطلاعیه بالای صفحه تا تأیید رسمی دانشگاه باقی می‌ماند.",
    "من أين تأتي الملفات ومن يرفعها؟": "فایل‌ها از کجا می‌آیند و چه کسی آن‌ها را بارگذاری می‌کند؟",
    "تُجمع الملفات من قنوات تلغرام، ويرفعها مُعدّ الموقع ومساعدان من الجامعة.": "فایل‌ها از کانال‌های تلگرام جمع‌آوری می‌شوند و سازنده سایت و دو دستیار از دانشگاه آن‌ها را بارگذاری می‌کنند.",
    "كيف أفتح الملف من الآيباد أو الهاتف؟": "چطور فایل را در آیپد یا گوشی باز کنم؟",
    "اضغط على اسم الملف داخل المحاضرة، فيفتح في نافذة داخل الصفحة. ومن أعلى النافذة يمكنك فتحه في تبويب مستقل أو تنزيله.": "روی نام فایل داخل جلسه بزنید تا در پنجره‌ای داخل صفحه باز شود. از بالای پنجره می‌توانید آن را در زبانه‌ای جداگانه باز یا دانلود کنید.",
    "هل أحتاج إلى حساب أو تسجيل دخول؟": "آیا به حساب کاربری یا ورود نیاز دارم؟",
    "لا يوجد تسجيل دخول حالياً. قد يتغير هذا لاحقاً إذا تقرر تقييد الوصول.": "فعلاً ورودی وجود ندارد. اگر تصمیم به محدود کردن دسترسی گرفته شود، ممکن است بعداً تغییر کند.",
    "أين تُحفظ مفضلتي وتقدمي؟": "علاقه‌مندی‌ها و پیشرفت من کجا ذخیره می‌شود؟",
    "على هذا الجهاز وفي هذا المتصفح فقط. لو فتحت الموقع من جهاز آخر أو مسحت بيانات المتصفح فستبدأ من جديد.": "فقط روی همین دستگاه و همین مرورگر. اگر سایت را از دستگاه دیگری باز کنید یا داده‌های مرورگر را پاک کنید، از اول شروع می‌کنید.",
    "جاهز للمذاكرة؟": "آماده مطالعه‌اید؟", "اختر أول مادة وافتح محاضرتها.": "اولین درس را انتخاب کنید و جلسه‌اش را باز کنید.",
    "روابط سريعة": "پیوندهای سریع", "مواد الكورس الثالث": "دروس ترم سوم",
    "لم تفتح أي مادة بعد. اختر مادة من القائمة وابدأ.": "هنوز درسی باز نکرده‌اید. یک درس از فهرست انتخاب کنید و شروع کنید.",
    "اذهب إلى المواد": "رفتن به دروس", "تابع المادة": "ادامه درس",
    "يوم واحد": "1 روز", "يومان": "2 روز", "باقي": "باقی‌مانده:",
    "حدد التاريخ لتعرف كم يوم بقي.": "تاریخ را تعیین کنید تا ببینید چند روز مانده است.",
    "مضى موعد الامتحان.": "تاریخ امتحان گذشته است.", "الامتحان اليوم، بالتوفيق.": "امتحان امروز است. موفق باشید.",
    "مسح": "پاک کردن", "تم مسح تاريخ الامتحان": "تاریخ امتحان پاک شد", "تم حفظ تاريخ الامتحان": "تاریخ امتحان ذخیره شد",
    "الدرجة": "نمره", "نظري": "نظری", "عملي": "عملی",
    "إزالة من المفضلة:": "حذف از علاقه‌مندی‌ها:", "إضافة إلى المفضلة:": "افزودن به علاقه‌مندی‌ها:",
    "أُضيفت المادة إلى المفضلة": "درس به علاقه‌مندی‌ها اضافه شد", "أُزيلت المادة من المفضلة": "درس از علاقه‌مندی‌ها حذف شد",
    "قريباً": "به‌زودی", "مقروءة": "خوانده‌شده", "المحاضرات المطابقة": "جلسه‌های مطابق",
    "لم تضف مواد إلى المفضلة بعد": "هنوز درسی به علاقه‌مندی‌ها اضافه نکرده‌اید", "اضغط على النجمة في أي مادة لتظهر هنا.": "روی ستاره هر درس بزنید تا اینجا نمایش داده شود.",
    "لا توجد مادة بهذا الاسم": "درسی با این نام پیدا نشد", "جرّب اسم المادة بالإنجليزية، أو اسم الأستاذ، أو رمز المادة.": "نام انگلیسی درس، نام استاد یا کد درس را امتحان کنید.",
    "النتائج:": "نتایج:", "الكل": "همه", "المواد التي يدرّسها": "دروس استاد", "إلغاء": "لغو",
    /* الاختبارات التفاعلية وأسئلة السنوات السابقة والروابط */
    "الاختبارات وأسئلة السنوات السابقة": "آزمون‌ها و سؤالات سال‌های گذشته", "اختبارات وأسئلة سابقة": "آزمون‌ها و سؤالات قبلی",
    "اختبار": "آزمون", "أسئلة": "سؤالات", "رابط": "پیوند", "ابدأ الاختبار": "شروع آزمون", "فتح الأسئلة": "باز کردن سؤالات", "فتح الرابط": "باز کردن پیوند",
    "لم تُرفع ملفات بعد": "هنوز فایلی بارگذاری نشده است", "ستظهر هنا أحدث الملفات فور رفعها.": "تازه‌ترین فایل‌ها پس از بارگذاری اینجا نمایش داده می‌شوند.",
    "، موقع غير رسمي من إعداد طالب.": "، سایت غیررسمی ساخته یک دانشجو.",
    "المادة": "درس", "كل المواد": "همه دروس", "فتح في تبويب": "باز کردن در زبانه", "تنزيل": "دانلود", "إغلاق": "بستن",
    "عارض الملف": "نمایشگر فایل", "إن لم يظهر الملف هنا، افتحه في تبويب مستقل.": "اگر فایل اینجا نمایش داده نشد، آن را در زبانه‌ای جداگانه باز کنید.",
    "لم نجد هذه المادة": "این درس پیدا نشد", "الرابط غير صحيح أو أن المادة غير موجودة": "پیوند نادرست است یا این درس وجود ندارد",
    "الرابط غير صحيح أو أن الكورس غير موجود": "پیوند نادرست است یا این ترم وجود ندارد", "ارجع إلى الرئيسية واختر الكورس.": "به خانه برگردید و ترم را انتخاب کنید.",
    "ارجع إلى كل المواد واختر المادة من القائمة.": "به همه دروس برگردید و درسی را از فهرست انتخاب کنید.",
    "في المفضلة": "در علاقه‌مندی‌ها", "أضف إلى المفضلة": "افزودن به علاقه‌مندی‌ها", "شارك رابط المادة": "اشتراک پیوند درس",
    "تم نسخ رابط المادة": "پیوند درس کپی شد", "انسخ الرابط من شريط العنوان": "پیوند را از نوار نشانی کپی کنید",
    "رمز المادة": "کد درس", "درجة النظري": "نمره نظری", "درجة العملي": "نمره عملی", "الأستاذ": "استاد",
    "أنهيت كل محاضرات المادة": "همه جلسه‌های این درس را تمام کردید", "تقدمك محفوظ على هذا الجهاز": "پیشرفت شما روی همین دستگاه ذخیره شده است",
    "المحاضرات": "جلسه‌ها", "لم تُرفع ملفات هذه المادة بعد": "هنوز فایلی برای این درس بارگذاری نشده است", "ستظهر المحاضرات هنا فور رفعها.": "جلسه‌ها پس از بارگذاری اینجا نمایش داده می‌شوند.",
    "النطق:": "تلفظ:", "تمت القراءة": "خوانده شد", "تم تعليم المحاضرة كمقروءة": "جلسه خوانده‌شده علامت خورد", "أُزيل تعليم القراءة": "علامت خواندن برداشته شد",
    "في قائمة المراجعة": "در فهرست مرور", "أُضيفت المحاضرة إلى قائمة المراجعة": "جلسه به فهرست مرور اضافه شد", "أُزيلت من قائمة المراجعة": "از فهرست مرور حذف شد",
    "فتح الملف": "باز کردن فایل", "التنقل بين المواد": "پیمایش بین دروس", "المادة السابقة": "درس قبلی", "المادة التالية": "درس بعدی",
    "التبديل إلى الوضع النهاري": "رفتن به حالت روشن", "التبديل إلى الوضع الليلي": "رفتن به حالت تاریک",
    "نظرة عامة على الجهاز المناعي": "مروری بر دستگاه ایمنی",
    "الكورس الأول": "ترم اول", "الكورس الثاني": "ترم دوم", "الكورس الثالث": "ترم سوم",
    "لم تُضف مواد هذا الكورس بعد.": "هنوز درسی برای این ترم اضافه نشده است.",
    "جارٍ تحميل الملف…": "در حال بارگذاری فایل…",
    "صفحات الملف": "صفحه‌های فایل", "تعذّر عرض الملف هنا. افتحه في تبويب مستقل.": "نمایش فایل اینجا ممکن نشد. آن را در زبانه‌ای جداگانه باز کنید.",
    "الملف غير متاح حالياً": "این فایل در حال حاضر در دسترس نیست",
    "تعذّر تحميل بيانات المواد. حدّث الصفحة، وإن استمر الخطأ فأبلغ مُعدّ الموقع.": "بارگذاری داده‌های دروس ممکن نشد. صفحه را تازه کنید و اگر خطا ادامه داشت، به سازنده سایت اطلاع دهید.",
    "وضع الدراسة": "حالت مطالعه",
    "ذاكرها خطوة بخطوة": "گام‌به‌گام بخوانید",
    "الموضوع": "موضوع",
    "السؤال": "سؤال",
    "المواضيع": "موضوع‌ها",
    "الكلمات الصعبة ونطقها": "واژه‌های دشوار و تلفظ آن‌ها",
    "حيلة الحفظ": "ترفند حفظ",
    "ابدأ الاختبار القصير": "شروع آزمون کوتاه",
    "السابق": "قبلی",
    "السؤال التالي": "سؤال بعدی",
    "الموضوع التالي": "موضوع بعدی",
    "عرض النتيجة": "نمایش نتیجه",
    "إجابة صحيحة": "پاسخ درست",
    "إجابة خاطئة": "پاسخ نادرست",
    "نتيجتك": "نتیجهٔ شما",
    "الحد الأدنى للنجاح": "حداقل نمرهٔ قبولی",
    "أحسنت! أتممت المحاضرة بنتيجة جيدة.": "آفرین! جلسه را با نتیجهٔ خوب تمام کردید.",
    "لم تجب عن كل الأسئلة بعد. أكمل المواضيع المتبقية.": "هنوز به همهٔ سؤال‌ها پاسخ نداده‌اید. موضوع‌های باقی‌مانده را کامل کنید.",
    "لم تبلغ نسبة النجاح بعد. راجع المواضيع ثم أعد الأسئلة التي أخطأت فيها.": "هنوز به حد نصاب نرسیده‌اید. موضوع‌ها را مرور کنید و سؤال‌های اشتباه را دوباره پاسخ دهید.",
    "الأسئلة التي أخطأت فيها": "سؤال‌هایی که اشتباه کردید",
    "راجع الموضوع": "مرور موضوع",
    "أعد الأسئلة التي أخطأت فيها": "تکرار سؤال‌های اشتباه",
    "ابدأ من جديد": "شروع دوباره",
    "بدأت من جديد": "از نو شروع شد",
    "ارجع إلى المادة": "بازگشت به درس",
    "ملف المحاضرة": "فایل‌های جلسه",
    "إعادة الأخطاء": "تکرار اشتباه‌ها",
    "جارٍ تحميل محتوى الدراسة…": "در حال بارگذاری محتوای مطالعه…",
    "اسأل عن هذه المحاضرة": "درباره این جلسه بپرسید",
    "الكورس": "ترم", "هذه الصفحة للمشرف وممثل الكورس فقط": "این صفحه فقط برای مدیر و نمایندهٔ ترم است", "حسابك لا يملك صلاحية إدارة الجدول.": "حساب شما اجازهٔ مدیریت برنامه را ندارد.",
    "المحاضرة (اختياري): يجيب من ملفها مع رقم الصفحة": "جلسه (اختیاری): از فایل آن با شماره صفحه پاسخ می‌دهد",
    "بلا محاضرة: سؤال عام أو عن المنصة": "بدون جلسه: سؤال عمومی یا درباره سایت",
    "اختبرني من المحاضرة": "از جلسه از من آزمون بگیر",
    "بطاقات مراجعة": "کارت‌های مرور",
    "ماذا أراجع اليوم؟": "امروز چه چیزی را مرور کنم؟",
    "اصنع 5 أسئلة اختيار من متعدد من هذه المحاضرة.": "از این جلسه ۵ سؤال چهارگزینه‌ای بساز.",
    "اصنع 8 بطاقات مراجعة من هذه المحاضرة.": "از این جلسه ۸ کارت مرور بساز.",
    "أظهر الجواب": "نمایش پاسخ",
    "صفحة الجواب في الملف:": "صفحه پاسخ در فایل:",
    "احفظها في أدوات الدراسة لهذا الملف": "در ابزارهای مطالعه این فایل ذخیره کن",
    "افتح الملف في القارئ": "فایل را در خواننده باز کن",
    "حُفظت ✓ تجدها في أدوات الدراسة داخل القارئ": "ذخیره شد ✓ در ابزارهای مطالعه خواننده پیدایشان کنید",
    "تعذّر الحفظ على هذا الجهاز": "ذخیره روی این دستگاه ممکن نشد",
    "أقرأ ملف المحاضرة…": "در حال خواندن فایل جلسه…",
    "تعذّرت قراءة الملف؛ سأجيب بلا نصه.": "فایل خوانده نشد؛ بدون متن آن پاسخ می‌دهم.",
    "هذا الملف صور بلا نص قابل للقراءة؛ سأجيب بلا نصه.": "این فایل تصویر است و متن خواندنی ندارد؛ بدون آن پاسخ می‌دهم.",
    "المتبقي اليوم:": "باقی‌مانده امروز:",
    "✦ اسأل المساعد عن الملف": "✦ درباره این فایل از دستیار بپرس",
    "اسأل المساعد عن هذا الملف": "درباره این فایل از دستیار بپرس",
    "يقرأ الملف ويجيب مع رقم الصفحة، وقد يخطئ. راجع الملف للتأكد.": "فایل را می‌خواند و با شماره صفحه پاسخ می‌دهد. ممکن است اشتباه کند؛ فایل را بررسی کنید.",
    "مثال: ما وظائف هذا الهرمون؟": "مثال: وظایف این هورمون چیست؟",
    "يعرف موادك وجدولك وامتحاناتك وتقدّمك. اختر محاضرة ليجيب من ملفها مع رقم الصفحة. قد يخطئ، راجع الملف للتأكد.": "دروس، برنامه، امتحان‌ها و پیشرفت شما را می‌شناسد. یک جلسه انتخاب کنید تا از فایل آن با شماره صفحه پاسخ دهد. ممکن است اشتباه کند؛ فایل را بررسی کنید.",
    "مثال: متى امتحاني القادم؟ أو اشرح لي الهرمونات الستيرويدية": "مثال: امتحان بعدی من کی است؟ یا هورمون‌های استروئیدی را توضیح بده",
    "المساعد الذكي": "دستیار هوشمند",
    "الرسائل الخاصة": "پیام‌های خصوصی",
    "الإبلاغ عن مشكلة": "گزارش مشکل",
    "خلل تقني في الموقع": "خطای فنی در سایت",
    "ملف أو محاضرة (ناقصة أو خاطئة)": "فایل یا جلسه (ناقص یا اشتباه)",
    "مشكلة في الحساب أو الدخول": "مشکل حساب یا ورود",
    "اقتراح لتحسين المنصة": "پیشنهاد برای بهبود پلتفرم",
    "شيء آخر": "مورد دیگر",
    "خلل تقني": "خطای فنی",
    "ملف أو محاضرة": "فایل یا جلسه",
    "الحساب": "حساب",
    "اقتراح": "پیشنهاد",
    "أخرى": "سایر",
    "اكتب وصفاً أوضح للمشكلة (5 أحرف على الأقل).": "مشکل را واضح‌تر توضیح دهید (حداقل ۵ حرف).",
    "النص طويل جداً (الحد 2000 حرف).": "متن خیلی طولانی است (حداکثر ۲۰۰۰ حرف).",
    "أرسلت بلاغات كثيرة. حاول بعد دقائق.": "گزارش‌های زیادی فرستادید. چند دقیقه بعد دوباره امتحان کنید.",
    "الخدمة غير جاهزة بعد. حاول لاحقاً.": "این سرویس هنوز آماده نیست. بعداً امتحان کنید.",
    "أخبرنا بما حدث وسيصل بلاغك إلى إدارة المنصة.": "بگویید چه اتفاقی افتاد؛ گزارش شما به مدیریت پلتفرم می‌رسد.",
    "نوع المشكلة": "نوع مشکل",
    "اشرح المشكلة": "مشکل را توضیح دهید",
    "مثال: ملف المحاضرة 3 في مادة الكيمياء لا يفتح على الآيباد": "مثال: فایل جلسه ۳ درس شیمی روی آیپد باز نمی‌شود",
    "وسيلة تواصل (اختياري)": "راه ارتباطی (اختیاری)",
    "رقم واتساب أو تلغرام أو بريد إن أردت أن نتواصل معك": "شماره واتساپ یا تلگرام یا ایمیل اگر می‌خواهید با شما تماس بگیریم",
    "إرسال البلاغ": "ارسال گزارش",
    "وصل بلاغك، شكراً لك": "گزارش شما رسید، ممنون",
    "ستراجعه الإدارة قريباً. إن كنت مسجّلاً الدخول سترى الردّ هنا.": "مدیریت به‌زودی آن را بررسی می‌کند. اگر وارد شده باشید، پاسخ را اینجا می‌بینید.",
    "إرسال بلاغ آخر": "ارسال گزارش دیگر",
    "بلاغاتي السابقة": "گزارش‌های قبلی من",
    "جارٍ الإرسال…": "در حال ارسال…",
    "تعذّر الإرسال. تحقق من الاتصال وحاول مجدداً.": "ارسال نشد. اتصال را بررسی کنید و دوباره امتحان کنید.",
    "تمت المعالجة": "رسیدگی شد",
    "قيد المراجعة": "در حال بررسی",
    "ردّ الإدارة": "پاسخ مدیریت",
    "كل الطلاب": "همه دانشجویان",
    "كورسي": "ترم من",
    "ابحث بالاسم": "جستجو با نام",
    "لا يوجد طالب بهذا الاسم.": "دانشجویی با این نام وجود ندارد.",
    "لا يوجد طلاب بعد.": "هنوز دانشجویی وجود ندارد.",
    "محادثات بينك وبين زملائك": "گفتگوهای شما با همکلاسی‌ها",
    "محادثة جديدة": "گفتگوی جدید",
    "الرسائل الخاصة بين الطرفين فقط، ولا تُراجَع إلا إذا أبلغ عنها أحدهما.": "پیام‌های خصوصی فقط بین دو طرف است و فقط در صورت گزارش یکی از طرفین بررسی می‌شود.",
    "لا محادثات بعد.": "هنوز گفتگویی نیست.",
    "ابدأ محادثة مع المشرف أو ممثل الدفعة أو زميل.": "با مدیر، نماینده دوره یا یک همکلاسی گفتگو را شروع کنید.",
    "المشرف وممثل الدفعة": "مدیر و نماینده دوره",
    "ابحث عن طالب": "جستجوی دانشجو",
    "اكتب حرفين من اسمه": "دو حرف از نام را بنویسید",
    "مشرف": "مدیر",
    "ممثل الدفعة": "نماینده دوره",
    "طالب": "دانشجو",
    "حظر": "مسدود کردن",
    "رفع الحظر": "رفع مسدودی",
    "حظرتَ هذا الحساب. ارفع الحظر لتتراسلا.": "این حساب را مسدود کرده‌اید. برای گفتگو مسدودی را رفع کنید.",
    "سجّل الدخول لاستعمال الرسائل الخاصة.": "برای استفاده از پیام‌های خصوصی وارد شوید.",
    "هذا الحساب غير متاح.": "این حساب در دسترس نیست.",
    "لا يمكنك مراسلة هذا الحساب.": "نمی‌توانید به این حساب پیام بدهید.",
    "حظرتَ هذا الحساب. ارفع الحظر أولاً.": "این حساب را مسدود کرده‌اید. ابتدا مسدودی را رفع کنید.",
    "بلاغات الرسائل الخاصة": "گزارش‌های پیام‌های خصوصی",
    "رسالة خاصة": "پیام خصوصی",
    "أنت: ": "شما: ",
    "رجوع": "بازگشت",
    "صورتك واسمك في الدردشة": "عکس و نام شما در گفتگو",
    "يراهما زملاؤك في الدردشة. لا يغيّران اسمك الحقيقي ولا درجاتك.": "همکلاسی‌هایتان آن‌ها را در گفتگو می‌بینند. نام واقعی و نمره‌هایتان تغییر نمی‌کند.",
    "اختيار صورة": "انتخاب عکس",
    "حذف الصورة": "حذف عکس",
    "الاسم الظاهر": "نام نمایشی",
    "حفظ الاسم": "ذخیره نام",
    "جارٍ رفع الصورة…": "در حال بارگذاری عکس…",
    "تم حفظ الصورة.": "عکس ذخیره شد.",
    "حُذفت الصورة.": "عکس حذف شد.",
    "تم حفظ الاسم.": "نام ذخیره شد.",
    "عاد اسمك إلى اسم حساب Google.": "نام شما به نام حساب Google برگشت.",
    "تمهّل قليلاً ثم حاول مرة أخرى.": "کمی صبر کنید و دوباره تلاش کنید.",
    "تعذّر حفظ الصورة. جرّب صورة أخرى.": "ذخیره عکس ممکن نشد. عکس دیگری امتحان کنید.",
    "تعذّر قراءة الصورة. جرّب صورة أخرى.": "خواندن عکس ممکن نشد. عکس دیگری امتحان کنید.",
    "اكتب اسماً من حرفين على الأقل.": "نامی با حداقل دو حرف بنویسید.",
    "ملفات المنصة": "فایل‌های پلتفرم",
    "كل الملفات المرفوعة: اختر ملفاً": "همه فایل‌های بارگذاری‌شده: یکی را انتخاب کنید",
    "اختر ملفاً": "یک فایل انتخاب کنید",
    "ابحث عن ملف أو مادة": "جستجوی فایل یا درس",
    "رد": "پاسخ",
    "إلغاء الرد": "لغو پاسخ",
    "إرفاق": "پیوست",
    "ملف المحاضرة أو الملزمة": "فایل جلسه یا جزوه",
    "اختر مادة ثم محاضرة": "درس و سپس جلسه را انتخاب کنید",
    "تبليغ": "اطلاعیه",
    "من تبليغات الدفعة": "از اطلاعیه‌های دوره",
    "جدول محاضرات غداً": "برنامه جلسات فردا",
    "محاضرات الغد ومواعيدها": "جلسات فردا و زمان‌هایشان",
    "الجدول الأسبوعي كامل": "برنامه کامل هفتگی",
    "رابط الجدول الجامعي": "پیوند برنامه دانشگاه",
    "اختر المادة": "درس را انتخاب کنید",
    "اختر تبليغاً": "یک اطلاعیه انتخاب کنید",
    "لا يوجد شيء للاختيار.": "چیزی برای انتخاب نیست.",
    "ملف محاضرة": "فایل جلسه",
    "الجدول الأسبوعي": "برنامه هفتگی",
    "إزالة المرفق": "حذف پیوست",
    "المحاضرة": "جلسه",
    "اختبارات وأسئلة": "آزمون‌ها و سؤال‌ها",
    "الجدول متاح لطلاب الكورس الثالث فقط.": "برنامه فقط برای دانشجویان ترم سوم است.",
    "رجوع": "بازگشت",
    "الدردشة العامة": "گفتگوی عمومی",
    "مجموعة الدردشة": "گفتگوی گروهی",
    "اسأل أي سؤال في موادك الدراسية": "هر سؤالی درباره درس‌هایتان بپرسید",
    "الإجابات قد تخطئ، راجع ملفات المحاضرات للتأكد.": "پاسخ‌ها ممکن است اشتباه باشند، فایل‌های جلسه را بررسی کنید.",
    "إغلاق": "بستن",
    "اسأل أي سؤال في موادك الدراسية. الإجابات قد تخطئ، راجع ملفات المحاضرات للتأكد.": "هر سؤالی درباره درس‌هایتان بپرسید. پاسخ‌ها ممکن است اشتباه باشند، فایل‌های جلسه را بررسی کنید.",
    "مثال: اشرح لي الفرق بين الهرمونات الستيرويدية والببتيدية": "مثال: تفاوت هورمون‌های استروئیدی و پپتیدی را توضیح بده",
    "الإجابات من نص المحاضرة، وقد تخطئ. راجع الملف للتأكد.": "پاسخ‌ها از متن جلسه می‌آیند و ممکن است اشتباه باشند. برای اطمینان فایل را بررسی کنید.",
    "اكتب سؤالك": "سؤال خود را بنویسید",
    "إرسال": "ارسال",
    "جارٍ التفكير…": "در حال فکر کردن…",
    "وصلت للحد اليومي من الأسئلة، عد غداً.": "به سقف پرسش‌های امروز رسیدید. فردا برگردید.",
    "تعذر الاتصال، تحقق من الإنترنت.": "اتصال برقرار نشد. اینترنت را بررسی کنید.",
    "حدث خطأ، حاول مرة أخرى.": "خطایی رخ داد. دوباره تلاش کنید.",
    "تعذّر تحميل محتوى الدراسة. حدّث الصفحة، وإن استمر الخطأ فأبلغ مُعدّ الموقع.": "بارگذاری محتوای مطالعه ممکن نشد. صفحه را تازه کنید و اگر خطا ادامه داشت، به سازنده سایت اطلاع دهید.",
    "وضع الدراسة غير جاهز": "حالت مطالعه آماده نیست",
    "الرابط غير صحيح أو أن وضع الدراسة غير جاهز لهذه المحاضرة.": "پیوند نادرست است یا حالت مطالعه برای این جلسه هنوز آماده نیست."
  };


  /* نصوص الدخول والتبليغات (من main) */
  Object.assign(EN,{
    "التبليغات": "Announcements", "آخر ما نشره ممثل الدفعة والمشرفون.": "The latest posts from the class representative and admins.",
    "تسجيل الدخول": "Log in",
    "إنشاء حساب": "Create account",
    "حسابي": "My account",
    "اسمك": "Your name",
    "البريد الإلكتروني": "Email",
    "كلمة المرور": "Password",
    "رمز الدعوة (إن طُلب)": "Invite code (if required)",
    "دخول": "Log in",
    "خروج": "Log out",
    "العودة إلى الموقع": "Back to the site",
    "نوع العملية": "Action",
    "8 أحرف على الأقل.": "At least 8 characters.",
    "أنت مسجّل الدخول باسم": "You are logged in as",
    "متابعة إلى الموقع": "Continue to the site",
    "إدارة الحسابات": "Manage accounts",
    "حسابك يحفظ مفضلتك وتقدمك وتاريخ الامتحان، فتجدها على أي جهاز.": "Your account saves your favorites, progress and exam date, so you find them on any device.",
    "البريد الإلكتروني أو كلمة المرور غير صحيحة.": "The email or password is incorrect.",
    "محاولات كثيرة. حاول بعد 15 دقيقة.": "Too many attempts. Try again in 15 minutes.",
    "هذا البريد مسجّل من قبل. جرّب تسجيل الدخول.": "This email is already registered. Try logging in.",
    "اكتب بريداً إلكترونياً صحيحاً.": "Enter a valid email address.",
    "اكتب اسمك.": "Enter your name.",
    "كلمة المرور يجب ألا تقل عن 8 أحرف.": "The password must be at least 8 characters.",
    "رمز الدعوة غير صحيح.": "The invite code is incorrect.",
    "تسجيل الدخول غير مفعّل بعد.": "Login is not enabled yet.",
    "هذه الصفحة تحتاج إلى تفعيل JavaScript.": "This page needs JavaScript enabled.",
    "التسجيل اختياري. بحساب تُحفظ مفضلتك وتقدمك وتاريخ الامتحان على الخادم فتجدها على أي جهاز، وبدونه تبقى محفوظة على هذا الجهاز فقط.": "Registration is optional. With an account, your favorites, progress and exam date are saved on the server so you find them on any device; without one they stay on this device only.",
  });
  Object.assign(FA,{
    "التبليغات": "اطلاعیه‌ها", "آخر ما نشره ممثل الدفعة والمشرفون.": "آخرین مطالب نماینده دوره و مدیران.",
    "تسجيل الدخول": "ورود",
    "إنشاء حساب": "ایجاد حساب",
    "حسابي": "حساب من",
    "اسمك": "نام شما",
    "البريد الإلكتروني": "ایمیل",
    "كلمة المرور": "گذرواژه",
    "رمز الدعوة (إن طُلب)": "کد دعوت (در صورت نیاز)",
    "دخول": "ورود",
    "خروج": "خروج",
    "العودة إلى الموقع": "بازگشت به سایت",
    "نوع العملية": "عملیات",
    "8 أحرف على الأقل.": "دست‌کم ۸ نویسه.",
    "أنت مسجّل الدخول باسم": "شما با این نام وارد شده‌اید",
    "متابعة إلى الموقع": "ادامه به سایت",
    "إدارة الحسابات": "مدیریت حساب‌ها",
    "حسابك يحفظ مفضلتك وتقدمك وتاريخ الامتحان، فتجدها على أي جهاز.": "حساب شما علاقه‌مندی‌ها، پیشرفت و تاریخ امتحان را نگه می‌دارد تا در هر دستگاهی آن‌ها را ببینید.",
    "البريد الإلكتروني أو كلمة المرور غير صحيحة.": "ایمیل یا گذرواژه نادرست است.",
    "محاولات كثيرة. حاول بعد 15 دقيقة.": "تلاش‌های زیاد. ۱۵ دقیقه دیگر دوباره امتحان کنید.",
    "هذا البريد مسجّل من قبل. جرّب تسجيل الدخول.": "این ایمیل قبلاً ثبت شده است. وارد شوید.",
    "اكتب بريداً إلكترونياً صحيحاً.": "یک ایمیل معتبر وارد کنید.",
    "اكتب اسمك.": "نام خود را بنویسید.",
    "كلمة المرور يجب ألا تقل عن 8 أحرف.": "گذرواژه باید دست‌کم ۸ نویسه باشد.",
    "رمز الدعوة غير صحيح.": "کد دعوت نادرست است.",
    "تسجيل الدخول غير مفعّل بعد.": "ورود هنوز فعال نشده است.",
    "هذه الصفحة تحتاج إلى تفعيل JavaScript.": "این صفحه به فعال بودن JavaScript نیاز دارد.",
    "التسجيل اختياري. بحساب تُحفظ مفضلتك وتقدمك وتاريخ الامتحان على الخادم فتجدها على أي جهاز، وبدونه تبقى محفوظة على هذا الجهاز فقط.": "ثبت‌نام اختیاری است. با حساب، علاقه‌مندی‌ها، پیشرفت و تاریخ امتحان روی سرور ذخیره می‌شود و در هر دستگاهی در دسترس است؛ بدون حساب فقط روی همین دستگاه می‌ماند.",
  });
  Object.assign(EN,{"معرفة أعمق.": "Deeper knowledge.", "دراسة أذكى.": "Smarter study.", "مساحتك لدراسة الطب": "Your space to study medicine", "استكشف الكورسات": "Explore semesters", "كورساتك الدراسية": "Your semesters", "أدوات الدراسة": "Study tools", "نظّم دراستك خطوة بخطوة": "Plan your study, step by step", "تدرّب على أسئلة محاضراتك": "Practice from your lectures", "محاضرات المواد ومصادرها في مكان واحد": "Lectures and resources, together"});
  Object.assign(FA,{"معرفة أعمق.": "دانش عمیق‌تر.", "دراسة أذكى.": "مطالعه هوشمندانه‌تر.", "مساحتك لدراسة الطب": "فضای شما برای مطالعه پزشکی", "استكشف الكورسات": "مشاهده ترم‌ها", "كورساتك الدراسية": "ترم‌های شما", "أدوات الدراسة": "ابزارهای مطالعه", "نظّم دراستك خطوة بخطوة": "مطالعه خود را گام‌به‌گام برنامه‌ریزی کنید", "تدرّب على أسئلة محاضراتك": "تمرین با سؤال‌های درس", "محاضرات المواد ومصادرها في مكان واحد": "درس‌ها و منابع در یک جا"});
  // درجاتي الجامعية (Step 57)
  Object.assign(EN,{"عدد الطلاب": "Students", "عدد الدرجات": "Grades", "عدد الدفعات": "Batches", "عدد الصفوف": "Rows", "الحساب مربوط": "Linked", "العمود رقم": "Column"});
  Object.assign(FA,{"عدد الطلاب": "تعداد دانشجویان", "عدد الدرجات": "تعداد نمره‌ها", "عدد الدفعات": "تعداد دسته‌ها", "عدد الصفوف": "تعداد ردیف‌ها", "الحساب مربوط": "حساب متصل است", "العمود رقم": "ستون شماره"});
  Object.assign(EN,{"أو الصق الجدول في المربع أدناه": "Or paste the table in the box below", "إدارة الدرجات": "Manage grades", "اختر أعمدة رقم الجواز والمادة والدرجة.": "Choose the passport, subject and grade columns.", "اختر ملف CSV": "Choose a CSV file", "اربط حسابك بدرجاتك": "Link your account to your grades", "اسم الدفعة": "Batch name", "اسم الطالب": "Student name", "اكتب اسماً للدفعة.": "Enter a name for the batch.", "اكتب رقم جوازك مرة واحدة فقط. بعدها تظهر لك درجاتك كلما دخلت بحسابك.": "Enter your passport number once. After that your grades appear whenever you sign in.", "الأعمدة": "Columns", "الدرجات المسجلة باسم": "Grades recorded under the name", "الدرجات تظهر لصاحبها فقط، لذلك تحتاج الدخول بحساب Google.": "Grades are shown only to their owner, so you need to sign in with Google.", "الدفعات المرفوعة": "Uploaded batches", "الصق الجدول هنا (مع صف العناوين)": "Paste the table here (with the header row)", "الصق جدول الدرجات هنا": "Paste the grades table here", "الطلاب وحالة الربط": "Students and link status", "المعاينة تُظهر أول 15 صفاً، وأرقام الجوازات مخفية إلا آخر 3 أرقام.": "The preview shows the first 15 rows; passport numbers are hidden except the last 3 digits.", "المفتاح السري GRADES_SECRET غير مضبوط في Cloudflare بعد.": "The GRADES_SECRET key is not set in Cloudflare yet.", "الملف أكبر من 2 ميغابايت.": "The file is larger than 2 MB.", "الملف فارغ.": "The file is empty.", "الملف كبير جداً (أكثر من 3000 صف). قسّمه إلى ملفين.": "The file is too large (over 3000 rows). Split it into two files.", "بحث بالاسم أو البريد": "Search by name or email", "بعض الصفوف ناقصة أو رقم الجواز فيها غير صحيح.": "Some rows are incomplete or have an invalid passport number.", "بلا اسم": "No name", "تظهر أول 300 نتيجة. استعمل البحث.": "Showing the first 300 results. Use search.", "تظهر لك درجاتك أنت فقط، بعد التحقق من حسابك.": "Only your own grades are shown, after your account is verified.", "تعذّر تحميل الدرجات": "Could not load grades", "جارٍ التحميل…": "Loading…", "جارٍ الرفع…": "Uploading…", "جداول الدرجات غير موجودة في قاعدة البيانات بعد (migrations/0007_grades.sql).": "The grades tables are not in the database yet (migrations/0007_grades.sql).", "حذف الدفعة": "Delete batch", "حذف هذه الدفعة؟ ستختفي درجاتها من حسابات الطلاب.": "Delete this batch? Its grades will disappear from students' accounts.", "حسابك مربوط مسبقاً.": "Your account is already linked.", "حُذفت الدفعة.": "Batch deleted.", "ربط حسابي": "Link my account", "ربطوا حساباتهم": "linked their accounts", "رفع الدرجات": "Upload grades", "رفع الدرجات؟": "Upload the grades?", "رفع ملف درجات": "Upload a grades file", "رقم الجواز": "Passport number", "رقم الجواز غير صحيح. اكتبه كما في جوازك (أحرف وأرقام).": "Invalid passport number. Type it as it appears in your passport (letters and digits).", "رقم جواز واحد ظهر باسمين مختلفين. راجع الأعمدة.": "One passport number appears with two different names. Check the columns.", "رقم جوازك لا يُحفظ في الموقع؛ يُحوَّل إلى بصمة مشفّرة للمطابقة فقط.": "Your passport number is not stored; it is turned into an encrypted fingerprint used only for matching.", "رُفعت الدرجات": "Grades uploaded", "سجّل الدخول بحساب مشرف لإدارة الدرجات.": "Sign in with an admin account to manage grades.", "سجّل الدخول لرؤية درجاتك": "Sign in to see your grades", "صفوف ناقصة": "Incomplete rows", "صفوف ناقصة (رقم الصف في الملف)": "Incomplete rows (row number in the file)", "فك الربط": "Unlink", "فك ربط هذا الطالب بحسابه؟ سيحتاج صاحب الجواز أن يكتب رقمه مرة أخرى.": "Unlink this student from their account? The passport owner will need to enter the number again.", "فُك الربط.": "Unlinked.", "قُرئ الملف": "File read", "كل طالب يرى درجاته فقط بعد أن يكتب رقم جوازه مرة واحدة. أرقام الجوازات لا تُحفظ.": "Each student sees only their own grades after entering their passport number once. Passport numbers are not stored.", "لا درجات منشورة لك حالياً.": "No grades published for you yet.", "لا طلاب بعد.": "No students yet.", "لم تُرفع درجات بعد.": "No grades uploaded yet.", "لم نجد هذا الرقم في ملف الدرجات. تأكد منه، أو تواصل مع المشرف إن كانت درجاتك لم تُرفع بعد.": "This number is not in the grades file. Check it, or contact the admin if your grades have not been uploaded yet.", "لم يربط بعد": "Not linked yet", "لم يعد هذا العنصر موجوداً.": "This item no longer exists.", "مثال: نتائج الكورس الثالث 2025/2026": "Example: 3rd semester results 2025/2026", "محاولات كثيرة. انتظر ساعة ثم حاول مرة أخرى.": "Too many attempts. Wait an hour and try again.", "من Excel أو Numbers: حدّد الجدول كاملاً مع صف العناوين، انسخه، ثم الصقه هنا. أو صدّره بصيغة CSV واختر الملف.": "From Excel or Numbers: select the whole table with its header row, copy it, then paste it here. Or export it as CSV and choose the file.", "هذا الرقم مربوط بحساب آخر. تواصل مع المشرف ليتحقق من الأمر.": "This number is linked to another account. Contact the admin to check it.", "هذه الميزة لم تُفعَّل بعد": "This feature is not enabled yet", "يعمل المشرف على تجهيز الدرجات. عد لاحقاً.": "The admin is preparing the grades. Check back later.", "يُربط رقم الجواز بحساب واحد فقط. إن ظهر أنه مربوط بحساب آخر فتواصل مع المشرف.": "A passport number links to one account only. If it shows as linked to another account, contact the admin.", "— اختر —": "— choose —", "— بلا اسم —": "— no name —"});
  Object.assign(FA,{"أو الصق الجدول في المربع أدناه": "یا جدول را در کادر زیر بچسبانید", "إدارة الدرجات": "مدیریت نمره‌ها", "اختر أعمدة رقم الجواز والمادة والدرجة.": "ستون‌های شماره گذرنامه، درس و نمره را انتخاب کنید.", "اختر ملف CSV": "یک فایل CSV انتخاب کنید", "اربط حسابك بدرجاتك": "حساب خود را به نمره‌هایتان وصل کنید", "اسم الدفعة": "نام دسته", "اسم الطالب": "نام دانشجو", "اكتب اسماً للدفعة.": "یک نام برای دسته بنویسید.", "اكتب رقم جوازك مرة واحدة فقط. بعدها تظهر لك درجاتك كلما دخلت بحسابك.": "شماره گذرنامه خود را فقط یک بار وارد کنید. پس از آن هر بار که وارد شوید نمره‌هایتان نمایش داده می‌شود.", "الأعمدة": "ستون‌ها", "الدرجات المسجلة باسم": "نمره‌های ثبت‌شده به نام", "الدرجات تظهر لصاحبها فقط، لذلك تحتاج الدخول بحساب Google.": "نمره‌ها فقط به صاحبشان نشان داده می‌شود، پس باید با حساب Google وارد شوید.", "الدفعات المرفوعة": "دسته‌های بارگذاری‌شده", "الصق الجدول هنا (مع صف العناوين)": "جدول را اینجا بچسبانید (همراه ردیف عنوان‌ها)", "الصق جدول الدرجات هنا": "جدول نمره‌ها را اینجا بچسبانید", "الطلاب وحالة الربط": "دانشجویان و وضعیت اتصال", "المعاينة تُظهر أول 15 صفاً، وأرقام الجوازات مخفية إلا آخر 3 أرقام.": "پیش‌نمایش ۱۵ ردیف اول را نشان می‌دهد و شماره گذرنامه‌ها جز ۳ رقم آخر پنهان است.", "المفتاح السري GRADES_SECRET غير مضبوط في Cloudflare بعد.": "کلید GRADES_SECRET هنوز در Cloudflare تنظیم نشده است.", "الملف أكبر من 2 ميغابايت.": "حجم فایل بیشتر از ۲ مگابایت است.", "الملف فارغ.": "فایل خالی است.", "الملف كبير جداً (أكثر من 3000 صف). قسّمه إلى ملفين.": "فایل خیلی بزرگ است (بیش از ۳۰۰۰ ردیف). آن را به دو فایل تقسیم کنید.", "بحث بالاسم أو البريد": "جستجو با نام یا ایمیل", "بعض الصفوف ناقصة أو رقم الجواز فيها غير صحيح.": "برخی ردیف‌ها ناقص‌اند یا شماره گذرنامه آن‌ها نادرست است.", "بلا اسم": "بدون نام", "تظهر أول 300 نتيجة. استعمل البحث.": "۳۰۰ نتیجه اول نمایش داده می‌شود. از جستجو استفاده کنید.", "تظهر لك درجاتك أنت فقط، بعد التحقق من حسابك.": "فقط نمره‌های خودتان، پس از تأیید حسابتان، نمایش داده می‌شود.", "تعذّر تحميل الدرجات": "بارگذاری نمره‌ها ممکن نشد", "جارٍ التحميل…": "در حال بارگذاری…", "جارٍ الرفع…": "در حال بارگذاری…", "جداول الدرجات غير موجودة في قاعدة البيانات بعد (migrations/0007_grades.sql).": "جدول‌های نمره هنوز در پایگاه داده نیستند (migrations/0007_grades.sql).", "حذف الدفعة": "حذف دسته", "حذف هذه الدفعة؟ ستختفي درجاتها من حسابات الطلاب.": "این دسته حذف شود؟ نمره‌های آن از حساب دانشجویان حذف می‌شود.", "حسابك مربوط مسبقاً.": "حساب شما قبلاً متصل شده است.", "حُذفت الدفعة.": "دسته حذف شد.", "ربط حسابي": "اتصال حساب من", "ربطوا حساباتهم": "حساب خود را متصل کرده‌اند", "رفع الدرجات": "بارگذاری نمره‌ها", "رفع الدرجات؟": "نمره‌ها بارگذاری شوند؟", "رفع ملف درجات": "بارگذاری فایل نمره‌ها", "رقم الجواز": "شماره گذرنامه", "رقم الجواز غير صحيح. اكتبه كما في جوازك (أحرف وأرقام).": "شماره گذرنامه نادرست است. آن را همان‌طور که در گذرنامه آمده بنویسید (حروف و ارقام).", "رقم جواز واحد ظهر باسمين مختلفين. راجع الأعمدة.": "یک شماره گذرنامه با دو نام مختلف آمده است. ستون‌ها را بررسی کنید.", "رقم جوازك لا يُحفظ في الموقع؛ يُحوَّل إلى بصمة مشفّرة للمطابقة فقط.": "شماره گذرنامه شما ذخیره نمی‌شود؛ فقط به یک اثر رمزنگاری‌شده برای تطبیق تبدیل می‌شود.", "رُفعت الدرجات": "نمره‌ها بارگذاری شد", "سجّل الدخول بحساب مشرف لإدارة الدرجات.": "برای مدیریت نمره‌ها با حساب مدیر وارد شوید.", "سجّل الدخول لرؤية درجاتك": "برای دیدن نمره‌هایتان وارد شوید", "صفوف ناقصة": "ردیف‌های ناقص", "صفوف ناقصة (رقم الصف في الملف)": "ردیف‌های ناقص (شماره ردیف در فایل)", "فك الربط": "قطع اتصال", "فك ربط هذا الطالب بحسابه؟ سيحتاج صاحب الجواز أن يكتب رقمه مرة أخرى.": "اتصال این دانشجو از حسابش قطع شود؟ صاحب گذرنامه باید دوباره شماره را وارد کند.", "فُك الربط.": "اتصال قطع شد.", "قُرئ الملف": "فایل خوانده شد", "كل طالب يرى درجاته فقط بعد أن يكتب رقم جوازه مرة واحدة. أرقام الجوازات لا تُحفظ.": "هر دانشجو پس از یک بار وارد کردن شماره گذرنامه فقط نمره‌های خودش را می‌بیند. شماره گذرنامه‌ها ذخیره نمی‌شوند.", "لا درجات منشورة لك حالياً.": "هنوز نمره‌ای برای شما منتشر نشده است.", "لا طلاب بعد.": "هنوز دانشجویی نیست.", "لم تُرفع درجات بعد.": "هنوز نمره‌ای بارگذاری نشده است.", "لم نجد هذا الرقم في ملف الدرجات. تأكد منه، أو تواصل مع المشرف إن كانت درجاتك لم تُرفع بعد.": "این شماره در فایل نمره‌ها نیست. آن را بررسی کنید، یا اگر نمره‌هایتان هنوز بارگذاری نشده با مدیر تماس بگیرید.", "لم يربط بعد": "هنوز متصل نشده", "لم يعد هذا العنصر موجوداً.": "این مورد دیگر وجود ندارد.", "مثال: نتائج الكورس الثالث 2025/2026": "مثال: نتایج ترم سوم ۲۰۲۵/۲۰۲۶", "محاولات كثيرة. انتظر ساعة ثم حاول مرة أخرى.": "تلاش‌های زیاد. یک ساعت صبر کنید و دوباره امتحان کنید.", "من Excel أو Numbers: حدّد الجدول كاملاً مع صف العناوين، انسخه، ثم الصقه هنا. أو صدّره بصيغة CSV واختر الملف.": "از Excel یا Numbers: کل جدول را همراه ردیف عنوان‌ها انتخاب و کپی کنید، سپس اینجا بچسبانید. یا آن را به CSV صادر کنید و فایل را انتخاب کنید.", "هذا الرقم مربوط بحساب آخر. تواصل مع المشرف ليتحقق من الأمر.": "این شماره به حساب دیگری متصل است. برای بررسی با مدیر تماس بگیرید.", "هذه الميزة لم تُفعَّل بعد": "این قابلیت هنوز فعال نشده است", "يعمل المشرف على تجهيز الدرجات. عد لاحقاً.": "مدیر در حال آماده‌سازی نمره‌هاست. بعداً سر بزنید.", "يُربط رقم الجواز بحساب واحد فقط. إن ظهر أنه مربوط بحساب آخر فتواصل مع المشرف.": "هر شماره گذرنامه فقط به یک حساب متصل می‌شود. اگر به حساب دیگری متصل نشان داده شد، با مدیر تماس بگیرید.", "— اختر —": "— انتخاب کنید —", "— بلا اسم —": "— بدون نام —"});
  // Step 61: الملف الشخصي
  Object.assign(EN,{"الملف الشخصي | Medixa": "Profile | Medixa", "بياناتك في Medixa. اسمك وبريدك من حساب Google، وكورسك من اختيارك.": "Your details in Medixa. Your name and email come from your Google account, and your semester from your choice.", "الاسم في حساب Google": "Name on your Google account", "البريد الإلكتروني في حسابك": "Email on your account", "كورسك الدراسي": "Your semester", "لم تختر كورسك بعد": "You have not chosen your semester yet", "رمز الطالب في Medixa": "Medixa student code", "حالة الملف الشخصي": "Profile status", "الملف مكتمل": "Profile complete", "الملف غير مكتمل": "Profile incomplete", "افتح درجاتي الجامعية": "Open my university grades", "أكمل ملفك الشخصي لتفتح لك خانة «درجاتي الجامعية».": "Complete your profile to unlock “My university grades”.", "سجّل الدخول لملفك الشخصي": "Sign in to see your profile", "الملف الشخصي مرتبط بحسابك في Google.": "Your profile is tied to your Google account.", "تعذّر التحميل": "Could not load", "حدث خطأ. حاول مرة أخرى.": "Something went wrong. Try again.", "يعمل المشرف على تجهيز الملف الشخصي. عد لاحقاً.": "The admin is setting up profiles. Check back later.", "اسمك كما في الجامعة": "Your name as in university records", "أكمل ملفك الشخصي": "Complete your profile", "اكتب اسمك الكامل كما يظهر في سجلات الجامعة، ليطابقه المشرف عند رفع الدرجات.": "Write your full name as it appears in university records, so the admin can match it when uploading grades.", "مرة واحدة فقط: اسمك كما في الجامعة ورقم جوازك. بعدها تظهر درجاتك تلقائياً كلما رُفعت.": "Only once: your name as in university records and your passport number. After that your grades appear automatically whenever they are uploaded.", "الاسم الكامل كما في الجامعة (بالإنجليزية)": "Full name as in university records (in English)", "رقم الجواز مربوط بحسابك ✓": "Passport number linked to your account ✓", "حفظ الملف الشخصي": "Save profile", "اكتب اسمك الكامل كما في سجلات الجامعة (اسمان على الأقل، بلا أرقام).": "Write your full name as in university records (at least two names, no digits).", "تعديل الملف الشخصي": "Edit profile", "ملفك مكتمل. ستظهر درجاتك هنا تلقائياً عند رفعها.": "Your profile is complete. Your grades will appear here automatically once they are uploaded.", "قائمة الطلاب من ملفاتهم الشخصية": "Student list from their profiles", "نزّل قائمة من أكملوا ملفهم الشخصي (رمز الطالب والاسم والبريد والكورس)، واكتب المادة والدرجة بجانب كل طالب في عمودي Subject وGrade، ثم الصق الجدول في «رفع ملف درجات». الرمز يكفي بدل رقم الجواز.": "Download the list of students who completed their profile (student code, name, email, semester), fill in the subject and grade next to each student in the Subject and Grade columns, then paste the table into “Upload a grades file”. The code replaces the passport number.", "تحميل قائمة الطلاب (CSV)": "Download student list (CSV)", "الاسم في الملف الشخصي مختلف": "Different name in the profile", "أكمل ملفه الشخصي؛ تلحقه درجاته عند رفعها.": "Profile completed; their grades will attach once uploaded.", "رمز طالب غير معروف (من قائمة الطلاب). نزّل القائمة من جديد.": "Unknown student code (from the student list). Download the list again.", "جداول الدرجات أو الملف الشخصي غير موجودة في قاعدة البيانات بعد (migrations/0007_grades.sql و0008_profile.sql).": "The grades or profile tables are not in the database yet (migrations/0007_grades.sql and 0008_profile.sql)."});
  Object.assign(FA,{"الملف الشخصي | Medixa": "پروفایل | Medixa", "بياناتك في Medixa. اسمك وبريدك من حساب Google، وكورسك من اختيارك.": "اطلاعات شما در Medixa. نام و ایمیل از حساب Google و ترم از انتخاب خودتان.", "الاسم في حساب Google": "نام در حساب Google", "البريد الإلكتروني في حسابك": "ایمیل حساب شما", "كورسك الدراسي": "ترم تحصیلی شما", "لم تختر كورسك بعد": "هنوز ترم خود را انتخاب نکرده‌اید", "رمز الطالب في Medixa": "کد دانشجویی Medixa", "حالة الملف الشخصي": "وضعیت پروفایل", "الملف مكتمل": "پروفایل کامل است", "الملف غير مكتمل": "پروفایل ناقص است", "افتح درجاتي الجامعية": "باز کردن نمره‌های دانشگاهی من", "أكمل ملفك الشخصي لتفتح لك خانة «درجاتي الجامعية».": "پروفایل خود را کامل کنید تا بخش «نمره‌های دانشگاهی من» باز شود.", "سجّل الدخول لملفك الشخصي": "برای دیدن پروفایل وارد شوید", "الملف الشخصي مرتبط بحسابك في Google.": "پروفایل شما به حساب Google شما وابسته است.", "تعذّر التحميل": "بارگذاری ممکن نشد", "حدث خطأ. حاول مرة أخرى.": "خطایی رخ داد. دوباره امتحان کنید.", "يعمل المشرف على تجهيز الملف الشخصي. عد لاحقاً.": "مدیر در حال آماده‌سازی پروفایل‌هاست. بعداً سر بزنید.", "اسمك كما في الجامعة": "نام شما مطابق سوابق دانشگاه", "أكمل ملفك الشخصي": "پروفایل خود را کامل کنید", "اكتب اسمك الكامل كما يظهر في سجلات الجامعة، ليطابقه المشرف عند رفع الدرجات.": "نام کامل خود را همان‌طور که در سوابق دانشگاه آمده بنویسید تا مدیر هنگام بارگذاری نمره‌ها آن را تطبیق دهد.", "مرة واحدة فقط: اسمك كما في الجامعة ورقم جوازك. بعدها تظهر درجاتك تلقائياً كلما رُفعت.": "فقط یک بار: نام شما مطابق دانشگاه و شماره گذرنامه. پس از آن نمره‌هایتان هر بار که بارگذاری شوند خودکار نمایش داده می‌شوند.", "الاسم الكامل كما في الجامعة (بالإنجليزية)": "نام کامل مطابق دانشگاه (به انگلیسی)", "رقم الجواز مربوط بحسابك ✓": "شماره گذرنامه به حساب شما متصل است ✓", "حفظ الملف الشخصي": "ذخیره پروفایل", "اكتب اسمك الكامل كما في سجلات الجامعة (اسمان على الأقل، بلا أرقام).": "نام کامل خود را مطابق سوابق دانشگاه بنویسید (حداقل دو نام، بدون عدد).", "تعديل الملف الشخصي": "ویرایش پروفایل", "ملفك مكتمل. ستظهر درجاتك هنا تلقائياً عند رفعها.": "پروفایل شما کامل است. نمره‌هایتان پس از بارگذاری خودکار اینجا نمایش داده می‌شوند.", "قائمة الطلاب من ملفاتهم الشخصية": "فهرست دانشجویان از پروفایل‌هایشان", "نزّل قائمة من أكملوا ملفهم الشخصي (رمز الطالب والاسم والبريد والكورس)، واكتب المادة والدرجة بجانب كل طالب في عمودي Subject وGrade، ثم الصق الجدول في «رفع ملف درجات». الرمز يكفي بدل رقم الجواز.": "فهرست دانشجویانی که پروفایل خود را کامل کرده‌اند (کد، نام، ایمیل، ترم) را دانلود کنید، درس و نمره هر دانشجو را در ستون‌های Subject و Grade بنویسید و سپس جدول را در «بارگذاری فایل نمره‌ها» بچسبانید. کد به‌جای شماره گذرنامه کافی است.", "تحميل قائمة الطلاب (CSV)": "دانلود فهرست دانشجویان (CSV)", "الاسم في الملف الشخصي مختلف": "نام در پروفایل متفاوت است", "أكمل ملفه الشخصي؛ تلحقه درجاته عند رفعها.": "پروفایل را کامل کرده؛ نمره‌هایش پس از بارگذاری متصل می‌شوند.", "رمز طالب غير معروف (من قائمة الطلاب). نزّل القائمة من جديد.": "کد دانشجویی ناشناخته (از فهرست دانشجویان). فهرست را دوباره دانلود کنید.", "جداول الدرجات أو الملف الشخصي غير موجودة في قاعدة البيانات بعد (migrations/0007_grades.sql و0008_profile.sql).": "جدول‌های نمره یا پروفایل هنوز در پایگاه داده نیستند (migrations/0007_grades.sql و 0008_profile.sql)."});
  // بانر الرئيسية الطبي (Step 54)
  Object.assign(EN,{"من تفاصيل التشريح إلى التفكير السريري.": "From anatomical detail to clinical reasoning.", "نموذج فني للدماغ تحيط به بطاقات التشريح ووظائف الأعضاء والملاحظات والتفكير السريري": "Artistic brain model surrounded by anatomy, physiology, notes and clinical reasoning cards", "إيقاف الحركة": "Pause animation", "تشغيل الحركة": "Play animation"});
  Object.assign(FA,{"من تفاصيل التشريح إلى التفكير السريري.": "از جزئیات آناتومی تا استدلال بالینی.", "نموذج فني للدماغ تحيط به بطاقات التشريح ووظائف الأعضاء والملاحظات والتفكير السريري": "مدل هنری مغز در میان کارت‌های آناتومی، فیزیولوژی، یادداشت‌ها و استدلال بالینی", "إيقاف الحركة": "توقف حرکت", "تشغيل الحركة": "پخش حرکت"});
  Object.assign(EN,{"ملاحظاتي": "My notes", "اكتب ملاحظاتك عن هذا الملف…": "Write your notes for this file…", "تُحفظ ملاحظاتك على هذا الجهاز فقط.": "Your notes are saved on this device only.", "رفع المحاضرات": "Upload lectures", "عرض الكل": "View all"});
  Object.assign(FA,{"ملاحظاتي": "یادداشت‌های من", "اكتب ملاحظاتك عن هذا الملف…": "یادداشت‌های این فایل را بنویسید…", "تُحفظ ملاحظاتك على هذا الجهاز فقط.": "یادداشت‌ها فقط روی این دستگاه ذخیره می‌شوند.", "رفع المحاضرات": "بارگذاری درس‌ها", "عرض الكل": "مشاهده همه"});
  Object.assign(EN,{"بطاقات": "cards", "ملاحظات": "notes", "رسومات": "drawings", "أقنعة": "masks", "آخر دراسة": "Last studied", "للمراجعة الآن": "Due now"});
  Object.assign(FA,{"بطاقات": "کارت", "ملاحظات": "یادداشت", "رسومات": "طراحی", "أقنعة": "پوشش", "آخر دراسة": "آخرین مطالعه", "للمراجعة الآن": "برای مرور"});
  Object.assign(EN,{"تقدّمك محفوظ في حسابك": "Your progress is saved to your account", "سجّل الدخول لحفظ تقدّمك": "Sign in to save your progress"});
  Object.assign(FA,{"تقدّمك محفوظ في حسابك": "پیشرفت شما در حسابتان ذخیره می‌شود", "سجّل الدخول لحفظ تقدّمك": "برای ذخیره پیشرفت وارد شوید"});
  Object.assign(EN,{"في أي كورس أنت؟": "Which semester are you in?", "نعرض لك موادّ كورسك أولاً، وتصلك إشعارات محاضراته فقط. يمكنك تغييره لاحقاً من القائمة.": "We show your semester's subjects first, and you only get notifications for its lectures. You can change it later from the menu.", "لاحقاً": "Later", "تغيير": "change", "اختر كورسك": "Choose your semester", "تفعيل الإشعارات": "Turn on notifications", "إيقاف الإشعارات": "Turn off notifications", "يصلك إشعار عند تبليغ جديد أو محاضرة جديدة في كورسك.": "Get a notification for new announcements and new lectures in your semester.", "الإشعارات مفعّلة على هذا الجهاز.": "Notifications are on for this device.", "على iPhone وiPad: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»، وافتح Medixa من أيقونتها، ثم فعّل الإشعارات من هنا.": "On iPhone and iPad: tap Share, then “Add to Home Screen”, open Medixa from its icon, then turn on notifications here.", "الإشعارات محظورة": "Notifications blocked", "سمحت سابقاً بالرفض. فعّلها من إعدادات المتصفح لهذا الموقع.": "You blocked them before. Allow notifications for this site in your browser settings.", "جارٍ التفعيل…": "Turning on…", "تعذّر التفعيل. حاول مرة أخرى.": "Could not turn on. Try again."});
  Object.assign(FA,{"في أي كورس أنت؟": "در کدام ترم هستید؟", "نعرض لك موادّ كورسك أولاً، وتصلك إشعارات محاضراته فقط. يمكنك تغييره لاحقاً من القائمة.": "درس‌های ترم شما اول نمایش داده می‌شود و فقط اعلان درس‌های آن را دریافت می‌کنید. بعداً از منو قابل تغییر است.", "لاحقاً": "بعداً", "تغيير": "تغییر", "اختر كورسك": "ترم خود را انتخاب کنید", "تفعيل الإشعارات": "فعال‌سازی اعلان‌ها", "إيقاف الإشعارات": "خاموش کردن اعلان‌ها", "يصلك إشعار عند تبليغ جديد أو محاضرة جديدة في كورسك.": "برای اطلاعیه‌ها و درس‌های جدید ترمتان اعلان دریافت می‌کنید.", "الإشعارات مفعّلة على هذا الجهاز.": "اعلان‌ها روی این دستگاه فعال است.", "على iPhone وiPad: اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»، وافتح Medixa من أيقونتها، ثم فعّل الإشعارات من هنا.": "در iPhone و iPad: دکمه اشتراک‌گذاری، سپس «افزودن به صفحه اصلی»، Medixa را از آیکونش باز کنید و اعلان‌ها را از اینجا فعال کنید.", "الإشعارات محظورة": "اعلان‌ها مسدود است", "سمحت سابقاً بالرفض. فعّلها من إعدادات المتصفح لهذا الموقع.": "قبلاً رد کرده‌اید. از تنظیمات مرورگر برای این سایت اجازه دهید.", "جارٍ التفعيل…": "در حال فعال‌سازی…", "تعذّر التفعيل. حاول مرة أخرى.": "فعال‌سازی ممکن نشد. دوباره تلاش کنید."});
  Object.assign(EN,{"تخصيص": "Customize", "تخصيص الإشعارات": "Notification settings", "اختر ما يصلك عنه إشعار على هذا الجهاز.": "Choose what you get notified about on this device.", "الأنواع": "Types", "المحاضرات الجديدة": "New lectures", "الاختبارات وأسئلة السنوات السابقة": "Quizzes and past exam questions", "التبليغات": "Announcements", "المواد": "Subjects", "كل مواد كورسي": "All subjects in my semester", "مواد أختارها": "Subjects I choose", "حفظ": "Save", "إلغاء": "Cancel", "حُفظ على جهازك، ويبدأ العمل به بعد تحديث الخادم.": "Saved on your device; it takes effect after the server update.", "تعذّر الحفظ. حاول مرة أخرى.": "Could not save. Try again."});
  Object.assign(FA,{"تخصيص": "تنظیم", "تخصيص الإشعارات": "تنظیمات اعلان‌ها", "اختر ما يصلك عنه إشعار على هذا الجهاز.": "انتخاب کنید برای چه چیزهایی روی این دستگاه اعلان بگیرید.", "الأنواع": "انواع", "المحاضرات الجديدة": "درس‌های جدید", "الاختبارات وأسئلة السنوات السابقة": "آزمون‌ها و سؤالات سال‌های قبل", "التبليغات": "اطلاعیه‌ها", "المواد": "درس‌ها", "كل مواد كورسي": "همه درس‌های ترم من", "مواد أختارها": "درس‌هایی که انتخاب می‌کنم", "حفظ": "ذخیره", "إلغاء": "لغو", "حُفظ على جهازك، ويبدأ العمل به بعد تحديث الخادم.": "روی دستگاه شما ذخیره شد و پس از به‌روزرسانی سرور اعمال می‌شود.", "تعذّر الحفظ. حاول مرة أخرى.": "ذخیره ممکن نشد. دوباره تلاش کنید."});
  Object.assign(EN,{"تظهر لك موادّ كورسك فقط، وتصلك إشعارات محاضراته. يمكنك تغييره لاحقاً من الإعدادات.": "Only your semester's subjects are shown, and you get notifications for its lectures. You can change it later in Settings."});
  Object.assign(FA,{"تظهر لك موادّ كورسك فقط، وتصلك إشعارات محاضراته. يمكنك تغييره لاحقاً من الإعدادات.": "فقط درس‌های ترم شما نمایش داده می‌شود و اعلان درس‌های آن را دریافت می‌کنید. بعداً از تنظیمات قابل تغییر است."});
  /* Step 55: الجدول الجامعي */
  Object.assign(EN,{"محاضرات اليوم": "Today's lectures"}); Object.assign(FA,{"محاضرات اليوم": "جلسات امروز"});
  Object.assign(EN,{"PDF أو PNG أو JPG أو WEBP، حتى 8 ميغابايت": "PDF, PNG, JPG or WEBP, up to 8 MB", "PDF أو صورة للجدول. نستخرج المحاضرات، ثم تراجعها وتصححها قبل الاعتماد.": "A PDF or image of the timetable. We extract the lectures, then you review and correct them before approval.", "أو الصق نص الجدول": "Or paste the timetable text", "أيام الأسبوع": "Days of the week", "أُرجع الموعد الأصلي.": "Original time restored.", "إدارة الجدول": "Manage timetable", "إدارة الجدول الجامعي": "Manage the university timetable", "إرجاع الموعد الأصلي": "Restore original time", "إضافة صف": "Add row", "إضافة محاضرة": "Add lecture", "إلغاء أو نقل محاضرة في يوم واحد دون تغيير بقية الأسابيع.": "Cancel or move a lecture on one day without changing other weeks.", "إلغاء المحاضرة في هذا اليوم": "Cancel the lecture on this day", "إلى": "to", "إلى الساعة": "End time", "اختر اليوم.": "Choose the day.", "اختر ملف الجدول أو اسحبه هنا": "Choose the timetable file or drop it here", "استيراد الجدول من ملف": "Import the timetable from a file", "استيراد من ملف": "Import from file", "اعتماد الجدول": "Approve timetable", "اعتمد رغم التعارض": "Approve despite conflicts", "اكتب اسم المادة.": "Enter the subject name.", "الأسبوع التالي": "Next week", "الأسبوع الحالي": "This week", "الأسبوع السابق": "Previous week", "الإجراء": "Action", "البيانات غير مكتملة.": "The data is incomplete.", "التاريخ": "Date", "التاريخ الجديد": "New date", "التاريخ غير صحيح.": "Invalid date.", "التعديلات على تواريخ محددة": "Changes on specific dates", "التكرار": "Repeats", "الجدول الجامعي": "University timetable", "الجدول الجامعي | Medixa": "University timetable | Medixa", "الجدول الجامعي متاح لطلاب الكورس الثالث بعد تسجيل الدخول.": "The university timetable is available to semester 3 students after signing in.", "الجدول الجامعي متاح لطلاب الكورس الثالث فقط. إن كان كورسك الثالث فاختره من الإعدادات.": "The university timetable is only for semester 3 students. If you are in semester 3, choose it in Settings.", "الجدول غير متاح لحسابك": "The timetable is not available for your account", "الصف": "Row", "العرض الأسبوعي": "Weekly view", "العنوان": "Title", "العودة للرئيسية": "Back to home", "القاعة": "Room", "القاعة الجديدة": "New room", "المحاضرات القادمة": "Upcoming lectures", "المحاضرة لا تقع في هذا التاريخ.": "The lecture does not fall on this date.", "المسودات لا تظهر للطلاب حتى تُنشر": "Drafts are hidden from students until published", "الملف أكبر من 8 ميغابايت.": "The file is larger than 8 MB.", "الملف صورة ممسوحة. نقرؤه على الخادم…": "The file is a scanned image. Reading it on the server…", "الوقت غير صحيح.": "Invalid time.", "اليوم": "Day", "انتهت الجلسة. سجّل الدخول مرة أخرى.": "Your session has ended. Sign in again.", "بدل": "instead of", "بعض الصفوف ناقصة أو غير صحيحة (مظللة بالأحمر).": "Some rows are incomplete or invalid (highlighted in red).", "تأكيد": "Confirm", "تاريخ النهاية قبل البداية.": "The end date is before the start date.", "تحليل النص": "Analyse text", "تعديل موعد واحد": "Change one date", "تعديل موعد": "Change a date", "تعديلات قادمة": "Upcoming changes", "تعذّر تحميل الجدول": "Could not load the timetable", "تعذّر تحميل الجدول. حاول لاحقاً.": "Could not load the timetable. Try later.", "تعذّرت قراءة الملف على الخادم. جرّب صورة أوضح أو أدخل المحاضرات يدوياً.": "The server could not read the file. Try a clearer image or enter the lectures manually.", "جارٍ الفحص…": "Checking…", "جارٍ قراءة الملف…": "Reading the file…", "جدول قاعدة البيانات غير موجود بعد (migrations/0006_timetable.sql).": "The database table does not exist yet (migrations/0006_timetable.sql).", "حذف": "Delete", "حذف الصف": "Delete row", "حذف المحاضرة نهائياً مع تعديلاتها؟": "Delete this lecture and its changes permanently?", "حسابك ليس حساب مشرف.": "Your account is not an admin account.", "حفظ رغم التعارض": "Save despite conflict", "حُذفت المحاضرة.": "Lecture deleted.", "رسمي": "Official", "سجّل الدخول بحساب مشرف لإدارة الجدول.": "Sign in with an admin account to manage the timetable.", "سجّل الدخول لرؤية الجدول": "Sign in to see the timetable", "صفوف ناقصة:": "Incomplete rows:", "طب عام": "General Medicine", "عرض الأسبوع كامل": "View full week", "عرض الطلاب": "Student view", "عنوان المحاضرة": "Lecture title", "فحص التعارض": "Check conflicts", "في موعدها": "On schedule", "قراءة الصور غير مفعّلة على الخادم (Workers AI). استعمل PDF نصياً أو الصق النص أو أدخل المحاضرات يدوياً.": "Image reading is not enabled on the server (Workers AI). Use a text PDF, paste the text, or enter lectures manually.", "كل": "Every", "كل أسبوع": "Every week", "لا اتصال بالإنترنت.": "No internet connection.", "لا تعديلات على تواريخ محددة.": "No changes on specific dates.", "لا محاضرات": "No lectures", "لا محاضرات بعد. أضف محاضرة أو استورد الجدول من ملف.": "No lectures yet. Add one or import the timetable from a file.", "لا محاضرات غداً. هذه أقرب محاضرات:": "No lectures tomorrow. The next lectures:", "لا محاضرات غداً.": "No lectures tomorrow.", "لا محاضرات منشورة خلال الأسبوع القادم.": "No published lectures in the coming week.", "لم تعد هذه المحاضرة موجودة.": "This lecture no longer exists.", "مثال: الأحد 9:00-10:30 Pediatrics | Neonatal Medicine | د. أحمد | القاعة A": "Example: Sunday 9:00-10:30 Pediatrics | Neonatal Medicine | Dr. Ahmed | Room A", "محاضرات غداً": "Tomorrow's lectures", "محاضرات لمرة واحدة": "One-time lectures", "محاضرة. راجعها وصحّح ما يلزم، ثم افحص التعارض واعتمد.": "lectures. Review and correct them, then check conflicts and approve.", "مرة واحدة": "Once", "مسودات": "Drafts", "مسودة": "Draft", "مع الصف": "with row", "ملاحظة للطلاب (اختياري)": "Note for students (optional)", "ملاحظة": "Note", "ملغاة": "Cancelled", "منقولة": "Moved", "من": "from", "من الساعة": "Start time", "منشورة": "Published", "منشورة للطلاب": "Published to students", "موعد معدّل": "Rescheduled", "نشر كل المسودات": "Publish all drafts", "نشر مباشرة بعد الاعتماد": "Publish right after approval", "نقلها (موعد أو قاعة أخرى)": "Move it (another time or room)", "نوع الملف غير مدعوم.": "Unsupported file type.", "نُشرت المسودات للطلاب.": "Drafts published to students.", "نُقلت": "Moved", "هذه الصفحة للمشرف فقط": "This page is for admins only", "هذه العملية للمشرف فقط.": "This action is for admins only.", "وجدنا": "We found", "وقت النهاية يجب أن يكون بعد البداية.": "The end time must be after the start time.", "يبدأ من (اختياري)": "Starts on (optional)", "ينتهي في (اختياري)": "Ends on (optional)", "يوجد تعارض في المواعيد:": "There is a scheduling conflict:", "يوجد تعارض. صحّحه أو فعّل «اعتمد رغم التعارض».": "There is a conflict. Fix it or tick “Approve despite conflicts”.", "نشر": "Publish", "إخفاء": "Hide", "تعديل": "Edit", "تعديل محاضرة": "Edit lecture", "نُشرت للطلاب.": "Published to students.", "أُخفيت عن الطلاب.": "Hidden from students.", "حُفظ التعديل.": "Changes saved.", "أُضيفت المحاضرة.": "Lecture added.", "أُلغيت المحاضرة في هذا اليوم.": "Lecture cancelled for this day.", "نُقلت المحاضرة.": "Lecture moved.", "لا أخطاء ولا تعارض. يمكنك الاعتماد.": "No errors or conflicts. You can approve.", "راجع الصفوف المظللة.": "Review the highlighted rows.", "اعتُمد الجدول ونُشر للطلاب.": "Timetable approved and published to students.", "اعتُمد الجدول كمسودات. انشرها حين تكون جاهزة.": "Timetable approved as drafts. Publish when ready.", "لم نتعرّف على محاضرات في الملف. أضف الصفوف يدوياً أو الصق النص.": "No lectures recognised in the file. Add rows manually or paste the text.", "مكرّرة": "Duplicate", "نفس القاعة والوقت": "Same room and time", "تداخل في الوقت": "Time overlap", "الحالة": "Status", "الوقت": "Time", "الموعد الأصلي": "Original time", "الموعد الجديد": "New time", "الجدول غير مفعّل بعد.": "The timetable is not enabled yet.", "تحقق من اتصالك ثم أعد المحاولة.": "Check your connection and try again.", "حدث خطأ. حاول مرة أخرى.": "Something went wrong. Try again.", "مركز الإدارة": "Admin center", "إلغاء المحاضرة": "Cancel lecture"});
  Object.assign(FA,{"PDF أو PNG أو JPG أو WEBP، حتى 8 ميغابايت": "PDF، PNG، JPG یا WEBP، تا ۸ مگابایت", "PDF أو صورة للجدول. نستخرج المحاضرات، ثم تراجعها وتصححها قبل الاعتماد.": "PDF یا تصویر برنامه. درس‌ها را استخراج می‌کنیم، سپس پیش از تأیید بررسی و اصلاح می‌کنید.", "أو الصق نص الجدول": "یا متن برنامه را بچسبانید", "أيام الأسبوع": "روزهای هفته", "أُرجع الموعد الأصلي.": "زمان اصلی بازگردانده شد.", "إدارة الجدول": "مدیریت برنامه", "إدارة الجدول الجامعي": "مدیریت برنامه دانشگاه", "إرجاع الموعد الأصلي": "بازگرداندن زمان اصلی", "إضافة صف": "افزودن ردیف", "إضافة محاضرة": "افزودن جلسه", "إلغاء أو نقل محاضرة في يوم واحد دون تغيير بقية الأسابيع.": "لغو یا جابه‌جایی یک جلسه در یک روز بدون تغییر هفته‌های دیگر.", "إلغاء المحاضرة في هذا اليوم": "لغو جلسه در این روز", "إلى": "تا", "إلى الساعة": "ساعت پایان", "اختر اليوم.": "روز را انتخاب کنید.", "اختر ملف الجدول أو اسحبه هنا": "فایل برنامه را انتخاب کنید یا اینجا رها کنید", "استيراد الجدول من ملف": "وارد کردن برنامه از فایل", "استيراد من ملف": "وارد کردن از فایل", "اعتماد الجدول": "تأیید برنامه", "اعتمد رغم التعارض": "تأیید با وجود تداخل", "اكتب اسم المادة.": "نام درس را بنویسید.", "الأسبوع التالي": "هفته بعد", "الأسبوع الحالي": "هفته جاری", "الأسبوع السابق": "هفته قبل", "الإجراء": "اقدام", "البيانات غير مكتملة.": "اطلاعات ناقص است.", "التاريخ": "تاریخ", "التاريخ الجديد": "تاریخ جدید", "التاريخ غير صحيح.": "تاریخ نادرست است.", "التعديلات على تواريخ محددة": "تغییرات در تاریخ‌های مشخص", "التكرار": "تکرار", "الجدول الجامعي": "برنامه دانشگاه", "الجدول الجامعي | Medixa": "برنامه دانشگاه | Medixa", "الجدول الجامعي متاح لطلاب الكورس الثالث بعد تسجيل الدخول.": "برنامه دانشگاه پس از ورود برای دانشجویان ترم سوم در دسترس است.", "الجدول الجامعي متاح لطلاب الكورس الثالث فقط. إن كان كورسك الثالث فاختره من الإعدادات.": "برنامه دانشگاه فقط برای دانشجویان ترم سوم است. اگر ترم سوم هستید، آن را در تنظیمات انتخاب کنید.", "الجدول غير متاح لحسابك": "برنامه برای حساب شما در دسترس نیست", "الصف": "ردیف", "العرض الأسبوعي": "نمای هفتگی", "العنوان": "عنوان", "العودة للرئيسية": "بازگشت به خانه", "القاعة": "سالن", "القاعة الجديدة": "سالن جدید", "المحاضرات القادمة": "جلسات آینده", "المحاضرة لا تقع في هذا التاريخ.": "این جلسه در این تاریخ نیست.", "المسودات لا تظهر للطلاب حتى تُنشر": "پیش‌نویس‌ها تا انتشار به دانشجویان نشان داده نمی‌شوند", "الملف أكبر من 8 ميغابايت.": "فایل بزرگ‌تر از ۸ مگابایت است.", "الملف صورة ممسوحة. نقرؤه على الخادم…": "فایل تصویر اسکن‌شده است. در سرور خوانده می‌شود…", "الوقت غير صحيح.": "زمان نادرست است.", "اليوم": "روز", "انتهت الجلسة. سجّل الدخول مرة أخرى.": "نشست شما تمام شد. دوباره وارد شوید.", "بدل": "به‌جای", "بعض الصفوف ناقصة أو غير صحيحة (مظللة بالأحمر).": "برخی ردیف‌ها ناقص یا نادرست‌اند (با رنگ قرمز).", "تأكيد": "تأیید", "تاريخ النهاية قبل البداية.": "تاریخ پایان پیش از تاریخ شروع است.", "تحليل النص": "تحلیل متن", "تعديل موعد واحد": "تغییر یک جلسه", "تعديل موعد": "تغییر زمان", "تعديلات قادمة": "تغییرات آینده", "تعذّر تحميل الجدول": "بارگیری برنامه ممکن نشد", "تعذّر تحميل الجدول. حاول لاحقاً.": "بارگیری برنامه ممکن نشد. بعداً تلاش کنید.", "تعذّرت قراءة الملف على الخادم. جرّب صورة أوضح أو أدخل المحاضرات يدوياً.": "سرور نتوانست فایل را بخواند. تصویر واضح‌تری امتحان کنید یا جلسات را دستی وارد کنید.", "جارٍ الفحص…": "در حال بررسی…", "جارٍ قراءة الملف…": "در حال خواندن فایل…", "جدول قاعدة البيانات غير موجود بعد (migrations/0006_timetable.sql).": "جدول پایگاه داده هنوز وجود ندارد (migrations/0006_timetable.sql).", "حذف": "حذف", "حذف الصف": "حذف ردیف", "حذف المحاضرة نهائياً مع تعديلاتها؟": "این جلسه و تغییراتش برای همیشه حذف شود؟", "حسابك ليس حساب مشرف.": "حساب شما مدیر نیست.", "حفظ رغم التعارض": "ذخیره با وجود تداخل", "حُذفت المحاضرة.": "جلسه حذف شد.", "رسمي": "رسمی", "سجّل الدخول بحساب مشرف لإدارة الجدول.": "برای مدیریت برنامه با حساب مدیر وارد شوید.", "سجّل الدخول لرؤية الجدول": "برای دیدن برنامه وارد شوید", "صفوف ناقصة:": "ردیف‌های ناقص:", "طب عام": "پزشکی عمومی", "عرض الأسبوع كامل": "نمایش کل هفته", "عرض الطلاب": "نمای دانشجو", "عنوان المحاضرة": "عنوان جلسه", "فحص التعارض": "بررسی تداخل", "في موعدها": "طبق برنامه", "قراءة الصور غير مفعّلة على الخادم (Workers AI). استعمل PDF نصياً أو الصق النص أو أدخل المحاضرات يدوياً.": "خواندن تصویر در سرور فعال نیست (Workers AI). از PDF متنی استفاده کنید، متن را بچسبانید یا جلسات را دستی وارد کنید.", "كل": "هر", "كل أسبوع": "هر هفته", "لا اتصال بالإنترنت.": "اتصال اینترنت برقرار نیست.", "لا تعديلات على تواريخ محددة.": "تغییری در تاریخ‌های مشخص نیست.", "لا محاضرات": "جلسه‌ای نیست", "لا محاضرات بعد. أضف محاضرة أو استورد الجدول من ملف.": "هنوز جلسه‌ای نیست. جلسه‌ای اضافه کنید یا برنامه را از فایل وارد کنید.", "لا محاضرات غداً. هذه أقرب محاضرات:": "فردا جلسه‌ای نیست. نزدیک‌ترین جلسات:", "لا محاضرات غداً.": "فردا جلسه‌ای نیست.", "لا محاضرات منشورة خلال الأسبوع القادم.": "در هفته آینده جلسه منتشرشده‌ای نیست.", "لم تعد هذه المحاضرة موجودة.": "این جلسه دیگر وجود ندارد.", "مثال: الأحد 9:00-10:30 Pediatrics | Neonatal Medicine | د. أحمد | القاعة A": "مثال: یکشنبه 9:00-10:30 Pediatrics | Neonatal Medicine | دکتر احمد | سالن A", "محاضرات غداً": "جلسات فردا", "محاضرات لمرة واحدة": "جلسات یک‌باره", "محاضرة. راجعها وصحّح ما يلزم، ثم افحص التعارض واعتمد.": "جلسه. بررسی و اصلاح کنید، سپس تداخل را بررسی و تأیید کنید.", "مرة واحدة": "یک‌بار", "مسودات": "پیش‌نویس‌ها", "مسودة": "پیش‌نویس", "مع الصف": "با ردیف", "ملاحظة للطلاب (اختياري)": "یادداشت برای دانشجویان (اختیاری)", "ملاحظة": "یادداشت", "ملغاة": "لغو شده", "منقولة": "جابه‌جا شده", "من": "از", "من الساعة": "ساعت شروع", "منشورة": "منتشرشده", "منشورة للطلاب": "منتشرشده برای دانشجویان", "موعد معدّل": "زمان تغییرکرده", "نشر كل المسودات": "انتشار همه پیش‌نویس‌ها", "نشر مباشرة بعد الاعتماد": "انتشار فوری پس از تأیید", "نقلها (موعد أو قاعة أخرى)": "جابه‌جایی (زمان یا سالن دیگر)", "نوع الملف غير مدعوم.": "نوع فایل پشتیبانی نمی‌شود.", "نُشرت المسودات للطلاب.": "پیش‌نویس‌ها برای دانشجویان منتشر شد.", "نُقلت": "جابه‌جا شد", "هذه الصفحة للمشرف فقط": "این صفحه فقط برای مدیر است", "هذه العملية للمشرف فقط.": "این کار فقط برای مدیر است.", "وجدنا": "یافتیم", "وقت النهاية يجب أن يكون بعد البداية.": "زمان پایان باید بعد از شروع باشد.", "يبدأ من (اختياري)": "شروع از (اختیاری)", "ينتهي في (اختياري)": "پایان در (اختیاری)", "يوجد تعارض في المواعيد:": "تداخل زمانی وجود دارد:", "يوجد تعارض. صحّحه أو فعّل «اعتمد رغم التعارض».": "تداخل وجود دارد. اصلاح کنید یا «تأیید با وجود تداخل» را فعال کنید.", "نشر": "انتشار", "إخفاء": "پنهان کردن", "تعديل": "ویرایش", "تعديل محاضرة": "ویرایش جلسه", "نُشرت للطلاب.": "برای دانشجویان منتشر شد.", "أُخفيت عن الطلاب.": "از دانشجویان پنهان شد.", "حُفظ التعديل.": "تغییرات ذخیره شد.", "أُضيفت المحاضرة.": "جلسه اضافه شد.", "أُلغيت المحاضرة في هذا اليوم.": "جلسه در این روز لغو شد.", "نُقلت المحاضرة.": "جلسه جابه‌جا شد.", "لا أخطاء ولا تعارض. يمكنك الاعتماد.": "خطا یا تداخلی نیست. می‌توانید تأیید کنید.", "راجع الصفوف المظللة.": "ردیف‌های رنگی را بررسی کنید.", "اعتُمد الجدول ونُشر للطلاب.": "برنامه تأیید و برای دانشجویان منتشر شد.", "اعتُمد الجدول كمسودات. انشرها حين تكون جاهزة.": "برنامه به‌صورت پیش‌نویس تأیید شد. هر وقت آماده بود منتشر کنید.", "لم نتعرّف على محاضرات في الملف. أضف الصفوف يدوياً أو الصق النص.": "جلسه‌ای در فایل شناخته نشد. ردیف‌ها را دستی اضافه کنید یا متن را بچسبانید.", "مكرّرة": "تکراری", "نفس القاعة والوقت": "همان سالن و زمان", "تداخل في الوقت": "تداخل زمانی", "الحالة": "وضعیت", "الوقت": "زمان", "الموعد الأصلي": "زمان اصلی", "الموعد الجديد": "زمان جدید", "الجدول غير مفعّل بعد.": "برنامه هنوز فعال نیست.", "تحقق من اتصالك ثم أعد المحاولة.": "اتصال را بررسی و دوباره تلاش کنید.", "حدث خطأ. حاول مرة أخرى.": "خطایی رخ داد. دوباره تلاش کنید.", "مركز الإدارة": "مرکز مدیریت", "إلغاء المحاضرة": "لغو جلسه"});
  // عنوان حقل الاسم بلا (بالإنجليزية) (2026-10-20)
  Object.assign(EN,{"الاسم الكامل كما في الجامعة": "Full name as in university records"});
  Object.assign(FA,{"الاسم الكامل كما في الجامعة": "نام کامل مطابق دانشگاه"});
  Object.assign(EN,{"أفضل 10 طلاب في الكورس": "Top 10 students in this semester"});
  Object.assign(FA,{"أفضل 10 طلاب في الكورس": "۱۰ دانشجوی برتر این ترم"});
  Object.assign(EN,{"معدلك في الكورس": "Your course average", "ترتيبك بين زملائك": "Your rank among classmates", "لا يظهر معدلك ولا ترتيبك لأن إحدى موادك بلا درجة أو «غائب».": "Your average and rank are not shown because one of your subjects has no grade or is marked absent.", "المعدل متوسط درجات المواد التي رُفعت درجاتها حتى الآن، وقد يتغير عند رفع مواد جديدة.": "The average covers the subjects uploaded so far and may change when new subjects are added."});
  Object.assign(FA,{"معدلك في الكورس": "معدل شما در این ترم", "ترتيبك بين زملائك": "رتبه شما بین همکلاسی‌ها", "لا يظهر معدلك ولا ترتيبك لأن إحدى موادك بلا درجة أو «غائب».": "معدل و رتبه شما نمایش داده نمی‌شود زیرا یکی از درس‌های شما نمره ندارد یا غایب است.", "المعدل متوسط درجات المواد التي رُفعت درجاتها حتى الآن، وقد يتغير عند رفع مواد جديدة.": "معدل میانگین درس‌هایی است که نمره‌شان تاکنون بارگذاری شده و با افزوده شدن درس‌های جدید ممکن است تغییر کند."});
  var D = lang === "en" ? EN : lang === "fa" ? FA : {};

  // أسماء المواد والأقسام من البيانات نفسها. في الفارسية تُستخدم nameFa إن وُجد، وإلا الاسم الإنجليزي
  try {
    COURSES.forEach(function (c) {
      if (!c.nameAr) return;
      if (lang === "en") D[c.nameAr] = c.name;
      if (lang === "fa") D[c.nameAr] = c.nameFa || c.name;
    });
    if (lang === "en") {
      CATEGORIES.forEach(function (c) { if (c.nameEn) D[c.name] = c.nameEn; });
      SEMESTERS.forEach(function (s) { if (s.nameEn) D[s.name] = s.nameEn; });
    }
  } catch (e) {}

  var KEYS = Object.keys(D).sort(function (a, b) { return b.length - a.length; });
  var AR = /[\u0600-\u06FF]/;
  function faLetters(t) { return t.replace(/ي/g, "ی").replace(/ك/g, "ک"); }

  function n(x, one, many) { return x + " " + (+x === 1 ? one : many); }
  var W = lang === "fa"
    ? { subj: ["درس", "درس"], lec: ["جلسه", "جلسه"], file: ["فایل", "فایل"], day: ["روز", "روز"],
        of: " از ", read: " خوانده‌شده", sep: "، ", grade: "نمره", th: "نظری", pr: "عملی", results: "نتایج: ",
        readOf: function (a, b, c) { return a + " از " + b + " را خوانده‌اید" + (c ? "، " + c : ""); } }
    : { subj: ["subject", "subjects"], lec: ["lecture", "lectures"], file: ["file", "files"], day: ["day", "days"],
        of: " of ", read: " read", sep: ", ", grade: "Grade", th: "theory", pr: "practical", results: "Results: ",
        readOf: function (a, b, c) { return "Read " + a + " of " + b + (c ? ", " + c : ""); } };
  var RX = [
    [/^مادة واحدة$/, function () { return n(1, W.subj[0], W.subj[1]); }],
    [/^مادتان$/, function () { return n(2, W.subj[0], W.subj[1]); }],
    [/^(\d+) (?:مواد|مادة)$/, function (m) { return n(m[1], W.subj[0], W.subj[1]); }],
    [/^محاضرة واحدة$/, function () { return n(1, W.lec[0], W.lec[1]); }],
    [/^محاضرت(?:ان|ين)$/, function () { return n(2, W.lec[0], W.lec[1]); }],
    [/^(\d+) (?:محاضرات|محاضرة)$/, function (m) { return n(m[1], W.lec[0], W.lec[1]); }],
    [/^ملف واحد$/, function () { return n(1, W.file[0], W.file[1]); }],
    [/^ملفان$/, function () { return n(2, W.file[0], W.file[1]); }],
    [/^(\d+) (?:ملفات|ملفاً)$/, function (m) { return n(m[1], W.file[0], W.file[1]); }],
    [/^(\d+) (?:أيام|يوماً)$/, function (m) { return n(m[1], W.day[0], W.day[1]); }],
    [/^(\d+) من (\d+) مقروءة$/, function (m) { return m[1] + W.of + m[2] + W.read; }],
    [/^قرأت (\d+) من (.+?)(?:، (.+))?$/, function (m) { return W.readOf(m[1], tr(m[2]), m[3] ? tr(m[3]) : ""); }],
    [/^الدرجة ([\d.]+) \(نظري ([\d.]+)، عملي ([\d.]+)\)$/, function (m) { return W.grade + " " + m[1] + " (" + W.th + " " + m[2] + W.sep + W.pr + " " + m[3] + ")"; }],
    [/^الدرجة ([\d.]+)$/, function (m) { return W.grade + " " + m[1]; }],
    [/^النتائج: (.+)$/, function (m) { return W.results + m[1].split("، ").map(tr).join(W.sep); }],
    [/^النطق: (.+)$/, function (m) { return (lang === "fa" ? "تلفظ: " + faLetters(m[1]) : "Pronunciation: " + m[1]); }],
    [/^(.+) \| Medixa$/, function (m) { return tr(m[1]) + " | Medixa"; }]
  ];

  function tr(str) {
    if (lang === "ar" || !str || !AR.test(str)) return str;
    var lead = str.match(/^\s*/)[0], tail = str.match(/\s*$/)[0], core = str.trim();
    var out = D[core];
    if (out === undefined) {
      for (var i = 0; i < RX.length; i++) {
        var m = core.match(RX[i][0]);
        if (m) { out = RX[i][1](m); break; }
      }
    }
    if (out === undefined) {
      out = core;
      KEYS.forEach(function (k) { if (out.indexOf(k) !== -1) out = out.split(k).join(D[k]); });
      if (lang === "en") out = out.replace(/،/g, ",").replace(/؟/g, "?");
      else out = faLetters(out);
    }
    return lead + out + tail;
  }

  // يُحفظ ما تُرجم حتى لا يُترجم مرة ثانية (مهم للفارسية لأنها بنفس الحروف)
  var done = typeof WeakMap === "function" ? new WeakMap() : null;
  var ATTRS = ["aria-label", "placeholder", "title", "alt"];
  function node(x) {
    if (x.nodeType === 3) {
      var p = x.parentNode;
      if (!p || p.nodeName === "SCRIPT" || p.nodeName === "STYLE" || (p.closest && p.closest("[data-i18n-skip]"))) return;
      if (done && done.get(x) === x.nodeValue) return;
      if (AR.test(x.nodeValue)) { var v = tr(x.nodeValue); if (v !== x.nodeValue) x.nodeValue = v; }
      if (done) done.set(x, x.nodeValue);
    } else if (x.nodeType === 1) {
      if (x.hasAttribute("data-i18n-skip")) return;
      ATTRS.forEach(function (a) {
        if (!x.hasAttribute(a)) return;
        var v = x.getAttribute(a), key = "i18n" + a;
        if (x[key] === v) return;
        if (AR.test(v)) { v = tr(v); x.setAttribute(a, v); }
        x[key] = v;
      });
      for (var c = x.firstChild; c; c = c.nextSibling) node(c);
    }
  }

  Object.assign(EN,{"إخفاء الجدول": "Hide timetable", "إظهار الجدول الجامعي": "Show university timetable", "التقويم والامتحانات": "Calendar & exams", "الامتحانات القادمة": "Upcoming exams", "الامتحانات السابقة": "Past exams", "إضافة امتحان": "Add exam", "تعديل امتحان": "Edit exam", "لا امتحانات قادمة.": "No upcoming exams.", "الشهر السابق": "Previous month", "الشهر التالي": "Next month", "اسم المادة": "Subject name", "الوقت (اختياري)": "Time (optional)", "القاعة (اختيارية)": "Room (optional)", "ملاحظة (اختيارية)": "Note (optional)", "نظري": "Theory", "عملي": "Practical", "اختبار قصير": "Quiz", "الامتحانات غير مفعّلة بعد.": "Exams are not enabled yet.", "التاريخ غير صحيح.": "The date is not valid.", "اكتب اسم المادة.": "Write the subject name.", "تعذّر الحفظ. حاول لاحقاً.": "Could not save. Try again later.", "حذف هذا الامتحان؟": "Delete this exam?", "تعذّر الحذف. حاول لاحقاً.": "Could not delete. Try again later.", "سجّل الدخول لرؤية الامتحانات": "Sign in to see the exams", "التقويم والامتحانات متاحان لطلاب الكورس الثالث بحساب مسجّل.": "The calendar and exams are available to third-course students with a signed-in account.", "الامتحانات غير متاحة لحسابك": "Exams are not available for your account", "التقويم والامتحانات متاحان لطلاب الكورس الثالث. غيّر كورسك من الإعدادات إن كان ذلك خطأ.": "The calendar and exams are for third-course students. Change your course in Settings if this is a mistake.", "تعذّر تحميل الامتحانات": "Could not load the exams"});
  Object.assign(FA,{"إخفاء الجدول": "پنهان کردن جدول", "إظهار الجدول الجامعي": "نمایش جدول دانشگاه", "التقويم والامتحانات": "تقویم و امتحانات", "الامتحانات القادمة": "امتحانات پیش رو", "الامتحانات السابقة": "امتحانات گذشته", "إضافة امتحان": "افزودن امتحان", "تعديل امتحان": "ویرایش امتحان", "لا امتحانات قادمة.": "امتحان پیش رویی نیست.", "الشهر السابق": "ماه قبل", "الشهر التالي": "ماه بعد", "اسم المادة": "نام درس", "الوقت (اختياري)": "ساعت (اختیاری)", "القاعة (اختيارية)": "سالن (اختیاری)", "ملاحظة (اختيارية)": "یادداشت (اختیاری)", "نظري": "تئوری", "عملي": "عملی", "اختبار قصير": "آزمون کوتاه", "الامتحانات غير مفعّلة بعد.": "امتحانات هنوز فعال نشده است.", "التاريخ غير صحيح.": "تاریخ معتبر نیست.", "اكتب اسم المادة.": "نام درس را بنویسید.", "تعذّر الحفظ. حاول لاحقاً.": "ذخیره نشد. بعداً دوباره تلاش کنید.", "حذف هذا الامتحان؟": "این امتحان حذف شود؟", "تعذّر الحذف. حاول لاحقاً.": "حذف نشد. بعداً دوباره تلاش کنید.", "سجّل الدخول لرؤية الامتحانات": "برای دیدن امتحانات وارد شوید", "التقويم والامتحانات متاحان لطلاب الكورس الثالث بحساب مسجّل.": "تقویم و امتحانات برای دانشجویان ترم سوم با حساب واردشده در دسترس است.", "الامتحانات غير متاحة لحسابك": "امتحانات برای حساب شما در دسترس نیست", "التقويم والامتحانات متاحان لطلاب الكورس الثالث. غيّر كورسك من الإعدادات إن كان ذلك خطأ.": "تقویم و امتحانات برای دانشجویان ترم سوم است. اگر اشتباه است ترم خود را از تنظیمات تغییر دهید.", "تعذّر تحميل الامتحانات": "بارگذاری امتحانات ممکن نشد"});
  Object.assign(EN,{"اختر كورسك أولاً": "Choose your course first", "اختر كورسك من الصفحة الرئيسية ثم عد إلى الدردشة.": "Choose your course on the home page, then come back to the chat."});
  Object.assign(FA,{"اختر كورسك أولاً": "ابتدا ترم خود را انتخاب کنید", "اختر كورسك من الصفحة الرئيسية ثم عد إلى الدردشة.": "ترم خود را در صفحه اصلی انتخاب کنید و سپس به گفتگو برگردید."});
  Object.assign(EN,{"اليوم والتاريخ": "Day and date", "وقت البدء": "Start time", "مكان الامتحان": "Exam location", "ملاحظات الامتحان": "Exam notes", "لم يُحدَّد بعد": "Not set yet"});
  Object.assign(FA,{"اليوم والتاريخ": "روز و تاریخ", "وقت البدء": "ساعت شروع", "مكان الامتحان": "محل امتحان", "ملاحظات الامتحان": "توضیحات امتحان", "لم يُحدَّد بعد": "هنوز مشخص نشده"});
  Object.assign(EN,{"محاضرات المادة": "Subject lectures", "إضافة إلى التقويم": "Add to calendar", "إرسال تذكير": "Send reminder", "إرسال تذكير بهذا الامتحان لأجهزة الطلاب؟": "Send a reminder about this exam to the students' devices?", "أُرسل التذكير. عدد الأجهزة:": "Reminder sent. Devices:", "تعذّر إرسال التذكير. حاول لاحقاً.": "Could not send the reminder. Try again later.", "إرسال إشعار للطلاب بهذا الامتحان": "Notify students about this exam", "الامتحان القادم": "Next exam", "نسخ هذا الأسبوع إلى القادم": "Copy this week to next week", "نسخ محاضرات هذا الأسبوع إلى الأسبوع القادم؟": "Copy this week's lectures to next week?", "نشرها مباشرة للطلاب؟ (إلغاء = تبقى مسودات للمراجعة)": "Publish them to students now? (Cancel = keep as drafts for review)", "تم النسخ:": "Copied:", "موجودة سابقاً": "already there", "لا محاضرات بتاريخ محدد في هذا الأسبوع.": "No dated lectures this week."});
  Object.assign(FA,{"محاضرات المادة": "جلسات درس", "إضافة إلى التقويم": "افزودن به تقویم", "إرسال تذكير": "ارسال یادآوری", "إرسال تذكير بهذا الامتحان لأجهزة الطلاب؟": "یادآوری این امتحان به دستگاه‌های دانشجویان ارسال شود؟", "أُرسل التذكير. عدد الأجهزة:": "یادآوری ارسال شد. تعداد دستگاه‌ها:", "تعذّر إرسال التذكير. حاول لاحقاً.": "ارسال یادآوری ممکن نشد. بعداً دوباره تلاش کنید.", "إرسال إشعار للطلاب بهذا الامتحان": "اطلاع‌رسانی این امتحان به دانشجویان", "الامتحان القادم": "امتحان بعدی", "نسخ هذا الأسبوع إلى القادم": "کپی این هفته به هفته بعد", "نسخ محاضرات هذا الأسبوع إلى الأسبوع القادم؟": "جلسات این هفته به هفته بعد کپی شود؟", "نشرها مباشرة للطلاب؟ (إلغاء = تبقى مسودات للمراجعة)": "مستقیم برای دانشجویان منتشر شود؟ (لغو = پیش‌نویس برای بازبینی)", "تم النسخ:": "کپی شد:", "موجودة سابقاً": "از قبل موجود", "لا محاضرات بتاريخ محدد في هذا الأسبوع.": "این هفته جلسه‌ای با تاریخ مشخص نیست."});
  Object.assign(EN,{"⬇ حفظ ملفات المادة للعمل بلا إنترنت": "⬇ Save this subject's files for offline use"});
  Object.assign(FA,{"⬇ حفظ ملفات المادة للعمل بلا إنترنت": "⬇ ذخیره فایل‌های درس برای کار آفلاین"});
  Object.assign(EN,{"مختبر التشريح": "Anatomy Lab", "تدرّب على التشريح بنماذج ثلاثية الأبعاد": "Practise anatomy with 3D models", "عظام · مفاصل · عضلات · أعصاب · أوعية · دماغ": "Bones · joints · muscles · nerves · vessels · brain", "افتح المختبر": "Open the lab", "للمشرف فقط: الرابط خاص ولا يفتح للطلاب بعد": "Admin only: the link is private and does not open for students yet", "للمشرف فقط: البطاقة موقوفة من الإعداد": "Admin only: the card is turned off in settings", "للمشرف فقط: تعذّر الوصول إلى الرابط": "Admin only: the link could not be reached"});
  Object.assign(FA,{"مختبر التشريح": "آزمایشگاه آناتومی", "تدرّب على التشريح بنماذج ثلاثية الأبعاد": "تمرین آناتومی با مدل‌های سه‌بعدی", "عظام · مفاصل · عضلات · أعصاب · أوعية · دماغ": "استخوان · مفصل · عضله · عصب · رگ · مغز", "افتح المختبر": "باز کردن آزمایشگاه", "للمشرف فقط: الرابط خاص ولا يفتح للطلاب بعد": "فقط مدیر: پیوند خصوصی است و هنوز برای دانشجویان باز نمی‌شود", "للمشرف فقط: البطاقة موقوفة من الإعداد": "فقط مدیر: کارت در تنظیمات خاموش است", "للمشرف فقط: تعذّر الوصول إلى الرابط": "فقط مدیر: دسترسی به پیوند ممکن نشد"});
  Object.assign(EN,{"أسئلة السنوات السابقة": "Past exam questions", "ابدأ الاختبار": "Start the quiz", "سؤال": "questions"});
  Object.assign(FA,{"أسئلة السنوات السابقة": "پرسش‌های امتحان‌های پیشین", "ابدأ الاختبار": "شروع آزمون", "سؤال": "پرسش"});
  I18N.t = tr;
  I18N.set = function (l) {
    if (!LANGS[l]) return;
    try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {}
    location.reload();
  };
  I18N.apply = function () {
    var root = document.documentElement;
    root.lang = lang;
    root.dir = LANGS[lang];
    if (lang === "ar") return;
    node(document.body);
    document.title = tr(document.title);
    var md = document.querySelector('meta[name="description"]');
    if (md) md.content = tr(md.content);
    if (window.MutationObserver) {
      new MutationObserver(function (list) {
        list.forEach(function (r) {
          if (r.type === "characterData") node(r.target);
          else r.addedNodes.forEach(node);
        });
        document.title = tr(document.title);
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  };
})();

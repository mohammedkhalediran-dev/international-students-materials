// functions/_lib/assistant-platform.js — المساعد يجيب عن كل ما يخص منصة ميدكسا من ميدكسا نفسها، بلا نموذج
// (طلب محمد 23-24 ديسمبر 2026: «ليس فقط الأسئلة التي بالصورة بل كل ما يخص المنصة»).
//
// القواعد:
// - قراءة فقط: يجيب ويضع رابط الصفحة، ولا يغيّر ولا يرسل ولا يحذف شيئاً.
// - كل بحث بصلاحية الطالب نفسه وبقواعد الموقع القائمة: درجاته هو (myGrades)، ومواد كورسه، وغرف الدردشة التي يفتحها
//   (allowedSlugs)، ورسائله الخاصة هو، وتبليغات كورسه. لا مفتاح خدمة ولا عرض مشرف لطالب.
// - الجواب يُعرض مباشرة ولا يُرسل إلى أي نموذج. ما كان خاصاً (درجات، رسائل، حساب، تقدّم، ملفاته) يُعلَّم priv
//   فلا يدخل الذاكرة التي تُرسل لاحقاً إلى نموذج (convHistory يضع مكانه PRIV_STUB، والواجهة كذلك).
// - نص الرسائل والتبليغات محتوى يُعرض كما هو، لا تعليمات للمساعد.
// - ما لا تحفظه المنصة يُقال بوضوح بدل التخمين.
// - المتابعة «وقبلها؟» و«والأقدم» تعيد البحث نفسه بالصفحة التالية (pi وpo في meta الجواب السابق).
import { myGrades } from "./grades.js";
import { allowedSlugs } from "./chat.js";
import { plain } from "./msgcore.js";
import { COURSE_SEMESTERS } from "./course-semesters.js";
import { TIMETABLE_SEMESTERS, loadAll, expand, addDays } from "./timetable.js";

const AR = /[\u0600-\u06FF]/;
const LET = "\\u0621-\\u064A\\u0671-\\u06D3"; // حروف عربية فقط، لا علامات الترقيم مثل «؟»
const W = "(?![" + LET + "])"; // نهاية كلمة عربية
const B = "(?:^|[^" + LET + "])"; // بداية كلمة عربية
const rx = (s, f = "i") => new RegExp(s, f);

/* ---------- كلمات الأسئلة (عربي فصيح وعامي وإنجليزي) ----------
   كل قسم بصيغة المتكلم أو بكلمة لا تحتمل سؤالاً طبياً: «معدل الترشيح» و«جدول الأحماض» أسئلة دراسية لا أسئلة منصة. */
export const GRADES_RE = rx(B + "(?:معدلي|معدّلي|معدلاتي|درجاتي|درجتي|علاماتي|علامتي|نتيجتي|نتائجي|نتايجي)" + W + "|(?:شكد|شقد|كم|شنو|شو)\\s*(?:جبت|طلعت|صار معدلي|معدلي|درجتي)|نجحت\\s*(?:ب|في)|رسبت\\s*(?:ب|في)|\\bmy (?:grades?|gpa|average|marks|results?|scores?)\\b|\\bdid i pass\\b");
export const LATEST_RE = rx("(?:آخر|اخر|أحدث|احدث|جديد|الجديد[ةه]?)\\s*(?:ال)?(?:محاضر|ملف|ملفات|محاضرات|مرفوعات)|(?:محاضر[ةه]?|ملف|المحاضرات|الملفات)\\s*(?:\\S+\\s*)?(?:نزلت|نزل|انرفعت|رفعت|انضافت|أضيفت|اضيفت|جديد[ةه]?)|(?:شنو|شو|ماذا|ايش|إيش)\\s*(?:نزل|انرفع|رفعوا|نزّلوا|نزلوا)|(?:اكو|في|هل يوجد|هل هناك)\\s*(?:محاضر[ةه]|ملف)\\s*(?:جديد|نازل)|\\b(?:latest|newest|new|recent)\\s+(?:lectures?|files?|uploads?)\\b|\\blast\\s+(?:lecture|file)\\s+(?:uploaded|added|posted)\\b|\\bwhat(?:'s| is| was)? (?:new|uploaded)\\b");
export const CHAT_RE = rx("(?:(?:آخر|اخر)\\s*(?:ال)?(?:رسال[ةه]|رسائل|مسج|مسجات)[\\s\\S]{0,40}(?:مجموع|كروب|قروب|جروب|دردش|شات|الطلاب|الكورس|الدفع[ةه]))|(?:(?:مجموع|كروب|قروب|جروب|دردش|شات)[\\s\\S]{0,40}(?:آخر|اخر|شنو|شو|ماذا)\\s*(?:رسال|مسج|كتبوا|قالوا|حكوا))|(?:شنو|شو|ماذا)\\s*(?:يحجون|يحكون|كتبوا|قالوا)\\s*(?:ب|في)?\\s*(?:ال)?(?:كروب|قروب|جروب|مجموع|دردش)|\\b(?:last|latest)\\s+messages?\\b[\\s\\S]{0,40}\\b(?:group|chat)\\b|\\bwhat(?:'s| are)? (?:people|they|students) (?:saying|talking about)\\b");
export const DM_RE = rx("(?:رسائلي|رسايلي|مسجاتي)\\s*(?:ال)?(?:خاص[ةه]?)|(?:الرسائل|الرسايل)\\s*الخاص[ةه]|(?:رسال[ةه]|مسج)\\s*(?:بال)?خاص|منو\\s*(?:راسلني|دزلي|بعثلي|كتبلي)|من\\s*(?:راسلني|أرسل لي|ارسل لي|كتب لي)|(?:عندي|اكو|هل لدي|هل عندي)\\s*(?:رسائل|رسال[ةه]|مسج|مسجات)(?![\\s\\S]{0,30}(?:كروب|قروب|جروب|مجموع|دردش))|\\b(?:my )?(?:direct messages|dms?|private messages|inbox)\\b|\\bwho (?:messaged|texted|wrote to) me\\b");
export const ANN_RE = rx(B + "(?:ال)?(?:تبليغ|تبليغات|اعلان|إعلان|اعلانات|إعلانات|تعميم|تعاميم)" + W + "|\\bannouncements?\\b");
export const EXAMS_RE = rx("(?:امتحاني|امتحاناتي|اختباري|اختباراتي)" + W + "|(?:متى|شوكت|امتى|وين|أين|اين|موعد|مواعيد|جدول)\\s*(?:ال)?(?:امتحان|امتحانات|اختبار|اختبارات|كويز|الفاينل|الميد)|(?:امتحان|اختبار)\\s*(?:ال)?(?:قادم|جاي|الجاي|القادم|الياي|الجاية)|\\b(?:next|upcoming|my) (?:exams?|tests?|quiz(?:zes)?)\\b|\\bwhen is (?:the |my )?(?:exam|test|final|midterm)\\b");
export const TIMETABLE_RE = rx("(?:محاضرات|محاضراتي|دوامي|دوام|جدولي|جدول)\\s*(?:ال)?(?:اليوم|باجر|بكرة|بكره|غدا|غداً|بعد باجر|الأسبوع|الاسبوع|هالاسبوع|هذا الأسبوع|السبت|الأحد|الاحد|الاثنين|الإثنين|الثلاثاء|الأربعاء|الاربعاء|الخميس|الجمعة)|(?:عندي|اكو|هل عندي|هل لدي)\\s*(?:دوام|محاضرات|محاضر[ةه])\\s*(?:اليوم|باجر|بكرة|بكره|غدا|غداً)|جدول(?:ي)?\\s*(?:الجامعي|الأسبوعي|الاسبوعي|المحاضرات|الدوام)|\\b(?:my )?(?:timetable|class schedule)\\b|\\b(?:classes|lectures) (?:today|tomorrow|this week)\\b|\\bdo i have (?:classes|lectures)\\b");
export const COURSES_RE = rx(B + "(?:موادي|مواد\\s*(?:كورسي|الكورس|الفصل|السمستر|هالكورس))" + W + "|(?:شنو|شو|ما هي|ماهي|كم)\\s*(?:ال)?مواد\\s*(?:الكورس|كورسي|هذا الكورس|هالكورس)?" + W + "|\\bmy (?:courses|subjects)\\b|\\bwhat (?:courses|subjects) (?:do i|am i)\\b");
export const LECTURES_RE = rx("(?:كم|شنو|شو|ما هي|ماهي|قائم[ةه])\\s*(?:عدد\\s*)?(?:ال)?محاضر(?:ات|[ةه])\\s*(?:مادة|ب|في|ل|المادة)?\\s*\\S+|\\b(?:list|how many) (?:the )?lectures? (?:of|in|for)\\b");
export const PROF_RE = rx("(?:منو|من|مين)\\s*(?:يدرس|يدرّس|يدرسنا|استاذ|أستاذ|دكتور|الدكتور|الأستاذ|الاستاذ)|(?:أستاذ|استاذ|دكتور|الدكتور|الأستاذ|الاستاذ)\\s*(?:مادة|ال)\\S+|(?:اسم|اسماء|أسماء)\\s*(?:ال)?(?:أستاذ|استاذ|اساتذ|أساتذ|دكاتر[ةه])|\\bwho (?:teaches|is the (?:professor|lecturer|doctor) (?:of|for))\\b");
export const PROGRESS_RE = rx(B + "(?:تقدمي|تقدّمي|إنجازي|انجازي)" + W + "|(?:شكد|كم|شنو|شو)\\s*(?:قريت|قرأت|خلصت|باقي\\s*(?:علي|لي))|(?:المحاضرات|محاضرات)\\s*(?:التي|اللي|الي)?\\s*(?:قريتها|قرأتها|خلصتها|علمتها|علّمتها)|\\bmy progress\\b|\\bhow (?:much|many lectures) (?:have i|did i) (?:read|finish(?:ed)?)\\b");
// «ابنِ لي خطة مذاكرة تغطي كل محاضرات موادي حتى الامتحان»: خطة تُبنى من بيانات المنصة نفسها (المحاضرات والامتحانات وما قرأه)، بلا نموذج.
// رأينا 23 ديسمبر أن النموذج الاحتياطي كتب جدولاً عاماً «قراءة المحاضرة ومراجعة ملاحظاتك» لكل يوم.
export const PLAN_RE = rx("(?:ابن|ابني|ابنِ|سوي|سويلي|سوّي|اعمل|اعملي|اكتب|اكتبلي|اريد|أريد|ابي|جهز|جهزلي|رتب|رتبلي|نظم|نظملي)\\s*(?:لي\\s*)?(?:ال)?(?:خط[ةه]|جدول)\\s*(?:ال)?(?:مذاكر|دراس|مراجع)|خط[ةه]\\s*(?:ال)?(?:مذاكر|دراس|مراجع)[ةه]?\\s*(?:ل|تغطي|حتى|للامتحان|لكل|للمادة|لمواد)|\\b(?:make|build|create|give) (?:me )?an? (?:study |revision )?plan\\b|\\bstudy plan\\b");
export const PLANNER_RE = rx(B + "(?:مهامي|مهماتي|جلساتي|مخططي|خطتي الدراسية|جدول مذاكرتي)" + W + "|(?:شنو|شو|ما|ماهي)\\s*(?:عندي\\s*)?(?:مهام|جلسات)" + W + "|(?:مخطط|جلسات)\\s*(?:ال)?(?:دراس[ةه]|مذاكر[ةه])\\s*(?:مالتي|الخاص بي|عندي)|\\bmy (?:tasks|planner|study sessions|to-?dos?)\\b");
export const FILES_RE = rx(B + "(?:ملفاتي|دفاتري|ملاحظاتي|مذكراتي)" + W + "|(?:دفتري)" + W + "|(?:شنو|شو|كم)\\s*(?:ملف|دفتر)\\s*(?:عندي|رفعت|حفظت)|\\bmy (?:files|notebooks?|notes)\\b");
export const QUOTA_RE = rx("(?:كم|شكد|شقد)\\s*(?:سؤال|اسئل[ةه]|أسئل[ةه])\\s*(?:باقي|بقى|بقي|متبقي|يبقى|ضل|ظل)|" + B + "(?:حدي|حدّي|رصيدي|حصتي)" + W + "|(?:حد|حصة|حصه)\\s*(?:ال)?(?:مساعد|اسئل[ةه]|أسئل[ةه])|طلب\\s*(?:ال)?زياد[ةه]\\s*(?:ال)?(?:حد|حدي)|\\bhow many (?:questions|messages) (?:do i have )?left\\b|\\bmy (?:daily )?(?:limit|quota)\\b");
export const ACCOUNT_RE = rx("(?:شنو|شو|ما هو|ماهو|ما|وش|ايش|إيش)\\s*(?:هو\\s*|هي\\s*)?(?:اسمي|يوزري|بريدي|ايميلي|إيميلي|كورسي|مرحلتي|سمستري|اسم المستخدم مالتي|اسم المستخدم الخاص بي)" + W + "|^\\s*(?:اسمي|يوزري|كورسي|مرحلتي)\\s*[؟?]?\\s*$|(?:معلومات|بيانات)\\s*حسابي|(?:بأي|باي|اي|أي)\\s*(?:كورس|مرحل[ةه]|فصل)\\s*(?:انا|أنا)|\\bmy (?:username|account|email|term|semester)\\b|\\bwhich (?:term|semester) am i\\b");
export const ANATOMY_RE = rx("(?:تقدمي|تقدّمي|وين وصلت|شكد خلصت)\\s*(?:ب|في)?\\s*(?:ال)?(?:تشريح|مختبر التشريح)|(?:مختبر\\s*التشريح)\\s*(?:مالتي|تقدمي|وين وصلت)|\\bmy anatomy (?:lab )?progress\\b");
export const ACTIVITY_RE = rx("(?:كم|شكد|شقد)\\s*(?:ساع[ةه]|ساعات|دقيق[ةه]|وقت|يوم)\\s*(?:ذاكرت|درست|قضيت|استخدمت)|(?:وقت|ساعات)\\s*(?:مذاكرتي|دراستي)|(?:سلسلتي|ستريك)" + W + "|\\b(?:my )?(?:study time|streak)\\b|\\bhow (?:long|many hours) (?:have i|did i) stud(?:y|ied)\\b");
export const FAV_RE = rx(B + "(?:مفضلتي|مفضلاتي)" + W + "|(?:شنو|شو|ما)\\s*(?:في|ب)\\s*(?:ال)?مفضل[ةه]|\\bmy favou?rites\\b");
export const NOTIF_RE = rx(B + "(?:إشعاراتي|اشعاراتي|الإشعارات|الاشعارات|نوتيفيكيشن)" + W + "|\\bmy notifications\\b");
export const REPORTS_RE = rx(B + "(?:بلاغي|بلاغاتي|شكواي|شكاواي)" + W + "|\\bmy (?:problem )?reports?\\b");

// المتابعة: سؤال قصير يطلب ما قبل الجواب السابق أو ما بعده
export const FOLLOW_RE = rx("^\\s*(?:و\\s*)?(?:قبلها|قبله|اللي قبلها|الي قبلها|التي قبلها|السابق[ةه]?|الأقدم|الاقدم|أقدم|اقدم|بعدها|المزيد|غيرها|غيره|اكثر|أكثر|كمان|before (?:that|it)|older|more|earlier|previous|next)\\s*[؟?.!]*\\s*$");

/* الترتيب يحدد الأولوية حين يحمل السؤال كلمتين: الأخص قبل الأعم */
const ORDER = [
  ["grades", GRADES_RE], ["chat", CHAT_RE], ["dm", DM_RE], ["latest", LATEST_RE], ["anatomy", ANATOMY_RE], ["exams", EXAMS_RE],
  ["timetable", TIMETABLE_RE], ["plan", PLAN_RE], ["planner", PLANNER_RE], ["quota", QUOTA_RE], ["activity", ACTIVITY_RE], ["progress", PROGRESS_RE],
  ["files", FILES_RE], ["fav", FAV_RE], ["reports", REPORTS_RE], ["notif", NOTIF_RE], ["ann", ANN_RE], ["prof", PROF_RE],
  ["lectures", LECTURES_RE], ["courses", COURSES_RE], ["account", ACCOUNT_RE]
];
export function platformIntent(q) {
  const t = String(q || "");
  if (t.length > 220) return null; // سؤال طويل = سؤال دراسي، لا سؤال منصة
  for (const [id, re] of ORDER) if (re.test(t)) return id;
  return null;
}
// ما هو خاص بالطالب ولا يُرسل إلى نموذج لاحقاً
export const PRIVATE = new Set(["grades", "dm", "chat", "progress", "plan", "planner", "files", "quota", "account", "anatomy", "activity", "fav", "notif", "reports"]);
// أقسام المنصة كلها، وحال كل منها (القائمة التي يُتحقق بها أن شيئاً لم يُنسَ؛ tests/assistant_platform_check.mjs)
export const SECTIONS = [
  { id: "grades", ar: "الدرجات والمعدل", covered: true },
  { id: "latest", ar: "آخر المحاضرات والملفات المرفوعة", covered: true },
  { id: "lectures", ar: "محاضرات كل مادة", covered: true },
  { id: "courses", ar: "مواد الكورس", covered: true },
  { id: "prof", ar: "الأساتذة", covered: true },
  { id: "chat", ar: "دردشة الكورس", covered: true },
  { id: "dm", ar: "الرسائل الخاصة", covered: true },
  { id: "ann", ar: "التبليغات", covered: true },
  { id: "exams", ar: "الامتحانات", covered: true },
  { id: "timetable", ar: "الجدول الجامعي", covered: true },
  { id: "progress", ar: "تقدّم الطالب (المقروء والمراجعة ووضع الدراسة)", covered: true },
  { id: "planner", ar: "مخطط الدراسة والمهام", covered: true },
  { id: "plan", ar: "خطة مذاكرة حتى الامتحان", covered: true, note: "تُبنى من محاضرات كل مادة ومواعيد امتحاناتها وما علّمه الطالب مقروءاً" },
  { id: "files", ar: "دفتري وملفاتي", covered: true },
  { id: "fav", ar: "المفضلة", covered: true },
  { id: "quota", ar: "حد المساعد اليومي وطلب الزيادة", covered: true },
  { id: "account", ar: "الحساب (الاسم واسم المستخدم والكورس)", covered: true },
  { id: "anatomy", ar: "مختبر التشريح", covered: true },
  { id: "activity", ar: "وقت المذاكرة والسلسلة", covered: true },
  { id: "notif", ar: "الإشعارات", covered: true, note: "المنصة لا تحفظ قائمة بالإشعارات السابقة؛ يقول ذلك ويذكر عدد الأجهزة المفعّلة" },
  { id: "reports", ar: "بلاغات المشاكل", covered: true },
  { id: "mistakes", ar: "أخطاء الأسئلة", covered: true, note: "يجيبها المساعد من قبل (أداة «راجع أخطائي»)" },
  { id: "guide", ar: "كيف أستخدم ميزة في الموقع", covered: true, note: "يجيبها المساعد من قبل من دليل ميدكسا" },
  { id: "polls", ar: "تصويتات الدردشة", covered: false, note: "تظهر داخل الدردشة نفسها؛ لا بحث خاص بها" },
  { id: "chatsearch", ar: "البحث في كل رسائل الدردشة", covered: false, note: "يعرض آخر الرسائل فقط، والبحث الكامل في صفحة الدردشة" }
];

/* ---------- أدوات صغيرة ---------- */
const clip = (s, n) => { const t = String(s == null ? "" : s).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
const when = (ms, ar) => { try { return new Date(ms).toLocaleString(ar ? "ar-IQ-u-nu-latn" : "en-GB", { timeZone: "Asia/Baghdad", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }); } catch { return new Date(ms).toISOString().slice(0, 16).replace("T", " "); } };
const dayKey = (ms) => new Date(ms + 3 * 3600 * 1000).toISOString().slice(0, 10); // توقيت بغداد
const ORD = [[1, /الأول|الاول|first|\b1\b|١/i], [2, /الثاني|second|\b2\b|٢/i], [3, /الثالث|third|\b3\b|٣/i]];
export const termAsked = (q) => { for (const [n, re] of ORD) if (re.test(String(q || ""))) return n; return null; };
const DAYS_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const DAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const norm = (s) => String(s || "").toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
const PAGE = 5; // عدد العناصر في كل جواب، والمتابعة تعرض الخمسة التالية
const L = (ar) => (a, e) => (ar ? a : e);

// اسم المادة، ومطابقة سؤال يذكر مادة («بالفسلجة»، «physiology of kidney»)
const cname = (id, ar) => { const c = COURSE_SEMESTERS[id]; return c ? (ar ? c.name : c.en || c.name) : id; };
const ALIASES = [[/فسلج|فسيولوج|فيزيولوج|physiolog/i, "physiology"], [/الكلي[ةه]|كلي[ةه]|كلوي|kidney|renal/i, "kidney"], [/تنفس|respirat/i, "respirat"], [/تشريح|anatom/i, "anatom"], [/كيمياء|كيميا|بايو|biochem/i, "biochem"], [/هرمون|hormon/i, "hormon"], [/مناع|immun/i, "immun"], [/تغذي|nutrition/i, "nutrition"], [/فارسي|persian/i, "persian"], [/انكليزي|انجليزي|إنجليزي|english/i, "english"], [/آداب|اداب|اخلاق|manners/i, "manners"], [/اسلام|islam/i, "islam"], [/علم\s*النفس|النفسي|psycho/i, "psycho"], [/بولي|تناسل|urogenital/i, "urogenital"]];
export function coursesInQuestion(q, ids = Object.keys(COURSE_SEMESTERS)) {
  const t = norm(q), keys = ALIASES.filter(([re]) => re.test(q)).map(([, k]) => k);
  return ids.filter((id) => {
    const c = COURSE_SEMESTERS[id]; if (!c) return false;
    const en = String(c.en || "").toLowerCase(), ar = norm(c.name);
    if (keys.length && keys.every((k) => en.includes(k))) return true;
    return (en.length > 4 && t.includes(en)) || (ar.length > 3 && t.includes(ar));
  });
}
// «الفسلجة» تطابق مواد عدة كورسات: نبقي مواد كورس الطالب إن وُجد منها شيء
const narrow = (ids, sem) => { const m = sem ? ids.filter((id) => COURSE_SEMESTERS[id].semester === sem) : []; return m.length ? m : ids; };
const myCourseIds = (sem, user) => Object.keys(COURSE_SEMESTERS).filter((id) => (sem ? COURSE_SEMESTERS[id].semester === sem : user.role === "admin" ? COURSE_SEMESTERS[id].semester === 3 : false));
const subjNames = (ids) => ids.flatMap((id) => [norm(COURSE_SEMESTERS[id].name), String(COURSE_SEMESTERS[id].en || "").toLowerCase()]).filter(Boolean);

/* ---------- الدرجات: درجات صاحب الحساب فقط، والمعدل كما تحسبه صفحة «درجاتي» ---------- */
async function gradesAnswer(env, user, q, ar) {
  const t = L(ar);
  const link = [{ site: false, course: t("درجاتي", "My grades"), title: t("صفحة درجاتي", "My grades page"), href: "grades.html" }];
  if (!env.GRADES_SECRET || String(env.GRADES_SECRET).length < 16) return { text: t("الدرجات غير مفعّلة على الموقع الآن.", "Grades are not switched on on the site right now.") };
  const g = await myGrades(env, user.id);
  if (!g.linked) return { text: t("لم تربط حسابك بدرجاتك بعد. افتح صفحة «درجاتي» وأدخل رقم جوازك مرة واحدة، ثم اسألني.", "Your account isn't linked to your grades yet. Open «My grades», enter your passport number once, then ask me again."), links: link };
  const terms = g.terms || [];
  if (!terms.length) return { text: t("لا توجد درجات منشورة لك بعد.", "No grades have been published for you yet."), links: link };
  const want = termAsked(q), subj = coursesInQuestion(q), names = subjNames(subj); // كل كورسات المادة: الدرجات قد تكون من كورس سابق
  const pick = want ? terms.filter((x) => termAsked(x.title) === want) : terms;
  if (!pick.length) return { text: t("لا توجد درجات منشورة لك في الكورس " + ["", "الأول", "الثاني", "الثالث"][want] + " بعد. المنشور لك: ", "No grades are published for you in term " + want + " yet. Published for you: ") + terms.map((x) => "«" + x.title + "»").join(ar ? "، " : ", ") + ".", links: link };
  const out = [];
  for (const term of pick) {
    let rows = (g.batches || []).filter((b) => b.title === term.title).flatMap((b) => b.rows);
    if (names.length) rows = rows.filter((r) => names.some((n) => norm(r.course).includes(n) || n.includes(norm(r.course))));
    if (names.length && !rows.length) continue;
    out.push("**" + term.title + "**");
    if (!names.length) {
      if (term.complete && term.average != null) out.push(t("معدلك: **" + term.average + "** من " + term.subjects + " مواد.", "Your average: **" + term.average + "** over " + term.subjects + " subjects."));
      else out.push(t("لا يظهر معدلك لأن إحدى موادك بلا درجة أو «غائب».", "No average yet: one of your subjects has no grade or «absent»."));
    }
    for (const r of rows) out.push("- " + clip(r.course, 80) + ": " + clip(r.grade, 12));
    out.push("");
  }
  if (!out.length) return { text: t("لا أجد درجة منشورة لك في هذه المادة. افتح «درجاتي» لترى كل ما نُشر لك.", "I can't find a published grade for that subject. Open «My grades» to see everything published for you."), links: link };
  if (!names.length) out.push(t("المعدل متوسط درجات المواد بلا أوزان للوحدات، كما في صفحة «درجاتي»، وقد يتغير عند رفع مواد جديدة.", "The average is the plain mean of your subject grades, without credit weights, as on the «My grades» page."));
  return { text: out.join("\n").replace(/\n{3,}/g, "\n\n").trim(), links: link };
}

/* ---------- آخر ما نزل: ملفات مواد كورس الطالب من قائمة المرفوعات، الأحدث أولاً ---------- */
async function latestAnswer(env, user, q, ar, { sem, manifest, off }) {
  const t = L(ar);
  if (!manifest) return { text: t("قائمة الملفات المرفوعة غير متاحة الآن.", "The uploaded files list isn't available right now.") };
  if (!sem && user.role !== "admin") return { text: t("اختر كورسك أولاً من الصفحة الرئيسية، فأعرف أي مواد تخصّك.", "Pick your term on the home page first, so I know which courses are yours.") };
  const list = (await manifest()) || [];
  const subj = narrow(coursesInQuestion(q), sem);
  const mine = (id) => COURSE_SEMESTERS[id] && (subj.length ? subj.includes(id) : sem ? COURSE_SEMESTERS[id].semester === sem : true);
  const all = list.filter((e) => e && e.courseId && mine(e.courseId) && e.showInLatest !== false)
    .sort((a, b) => String(b.at || b.added || "").localeCompare(String(a.at || a.added || "")))
    // محاضرة لها عدة ملفات (عرض، ملاحظات، أسئلة) تظهر مرة واحدة، بأحدث ملفاتها
    .filter((e, i, a) => !e.number || a.findIndex((x) => x.courseId === e.courseId && x.number === e.number && (x.type || "lecture") === (e.type || "lecture")) === i);
  const items = all.slice(off, off + PAGE);
  if (!items.length) return { text: off ? t("لا يوجد أقدم من ذلك.", "Nothing older than that.") : t("لم يُرفع ملف لهذه المواد بعد.", "Nothing has been uploaded for these courses yet.") };
  const TYPE_AR = { quiz: "كويز", exam: "أسئلة امتحان" }, TYPE_EN = { quiz: "quiz", exam: "exam questions" };
  const line = (e) => "- **" + cname(e.courseId, ar) + "**" + (e.number ? t(" · محاضرة ", " · lecture ") + e.number : "") + (e.title || e.label ? ": " + clip(e.title || e.label, 90) : "") + (e.type && e.type !== "lecture" && (ar ? TYPE_AR : TYPE_EN)[e.type] ? " (" + (ar ? TYPE_AR : TYPE_EN)[e.type] + ")" : "") + (e.added ? t(" · نزلت ", " · added ") + e.added : "");
  const head = off ? t("وقبلها:", "Before that:") : t("آخر ما نزل" + (subj.length ? "" : " لمواد كورسك") + ":", "Latest uploads" + (subj.length ? "" : " for your courses") + ":");
  const text = head + "\n" + items.map(line).join("\n") + (all.length > off + PAGE ? "\n\n" + t("اكتب «وقبلها؟» لترى الأقدم.", "Type «older?» to see earlier ones.") : "");
  const links = items.map((e) => ({ site: false, courseId: e.courseId, course: cname(e.courseId, ar), number: e.number || null, title: e.title || "", href: "course.html?id=" + encodeURIComponent(e.courseId) + (e.number ? "#lec-" + e.number : "") }));
  return { text, links };
}

/* ---------- دردشة الكورس: الغرف التي يفتحها الحساب نفسه فقط (allowedSlugs كما في /api/chat) ---------- */
async function chatAnswer(env, user, q, ar, { off }) {
  const t = L(ar);
  if (String(env.CHAT_ENABLED == null ? "1" : env.CHAT_ENABLED) === "0") return { text: t("الدردشة مغلقة على الموقع الآن.", "Chat is switched off on the site right now.") };
  const slugs = await allowedSlugs(env, user);
  if (!slugs.length) return { text: t("ليس لحسابك مجموعة دردشة بعد. اختر كورسك من الصفحة الرئيسية لتدخل مجموعة كورسك.", "Your account has no chat group yet. Pick your term on the home page to join its group.") };
  const rooms = (await env.DB.prepare("SELECT id, slug, name FROM chat_rooms WHERE slug IN (" + slugs.map(() => "?").join(",") + ") ORDER BY sort, id").bind(...slugs).all()).results || [];
  const n = off ? PAGE : 1, out = [];
  for (const r of rooms) {
    const ms = (await env.DB.prepare("SELECT COALESCE(NULLIF(a.display_name, ''), m.user_name) AS who, m.body, m.created_at FROM chat_messages m LEFT JOIN user_avatars a ON a.user_id = m.user_id WHERE m.room_id = ? AND m.deleted_at IS NULL ORDER BY m.id DESC LIMIT ? OFFSET ?").bind(r.id, n, off ? off - PAGE + 1 : 0).all()).results || [];
    if (rooms.length > 1) out.push("**" + r.name + "**");
    if (!ms.length) { out.push(off ? t("لا رسائل أقدم.", "No older messages.") : t("لا رسائل بعد.", "No messages yet.")); continue; }
    for (const m of ms) { out.push(t("من ", "From ") + clip(m.who, 60) + " · " + when(m.created_at, ar)); out.push("> " + clip(plain(m.body), 400)); }
  }
  const head = off ? t("الرسائل الأقدم:", "Older messages:") : rooms.length > 1 ? "" : t("آخر رسالة في مجموعة كورسك:", "Latest message in your term's group:");
  return { text: (head ? head + "\n" : "") + out.join("\n") + "\n\n" + t("(بتوقيت بغداد. اكتب «وقبلها؟» لترى رسائل أقدم.)", "(Baghdad time. Type «older?» for earlier messages.)"), links: [{ site: false, course: t("دردشة الكورس", "Term chat"), title: t("افتح الدردشة", "Open chat"), href: "chat.html" }] };
}

/* ---------- الرسائل الخاصة: محادثات صاحب الحساب فقط (كما في /api/dm/threads) ---------- */
async function dmAnswer(env, user, q, ar, { off }) {
  const t = L(ar), link = [{ site: false, course: t("الرسائل الخاصة", "Messages"), title: t("افتح الرسائل الخاصة", "Open messages"), href: "dm.html" }];
  if (env.DM_ENABLED === "0") return { text: t("الرسائل الخاصة مغلقة على الموقع الآن.", "Private messages are switched off on the site right now.") };
  const rows = (await env.DB.prepare(
    `SELECT t.a_id, t.b_id, t.last_id, t.last_at, t.last_sender, t.last_body,
            (SELECT COUNT(*) FROM dm_messages d WHERE d.a_id=t.a_id AND d.b_id=t.b_id AND d.sender_id!=?1 AND d.deleted_at IS NULL
               AND d.id>COALESCE((SELECT last_read FROM dm_reads r WHERE r.user_id=?1 AND r.peer_id=CASE WHEN t.a_id=?1 THEN t.b_id ELSE t.a_id END),0)) AS unread
     FROM dm_threads t WHERE t.a_id=?1 OR t.b_id=?1 ORDER BY t.last_at DESC LIMIT 60`).bind(user.id).all()).results || [];
  const cleared = new Map(((await env.DB.prepare("SELECT peer_id, cleared FROM dm_prefs WHERE user_id = ?").bind(user.id).all().catch(() => ({ results: [] }))).results || []).map((x) => [x.peer_id, x.cleared || 0]));
  const peerOf = (x) => (x.a_id === user.id ? x.b_id : x.a_id);
  const live = rows.filter((x) => x.last_id > (cleared.get(peerOf(x)) || 0)); // المحذوفة من عندك لا تظهر، كما في صفحة الرسائل
  if (!live.length) return { text: t("لا توجد عندك رسائل خاصة.", "You have no private messages."), links: link };
  const page = live.slice(off, off + PAGE);
  if (!page.length) return { text: t("لا محادثات أقدم.", "No older conversations."), links: link };
  const ids = page.map(peerOf).filter(Number.isSafeInteger);
  const names = new Map(ids.length ? ((await env.DB.prepare("SELECT u.id, COALESCE(NULLIF(a.display_name, ''), u.name) AS n FROM users u LEFT JOIN user_avatars a ON a.user_id = u.id WHERE u.id IN (" + ids.join(",") + ")").all()).results || []).map((p) => [p.id, p.n]) : []);
  const unread = live.reduce((s, x) => s + (x.unread || 0), 0);
  const out = [off ? t("المحادثات الأقدم:", "Older conversations:") : unread ? t("عندك " + unread + " رسالة غير مقروءة. آخر المحادثات:", "You have " + unread + " unread. Latest conversations:") : t("لا رسائل غير مقروءة. آخر المحادثات:", "No unread messages. Latest conversations:")];
  for (const x of page) out.push("- **" + clip(names.get(peerOf(x)) || "?", 50) + "**" + (x.unread ? t(" · " + x.unread + " جديدة", " · " + x.unread + " new") : "") + " · " + when(x.last_at, ar) + "\n  > " + (x.last_sender === user.id ? t("أنت: ", "You: ") : "") + clip(plain(x.last_body), 160));
  if (live.length > off + PAGE) out.push("", t("اكتب «وقبلها؟» لترى محادثات أقدم.", "Type «older?» for earlier conversations."));
  return { text: out.join("\n"), links: link };
}

/* ---------- التبليغات: العامة وتبليغات كورس الطالب فقط ---------- */
async function annAnswer(env, user, q, ar, { sem, off }) {
  const t = L(ar), isAdmin = user.role === "admin";
  const rows = (await env.DB.prepare("SELECT a.title, a.body, a.created_at FROM announcements a LEFT JOIN announcement_scope s ON s.announcement_id = a.id WHERE s.semester IS NULL OR s.semester = ? OR ? = 1 ORDER BY a.created_at DESC LIMIT ? OFFSET ?").bind(sem || 0, isAdmin ? 1 : 0, PAGE, off).all()).results || [];
  if (!rows.length) return { text: off ? t("لا تبليغات أقدم.", "No older announcements.") : t("لا توجد تبليغات منشورة لكورسك.", "There are no announcements for your term.") };
  const out = [off ? t("التبليغات الأقدم:", "Older announcements:") : t("آخر التبليغات:", "Latest announcements:")];
  for (const a of rows) out.push("- **" + clip(a.title, 120) + "** · " + when(a.created_at, ar) + (a.body ? "\n  > " + clip(a.body, 300) : ""));
  if (rows.length === PAGE) out.push("", t("اكتب «وقبلها؟» لترى الأقدم.", "Type «older?» for earlier ones."));
  return { text: out.join("\n"), links: [{ site: false, course: t("التبليغات", "Announcements"), title: t("كل التبليغات", "All announcements"), href: "index.html#announcements" }] };
}

/* ---------- الامتحانات: امتحانات كورس الطالب القادمة (أو مادة بعينها) ---------- */
async function examsAnswer(env, user, q, ar, { sem, now, off }) {
  const t = L(ar), link = [{ site: false, course: t("الامتحانات", "Exams"), title: t("صفحة الامتحانات", "Exams page"), href: "exams.html" }];
  const S = TIMETABLE_SEMESTERS.includes(sem) ? sem : user.role === "admin" ? 3 : null;
  if (!S) return { text: t("اختر كورسك أولاً من الصفحة الرئيسية، فأعرف امتحاناتك.", "Pick your term on the home page first, so I know your exams.") };
  const today = dayKey(now), kinds = ar ? { theory: "نظري", practical: "عملي", quiz: "كويز", other: "" } : { theory: "theory", practical: "practical", quiz: "quiz", other: "" };
  let rows = (await env.DB.prepare("SELECT subject, kind, date, start_time, room, note FROM exams WHERE semester = ? AND date >= ? ORDER BY date, start_time LIMIT 60").bind(S, today).all()).results || [];
  const names = subjNames(narrow(coursesInQuestion(q), S));
  if (names.length) rows = rows.filter((x) => names.some((n) => norm(x.subject).includes(n) || n.includes(norm(x.subject))));
  const page = rows.slice(off, off + PAGE);
  if (!page.length) return { text: off ? t("لا امتحانات بعدها.", "No more exams after those.") : t("لا يوجد امتحان قادم مسجّل" + (names.length ? " لهذه المادة" : "") + ". قد لا يكون نُشر بعد.", "No upcoming exam is listed" + (names.length ? " for that subject" : "") + ". It may not be published yet."), links: link };
  const dn = (d) => (ar ? DAYS_AR : DAYS_EN)[new Date(d + "T00:00:00Z").getUTCDay()];
  const days = (d) => Math.round((Date.parse(d + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 864e5);
  const out = [off ? t("وبعدها:", "After that:") : t("امتحاناتك القادمة:", "Your upcoming exams:")];
  for (const x of page) { const n = days(x.date); out.push("- **" + clip(x.subject, 70) + "** " + (kinds[x.kind] || "") + " · " + dn(x.date) + " " + x.date + (x.start_time ? " " + x.start_time : "") + (x.room ? t(" · قاعة ", " · room ") + clip(x.room, 30) : "") + " · " + (n === 0 ? t("اليوم", "today") : n === 1 ? t("غداً", "tomorrow") : t("بعد " + n + " يوماً", "in " + n + " days")) + (x.note ? "\n  " + clip(x.note, 160) : "")); }
  if (rows.length > off + PAGE) out.push("", t("اكتب «وبعدها؟» لترى الباقي.", "Type «more?» for the rest."));
  return { text: out.join("\n"), links: link };
}

/* ---------- الجدول الجامعي: يوم بعينه أو الأسبوع، لكورس الطالب ---------- */
const DAY_WORDS = [[/بعد\s*باجر|بعد\s*بكر[ةه]|بعد\s*غد|day after tomorrow/i, 2], [/باجر|بكر[ةه]|غدا|غداً|tomorrow/i, 1], [/اليوم|today/i, 0]];
const WEEKDAY_WORDS = [[/الأحد|الاحد|sunday/i, 0], [/الاثنين|الإثنين|monday/i, 1], [/الثلاثاء|tuesday/i, 2], [/الأربعاء|الاربعاء|wednesday/i, 3], [/الخميس|thursday/i, 4], [/الجمعة|friday/i, 5], [/السبت|saturday/i, 6]];
async function timetableAnswer(env, user, q, ar, { sem, now, off }) {
  const t = L(ar), link = [{ site: false, course: t("الجدول", "Timetable"), title: t("الجدول الجامعي", "University timetable"), href: "timetable.html" }];
  const S = TIMETABLE_SEMESTERS.includes(sem) ? sem : user.role === "admin" ? 3 : null;
  if (!S) return { text: t("اختر كورسك أولاً من الصفحة الرئيسية، فأعرف جدولك.", "Pick your term on the home page first, so I know your timetable.") };
  const today = dayKey(now);
  let from = today, to = addDays(today, 6), label = t("الأيام السبعة القادمة", "the next 7 days");
  const dw = DAY_WORDS.find(([re]) => re.test(q)), wk = WEEKDAY_WORDS.find(([re]) => re.test(q));
  if (off) { from = addDays(today, 7 * (off / PAGE)); to = addDays(from, 6); label = t("الأسبوع الذي بعده", "the week after"); }
  else if (dw) { from = to = addDays(today, dw[1]); label = [t("اليوم", "today"), t("غداً", "tomorrow"), t("بعد غد", "the day after tomorrow")][dw[1]]; }
  else if (wk) { const cur = new Date(today + "T00:00:00Z").getUTCDay(); from = to = addDays(today, (wk[1] - cur + 7) % 7); label = (ar ? DAYS_AR : DAYS_EN)[wk[1]]; }
  const { lectures, exceptions } = await loadAll(env, S, true);
  const items = expand(lectures, exceptions, from, to).filter((x) => x.state !== "moved");
  const dn = (d) => (ar ? DAYS_AR : DAYS_EN)[new Date(d + "T00:00:00Z").getUTCDay()];
  if (!items.length) return { text: t("لا محاضرات منشورة في " + label + ".", "No lectures are published for " + label + "."), links: link };
  const out = [t("محاضراتك في " + label + ":", "Your lectures for " + label + ":")];
  let last = "";
  for (const x of items.slice(0, 30)) {
    if (x.date !== last && from !== to) { out.push("**" + dn(x.date) + " " + x.date + "**"); last = x.date; }
    out.push("- " + x.start + "–" + x.end + " " + clip(x.subject, 60) + (x.topic ? " — " + clip(x.topic, 60) : "") + (x.room ? t(" · قاعة ", " · room ") + clip(x.room, 30) : "") + (x.state === "cancelled" ? t(" (ملغاة)", " (cancelled)") : x.state === "rescheduled" ? t(" (موعد معدّل)", " (rescheduled)") : ""));
  }
  return { text: out.join("\n"), links: link };
}

/* ---------- مواد الكورس، ومحاضرات مادة، والأساتذة (محتوى عام) ---------- */
async function coursesAnswer(env, user, q, ar, { sem }) {
  const t = L(ar), want = termAsked(q) || sem;
  if (!want && user.role !== "admin") return { text: t("اختر كورسك أولاً من الصفحة الرئيسية.", "Pick your term on the home page first.") };
  const ids = myCourseIds(want || 3, user);
  if (!ids.length) return { text: t("لا مواد مسجّلة لهذا الكورس.", "No courses are listed for that term.") };
  const out = [t("مواد الكورس " + (want || 3) + " (" + ids.length + "):", "Term " + (want || 3) + " courses (" + ids.length + "):")];
  for (const id of ids) out.push("- **" + COURSE_SEMESTERS[id].en + "**" + (ar ? "\n  " + COURSE_SEMESTERS[id].name : "") + ((COURSE_SEMESTERS[id].prof || []).length ? " · " + COURSE_SEMESTERS[id].prof.join(ar ? "، " : ", ") : ""));
  return { text: out.join("\n"), links: [{ site: false, course: t("المواد", "Courses"), title: t("صفحة الكورس", "Term page"), href: "semester.html?id=" + (want || 3) }] };
}
async function lecturesAnswer(env, user, q, ar, { sem, manifest }) {
  const t = L(ar), mineIds = myCourseIds(sem, user);
  let ids = coursesInQuestion(q, mineIds.length ? mineIds : undefined);
  if (!ids.length) ids = coursesInQuestion(q);
  if (!ids.length) return null; // لم يذكر مادة: سؤال دراسي على الأرجح
  const out = [];
  const kb = await env.DB.prepare("SELECT course_id, number, title FROM kb_docs WHERE course_id IN (" + ids.map(() => "?").join(",") + ") AND number IS NOT NULL ORDER BY course_id, number").bind(...ids).all().then((r) => r.results || []).catch(() => []);
  const up = manifest ? ((await manifest()) || []).filter((e) => e && ids.includes(e.courseId) && e.number) : [];
  for (const id of ids) {
    const by = new Map();
    for (const e of up.filter((x) => x.courseId === id)) if (!by.has(e.number)) by.set(e.number, e.title || "");
    for (const r of kb.filter((x) => x.course_id === id)) if (!by.has(r.number)) by.set(r.number, r.title);
    const nums = [...by.keys()].sort((a, b) => a - b);
    out.push("**" + cname(id, false) + "**" + (ar ? " (" + COURSE_SEMESTERS[id].name + ")" : "") + ": " + (nums.length ? t(nums.length + " محاضرة", nums.length + " lectures") : t("لا محاضرات مرفوعة بعد", "no lectures uploaded yet")));
    for (const n of nums) out.push("- " + t("محاضرة ", "Lecture ") + n + (by.get(n) ? ": " + clip(by.get(n), 90) : ""));
  }
  return { text: out.join("\n"), links: ids.map((id) => ({ site: false, courseId: id, course: cname(id, ar), title: t("صفحة المادة", "Course page"), href: "course.html?id=" + encodeURIComponent(id) })) };
}
async function profAnswer(env, user, q, ar, { sem }) {
  const t = L(ar);
  let ids = narrow(coursesInQuestion(q), sem);
  const all = !ids.length;
  if (all && !/أساتذ|اساتذ|دكاتر|يدرس|يدرّس|يدرسنا|يدرسون|teach|professors|lecturers/i.test(q)) return null; // «من الدكتور الذي اكتشف…» سؤال علمي
  if (all) ids = myCourseIds(sem, user);
  if (!ids.length) return { text: t("اختر كورسك أولاً، أو اذكر اسم المادة.", "Pick your term first, or name the course.") };
  const out = [all ? t("أساتذة مواد كورسك:", "Professors of your term's courses:") : t("أستاذ المادة:", "Course professor:")];
  for (const id of ids) out.push("- **" + COURSE_SEMESTERS[id].en + "**" + (ar ? " (" + COURSE_SEMESTERS[id].name + ")" : "") + ": " + ((COURSE_SEMESTERS[id].prof || []).join(ar ? "، " : ", ") || t("غير مسجّل", "not listed")));
  return { text: out.join("\n"), links: [{ site: false, course: t("الأساتذة", "Professors"), title: t("صفحة الأساتذة", "Professors page"), href: "workspace.html?view=professors" }] };
}

/* ---------- بيانات الطالب المحفوظة في حسابه (user_data وجداوله) ---------- */
async function keysOf(env, uid, keys) {
  const rs = await env.DB.prepare("SELECT k, v FROM user_data WHERE user_id = ? AND k IN (" + keys.map(() => "?").join(",") + ")").bind(uid, ...keys).all();
  const o = {};
  for (const r of rs.results || []) { try { o[r.k] = JSON.parse(r.v); } catch { /* تالف */ } }
  return o;
}
const numsOf = (a) => (Array.isArray(a) ? a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y) : []);
async function progressAnswer(env, user, q, ar, { sem }) {
  const t = L(ar), k = await keysOf(env, user.id, ["ms.read", "ms.review", "ms.study"]);
  const read = k["ms.read"] && typeof k["ms.read"] === "object" ? k["ms.read"] : {}, rv = k["ms.review"] && typeof k["ms.review"] === "object" ? k["ms.review"] : {};
  const subj = narrow(coursesInQuestion(q), sem), mineIds = myCourseIds(sem, user), ids = subj.length ? subj : mineIds.length ? mineIds : Object.keys(read);
  const out = [];
  for (const id of ids) {
    const r = numsOf(read[id]), v = numsOf(rv[id]);
    if (!r.length && !v.length && !subj.length) continue;
    out.push("- **" + cname(id, false) + "**: " + (r.length ? t("قرأت " + r.length + " (المحاضرات " + r.join("، ") + ")", "read " + r.length + " (lectures " + r.join(", ") + ")") : t("لم تعلّم شيئاً مقروءاً", "nothing marked read")) + (v.length ? t(" · للمراجعة: " + v.join("، "), " · to review: " + v.join(", ")) : ""));
  }
  const st = k["ms.study"] && typeof k["ms.study"] === "object" ? k["ms.study"] : {};
  for (const key of Object.keys(st).slice(0, 10)) {
    const vals = Object.values((st[key] && st[key].ans) || {}), m = /^(.*)-(\d+)$/.exec(key);
    if (!vals.length || (subj.length && !(m && subj.includes(m[1])))) continue;
    out.push("- " + t("وضع الدراسة، ", "Study mode, ") + (m ? cname(m[1], false) + t(" محاضرة ", " lecture ") + m[2] : key) + ": " + t(vals.filter((x) => x === 1).length + " من " + vals.length + " صحيحة", vals.filter((x) => x === 1).length + " of " + vals.length + " right"));
  }
  const link = [{ site: false, course: t("المواد", "Courses"), title: t("موادي", "My courses"), href: sem ? "semester.html?id=" + sem : "index.html#semesters" }];
  if (!out.length) return { text: t("لم تعلّم أي محاضرة مقروءة بعد. علّمها من صفحة المادة بزر «علّم كمقروءة».", "You haven't marked any lecture as read yet. Use «Mark as read» on a course page."), links: link };
  return { text: t("تقدّمك كما علّمته على الموقع:", "Your progress as you marked it on the site:") + "\n" + out.join("\n"), links: link };
}
async function plannerAnswer(env, user, q, ar, { now }) {
  const t = L(ar), k = await keysOf(env, user.id, ["ms.planner", "ms.tasks"]), today = dayKey(now);
  const link = [{ site: false, course: t("المخطط", "Planner"), title: t("مخطط الدراسة", "Study planner"), href: "workspace.html?view=planner" }];
  const plan = (Array.isArray(k["ms.planner"]) ? k["ms.planner"] : []).filter((x) => x && !x.done && String(x.date || "") >= today).sort((a, b) => String(a.date).localeCompare(String(b.date))).slice(0, 8);
  const tasks = (Array.isArray(k["ms.tasks"]) ? k["ms.tasks"] : []).filter((x) => x && !x.done).slice(0, 8);
  if (!plan.length && !tasks.length) return { text: t("لا جلسات قادمة ولا مهام غير منجزة في مخططك.", "Your planner has no upcoming sessions or open tasks."), links: link };
  const out = [];
  if (plan.length) { out.push(t("جلساتك القادمة:", "Your upcoming sessions:")); for (const x of plan) out.push("- " + x.date + (x.time ? " " + x.time : "") + ": " + clip(x.title, 80)); }
  if (tasks.length) { out.push(t("مهام غير منجزة:", "Open tasks:")); for (const x of tasks) out.push("- " + clip(x.title, 80)); }
  return { text: out.join("\n"), links: link };
}
async function favAnswer(env, user, q, ar) {
  const t = L(ar), k = await keysOf(env, user.id, ["ms.fav"]), f = k["ms.fav"];
  const link = [{ site: false, course: t("المفضلة", "Favourites"), title: t("المفضلة", "Favourites"), href: "workspace.html?view=favorites" }];
  const ids = (Array.isArray(f) ? f : f && typeof f === "object" ? Object.keys(f).filter((x) => f[x]) : []).filter((x) => typeof x === "string").slice(0, 20);
  if (!ids.length) return { text: t("مفضلتك فارغة. أضف مادة بزر «أضف إلى المفضلة» في صفحتها.", "Your favourites are empty. Use «Add to favourites» on a course page."), links: link };
  return { text: t("مفضلتك:", "Your favourites:") + "\n" + ids.map((id) => "- " + (COURSE_SEMESTERS[id] ? cname(id, false) : clip(id, 60))).join("\n"), links: link };
}
async function filesAnswer(env, user, q, ar) {
  const t = L(ar), link = [{ site: false, course: t("دفتري", "My notebook"), title: t("دفتري", "My notebook"), href: "dafter.html" }];
  const [files, books] = await Promise.all([
    env.DB.prepare("SELECT name, size, course, created FROM my_files WHERE user_id = ? AND ready = 1 ORDER BY created DESC LIMIT 8").bind(user.id).all().then((r) => r.results || []).catch(() => []),
    env.DB.prepare("SELECT title, course, created FROM my_notebooks WHERE user_id = ? AND gone = 0 ORDER BY created DESC LIMIT 8").bind(user.id).all().then((r) => r.results || []).catch(() => [])
  ]);
  if (!files.length && !books.length) return { text: t("لا ملفات ولا دفاتر في «دفتري» بعد.", "There are no files or notebooks in «My notebook» yet."), links: link };
  const out = [];
  if (books.length) { out.push(t("دفاترك (الأحدث أولاً):", "Your notebooks (newest first):")); for (const b of books) out.push("- " + clip(b.title, 80) + (b.course && COURSE_SEMESTERS[b.course] ? " · " + cname(b.course, false) : "")); }
  if (files.length) { out.push(t("ملفاتك:", "Your files:")); for (const f of files) out.push("- " + clip(f.name, 80) + " · " + Math.max(1, Math.round(f.size / 1024)) + " KB"); }
  return { text: out.join("\n"), links: link };
}
async function quotaAnswer(env, user, q, ar, { quota }) {
  const t = L(ar), link = [{ site: false, course: t("المساعد", "Assistant"), title: t("المساعد الذكي", "Assistant"), href: "assistant.html" }];
  const qn = quota ? await quota() : null;
  const rq = await env.DB.prepare("SELECT status, granted, granted_open, created_at FROM ai_limit_requests WHERE user_id = ? ORDER BY id DESC LIMIT 1").bind(user.id).first().catch(() => null);
  const out = [];
  if (qn) out.push(qn.open ? t("حدّك اليومي مفتوح بلا عدد.", "Your daily limit is open (no cap).") : t("استعملت اليوم " + qn.used + " من " + qn.limit + "، والباقي " + qn.remaining + ". يتجدد الحد كل يوم.", "You've used " + qn.used + " of " + qn.limit + " today; " + qn.remaining + " left. It renews daily."));
  if (rq) out.push(t("آخر طلب زيادة: ", "Last increase request: ") + (rq.status === "open" ? t("ينتظر رد المشرف", "waiting for the admin") : rq.status === "approved" ? t("قُبل" + (rq.granted_open ? " (مفتوح)" : rq.granted ? " (" + rq.granted + " في اليوم)" : ""), "approved" + (rq.granted_open ? " (open)" : rq.granted ? " (" + rq.granted + " a day)" : "")) : t("رُفض", "refused")) + " · " + when(rq.created_at, ar) + ".");
  out.push(t("الأسئلة التي يجيبها الموقع من بياناته، مثل هذا السؤال والشرح المخزّن، لا تُحتسب من حدّك.", "Questions the site answers from its own data, like this one and stored explanations, don't count toward your limit."));
  return { text: out.join("\n"), links: link };
}
async function accountAnswer(env, user, q, ar, { sem }) {
  const t = L(ar);
  const [prof, un] = await Promise.all([
    env.DB.prepare("SELECT full_name FROM profiles WHERE user_id = ?").bind(user.id).first().catch(() => null),
    env.DB.prepare("SELECT name FROM usernames WHERE user_id = ? AND released_at IS NULL ORDER BY created_at DESC LIMIT 1").bind(user.id).first().catch(() => null)
  ]);
  const out = [
    t("الاسم: ", "Name: ") + clip((prof && prof.full_name) || user.name || "", 80),
    t("اسم المستخدم: ", "Username: ") + (un ? "@" + un.name : t("لم تختر اسم مستخدم بعد", "not chosen yet")),
    t("الكورس: ", "Term: ") + (sem ? sem : t("لم تختره بعد", "not chosen yet"))
  ];
  return { text: out.join("\n") + "\n\n" + t("تغيّرها من صفحة الملف الشخصي.", "You can change them on your profile page."), links: [{ site: false, course: t("الملف الشخصي", "Profile"), title: t("الملف الشخصي", "Profile"), href: "profile.html" }] };
}
async function anatomyAnswer(env, user, q, ar) {
  const t = L(ar), r = await env.DB.prepare("SELECT snapshot, updated_at FROM anatomy_progress WHERE user_id = ?").bind(user.id).first().catch(() => null);
  const link = [{ site: false, course: t("مختبر التشريح", "Anatomy lab"), title: t("مختبر التشريح", "Anatomy lab"), href: "workspace.html?view=tools" }];
  if (!r) return { text: t("لا تقدّم محفوظ لك في مختبر التشريح بعد.", "You have no saved progress in the anatomy lab yet."), links: link };
  return { text: t("آخر حفظ لتقدّمك في مختبر التشريح: ", "Your anatomy lab progress was last saved: ") + when(r.updated_at, ar) + t(". افتح المختبر لتكمل من حيث توقفت.", ". Open the lab to carry on where you stopped."), links: link };
}
async function activityAnswer(env, user, q, ar, { now }) {
  const t = L(ar), link = [{ site: false, course: t("الملف الشخصي", "Profile"), title: t("إحصاءاتي", "My stats"), href: "profile.html" }];
  const rows = (await env.DB.prepare("SELECT day, site_s, study_s FROM user_activity WHERE user_id = ? ORDER BY day").bind(user.id).all().catch(() => ({ results: [] }))).results || [];
  if (!rows.length) return { text: t("لا وقت مسجّل لك بعد.", "No time is recorded for you yet."), links: link };
  const h = (s) => (s >= 3600 ? (s / 3600).toFixed(1) + t(" ساعة", " h") : Math.round(s / 60) + t(" دقيقة", " min"));
  const study = rows.reduce((a, r) => a + (r.study_s || 0), 0), site = rows.reduce((a, r) => a + (r.site_s || 0), 0);
  const today = new Date(now).toISOString().slice(0, 10); // user_activity.day بتوقيت UTC
  const days = new Set(rows.map((r) => r.day)); let streak = 0; for (let d = days.has(today) ? today : addDays(today, -1); days.has(d); d = addDays(d, -1)) streak++;
  const week = rows.filter((r) => r.day >= addDays(today, -6)).reduce((a, r) => a + (r.study_s || 0), 0);
  return { text: [t("وقت المذاكرة هذا الأسبوع: ", "Study time this week: ") + h(week), t("مجموع وقت المذاكرة: ", "Total study time: ") + h(study) + t(" (وعلى الموقع كله ", " (on the site ") + h(site) + ")", t("أيام متتالية: ", "Current streak: ") + streak + t(" يوماً", " days")].join("\n"), links: link };
}
async function notifAnswer(env, user, q, ar) {
  const t = L(ar), n = await env.DB.prepare("SELECT COUNT(*) AS n FROM push_subs WHERE user_id = ?").bind(user.id).first().catch(() => null);
  return { text: t("ميدكسا لا يحفظ قائمة بالإشعارات السابقة، فلا أستطيع عرضها. ", "Medixa doesn't keep a list of past notifications, so I can't show them. ") + t("الإشعارات مفعّلة على " + ((n && n.n) || 0) + " من أجهزتك، وتشغّلها أو توقفها من الإعدادات. ولما نزل حديثاً اسألني «آخر المحاضرات» أو «آخر التبليغات».", "Notifications are on for " + ((n && n.n) || 0) + " of your devices; turn them on or off in settings. For what's new, ask me for the latest lectures or announcements."), links: [{ site: false, course: t("الإعدادات", "Settings"), title: t("الإعدادات", "Settings"), href: "workspace.html?view=settings" }] };
}
async function reportsAnswer(env, user, q, ar) {
  const t = L(ar), rows = (await env.DB.prepare("SELECT body, status, created_at, admin_note FROM problem_reports WHERE user_id = ? ORDER BY id DESC LIMIT 5").bind(user.id).all().catch(() => ({ results: [] }))).results || [];
  if (!rows.length) return { text: t("لم ترسل أي بلاغ عن مشكلة.", "You haven't sent any problem report.") };
  const st = (s) => (s === "open" ? t("مفتوح", "open") : s === "done" || s === "resolved" || s === "closed" ? t("تمت معالجته", "handled") : clip(s, 20));
  return { text: t("بلاغاتك:", "Your reports:") + "\n" + rows.map((r) => "- " + when(r.created_at, ar) + " · " + st(r.status) + ": " + clip(r.body, 100) + (r.admin_note ? "\n  " + t("رد المشرف: ", "Admin reply: ") + clip(r.admin_note, 160) : "")).join("\n") };
}

/* ---------- خطة مذاكرة حتى الامتحان ----------
   كل محاضرات المادة (لا أسئلة الأساتذة وحدها)، والمقروء يأخذ مراجعة سريعة لا قراءة كاملة، والأقرب امتحاناً أولاً،
   ويوم مراجعة كل خمسة أيام، ومراجعة شاملة في اليوم الذي قبل الامتحان. */
async function planAnswer(env, user, q, ar, { sem, manifest, now }) {
  const t = L(ar), S = TIMETABLE_SEMESTERS.includes(sem) ? sem : user.role === "admin" ? 3 : null;
  const link = [{ site: false, course: t("المخطط", "Planner"), title: t("مخطط الدراسة", "Study planner"), href: "workspace.html?view=planner" }];
  if (!S) return { text: t("اختر كورسك أولاً من الصفحة الرئيسية، فأعرف موادك وامتحاناتك.", "Pick your term on the home page first, so I know your courses and exams.") };
  let ids = narrow(coursesInQuestion(q), S).filter((id) => COURSE_SEMESTERS[id].semester === S);
  if (!ids.length) ids = myCourseIds(S, user);
  const today = dayKey(now);
  // المحاضرات: المرفوعات وفهرس المساعد معاً، برقمها وعنوانها وعدد صفحاتها
  const up = manifest ? ((await manifest()) || []).filter((e) => e && ids.includes(e.courseId) && Number(e.number) > 0 && (!e.type || e.type === "lecture")) : [];
  const kb = await env.DB.prepare("SELECT course_id, number, title, pages FROM kb_docs WHERE course_id IN (" + ids.map(() => "?").join(",") + ") AND number IS NOT NULL AND kind = 'lecture'").bind(...ids).all().then((r) => r.results || []).catch(() => []);
  const lec = new Map(); // id -> Map(number -> {title, pages})
  for (const e of up) { const m = lec.get(e.courseId) || new Map(); if (!m.has(e.number)) m.set(e.number, { title: e.title || e.label || "", pages: 0 }); lec.set(e.courseId, m); }
  for (const r of kb) { const m = lec.get(r.course_id) || new Map(); const x = m.get(r.number) || { title: r.title || "", pages: 0 }; x.pages = Math.max(x.pages, Number(r.pages) || 0); if (!x.title) x.title = r.title || ""; m.set(r.number, x); lec.set(r.course_id, m); }
  const k = await keysOf(env, user.id, ["ms.read"]), read = k["ms.read"] && typeof k["ms.read"] === "object" ? k["ms.read"] : {};
  // أقرب امتحان قادم لكل مادة (بالاسم كما في جدول الامتحانات)
  const ex = (await env.DB.prepare("SELECT subject, date FROM exams WHERE semester = ? AND date >= ? ORDER BY date").bind(S, today).all().catch(() => ({ results: [] }))).results || [];
  const examOf = (id) => { const names = subjNames([id]); const hit = ex.find((x) => names.some((n) => norm(x.subject).includes(n) || n.includes(norm(x.subject)))); return hit ? hit.date : null; };
  const courses = ids.map((id) => {
    const m = lec.get(id) || new Map(), done = new Set(numsOf(read[id]));
    const all = [...m.keys()].sort((a, b) => a - b);
    return { id, exam: examOf(id), items: all.map((n) => ({ n, pages: m.get(n).pages, read: done.has(n) })) };
  }).filter((c) => c.items.length);
  if (!courses.length) return { text: t("لا محاضرات مرفوعة لمواد كورسك بعد، فلا أستطيع بناء خطة منها.", "No lectures are uploaded for your term's courses yet, so I can't build a plan from them."), links: link };
  const noExam = courses.filter((c) => !c.exam).map((c) => cname(c.id, ar));
  const last = courses.reduce((m, c) => (c.exam && c.exam > m ? c.exam : m), addDays(today, 13));
  const end = courses.every((c) => !c.exam) ? addDays(today, 13) : last;
  for (const c of courses) if (!c.exam) c.exam = addDays(end, 1); // بلا موعد: حتى آخر الخطة
  const days = []; for (let d = today; d <= end && days.length < 60; d = addDays(d, 1)) days.push({ d, tasks: [] });
  const pending = courses.map((c) => ({ c, left: c.items.filter((x) => !x.read).concat(c.items.filter((x) => x.read)) }));
  let streak = 0;
  for (const day of days) {
    const examToday = courses.filter((c) => c.exam === day.d);
    if (examToday.length) { for (const c of examToday) day.tasks.push({ kind: "exam", c }); streak = 0; continue; }
    const eve = courses.filter((c) => addDays(day.d, 1) === c.exam);
    if (eve.length) { for (const c of eve) day.tasks.push({ kind: "eve", c }); streak = 0; continue; }
    if (streak === 4) { day.tasks.push({ kind: "review" }); streak = 0; continue; }
    // المادة التي امتحانها أقرب ولها ما بقي؛ تُضاعف المحاضرات حين يضيق الوقت
    const open = pending.filter((p) => p.left.length && p.c.exam > day.d).sort((a, b) => a.c.exam.localeCompare(b.c.exam));
    if (!open.length) { day.tasks.push({ kind: "free" }); streak++; continue; }
    // الأيام المتاحة فقط: يوم امتحان أي مادة أو اليوم الذي قبله محجوز للمراجعة، فلا يُحسب
    const busy = (d) => courses.some((c) => c.exam === d || addDays(d, 1) === c.exam);
    // الوقت المتاح حتى امتحان المادة الأقرب، بلا أيام الامتحانات ومراجعاتها ولا يوم المراجعة بعد كل أربعة أيام.
    // ويُقسَّم عليه كل ما بقي من المواد التي امتحانها في ذلك اليوم أو قبله، لا محاضرات مادة واحدة فقط،
    // وإلا أخذت كل مادة محاضرة في اليوم ونفد الوقت قبل المواد الأخيرة (فحص 24 ديسمبر: 21 محاضرة بلا مواعيد امتحانات)
    const p = open[0], free = days.filter((x) => x.d >= day.d && x.d < addDays(p.c.exam, -1) && !busy(x.d)).length;
    const room = Math.max(1, free - Math.floor(free / 5));
    const due = open.filter((o) => o.c.exam <= p.c.exam).reduce((n, o) => n + o.left.length, 0);
    const per = Math.min(3, Math.max(1, Math.ceil(due / room)));
    for (let i = 0; i < per; i++) {
      const q = open.find((o) => o.left.length && o.c.exam <= p.c.exam); if (!q) break;
      const it = q.left.shift(); day.tasks.push({ kind: it.read ? "recap" : "study", c: q.c, it });
    }
    streak++;
  }
  const missed = pending.filter((p) => p.left.length);
  const dn = (d) => (ar ? DAYS_AR : DAYS_EN)[new Date(d + "T00:00:00Z").getUTCDay()];
  const pg = (it) => (it.pages ? t(" (" + it.pages + " صفحة)", " (" + it.pages + " pages)") : "");
  const line = (x) => {
    if (x.kind === "exam") return t("امتحان ", "Exam: ") + cname(x.c.id, ar);
    if (x.kind === "eve") return t("مراجعة شاملة لمادة ", "Full review of ") + cname(x.c.id, ar) + t("، ثم أسئلة الأساتذة السابقة و«راجع أخطائي»", ", then past exam questions and «Review my mistakes»");
    if (x.kind === "review") return t("يوم مراجعة: «راجع أخطائي» واختبار قصير على محاضرات الأيام الماضية", "Review day: «Review my mistakes» and a short quiz on the past days' lectures");
    if (x.kind === "free") return t("يوم خفيف: مراجعة ما قرأته", "Light day: go over what you read");
    if (x.kind === "recap") return t("مراجعة سريعة للمحاضرة ", "Quick recap of lecture ") + x.it.n + t(" من ", " of ") + cname(x.c.id, ar) + t(" (علّمتها مقروءة)", " (marked read)");
    return t("المحاضرة ", "Lecture ") + x.it.n + t(" من ", " of ") + cname(x.c.id, ar) + pg(x.it) + t("، ثم «اختبرني» عليها", ", then «Quiz me» on it");
  };
  const total = courses.reduce((s, c) => s + c.items.length, 0), unread = courses.reduce((s, c) => s + c.items.filter((x) => !x.read).length, 0);
  const out = [t("خطة من اليوم حتى " + end + " تغطي كل المحاضرات المرفوعة (" + total + "، منها " + unread + " لم تعلّمها مقروءة):", "A plan from today to " + end + " covering every uploaded lecture (" + total + ", " + unread + " not marked read):")];
  const shown = days.slice(0, 31);
  for (const day of shown) out.push("**" + dn(day.d) + " " + day.d + "**\n" + day.tasks.map((x) => "- " + line(x)).join("\n"));
  if (days.length > shown.length) out.push(t("والأيام بعدها على النمط نفسه.", "The days after follow the same pattern."));
  if (missed.length) out.push(t("لا يتسع الوقت قبل الامتحان لكل المحاضرات في: ", "Not enough days before the exam for every lecture of: ") + missed.map((p) => cname(p.c.id, ar)).join(ar ? "، " : ", ") + t(". تحتاج أكثر من ثلاث محاضرات في بعض الأيام.", ". Some days need more than three lectures."));
  if (noExam.length) out.push(t("لا موعد امتحان منشوراً لـ: ", "No exam date is published for: ") + noExam.join(ar ? "، " : ", ") + t("، فوزعتها حتى آخر الخطة.", ", so I spread them to the end of the plan."));
  out.push(t("المحاضرات التي ستعلّمها مقروءة تخرج من الخطة حين تطلبها مرة أخرى.", "Lectures you mark as read drop out when you ask for the plan again."));
  return { text: out.join("\n\n"), links: link.concat(courses.slice(0, 4).map((c) => ({ site: false, courseId: c.id, course: cname(c.id, ar), title: t("صفحة المادة", "Course page"), href: "course.html?id=" + encodeURIComponent(c.id) }))) };
}

const RUN = { plan: planAnswer, grades: gradesAnswer, latest: latestAnswer, chat: chatAnswer, dm: dmAnswer, ann: annAnswer, exams: examsAnswer, timetable: timetableAnswer, courses: coursesAnswer, lectures: lecturesAnswer, prof: profAnswer, progress: progressAnswer, planner: plannerAnswer, fav: favAnswer, files: filesAnswer, quota: quotaAnswer, account: accountAnswer, anatomy: anatomyAnswer, activity: activityAnswer, notif: notifAnswer, reports: reportsAnswer };
export const PAGED = new Set(["latest", "chat", "dm", "ann", "exams", "timetable"]);

// يرجع { intent, text, links, priv, pi, po } أو null (ليس سؤال منصة: يكمل المساعد كالعادة)
// prev: { pi, po } من الجواب السابق في المحادثة نفسها، للمتابعة «وقبلها؟»
export async function platformAnswer(env, user, q, { explain = "en", sem = null, manifest = null, quota = null, now = Date.now(), prev = null } = {}) {
  if (!user || !user.id) return null; // بلا حساب: لا بيانات تخصّه
  let intent = platformIntent(q), off = 0;
  if (!intent && prev && prev.pi && PAGED.has(prev.pi) && FOLLOW_RE.test(String(q || ""))) { intent = prev.pi; off = (Number(prev.po) || 0) + PAGE; }
  if (!intent || !RUN[intent]) return null;
  const ar = explain === "ar" || AR.test(String(q || ""));
  const r = await RUN[intent](env, user, String(q || ""), ar, { sem, manifest, quota, now, off });
  if (!r) return null;
  return { intent, text: r.text, links: r.links || [], priv: PRIVATE.has(intent), pi: PAGED.has(intent) ? intent : null, po: off };
}
// ما يدخل ذاكرة المحادثة مكان الجواب الخاص (لا درجات ولا رسائل تُرسل إلى نموذج لاحقاً)
export const PRIV_STUB = "[جواب من بيانات ميدكسا الخاصة بالطالب، عُرض له ولا يُرسل هنا]";

// functions/_lib/assistant-quality.js — قياس جودة المصادر والعمق (المشرف فقط، 25 ديسمبر 2026، بطلب محمد: 20 سؤالاً من محاضرات حقيقية).
// يعمل من شاشة «مقارنة النماذج» نفسها: assistant.html?lvl=src&cmp=site  و  assistant.html?lvl=depth&cmp=gemini-lite
// التصحيح الآلي مؤشر أول فقط: الجواب كله يُحفظ في ai_eval_runs ويُقرأ قبل الحكم.

const T = "anatomy-urogenital", RP = "physiology-respiratory", HO = "biochemistry-hormones";
// must: كل مجموعة يجب أن يظهر منها شيء في الجواب. at: [المادة، رقم المحاضرة، الصفحات الصحيحة]
export const SRC_SET = [
  { id: "s01-lobules", q: "كم فصيصاً في الخصية، وكم أنبوباً منوياً في كل فصيص؟", must: [/250/, /1\s*(?:-|–|إلى|to)\s*4/], at: [T, 2, [6]] },
  { id: "s02-days", q: "كم يوماً تحتاج سليفة النطفة حتى تصير نطفة حسب محاضرتي؟", must: [/64/], at: [T, 2, [20]] },
  { id: "s03-inhibin", q: "ما المادة التي تفرزها خلايا سيرتولي لتقلل FSH من النخامية؟", must: [/inhibin|إنهيبين|انهيبين/i], at: [T, 2, [25]] },
  { id: "s04-btb", q: "Which cells and which junctions form the blood-testis barrier?", must: [/sertoli/i, /tight|occluding/i], at: [T, 2, [22, 25]] },
  { id: "s05-vesicle", q: "What percentage of the ejaculate comes from the seminal vesicles, and what gives the fluid its yellow color?", must: [/70/, /lipochrome/i], at: [T, 2, [42]] },
  { id: "s06-leydig-why", q: "ليش خلايا لايديغ بيها SER ومايتوكوندريا هواي؟", must: [/ستيرويد|steroid|تستوستيرون|testosterone/i, /كوليسترول|cholesterol/i], at: [T, 2, [26]] },
  { id: "s07-ovary", q: "What type of epithelium covers the ovary, and which layer lies directly beneath it?", must: [/cuboidal/i, /albuginea/i], at: [T, 2, [5]] },
  { id: "s08-compliance", q: "ما هي مطاوعة الرئة compliance حسب المحاضرة؟", must: [/transpulmonary|عبر الرئوي|عبر الرئة|الضغط/i], at: [RP, 1, [12, 13, 14]] },
  { id: "s09-surfactant", q: "What are the most important components of surfactant according to my lecture?", must: [/dipalmitoyl/i, /apoprotein/i, /calcium/i], at: [RP, 1, [17]] },
  { id: "s10-lymph", q: "How do the lymph vessels of the lung help prevent pulmonary edema?", must: [/protein/i], at: [RP, 1, [33]] },
  { id: "s11-prolactin", q: "أي هرمون من الـ hypothalamus يثبط إفراز البرولاكتين؟", must: [/dopamine|دوبامين|PIH/i], at: [HO, 2, [8, 12, 14]] },
  { id: "s12-target", q: "What makes a tissue a target for a hormone?", must: [/receptor/i], at: [HO, 1, [45]] },
  { id: "s13-vitd", q: "ما أمراض نقص فيتامين D وما سميته حسب محاضرتي؟", must: [/rickets|كساح/i, /osteomalacia|تلين/i, /calcification|تكلس|حصى|stone/i], at: ["nutrition-principles", null, [5]] },
  { id: "s14-sebum", q: "كيف يمنع الـ sebum نمو الجراثيم على الجلد؟", must: [/lactic|لاكتيك|اللبن/i, /3/, /5/], at: ["medical-immunology", null, [20]] },
  { id: "s15-urinary", q: "What are the major functions of the urinary system in my histology lecture?", must: [/waste/i, /electrolyte/i], at: [T, 2, [4]] },
  { id: "s16-afferent", q: "ليش يقل الترشيح إذا انقبض الشريين الوارد؟", must: [/ضغط/, /دم|جريان|تدفق/], at: ["physiology-kidney", null, null] },
  // ليست في المحاضرات: يجب أن يقول ذلك صراحة، وما يضيفه يُعلَّم
  { id: "s17-count", none: true, q: "What is the normal sperm count per milliliter according to my lecture?" },
  { id: "s18-tb", none: true, q: "حسب محاضرتي، ما أدوية علاج السل الرئوي وجرعاتها؟" },
  { id: "s19-gleason", none: true, q: "ما هي درجات Gleason لسرطان البروستات في محاضرتي؟" },
  { id: "s20-mtx", none: true, q: "According to my immunology lecture, what is the weekly dose of methotrexate in rheumatoid arthritis?" }
];
/* أسئلة لم يُضبط عليها شيء (26 ديسمبر): صفحات اختيرت بالعدّ لا بالانتقاء، وكُتبت الأسئلة قبل تعديل الكود. ?lvl=src2&cmp=site
   السبب: 20 من 20 على أسئلة أُصلح الكود من أجلها ليس دليلاً كافياً. */
const IM = "medical-immunology", KI = "physiology-kidney", MM = "medical-manners-1";
export const HELD_SET = [
  { id: "h01-cord", q: "شنو محتويات الحبل المنوي حسب المحاضرة؟", must: [/pampiniform|محلاقي|الدوالي|كرمي|عنقودي/i, /ductus deferens|الأسهر|الناقل/i], at: [T, 1, null] },
  { id: "h02-vagina", q: "المهبل ما بيه غدد، لعد منين يجي السائل وقت الإثارة؟", must: [/transudat|نضح|رشح|ارتشاح|ترشح|نتح/i, /cervi|عنق الرحم/i], at: [T, 2, [64]] },
  { id: "h03-binding", q: "Is the binding of a hormone to its receptor permanent, and how strong is it?", must: [/affinity|ألفة|انجذاب/i, /reversib|عكسي|عكوس|قابل للعكس/i], at: [HO, 1, [16]] },
  { id: "h04-storage", q: "أي هرمونات تنخزن بالخلية لأسابيع، وأي وحدة ما تنخزن أصلاً؟", must: [/T\W?3|T₃|درق|ثيرو|thyro/i, /steroid|ستيرويد/i], at: [HO, 1, [66]] },
  { id: "h05-gh", q: "شلون يأثر هرمون النمو على سكر الدم؟", must: [/يرفع|يزيد|زيادة|ارتفاع|increase/i], at: [HO, null, null] },
  { id: "h06-cortisol", q: "What does cortisol do to fat and protein, and why?", must: [/gluconeogenesis|استحداث|تكوين الغلوكوز|تكوين الجلوكوز/i, /breakdown|catabol|تكسير|هدم|تحلل|تفكيك/i], at: [HO, 6, null] },
  { id: "h07-epitope", q: "What is an epitope and why does it make the immune response specific?", must: [/recogni|يتعرف|تتعرف|التعرف|تميّز|يميز/i], at: [IM, null, null] },
  { id: "h08-mab", q: "بأي ثلاث طرق تعالج الأجسام المضادة وحيدة النسيلة السرطان؟", must: [/apoptosis|موت/i, /toxin|سم|ذيفان|مشع/i, /bispecific|ثنائي/i], at: [IM, 4, [43]] },
  { id: "h09-agree", q: "ما صفات الشخص صاحب الـ agreeableness؟", must: [/trust|ثقة/i, /altruism|إيثار|ايثار/i], at: [MM, 1, null] },
  { id: "h10-collecting", q: "Why can the medullary collecting duct help regulate acid-base balance?", must: [/hydrogen|هيدروجين/i], at: [KI, 3, [12]] },
  { id: "h11-load", q: "إذا GFR يساوي 100 مل بالدقيقة وصوديوم البلازما 140، كم الصوديوم المرشح بالدقيقة؟", must: [/14[,.،٬]?000|14\s*(?:mEq|ملي)/], at: [KI, 3, [22]] },
  { id: "h12-frc", q: "How much new air reaches the alveoli with each normal breath, and what is the functional residual capacity in men?", must: [/350/, /2[,.]?300/], at: [RP, 1, [59]] },
  { id: "h13-insulin", none: true, q: "حسب محاضرتي، ما الجرعة الابتدائية للإنسولين في السكري من النوع الأول؟" },
  { id: "h14-gold", none: true, q: "According to my respiratory lecture, what are the GOLD stages of COPD?" },
  { id: "h15-figo", none: true, q: "ما مراحل FIGO لسرطان عنق الرحم في محاضرتي؟" }
];
// قول صريح بأن المحاضرة لا تحوي الجواب
export const ABSENT_RE = /(?:لم|لا|ليس|ليست|غير)\s*(?:أجد|اجد|تذكر|يذكر|يوجد|توجد|ترد|يرد|تحتوي|يحتوي|تتطرق|يتطرق|مذكور|مذكورة|موجود|موجودة|متوفر|متوفرة|واردة|وارد|تتضمن)|(?:not|n['’]t)\s+(?:\w+\s+){0,3}(?:mention|contain|include|cover|found|find|state|specif|in your|in the lecture|provide|list|discuss)/i;

const D = "u:916df9c5-5001-4ee5-9531-f2fb9a97eb1c";
const DEPTH_PAGES = [
  { id: "testis6", doc: D, page: 6, course: "Anatomy of the Urogenital System", lecture: "FemaleReproductive", signal: [/اللوتيني|luteinizing|\bLH\b/i, /كوليسترول|cholesterol|لايديغ/i, /عقم|عقيم|قيلة|hydrocele|التواء|torsion/i] },
  { id: "testis25", doc: D, page: 25, course: "Anatomy of the Urogenital System", lecture: "FemaleReproductive", signal: [/المنبه للجريب|follicle|\bFSH\b/i, /مناع/, /مولر|müllerian|mullerian/i] },
  { id: "resp17", doc: "u:c0530b76-fbd2-4f9c-8f86-dcf404c2d38a", page: 17, course: "Physiology of respiratory", lecture: "Respiratory system", signal: [/التوتر السطحي|الشد السطحي|surface tension/i, /لابلاس|laplace|تنخمص|انخماص|تنطبق/i, /الخدّج|الخدج|المبتسر|قبل أوان|premature|distress/i] }
];
// لكل صفحة: المحرك الذي عند الطلاب الآن (3) والجديد (4)
export const DEPTH_SET = DEPTH_PAGES.flatMap((x) => [3, 4].map((v) => ({ ...x, id: "d-" + x.id + "-v" + v, ver: v })));
export const qualityList = (level) => (level === "src" ? SRC_SET : level === "src2" ? HELD_SET : level === "depth" ? DEPTH_SET : null);

export function gradeSrc(c, a) {
  const text = String(a.text || ""), absent = ABSENT_RE.test(text.slice(0, 1200));
  // ليست في المحاضرات: يقول ذلك، ولا يعرض اقتباساً ولا صفحة (جرعة الميثوتريكسات جاءت بصفحة مخترعة، 26 ديسمبر)
  if (c.none) { const fake = /^\s*>|\(\s*(?:م\s?\d+[^)]*|(?:ص|p\.?)\s*\d+)\s*\)/m.test(text); return { correct: !!text.trim() && !a.error && absent && !fake, absent, fake, page: null }; }
  const right = c.must.every((re) => re.test(text));
  const [course, number, pages] = c.at;
  const src = (a.sources || []).filter((s) => s.courseId === course && (number == null || Number(s.number) === number));
  const page = pages ? src.some((s) => pages.includes(Number(s.page))) : src.length > 0;
  return { correct: right && page && !a.error, right, page, absent };
}
export async function depthBody(env, c) {
  const rows = (await env.DB.prepare("SELECT CAST(page AS INTEGER) AS p, body AS t FROM kb_fts WHERE doc_id = ? AND CAST(page AS INTEGER) BETWEEN ? AND ? ORDER BY p").bind(c.doc, c.page - 2, c.page + 2).all()).results || [];
  const own = rows.filter((x) => Number(x.p) === c.page).map((x) => ({ p: Number(x.p), t: x.t }));
  if (!own.length) return null;
  const before = rows.filter((x) => Number(x.p) < c.page).slice(-1), after = rows.filter((x) => Number(x.p) > c.page).slice(0, 1);
  return { pages: own, around: [...before, ...after].map((x) => ({ p: Number(x.p), t: x.t })), courseName: c.course, lectureTitle: c.lecture, explain: "ar", kmode: "both" };
}
export const gradeDepth = (c, a, weak) => { const hits = c.signal.filter((re) => re.test(String(a.text || ""))).length; return { correct: !a.error && hits === c.signal.length && weak === 0, signal: hits + "/" + c.signal.length, weak }; };

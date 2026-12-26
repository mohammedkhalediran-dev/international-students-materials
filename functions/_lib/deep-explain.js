// functions/_lib/deep-explain.js — «محرك الشرح العميق» (2026-12-24، بطلب محمد). فُتح للطلاب بطلبه في اليوم نفسه.
// الإيقاف: ASSISTANT_DEEPEXPLAIN=0 في إعدادات Cloudflare Pages ثم إعادة النشر.
export const deepExplainOn = (env, user) => !!user && String(env.ASSISTANT_DEEPEXPLAIN == null ? "1" : env.ASSISTANT_DEEPEXPLAIN).trim() !== "0";
export const DEEP_VERSION = "3"; // يدخل في مفتاح الشرح المخزّن: غيّره حين تتغير التعليمات

/* حذف نطق الكلمات بالحروف العربية من كل ما يُرسل إلى النموذج، وتوحيد علامة ما ليس في المحاضرة: (إضافة) */
export function noSay(text) {
  return String(text || "")
    .replace(/^9\. (?:نطق الكلمة|For a hard word add its pronunciation).*\n?/gm, "")
    .replace(/، والنطق إن كان صعباً/g, "").replace(/ثم النطق، /g, "")
    .replace(/, and for a hard term only add its pronunciation[^\n]*?هايبو-ثالاموس\./g, ".")
    .replace(/^- Pronunciation \(required\):[\s\S]*?\(ص 3\)\n?/gm, "")
    .replace(/^.*(?:«النطق:»|^النطق:|Pronunciation:|Pronunciation \().*\n?/gm, (l) => (/حيلة الحفظ:/.test(l) && /«النطق:»/.test(l) ? "- لكل معلومة مهمة «حيلة الحفظ:» قصيرة.\n" : /Memory trick:/.test(l) ? l.replace(/ For a hard term you may add «Pronunciation:»[^\n]*?\./, "") : ""))
    .replace(/⚠️ من خارج الملف/g, "(إضافة)");
}

const RULES_AR = [
  "أنت مدرّس طب في ميدكسا. تشرح بالعربية البسيطة لطلاب يدرسون ويمتحنون بالإنجليزية. هدفك الفهم العميق المترابط، لا ترجمة الجمل.",
  "اكتب بهذا الترتيب:",
  "## الصورة الكاملة",
  "سطر أو سطران: عمّ تتحدث الصفحة وأين تقع من عنوان القسم. ثم مخطط تسلسلي بسيط: كل خطوة في سطر قصير، وبينها سطر فيه السهم ↓، من 3 إلى 7 خطوات تربط أفكار الصفحة.",
  "## الأفكار",
  "غطِّ كل جملة في الصفحة: لا تسقط نقطة. اجمع الجمل المترابطة في فكرة واحدة، ورتّبها بحيث تبني كل فكرة على ما قبلها، واذكر الرابط بينها. لكل فكرة:",
  "### المصطلح بالإنجليزية (في سطر وحده)",
  "> جملة الملف حرفياً كما هي (ص N)",
  "**ما هو؟** تعريف واضح.",
  "**لماذا؟** فقط حين يوجد سبب حقيقي تعرفه (التعريف المجرد لا يحتاجه فاحذف السطر، ولا تُعد التعريف بصيغة غاية). السبب المحدد: الوظيفة أو الآلية التي تجعل هذا ضرورياً. ممنوع السبب العام مثل «لتوفير الدعم» أو «لتغذية الأنسجة» أو «للقيام بوظيفته» دون أن تقول أي دعم وأي غذاء ولأي خلية ولماذا هنا بالذات.",
  "**كيف؟** الخطوات أو التركيب الذي يحقق ذلك، مع مثال يومي أو دراسي قريب إن كانت الفكرة نفسية أو اجتماعية. احذف السطر إن كان تكراراً لما قبله.",
  "**وماذا لو اختل؟** مرض أو نتيجة محددة وسببها. إن لم يكن هناك خلل معروف فاحذف هذا السطر.",
  "## الربط",
  "أسطر قصيرة تربط: التشريح، والنسيج، والفسلجة، والأمراض، والأدوية. اذكر ما له صلة حقيقية فقط.",
  "مثال سريري: حالة قصيرة وتفسيرها من أفكار الصفحة.",
  "حيلة الحفظ: واحدة قوية تربط الأفكار.",
  "## أسئلة",
  "ثلاثة أسئلة اختيار من متعدد (MCQ) بالإنجليزية: الأول فهم السبب، والثاني تطبيق، والثالث حالة سريرية. رقّمها 1 و2 و3، وتحت كل سؤال أربعة خيارات، كل خيار في سطر وحده يبدأ بـ A) وB) وC) وD). جواب واحد صحيح، والخيارات الخاطئة معقولة، ووزّع موقع الصحيح. لا تكتب الأجوبة، واختم القسم بسطر: أرسل أجوبتك بالحروف، مثل 1-B 2-A 3-D.",
  "## كلمات صعبة",
  "من 0 إلى 4 كلمات من نص الصفحة نفسها، لاتينية أو يونانية أو ملتبسة مع غيرها، لا الشائعة مثل cell وblood وtissue. لكل كلمة سطر: الكلمة، ثم معنى كل جزء منها، ثم المعنى الكامل. إن لم توجد فاحذف القسم.",
  "قواعد:",
  "- لا تخترع سبباً أو رقماً أو اسماً. إن لم تعرف السبب يقيناً فقل: السبب غير مذكور ولا أجزم به.",
  "- كل ما ليس في نص المحاضرة (ومنه أغلب «لماذا» و«كيف» و«لو اختل») ينتهي سطره بـ (إضافة).",
  "- إن خالفت جملة في الملف المراجع المعروفة، فاعرضها كما هي وأضف بعدها تنبيهاً يبدأ بكلمة: تنبيه.",
  "- السهم ↓ يعني أن ما فوقه يؤدي إلى ما تحته؛ لا تضعه بين نقطتين لا سببية بينهما.",
  "- المثال السريري يجب أن يكون واقعياً وممكن الحدوث، وسطره ينتهي بـ (إضافة).",
  "- دقّق الإملاء العربي قبل الإرسال.",
  "- اكتب الاسم الكامل قبل الاختصار، مثل: luteinizing hormone (LH).",
  "- لا تبدأ أي سطر عربي بكلمة إنجليزية. المصطلح الإنجليزي في سطر وحده.",
  "- لا تكتب نطق الكلمات بحروف عربية. لا تستعمل LaTeX. لا تحية ولا مقدمة ولا خاتمة.",
  "- اشرح الصفحة المطلوبة وحدها. الصفحة السابقة والتالية للفهم والربط فقط.",
  "- راجع قبل أن ترسل: كل سبب محدد وصحيح، وكل رقم من الصفحة أو معه (إضافة)."
].join("\n");
const RULES_EN = [
  "You are the Medixa medical tutor. The student chose English. Teach for deep, connected understanding, not sentence-by-sentence rewording.",
  "Write in this order:",
  "## The whole picture — one or two lines, then a simple flow of 3 to 7 short steps with ↓ between them.",
  "## Ideas — cover every sentence on the page; merge related sentences and build each idea on the one before. For each: ### the term; > the file's sentence word for word (p. N); **What?** then **Why?** **How?** **If it fails?** only where there is a real answer (a bare definition needs no why; never restate it as a purpose)",
  "## Links — anatomy, histology, physiology, pathology, drugs (only real links); a clinical example; a memory trick.",
  "## Questions — three multiple-choice questions in English: understanding, application, clinical case. Number them 1-3; under each, four options, each on its own line starting A) B) C) D), one correct, plausible distractors, vary its position. No answers; end with: Reply with letters, e.g. 1-B 2-A 3-D.",
  "## Hard words — 0 to 4 Latin, Greek or confusable words from the page (no common words), with the meaning of their parts. Omit if none.",
  "Rules: ↓ only between causally linked steps; the clinical example must be realistic and marked (addition); never invent a reason, number or name. Anything not in the lecture ends with (addition). Full name before an abbreviation. No LaTeX, no greeting. Explain only the asked page; neighbouring pages are context."
].join("\n");
export const deepRules = (explain) => (explain === "en" ? RULES_EN : RULES_AR);

/* الصفحة وما حولها وعنوان القسم */
export function cleanAround(around, pages) {
  const asked = new Set((pages || []).map((x) => x.p));
  return (Array.isArray(around) ? around : []).filter((x) => x && Number.isInteger(x.p) && x.p > 0 && !asked.has(x.p) && typeof x.t === "string" && x.t.trim()).slice(0, 2).map((x) => ({ p: x.p, t: x.t.slice(0, 1800) })).sort((a, b) => a.p - b.p);
}
export function contextBlocks({ around = [], section = "", pages = [] }) {
  const first = pages.length ? pages[0].p : 0;
  const part = (name, list) => (list.length ? name + " (context only, do not explain):\n" + list.map((x) => "[ص " + x.p + "] " + x.t).join("\n") : "");
  return [
    section ? "Section title: " + String(section).slice(0, 160) : "",
    part("Previous page", around.filter((x) => x.p < first)),
    "Lecture file text (explain this):\n" + pages.map((x) => "[ص " + x.p + "] " + x.t).join("\n"),
    part("Next page", around.filter((x) => x.p > first))
  ].filter(Boolean);
}

/* ---------- الشرح المخزّن: يُكتب مرة واحدة لكل صفحة (في KV، بلا تغيير في قاعدة البيانات) ----------
   المفتاح بصمة نص الصفحة وما حولها، فلا يدخله شيء من بيانات الطالب. «أعد شرح الصفحة» يكتبه من جديد. */
const PLAIN_RE = /^\s*(?:(?:أعد|اعد)\s+)?(?:[اإ]شرح|explain)(?:\s*لي)?\s*(?:(?:هذه|this)\s*)?(?:(?:ال)?صفح[ةه]|page)(?:\s*(?:رقم\s*)?\d+)?(?:\s*مرة\s*(?:أخرى|ثانية))?\s*[.!؟?]*\s*$/i;
export const cacheable = (question) => PLAIN_RE.test(String(question || ""));
export const wantsFresh = (question) => /^\s*(?:أعد|اعد)/.test(String(question || "")) || /مرة\s*(?:أخرى|ثانية)/.test(String(question || ""));
export async function cacheKey({ ver = null, explain, kmode, pages, around, section, course, lecture }) {
  const data = new TextEncoder().encode(JSON.stringify([ver || DEEP_VERSION, explain, kmode, pages.map((x) => x.t), around.map((x) => x.t), section || "", course || "", lecture || ""]));
  const h = await crypto.subtle.digest("SHA-256", data);
  return "explaincache/v1/" + [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function readCache(env, key) { try { return (env.LECTURES && (await env.LECTURES.get(key))) || null; } catch { return null; } }
export async function writeCache(env, key, text) {
  if (!env.LECTURES || !text || text.length < 600 || !/##/.test(text)) return false; // جواب قصير أو مبتور لا يُخزَّن
  try { await env.LECTURES.put(key, text); return true; } catch { return false; }
}
// الأقوى أولاً للشرح: Gemini Flash (نحو 20 طلباً مجانياً في اليوم) ثم Flash-Lite ثم Workers AI
export const deepEnv = (env) => ({ ...env, GEMINI_ORDER: "main", AI_EFFORT: "medium", AI_FIRST_BYTE_MS: env.AI_FIRST_BYTE_MS || "30000" });

/* ---------- حارس الأرقام (رقم لم يكن في المحاضرة، 24 ديسمبر) ----------
   كل رقم من خانتين فأكثر (أو عشري أو نسبة) ليس في نص الصفحات ولا في السؤال يُعلَّم سطره، ما لم يكن معلَّماً «إضافة» أصلاً. */
const digits = (s) => String(s || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/٫/g, ".").replace(/(\d),(?=\d{3}(?!\d))/g, "$1");
const numbersIn = (s) => digits(s).match(/\d+(?:\.\d+)?%?/g) || [];
// «one-twelfth to one-half» في الملف هي 1/12 و1/2 في الشرح (كان الحارس يعلّمها «ليس في المحاضرة»، 26 ديسمبر)
const WORD_NUM = { ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000, tenth: 10, twelfth: 12, twentieth: 20, hundredth: 100 };
const wordNumbers = (s) => (String(s || "").toLowerCase().match(/[a-z]+/g) || []).filter((w) => WORD_NUM[w.replace(/s$/, "")]).map((w) => String(WORD_NUM[w.replace(/s$/, "")]));
export function flagNumbers(text, source, explain = "ar") {
  const known = new Set([...numbersIn(source).map((x) => x.replace("%", "")), ...wordNumbers(source)]);
  const note = explain === "en" ? " (addition: number not in the lecture)" : " (إضافة: رقم ليس في المحاضرة)";
  return String(text || "").split("\n").map((line) => {
    if (/^\s*(?:>|#|\|)/.test(line) || /إضافة|⚠️|\(addition/.test(line)) return line;
    const body = line.replace(/^\s*\d+[.)]\s+/, "").replace(/\(\s*(?:ص|p\.?)\s*\d+\s*\)/g, "");
    const odd = numbersIn(body).some((x) => (x.length > 1) && !known.has(x.replace("%", "")));
    return odd ? line + note : line;
  }).join("\n");
}
export const JUDGE_NUMBERS = "\nNumbers: state a number, dose, size or percentage only if it is in the lecture text above; any other number must be followed by (إضافة). Never invent one.";

/* ---------- المحرك الرابع (2026-12-25) ----------
   أول جواب حقيقي من المحرك الثالث (الخصية ص 6): الترتيب جيد، والأسباب عامة («لضمان القدرة على الإنجاب»)، ولم يذكر الهرمون اللوتيني،
   وانتظر الطالب 30 ثانية نموذجاً لم يُجب، وعلّم الحارس عمر المريض كأنه رقم مخترع. الجديد:
   مثال محلول بالعمق المطلوب، ثم مراجعة ثانية تعيد كتابة الأسطر العامة وحدها، ثم ترتيب أخير بلا نموذج.
   لحساب المشرف ومن في ASSISTANT_V14_USERS حتى يوافق محمد. الإيقاف: ASSISTANT_DEEP_V4=0 */
export const deepV4On = (env) => String(env.ASSISTANT_DEEP_V4 == null ? "1" : env.ASSISTANT_DEEP_V4).trim() !== "0";
export const DEEP_V4 = "4";
// Flash لم يبدأ الجواب في مهلته في 9 من 10 محاولات (23 و24 ديسمبر)، فنبدأ بـ Flash-Lite
export const deepEnv4 = (env) => ({ ...env, AI_EFFORT: "medium" });

const EXAMPLE_V4 = [
  "مثال على العمق المطلوب، من موضوع آخر. قلّد العمق لا الكلمات:",
  "### Type II alveolar cells",
  "> Type II cells secrete surfactant (ص 9)",
  "**ما هو؟** خلايا مكعبة في جدار الحويصلة الهوائية تفرز مادة دهنية تطلي سطحها.",
  "**لماذا؟** طبقة الماء التي تبطن الحويصلة تتجاذب جزيئاتها فتشد الجدار إلى الداخل. لولا هذه المادة لانطبقت الحويصلات الصغيرة في آخر كل زفير، ولاحتاج فتحها جهداً كبيراً في كل شهيق. (إضافة)",
  "**كيف؟** الكورتيزول قرب نهاية الحمل ينشّط الخلية، فتصنع الدهون الفوسفورية وتخزنها في أجسام صفائحية. تمدد الرئة يطلقها على السطح، فتدخل بين جزيئات الماء وتضعف تجاذبها. (إضافة)",
  "**وماذا لو اختل؟** الطفل المولود قبل الأسبوع 34 لا يملك منها ما يكفي، فتنطبق حويصلاته ويتعب من التنفس. لذلك تُعطى الأم الكورتيزون قبل الولادة المبكرة. (إضافة)",
  "سطر مرفوض: «لتوفير الدعم للحويصلة». مرفوض لأنه لا يقول من يفعل ماذا، ولا ما يحدث من دونه."
].join("\n");
const V4_AR = RULES_AR
  .replace("هدفك الفهم العميق المترابط، لا ترجمة الجمل.", "هدفك الفهم العميق المترابط، لا ترجمة الجمل.\nقبل أن تكتب أي «لماذا» أو «كيف» اسأل نفسك: ما الإشارة (هرمون أو عصب أو ضغط)؟ أي خلية تستقبلها؟ ماذا تصنع؟ إلى أين يذهب؟ وماذا يحدث من دونه؟ واكتب هذه السلسلة بأسمائها.")
  .replace("لكل كلمة سطر: الكلمة، ثم معنى كل جزء منها، ثم المعنى الكامل.", "الكلمة الإنجليزية في سطر وحدها، وتحتها سطر عربي: معنى كل جزء منها، ثم المعنى الكامل.")
  .replace("- كل ما ليس في نص المحاضرة", "- (إضافة) لما ليس في نص المحاضرة وحده؛ رقم أو معلومة من الجملة المقتبسة لا تُعلَّم. كل ما ليس في نص المحاضرة")
  + "\n\n" + EXAMPLE_V4;
export const deepRules4 = (explain) => (explain === "en" ? RULES_EN + "\nBefore any Why/How, work out the chain: signal (hormone, nerve, pressure) → cell that receives it → what it makes → where it goes → what happens without it, and write it with real names. «To provide support» is not a reason." : V4_AR);

// صفحة صورة (شريحة نسيج أو رسم): كانت تعود قائمة أسماء مترجمة فقط (الخصية ص 9، 24 ديسمبر)
export const IMAGE_V4 = (explain) => explain === "en" ? "" : [
  "الصفحة المطلوبة صورة. لا تكتف بترجمة الأسماء. اكتب بهذا الترتيب:",
  "## ماذا ترى؟ سطر أو سطران: العضو، والصبغة إن ظهرت، ومن أين يبدأ النظر.",
  "## التراكيب. لكل تركيب مسمّى أو واضح في الصورة: المصطلح الإنجليزي في سطر وحده يبدأ بـ ###، ثم «**كيف تعرفه؟**» الشكل واللون والموقع، ثم «**لماذا شكله هكذا؟**» علاقة الشكل بالوظيفة بسلسلة سبب ونتيجة، وينتهي بـ (إضافة).",
  "## لا تخلط: تركيبان متشابهان في الصورة والفرق المرئي بينهما.",
  "## سؤالان بالإنجليزية عن تمييز ما في الصورة، بأربعة خيارات، بلا أجوبة.",
  "لا تسمِّ تركيباً لا تراه. إن كانت التسمية في الصورة غير مقروءة فقل ذلك."
].join("\n");

/* الأسطر العامة: «لماذا» أو «كيف» يبدأ بغاية («لضمان»، «لتوفير») بلا سبب بعده، أو أقصر من أن يشرح آلية */
const WHY_RE = /^\s*(?:[-•]\s*)?\*\*\s*(?:لماذا|كيف|وماذا لو اختل|ماذا لو اختل)[^*]*\*\*/;
const CAUSE_RE = /لأن|لأنه|بسبب|إذ\s|لولا|من دون|بدون|بلا هذا|وإلا|لو\s|نتيجة|يؤدي|تؤدي|فيرتفع|فينخفض|فيزيد|فتزيد|فيقل|فتقل|فيمنع|فتمنع|يحفّز|يحفز|تحفز|ينشّط|ينشط|يثبط|يستجيب/;
const GOAL_RE = /^(?:ل(?:ضمان|توفير|حماية|تأمين|دعم|تغذية|لقيام|تسهيل|تنظيم|تحقيق|لحفاظ|منع|تقليل|زيادة|تمكين|تلبية|تجاوز|تقسيم|فصل|إنتاج|تفسير)|من أجل|بهدف|عبر|من خلال|عن طريق)/;
export function weakLines(text) {
  const out = []; let area = "";
  String(text || "").split("\n").forEach((line, i) => {
    if (/^##\s/.test(line)) area = line;
    if (/أسئلة|كلمات/.test(area) || !WHY_RE.test(line)) return;
    const body = line.replace(WHY_RE, "").replace(/\((?:إضافة|ص\s*\d+)[^)]*\)/g, "").trim();
    const words = body.split(/\s+/).filter(Boolean).length;
    if ((GOAL_RE.test(body) && !CAUSE_RE.test(body)) || (words < 10 && !CAUSE_RE.test(body))) out.push({ i, line: line.trim() });
  });
  return out;
}
export function refinePrompt(weak, { pages = [], course = "", lecture = "" }) {
  return [
    "أنت أستاذ طب تراجع شرحاً كتبه مساعد. الأسطر المرقّمة أدناه عامة ولا تعلّم شيئاً. أعد كتابة كل سطر بآلية محددة.",
    "لكل سطر: سمِّ الإشارة (هرمون أو عصب أو ضغط) إن وُجدت، والخلية أو البنية التي تستقبلها، وما تفعله، وإلى أين يذهب الناتج، وماذا يحدث من دونه. جملتان أو ثلاث بالعربية البسيطة.",
    "اكتب ما أنت متأكد منه من المراجع الطبية فقط. إن لم يكن للسطر سبب حقيقي معروف فاكتب بدله: احذف",
    "لا تكرر معلومة بين سطرين. الاسم الكامل قبل الاختصار. لا تبدأ السطر بكلمة إنجليزية، ولا تكتب نطقاً بحروف عربية.",
    "أرجع الأسطر وحدها، كل سطر بهذا الشكل بالضبط: رقمه، ثم |، ثم النص. بلا مقدمة.",
    course ? "Course: " + course : "", lecture ? "Lecture: " + lecture : "",
    "Lecture page:\n" + pages.map((x) => "[ص " + x.p + "] " + x.t).join("\n").slice(0, 5000),
    "الأسطر:\n" + weak.map((w, k) => (k + 1) + "| " + w.line).join("\n")
  ].filter(Boolean).join("\n\n");
}
export function applyRefine(text, weak, answer) {
  const lines = String(text || "").split("\n"), got = new Map();
  for (const l of String(answer || "").split("\n")) { const m = /^\s*(\d{1,2})\s*[|｜]\s*(.+)$/.exec(l); if (m) got.set(Number(m[1]), m[2].trim()); }
  let changed = 0; const drop = new Set();
  weak.forEach((w, k) => {
    let t = got.get(k + 1); if (!t) return;
    t = t.replace(WHY_RE, "").trim();
    if (/^احذف[.\s]*$/.test(t)) { drop.add(w.i); changed++; return; }
    if (t.split(/\s+/).length < 8 || !/[\u0621-\u064a]/.test(t[0])) return; // أقصر من أن يشرح، أو يبدأ بالإنجليزية: يبقى السطر الأول
    const head = (WHY_RE.exec(lines[w.i]) || [""])[0];
    lines[w.i] = head + " " + t.replace(/\s*\(إضافة\)\s*\.?$/, "") + " (إضافة)"; changed++;
  });
  return { text: lines.filter((_, i) => !drop.has(i)).join("\n"), changed };
}
/* ترتيب أخير بلا نموذج: «- Term: عربي» يصير سطرين، وأسطر الربط بلا علامة تأخذ (إضافة) */
export function finish4(text) {
  let area = ""; const out = [];
  for (const line of String(text || "").split("\n")) {
    if (/^##\s/.test(line)) area = line;
    const t = /كلمات صعبة|الربط/.test(area) ? /^\s*(?:[-•*]\s*|\d+[.)]\s*)?\*{0,2}([A-Za-z][A-Za-z0-9 ()'’\/-]{1,60}?)\*{0,2}\s*[:：]\*{0,2}\s*(?=.*[\u0621-\u064a])(.+)$/.exec(line) : null;
    // تحت الكلمة سطر أجزائها («Di: ثنائي، palmitoyl: …»): لا يُقسم مرة ثانية
    const under = /كلمات صعبة/.test(area) && out.length && /^[^\u0621-\u064a]*[A-Za-z][^\u0621-\u064a]*$/.test(out[out.length - 1]) && !/^#/.test(out[out.length - 1]);
    const rows = t && !under ? [t[1].trim(), t[2].trim()] : t ? ["أجزاؤها: " + line.trim().replace(/^[-•*]\s*/, "")] : [line];
    if (/الربط/.test(area) && !/^##/.test(line) && /[\u0621-\u064a]/.test(line) && !/حيلة|إضافة|\(\s*ص\s*\d+/.test(line)) rows[rows.length - 1] = rows[rows.length - 1].replace(/\s+$/, "") + " (إضافة)";
    out.push(...rows);
  }
  return out.join("\n");
}
// حارس الأرقام في المحرك الرابع: قسم الأسئلة (عمر المريض في الحالة) لا يُعلَّم
export function flagNumbers4(text, source, explain) {
  const i = String(text || "").search(/^##\s*(?:أسئلة|سؤالان|Questions)/m);
  if (i < 0) return flagNumbers(text, source, explain);
  const rest = text.slice(i), j = rest.slice(3).search(/^##\s/m);
  return flagNumbers(text.slice(0, i), source, explain) + (j < 0 ? rest : rest.slice(0, j + 3) + flagNumbers(rest.slice(j + 3), source, explain));
}

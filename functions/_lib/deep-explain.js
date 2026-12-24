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
export async function cacheKey({ explain, kmode, pages, around, section, course, lecture }) {
  const data = new TextEncoder().encode(JSON.stringify([DEEP_VERSION, explain, kmode, pages.map((x) => x.t), around.map((x) => x.t), section || "", course || "", lecture || ""]));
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
export function flagNumbers(text, source, explain = "ar") {
  const known = new Set(numbersIn(source).map((x) => x.replace("%", "")));
  const note = explain === "en" ? " (addition: number not in the lecture)" : " (إضافة: رقم ليس في المحاضرة)";
  return String(text || "").split("\n").map((line) => {
    if (/^\s*(?:>|#|\|)/.test(line) || /إضافة|⚠️|\(addition/.test(line)) return line;
    const body = line.replace(/^\s*\d+[.)]\s+/, "").replace(/\(\s*(?:ص|p\.?)\s*\d+\s*\)/g, "");
    const odd = numbersIn(body).some((x) => (x.length > 1) && !known.has(x.replace("%", "")));
    return odd ? line + note : line;
  }).join("\n");
}
export const JUDGE_NUMBERS = "\nNumbers: state a number, dose, size or percentage only if it is in the lecture text above; any other number must be followed by (إضافة). Never invent one.";

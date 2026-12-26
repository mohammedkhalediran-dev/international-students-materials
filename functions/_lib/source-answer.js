// functions/_lib/source-answer.js — «الجواب من المحاضرة» (26 ديسمبر 2026، المرحلة 2 من طلب محمد: من المصدر، برقم الصفحة، وما ليس فيه يُقال).
// أول قياس على 20 سؤالاً من محاضراته كشف: 1) جرعة ميثوتريكسات باقتباس وصفحة مخترعين وهي ليست في أي محاضرة. 2) خمسة أجوبة صحيحة بلا مصدر
// ظاهر، لأن التعليمات تطلب (ص 3) ومقاطع البحث مرقّمة (م2، ص 5). 3) «لا أعرف، راجع الموقع» لسؤال جوابه في الصفحة 20.
// لحساب المشرف ومن في ASSISTANT_V14_USERS حتى يوافق محمد. الإيقاف: ASSISTANT_SOURCE=0
import { normQuote } from "./skills.js";

export const sourceOn = (env) => String(env.ASSISTANT_SOURCE == null ? "1" : env.ASSISTANT_SOURCE).trim() !== "0";

/* هل يسأل الطالب عن محاضرته بالذات؟ */
const REF_AR = /(?<![\u0621-\u064a])(?:(?:حسب|في|من|بحسب|وفق)\s+)?(?:هذه\s+|هذا\s+)?ب?(?:ال)?(?:محاضر(?:تي|اتي|ة|تنا|اتنا)|ملف(?:ي|ات)?(?:\s+المحاضرة)?|سلايد(?:ات)?)(?![\u0621-\u064a])/;
const REF_EN = /\b(?:according to|in|from|per|as in)\s+(?:my|the|our|this)\s+(?:[\w-]+\s+){0,3}(?:lectures?|slides?|file|handout)\b|\bmy\s+(?:[\w-]+\s+){0,3}lectures?\b/i;
export const asksLecture = (q) => REF_AR.test(String(q || "")) || REF_EN.test(String(q || ""));
// السؤال بلا «حسب محاضرتي»: هذه الكلمات لا توجد في الشرائح فتضعف درجة الصلة
export const stripRef = (q) => String(q || "").replace(new RegExp(REF_EN.source, "gi"), " ").replace(new RegExp(REF_AR.source, "g"), " ").replace(/\s+/g, " ").replace(/^[\s،,.:]+/, "").trim() || String(q || "");

export const latinShare = (q) => { const l = String(q || "").replace(/[^\p{L}]/gu, ""); return l ? l.replace(/[^a-zA-Z]/g, "").length / l.length : 0; };
/* سؤال عربي: جملة إنجليزية كاملة بلغة الشرائح. البحث كان بكلمات متفرقة، ونموذج الترتيب يفهم السؤال كاملاً أفضل */
export async function englishQuestion(env, question, aiText, ms = 3000) {
  if (!env.AI || latinShare(question) >= 0.8) return "";
  try {
    let timer;
    const out = await Promise.race([env.AI.run(env.CF_AI_FAST_MODEL || "@cf/meta/llama-3.1-8b-instruct-fast", {
      messages: [
        { role: "system", content: "Translate the medical student's question into ONE short English question, using the terms English histology, physiology and biochemistry lecture slides use (for example: نطفة = spermatozoa, سليفة النطفة = spermatogonium, مطاوعة الرئة = lung compliance, الشريين الوارد = afferent arteriole). Do not answer it. Output only the English question." },
        { role: "user", content: String(question).slice(0, 500) }
      ], max_tokens: 80, temperature: 0 // السؤال نفسه يجد الصفحة نفسها كل مرة (سؤال الفصيصات وجدها مرة وفقدها مرة، 26 ديسمبر)
    }), new Promise((ok) => { timer = setTimeout(() => ok(null), ms); })]).finally(() => clearTimeout(timer));
    const t = String(aiText(out) || "").split("\n")[0].replace(/^["'\s]+|["'\s]+$/g, "").slice(0, 300);
    return latinShare(t) >= 0.8 && t.split(/\s+/).length >= 3 ? t : "";
  } catch { return ""; }
}

/* المصطلح الإنجليزي الذي كتبه الطالب بحروفه موجود في صفحة: هذه الصفحة لا تُعدّ «ضعيفة الصلة» مهما قال نموذج الترتيب
   (فحص الكلمات العشوائية، 26 ديسمبر: الكلمة في المحاضرة والجواب «لم أجد») */
const COMMON = new Set("described describe according explain lecture lectures please summary important define definition question answer between which there their about these those would should could example mention mentioned says stated uploaded professor anatomy physiology histology biochemistry immunology respiratory kidney normal".split(" "));
export const ownTerms = (q) => [...new Set(String(q || "").toLowerCase().match(/[a-z][a-z-]{4,}/g) || [])].filter((w) => !COMMON.has(w)).slice(0, 6);
const holds = (x, terms) => { const t = (String(x.title || "") + " " + String(x.text || "")).toLowerCase(); return terms.every((w) => t.includes(w)); };
export async function withExact(items, terms, search) {
  if (!terms.length || items.some((x) => holds(x, terms))) return { items: terms.length ? [...items.filter((x) => holds(x, terms)), ...items.filter((x) => !holds(x, terms))] : items, exact: terms.length > 0 };
  const more = (await search(terms).catch(() => [])).filter((x) => holds(x, terms)).slice(0, 3);
  const ids = new Set(more.map((x) => x.rid));
  return { items: [...more, ...items.filter((x) => !ids.has(x.rid))].slice(0, 8), exact: more.length > 0 };
}

/* الصفحة قبل أفضل نتيجة وبعدها: الشرائح قصيرة، والسبب غالباً في الشريحة التالية */
export async function neighbours(env, items) {
  const top = items[0], p = top ? Number(top.page) : 0;
  if (!p || !env.DB) return [];
  try {
    const rows = (await env.DB.prepare("SELECT rowid AS rid, page, title, body FROM kb_fts WHERE doc_id = ? AND CAST(page AS INTEGER) IN (?, ?) ORDER BY CAST(page AS INTEGER) LIMIT 4").bind(top.docId, p - 1, p + 1).all()).results || [];
    const have = new Set(items.map((x) => x.docId + "#" + x.page));
    const out = [];
    for (const r of rows) { const k = top.docId + "#" + Number(r.page); if (have.has(k)) continue; have.add(k); out.push({ rid: Number(r.rid), docId: top.docId, courseId: top.courseId, number: top.number, page: Number(r.page), title: r.title, text: String(r.body || "").slice(0, 900), near: true }); }
    return out;
  } catch { return []; }
}

export const ABSENT_LINE = { ar: "لم أجد هذا في محاضراتك المرفوعة.", en: "I couldn't find this in your uploaded lectures." };
const ABSENT_START = /(?:لم|لا|ليس|ليست|غير)\s*(?:أجد|اجد|تذكر|يذكر|يوجد|توجد|ترد|يرد|تحتوي|يحتوي|مذكور|مذكورة|موجود|موجودة|متوفر|متوفرة|وارد|واردة|تتضمن)|(?:not|n['’]t)\s+(?:\w+\s+){0,3}(?:mention|contain|include|cover|found|find|in your|in the lecture)/i;

/* آخر ما يقرؤه النموذج: مصدر، ثم سبب، ثم ما ليس في المحاضرة. shape = السؤال العادي؛ مع وضع (شرح، مقارنة…) تبقى قواعد المصدر وحدها */
export function sourceRules(explain, { has = false, asked = false, shape = true, only = false } = {}) {
  const ar = explain !== "en", none = ABSENT_LINE[ar ? "ar" : "en"];
  if (!ar) return [
    "Source rules for this question (they win over anything above):",
    has ? "- The numbered excerpts [م1] [م2]… come from the student's lectures. Read all of them before writing: the answer may sit in a later excerpt, in other words, or as a number inside a sentence." : "- No lecture excerpt matched this question.",
    has ? "- Every point from an excerpt carries its excerpt number and page together, exactly like (م2، ص 5). Never write a page alone, and never a page or number that isn't shown." : "",
    has && shape ? "- Order: **Answer** (one or two lines that answer every part) → **From your lecture** (the file's sentence word for word on a line starting with > and its citation) → " + (only ? "" : "**Why?** (the real chain: signal, cell or structure, what it does, what follows, what happens without it; each line is either the lecture's own statement with its citation, or yours ending with (addition), never both) → ") + "**Memory trick** (one line, only if it really helps)." : "",
    "- If the excerpts don't hold the answer, the first line is exactly: " + none + (only ? " Then stop." : " Then answer correctly from general medical knowledge, each line ending with (addition), with no quotation, no page and no citation."),
    "- Never put a > before a sentence that isn't in the excerpts."
  ].filter(Boolean).join("\n");
  return [
    "قواعد المصدر لهذا السؤال (تغلب ما قبلها عند التعارض):",
    has ? "- المقاطع المرقّمة [م1] [م2]… من محاضرات الطالب نفسه. اقرأها كلها قبل أن تكتب: قد يكون الجواب في مقطع متأخر، أو بصياغة أخرى، أو رقماً داخل جملة." : "- لم يجد البحث أي مقطع من محاضرات الطالب عن هذا السؤال.",
    has ? "- كل معلومة من مقطع يتبعها رقم المقطع والصفحة معاً بهذا الشكل بالضبط: (م2، ص 5). لا تكتب الصفحة وحدها، ولا رقماً أو صفحة لم تظهر لك." : "",
    has && shape ? [
      "- اكتب بهذا الترتيب:",
      "**الجواب**",
      "سطر أو سطران بالعربية يجيبان عن كل جزء من السؤال مباشرة.",
      "**من محاضرتك**",
      "> جملة المحاضرة الإنجليزية حرفياً (م2، ص 5)",
      "وتحتها معناها بالعربية إن أضاف شيئاً إلى الجواب.",
      only ? "" : "**لماذا؟**",
      only ? "" : "السبب الحقيقي سلسلةً: ما الإشارة أو القوة، وأي خلية أو بنية تستقبلها، وماذا تفعل، وماذا ينتج، وماذا يحدث من دونه (مرض أو نتيجة). جملتان إلى أربع.",
      only ? "" : "«لتوفير مساحة» و«لدعم العضو» و«لضمان وظيفته» ليست أسباباً. مثال على العمق المطلوب من موضوع آخر: «الشعيرة الكبيبية بين شريينين لا بين شريين ووريد، فيبقى ضغطها عالياً على طولها ويدفع الماء خارجها. لو كان بعدها وريد لهبط الضغط وتوقف الترشيح. (إضافة)»",
      only ? "" : "كل سطر هنا واحد من اثنين: كلام المحاضرة وعليه رقم مقطعه، أو تفسيرك وعليه (إضافة). لا تضع صفحة على سبب لم تقله المحاضرة.",
      "**حيلة الحفظ**",
      "سطر واحد بكلمات عربية سليمة يربط الجواب بشيء يُتذكر. لا تصنع اختصاراً من حروف عربية. إن لم تجد حيلة نافعة فاحذف العنوان."
    ].filter(Boolean).join("\n") : "",
    has && shape ? "- المصطلح الإنجليزي في سطر وحده أو بعد اسمه العربي بين قوسين، ولا يبدأ سطر عربي بكلمة إنجليزية." : "",
    "- إن لم يكن الجواب في المقاطع فأول سطر حرفياً: " + none + (only ? " ثم توقف." : " وبعده الجواب الصحيح من المعرفة الطبية العامة، ينتهي كل سطر منه بـ (إضافة)، بلا اقتباس وبلا رقم صفحة. وعند الجرعات أضف: راجعها في مرجع دوائي قبل أي استعمال. لا تكتفِ بـ «لا أعرف»، ولا تحل الطالب إلى الموقع."),
    has ? "- إن كان جزء من الجواب فقط في المقاطع، فقل أي جزء ليس فيها." : "",
    "- لا تضع العلامة > قبل جملة ليست في المقاطع. اختراع مصدر أسوأ من قول «لم أجد»."
  ].filter(Boolean).join("\n");
}
// تعليمات سابقة تناقض مقاطع البحث: «(ص 3)» وحدها، و«قل لا أعرف وأين يبحث في الموقع» لسؤال طبي
export const fixPrompt = (t) => String(t || "")
  .replace("ضع رقم الصفحة بعد المعلومة المأخوذة منه، مثل (ص 3).", "ضع رقم المقطع والصفحة بعد المعلومة المأخوذة منه، مثل (م2، ص 5).")
  .replace("2. أي معلومة من خارجه تبدأ بالعلامة: (إضافة).", "2. أي معلومة من خارجه ينتهي سطرها بـ (إضافة).")
  .replace("If such a fact is missing, say you don't know and where on the site to look.", "If a grade, date or schedule is missing, say you don't know and where on the site to look; a medical question always gets a medical answer.");

/* ---------- تدقيق الجواب بلا نموذج: كل صفحة تظهر للطالب موجودة فعلاً في مقطع ----------
   items: [{ n, page, text }] المقاطع التي أُعطيت للنموذج. */
const CITE = /\(\s*(?:م\s?(\d{1,2})\s*[،,]?\s*)?(?:(?:ص|p\.?)\s*(\d{1,4}))?\s*\)/g;
const label = (x) => "(م" + x.n + (x.page ? "، ص " + x.page : "") + ")";
export function finishSource(text, { items = [], asked = false, explain = "ar" } = {}) {
  const list = items.map((x) => ({ ...x, t: normQuote(x.text) }));
  const whose = (body) => {
    const parts = String(body).split(/…|\.\.\./).map(normQuote).filter((x) => x.length >= 6);
    return parts.length ? list.find((x) => parts.every((p) => x.t.includes(p))) || null : null;
  };
  const cites = (line) => line.replace(CITE, (all, m, p) => {
    if (!m && !p) return all;
    const byN = m ? list.find((x) => x.n === Number(m)) : null;
    if (byN && (!p || !byN.page || Number(p) === byN.page)) return label(byN);
    const byP = p ? list.find((x) => x.page === Number(p)) : null;
    return byP ? label(byP) : byN ? label(byN) : "";
  }).replace(/ +([.،,:؛])/g, "$1").replace(/[ \t]+$/g, "");
  const out = []; let last = "";
  for (const raw of String(text || "").split("\n")) {
    const q = /^(\s*(?:[-*•]\s+)?)>\s?(.*)$/.exec(raw);
    let line;
    if (q) {
      const body = q[2].replace(CITE, (a, m, p) => (m || p ? "" : a)).trim(), hit = whose(body);
      line = !body ? "" : hit ? "> " + body + " " + label(hit) : body; // جملة ليست في أي مقطع: لا تظهر كاقتباس ولا بصفحة
      last = hit ? label(hit) : "";
    } else {
      line = cites(raw);
      if (/^\s*[-*•]?\s*$/.test(line) && raw.trim()) continue; // لم يبق في السطر إلا صفحة مخترعة
      if (last && line.trim().replace(/\.$/, "") === last) { last = ""; continue; } // المصدر مكرر تحت الاقتباس
      if (line.trim()) last = "";
    }
    out.push(line);
  }
  let t = out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const cited = /\(م\d+/.test(t);
  // «لم أجد» مكتوبة في وسط الجواب بعد معلومة عامة: الطالب يقرأ المعلومة أولاً كأنها من محاضرته، فتُرفع إلى أول سطر
  if (asked && t && !cited && !ABSENT_START.test(t.split("\n")[0])) {
    const keep = t.split("\n").filter((l) => !(l.length < 170 && ABSENT_START.test(l) && /محاضر|lecture/i.test(l)));
    if (keep.length < t.split("\n").length) t = ABSENT_LINE[explain === "en" ? "en" : "ar"] + "\n\n" + keep.join("\n").replace(/\*\*من محاضرتك\*\*\s*(?=\n|$)/g, "").replace(/\n{3,}/g, "\n\n").trim();
  }
  const absent = ABSENT_START.test(t.slice(0, 400));
  if (asked && t && !cited && !absent) {
    const s = supporting(t, list);
    if (s) t += "\n\n" + (explain === "en" ? "Source: " : "المصدر: ") + label(s);
    else t = ABSENT_LINE[explain === "en" ? "en" : "ar"] + "\n\n" + t;
  }
  return t;
}
/* جواب صحيح بلا مصدر: المقطع الذي فيه أرقام الجواب ومصطلحاته نفسها، وإلا فلا مصدر */
export function supporting(text, list) {
  const nums = [...new Set(String(text).match(/\d+(?:\.\d+)?/g) || [])], lat = [...new Set((String(text).toLowerCase().match(/[a-z]{6,}/g) || []))];
  let best = null, top = 0;
  for (const x of list) {
    const own = new Set(String(x.text).match(/\d+(?:\.\d+)?/g) || []), body = String(x.text).toLowerCase();
    const big = nums.filter((n) => own.has(n)), shared = lat.filter((w) => body.includes(w)).length, score = big.length * 2 + shared;
    const enough = big.length === nums.length && ((nums.length > 1 && big.some((n) => n.length > 1)) || (shared >= 3 && shared >= lat.length * 0.6)); // رقم واحد غريب يكفي لرفضه
    if (enough && score > top) { top = score; best = x; }
  }
  return best;
}
/* النموذج الخفيف يكتب أحياناً تعليماته في أول الجواب («The student chose English…»، 26 ديسمبر) */
export const dropEcho = (t) => String(t || "").replace(/^\s*(?:The student chose English: write the explanations in English\.|Put each term and each quoted sentence on its own line\.|No lecture excerpt was provided for this topic, and it is not present in the platform data\.)\s*/gm, "").replace(/The student chose English: write the explanations in English\.\s*|Put each term and each quoted sentence on its own line\.\s*/g, "");
/* حين لا يجيب Gemini: Gemma قبل gpt-oss-120b. على الأسئلة العشرين نفسها (26 ديسمبر): Gemma أصاب 19 من 20 في 8.4 ثانية وبنحو 24 نيوروناً للسؤال،
   وgpt-oss-120b أصاب 15 من 17 في 16 ثانية وبنحو 81، وشرح Gemma الطبي أدق. لا يغيّر نموذجاً حُدّد في الإعدادات ولا مقارنة النماذج */
export const GEMMA = "@cf/google/gemma-4-26b-a4b-it";
export const gemmaNext = (env) => (env.CF_AI_MODEL || String(env.CF_AI_STRICT || "") === "1" ? env : { ...env, CF_AI_MODEL: GEMMA });

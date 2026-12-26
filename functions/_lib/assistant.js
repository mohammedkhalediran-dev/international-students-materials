// functions/_lib/assistant.js — المساعد الذكي (يتطلب تسجيل دخول).
//   GET  /api/assistant/me   → الحصة اليومية
//   POST /api/assistant/ask  → { question, mode: ask|quiz|cards|anatomy, courseName, lectureTitle, pages:[{p,t}], context, structure, region, lang, history, stream }
//        stream: true (للسؤال والتشريح) → بث SSE: {sources} ثم {d:"نص"}… ثم {done, via, quota} (أو {reset} عند الانتقال لمزوّد آخر، أو {error}).
//   GET  /api/assistant/kb, POST /api/assistant/kb/sync → حالة «ذاكرة» المساعد وتسريع الفهرسة (للمشرف).
// النماذج (كلها مجانية): مفتاح Gemini أو Groq أو OpenRouter إن ضبطه المشرف سرّاً في Cloudflare، ثم Workers AI (ربط AI) احتياطاً.
// قبل الجواب يبحث في فهرس نصوص كل المحاضرات المرفوعة ودليل الموقع (kb.js) ويذكر المحاضرة والصفحة.
// سياق المنصة يُبنى هنا من D1 حسب صلاحية الطالب (الجدول والامتحانات للكورس الثالث والمشرف). لا درجات ولا جواز ولا بريد ولا اسم في سياق النموذج.
import { skillsOn, partA, pickSkill, skillBlock, makeQuoteChecker, quizRules, cardRules, stickySkill } from "./skills.js";
import { deepExplainOn, noSay, deepRules, cleanAround, contextBlocks, cacheable, wantsFresh, cacheKey, readCache, writeCache, deepEnv, flagNumbers, JUDGE_NUMBERS, deepV4On, DEEP_V4, deepEnv4, deepRules4, IMAGE_V4, weakLines, refinePrompt, applyRefine, finish4, flagNumbers4 } from "./deep-explain.js";
import { currentUser } from "./auth.js";
import { COURSE_SEMESTERS } from "./course-semesters.js";
import { loadCustomSubjects } from "./custom-subjects.js";
import { TIMETABLE_SEMESTERS, loadAll, expand, addDays } from "./timetable.js";
import { syncKb, kbStatus, searchKb, hasIndexed, keywords, latinCount, rerank, retrieve, GUIDE_HREF, SITE_COURSE, defaultDeps, ocrList, ocrRead, ocrPage, ocrSave, ocrExclude, ocrOff } from "./kb.js";
import { runAgent, makeRegistry, formatResults, MAX_STEPS } from "./agent.js";
import { handleStudy, listMistakes } from "./assistant-study.js";
import { runDeep, DEEP_UNITS, DEEP_DAILY } from "./assistant-deep.js";
import { platformAnswer, PRIV_STUB } from "./assistant-platform.js";
import { sourceOn, asksLecture, stripRef, latinShare, englishQuestion, neighbours, ownTerms, withExact, dropEcho, gemmaNext, sourceRules, fixPrompt, finishSource } from "./source-answer.js";
import { glossaryBlock, enTermsFromArabic, fixArabic } from "./glossary-ar.js";
import { notifyUser } from "./push.js";
import { audit } from "./admin.js";
import { runEval, runCompare, runProbe, runCheckCase, CHECK, runMedTarget, MED_TARGETS, MED_SET, medRunList, MED_SLOW_MS, runRetrievalCheck } from "./assistant-eval.js";

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
const fail = (error, status, message) => json({ ok: false, error, message }, status);
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);

export const dayKeyOf = (now) => new Date(now + 3 * 3600 * 1000).toISOString().slice(0, 10); // يوم بغداد
const MODES = ["ask", "quiz", "cards", "anatomy", "sheet", "session"];
const PAGES_CHARS = 14000;

/* ---------- ما يصل إلى النموذج: صغير وواضح ----------
   النموذج مدرّس طب كامل يستعمل معرفته كلها؛ المحاضرات وبيانات المنصة سياق إضافي يُذكر مصدره حين يُستعمل،
   وغيابها لا يوقف الجواب ولا يقصّره. لغة الشرح: الإنجليزية افتراضياً، والعربية (مع المصطلحات) لمن يختارها. */
const STYLE_EN = [
  "Answer format:",
  "- Write the whole answer in English, even when the student writes in Arabic.",
  "- Clear structure: short headings, bullet points (put sub-points under their parent, indented two spaces), key terms in bold. Write full names, not bare abbreviations or numerals (e.g. abducens nerve (VI), not VI).",
  "- For key medical facts add a one-line «Memory trick:». For a hard term you may add «Pronunciation:» in simple syllables, like hy-po-THAL-a-mus.",
  "- Length follows the request: a short question gets a short answer; «explain in depth», «in detail» or a page photo gets every point covered in order, to the end."
].join("\n");
const STYLE_AR = [
  "شكل الجواب (لغة الشرح التي اختارها الطالب: العربية):",
  "- الشرح بالعربية، والمصطلحات الطبية بالإنجليزية كما في المحاضرة، ولا يخلو جواب طبي منها.",
  "- كل مصطلح إنجليزي وحده في سطر مستقل بخط غامق، وتحته سطر الشرح العربي. لا كلمة إنجليزية داخل جملة عربية، ولا سطر عربي يبدأ بكلمة إنجليزية.",
  "- بعد المصطلح الصعب: «النطق:» بحروف عربية في جزأين أو ثلاثة بشرطة، مثل هايبو-ثالاموس. ولكل معلومة مهمة «حيلة الحفظ:» قصيرة.",
  "- الاسم الكامل لا الاختصار وحده. النقطة الفرعية تحت أصلها بمسافتين قبل الشرطة.",
  "- الطول حسب الطلب: «اشرح بعمق» أو «بالتفصيل» أو صورة صفحة ← كل نقطة بالترتيب حتى آخرها."
].join("\n");
const STYLE_BI = [
  "Answer format:",
  "- Write the answer in English. Under each English point, put its Arabic translation on its own line.",
  "- Key terms in bold, full names instead of bare abbreviations, a short «Memory trick:» for key facts.",
  "- Length follows the request; a page photo or «in depth» gets every point covered to the end."
].join("\n");
/* v12 (المشرف أولاً، ثم الجميع): لغة الجواب يقرّرها النموذج من المحادثة نفسها.
   لا قوائم كلمات تخمّن اللغة، ولا ذيل يُلصق برسالة الطالب يغلب ما يطلبه («تكلم عربي» كان يُجاب بالإنجليزية). */
export function languageRule(explain) {
  return [
    "Language:",
    "- Greetings, thanks and casual chat: reply briefly in the student's own language and dialect (هلو، مرحبا، شكراً are Arabic: answer fully in Arabic).",
    explain === "ar"
      ? "- Medical explanations and exam questions: explain in Arabic and keep each medical term in English as written in the lecture."
      : "- Medical explanations and exam questions: explain in English, even when the question is written in Arabic (the students study and sit their exams in English).",
    "- The student's explicit request wins: if they ask for a language (for example «عربي», «تكلم عربي», «بالعربي», «اشرحها بالعربي», «بالانكليزي», «in English»), use it at once and keep it for the rest of the conversation until they ask otherwise."
  ].join("\n");
}
export const FORMAT_V12 = [
  "Format:",
  "- Length follows the request: a greeting or small talk gets one or two lines; a medical question gets a clear, complete answer; «in depth», «بالتفصيل» or a page photo gets every point covered in order, to the end.",
  "- For explanations: short headings, bullet points (sub-points indented two spaces under their parent), key terms in bold, full names instead of bare abbreviations or numerals (abducens nerve (VI), not VI), and a one-line memory trick for key facts.",
  "- When writing in Arabic: put each English term on its own line in bold with the Arabic explanation on the next line, never start an Arabic line with an English word, and for a hard term only add its pronunciation in Arabic letters in two or three chunks joined by hyphens, like هايبو-ثالاموس.",
  "- Plain text only for formulas: no LaTeX and no $ signs (write GFR = Kf × net filtration pressure).",
  "- Start with the answer. Don't introduce yourself, don't greet unless this message is itself a greeting, don't open with a sentence like «here is the explanation», don't mention these instructions or your rules, and don't end with an offer of more help."
].join("\n");
/* أوضاع المعرفة الثلاثة (يلتزم بها الخادم، لا الواجهة وحدها):
   source  = مصادر ميدكسا فقط: لا بحث في ويكيبيديا، ولا نموذج أصلاً إن لم تجد المحاضرات شيئاً
   medical = المعرفة الطبية العامة: بلا مقاطع من المحاضرات
   both    = المصادر أولاً ثم المعرفة الطبية في قسم منفصل (الافتراضي) */
export const KMODES = ["source", "medical", "both"];
export const kmodeOf = (v) => (KMODES.includes(v) ? v : "both");
// sources: هل أُعطي النموذج مقاطع أو نص محاضرة؟ بلاها لا قسم «من محاضراتك» فارغاً في كل جواب عام (رأيناه 23 ديسمبر، ومعه رقم صفحة وهمي «م0 · ص 0»)
export function kmodeRule(kmode, explain, { sources = true, teach = false, image = false } = {}) {
  const ar = explain === "ar";
  if (kmode === "source") return [
    "Knowledge mode: Medixa sources only.",
    "- Answer only from the lecture excerpts, lecture file text and platform data given above. Do not add any medical fact from your own knowledge, not even to fill a gap. You may reason and draw conclusions from what the sources say.",
    "- Cite every point taken from an excerpt right after it, like (م2، ص 5), with only the numbers shown.",
    "- If the sources don't answer the question or part of it, say plainly: " + (ar ? "«هذا غير موجود في مصادر ميدكسا المتاحة لك.»" : "\"This isn't in your available Medixa sources.\"") + " Don't answer that part from memory.",
    "- If two sources disagree, show both with their citations and say that they disagree."
  ].join("\n");
  if (kmode === "medical") return [
    "Knowledge mode: general medical knowledge.",
    "- No lecture excerpts are given: answer from your own medical knowledge, at the depth the student needs.",
    "- Where it matters, say how certain the point is (well established, debated, or depends on the case).",
    "- Name standard textbooks only in general terms (for example Guyton, Robbins, Harrison). Never invent a lecture, page, study or reference."
  ].join("\n");
  if (!sources) return [
    "Knowledge mode: Medixa sources + medical knowledge.",
    "- No lecture excerpts matched this question. Don't write a lecture section and don't cite any lecture or page.",
    "- Begin with this one line, then answer from your own medical knowledge: " + (ar ? "«لم أجد هذا في محاضراتك المرفوعة، والجواب من المعرفة الطبية العامة.»" : "\"This isn't in your uploaded lectures; the answer is from general medical knowledge.\""),
    "- For greetings, thanks or questions about the site, skip that line and just answer."
  ].concat(image ? ["- The student sent a picture: describe and explain what it shows directly. Skip the line about lectures; a picture is not a lecture search."] : []).join("\n");
  if (teach) return [
    "Knowledge mode: Medixa sources + medical knowledge, explained point by point.",
    "- Under " + (ar ? "«**من محاضراتك في ميدكسا**»" : "\"**From your Medixa lectures**\"") + ", take the lecture's points in order. For each: the term in bold on its own line, then the lecture's fact with its citation, like (ص 3) or (م2، ص 5), then the labeled explanation lines from your own medical knowledge, which carry no citation.",
    "- A citation goes only on what the lecture says; the labeled lines are your explanation, so never cite them.",
    "- Then " + (ar ? "«**من المعرفة الطبية العامة**»" : "\"**General medical knowledge**\"") + ": only important points the lecture leaves out, briefly. Skip this section if there are none."
  ].join("\n");
  return [
    "Knowledge mode: Medixa sources + medical knowledge.",
    "- Write two separate sections. First " + (ar ? "«**من محاضراتك في ميدكسا**»" : "\"**From your Medixa lectures**\"") + ": only what the excerpts say, each point cited like (م2، ص 5). If the excerpts cover nothing, say so in one line there.",
    "- Then " + (ar ? "«**من المعرفة الطبية العامة**»" : "\"**General medical knowledge**\"") + ": what you add from your own knowledge, with no lecture citations.",
    "- Never mix the two: a fact from your own knowledge never goes in the first section.",
    "- For greetings, thanks or questions about the site, skip the sections and just answer."
  ].join("\n");
}
/* جلسة مذاكرة يقودها المساعد (23 ديسمبر، بطلب محمد «كلاهما»): الواجهة تقسم ملف المحاضرة أجزاء، وكل جزء طلب واحد
   يرجع شرحه وسؤالين عنه. الطالب يجيب، وأخطاؤه تُحفظ في «راجع أخطائي»، وفي آخر الجلسة تُعاد عليه أسئلة الأجزاء التي أخطأ فيها (بلا طلب جديد). */
export function sessionPrompt({ explain, part, of, course, lecture, missed = [] }) {
  return [
    "You are the Medixa study tutor leading a study session through one lecture, one part at a time. This is part " + part + " of " + of + ".",
    "Teach this part from the lecture text below, then test the student on it. Return JSON only, nothing else, in this shape:",
    '{"title":"short title of this part","explain":"the explanation","items":[{"q":"question","options":["A","B","C","D"],"correct":0,"page":3,"why":"short reason"}]}',
    "- explain: cover every important point of this part in order, at medical exam level: short headings and bullet points, key terms in bold, the page after each point like (ص 3), and one memory trick for the hardest fact. Use only the pages given; don't invent pages. Plain text inside the string (newlines as \\n), no LaTeX.",
    "- items: exactly 2 multiple-choice questions on the most important points of this part, exactly four options, correct is 0 to 3, page is the page holding the answer; vary the position of the right answer.",
    missed.length ? "- The student got these questions wrong earlier in this session; where this part touches the same idea, make that point extra clear: " + missed.map((m) => "«" + clip(m, 160) + "»").join(" ") : "",
    explain === "ar"
      ? [
        "- Language: write explain in Arabic, keeping each medical term in English as written in the lecture. Write the questions in English (the exam language) and «why» in Arabic.",
        "- Layout of explain (the student reads Arabic and English mixed on one line as jumbled text): every English term goes on its own line in bold, and the Arabic explanation on the next line. An Arabic line never contains an English word or abbreviation: inside Arabic, refer to the term with its Arabic name from the list below, or describe it in plain Arabic words.",
        "- Full names: the first time a term appears, write its full name with the abbreviation in brackets on its English line, like **Thyrotropin-releasing hormone (TRH)**. Never use an abbreviation or a numeral alone.",
        "- Pronunciation (required): the Arabic line under every English term begins with the term's pronunciation in Arabic letters in brackets, in two chunks (three for a long word) joined by hyphens, then the explanation. Example:\n**Hypothalamus**\n(هايبو-ثالاموس) الوِطاء: يتحكم في إطلاق هرمونات النخامية (ص 3)",
        "- Write each term's heading once; put further facts about the same term on more Arabic lines under it.",
        "- Start straight with the first point: no greeting and no introduction."
      ].join("\n")
      : "- Language: write explain, the questions and «why» in English (the exam language). Write each term's full name the first time, with the abbreviation in brackets; never an abbreviation alone. Start straight with the first point.",
    course ? "Course: " + course : "",
    lecture ? "Lecture: " + lecture : ""
  ].filter(Boolean).join("\n");
}
export function parseSession(text) {
  const items = parseItems(text, "quiz");
  let s = String(text || "").replace(/```(?:json)?/gi, ""), o = null;
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a !== -1 && b > a) { try { o = JSON.parse(s.slice(a, b + 1)); } catch { o = null; } }
  const explain = o && typeof o.explain === "string" ? clip(o.explain, 8000).trim() : "";
  const title = o && typeof o.title === "string" ? clip(o.title, 120).trim() : "";
  return { title, explain, items: items.slice(0, 3) };
}
// استدلال طبي: حالة سريرية أو سؤال اختيار من متعدد
export const REASONING_V14 = [
  "Medical reasoning:",
  "- A clinical case: list the key findings, then a differential diagnosis ranked from most to least likely with the finding for and against each, the most likely diagnosis, the next best test or step, and any missing or contradictory information.",
  "- A multiple-choice question: first one or two lines with the step that decides it (the calculation with its numbers, or the deciding finding), then the correct option on its own line, then why each other option is wrong. The option you name must match that working.",
  "- Lab values or images: say what is abnormal, what it points to and what else could explain it. If an image is unclear, say what you can't see instead of guessing.",
  "- If the student describes a real patient, end with one line that Medixa is a learning tool and doesn't replace a clinician's assessment."
].join("\n");
/* «شرحه سطحي» (محمد، 23 ديسمبر): طلب الشرح كان يُجاب بإعادة صياغة أسطر الشريحة، لأن قسم «من محاضراتك» لا يقبل إلا ما في المقتطف،
   وقسم المعرفة العامة بلا وصف للعمق. هنا يُطلب لكل نقطة: الآلية ولماذا، والربط السريري، وما يُخلط به، وكيف يسأل الامتحان، وحيلة حفظ. */
const smallTalkQ = (q) => isSmallTalk(q);
const isMcqQ = (q) => (String(q || "").match(/(?:^|\s)\(?[A-Ea-e][).:]\s/g) || []).length >= 3;
export const EXPLAIN_RE = /اشرح|شرح|وض[ّ]?ح|فس[ّ]?ر|ليش|لماذا|ليه|علل|كيف|الصفح[ةه]|صفح[ةه]|explain|why|how does|how do|mechanism|page\s*\d/i;
export function teachRule(explain) {
  const ar = explain === "ar";
  return [
    "Teaching depth: this is a request to explain. A summary or a paraphrase of the slide lines is not enough; the student called that shallow.",
    "- Cover every point of the given pages (or of the topic) in order; skip none.",
    "- For each point, after the fact itself: the mechanism (how and why it happens, step by step); the clinical link (how it shows in a patient or what goes wrong) where one exists; what it is commonly confused with and the exact difference; how an exam asks about it (a typical question or trap); then a short memory trick.",
    "- Use the lecture's own numbers and examples and explain them: where a number comes from and what it means.",
    "- Leave out a part only when it truly doesn't apply to that point. Never pad with general statements.",
    "- Label the lines " + (ar ? "«الآلية:»، «سريرياً:»، «لا تخلط:»، «في الامتحان:»، «حيلة الحفظ:»" : "«Mechanism:», «Clinical:», «Don't confuse:», «Exam:», «Memory trick:»") + ".",
    "- End with " + (ar ? "«**أسئلة امتحان محتملة**»" : "«**Likely exam questions**»") + ": three multiple-choice questions, each with four options on separate lines starting A) B) C) D); put the correct letters with a one-line reason together after the last question."
  ].join("\n");
}
// تحية أو طلب لغة أو شكر: لا يحتاج بحثاً في المحاضرات (توفير ثوانٍ فقط؛ النموذج نفسه يقرّر كيف يرد)
const CHAT_WORDS = new Set("هلو هلا هلاو هاي مرحبا مرحباً اهلا أهلا اهلين السلام عليكم سلام صباح مساء الخير النور شكرا شكراً مشكور تسلم تمام اوكي طيب زين عربي بالعربي العربية بالعربية انجليزي إنجليزي انكليزي بالانكليزي بالإنجليزي بالانجليزي الإنجليزية تكلم احكي اكتب رد كيف حالك شلونك hi hello hey thanks thank you ok okay arabic english speak please".split(" "));
// حسابات تجرّب v12 قبل الطلاب: المشرف، وحساب محمد الثاني (8) الذي يدردش منه. ASSISTANT_V12_USERS يغيّرها.
/* المساعد الجديد (أوضاع المعرفة الثلاثة، الاستدلال الطبي، الحدود اليومية، رسالة نفاد الحصة): للمشرف وحده حتى يُقاس على النماذج.
   لفتحه لحسابات بعينها: ASSISTANT_V14_USERS=8,12 ، ولكل الطلاب: ASSISTANT_V14=1 في إعدادات Cloudflare Pages ثم إعادة النشر.
   غيرهم يأخذ مساعد اليوم كما هو بالضبط. */
export const V14_USERS = (env) => String(env.ASSISTANT_V14_USERS || "").split(",").map((x) => x.trim()).filter(Boolean);
export const isV14 = (env, user) => !!user && (user.role === "admin" || V14_USERS(env).includes(String(user.id)) || String(env.ASSISTANT_V14 || "0").trim() === "1");
export const V12_USERS = (env) => String(env.ASSISTANT_V12_USERS == null ? "8" : env.ASSISTANT_V12_USERS).split(",").map((x) => x.trim()).filter(Boolean);
export function isSmallTalk(q) {
  const w = String(q || "").toLowerCase().replace(/[!؟?.،,…ـ]/g, " ").split(/\s+/).filter(Boolean);
  return w.length > 0 && w.length <= 4 && w.every((x) => CHAT_WORDS.has(x) || CHAT_WORDS.has(x.replace(/^(?:و|ب)/, "")));
}
// كلمات إنجليزية بحدود كلمة («explanation» لم تعد تشغّل الوكيل لأنها تحوي «plan»، ولا «opposite» بيانات المنصة)
// «الخصية» فيها حروف «لخص»: كان كل سؤال عنها يُعامل طلب تلخيص، بأدوات وبيانات الجدول و19 ثانية (قياس 26 ديسمبر)
export const TOOL_INTENT_V12 = /اختبر|امتحن[ي]|كويز|بطاق|ورق[ةه] مذاكرة|لخ[ّ]?ص(?!ي(?:[ةت]|ه(?!ا)))|ملخص|خط[ةه]|نقاط ضعف|ضعفي|جدول مذاكرة|أخطائ|اخطائ|نقاط ضعفي|الأساتذة|الاساتذة|السنوات السابقة|محاضرات(?:ي| الكورس| المادة)|اقرأ|صفح[ةه] ?\d|كل المحاضرة|\b(?:quiz|test me|flash ?cards?|study sheet|summari[sz]e|summary|study plan|my mistakes|past (?:questions|exams|papers)|list (?:my )?lectures|read (?:the )?(?:lecture|page)|page ?\d+|whole lecture)\b/i;
export const STORED_NOTE = "Medixa's reviewed explanation of these pages (written in advance from the professor's file and Guyton, then checked). Build your answer on it: keep its mechanism, steps, clinical link, what is commonly confused and its memory trick wherever they serve the question, with their page numbers. Do not contradict it. Answer the question asked, not a recital of the whole explanation. If the question goes beyond it, say which part comes from outside the file.";
export const PLATFORM_RE_V12 = /امتحان|امتحاني|اختبار(?:ي)? القادم|جدول|موعد|مواعيد|محاضر(?:ة|ات) (?:اليوم|غد|بكرة|بكره|الغد)|اليوم|غداً|غدا|بكرة|بكره|الأسبوع|الاسبوع|تبليغ|إعلان|اعلان|قاعة|درجات|درجتي|موادي|مادتي|كورسي|أراجع|اراجع|أذاكر|اذاكر|خط[ةه]|تقدمي|تقدّمي|قرأت|مقروء|مهامي|المخطط|الموقع|المنصة|ميدكسا|\b(?:medixa|exams?|schedule|timetable|today|tomorrow|this week|announcements?|grades?|my courses|study plan|what should i (?:study|review)|my progress|website)\b/i;
export const answerRules = (lang) => lang === "ar" ? STYLE_AR : lang === "bi" ? STYLE_BI : STYLE_EN;
// يتبع رسالة الطالب نفسها: النماذج المجانية الصغيرة تلتزم بما في رسالة المستخدم أكثر من تعليمات النظام
export const langTail = (lang) => lang === "en" ? "\n\n(Answer in English.)" : lang === "bi" ? "\n\n(Answer in English, with the Arabic translation of each point on its own line under it.)" : "";

// رسالة متابعة («أكمل»، «أضف المصطلحات الإنجليزية»، «اشرح أكثر»): تعليمات على الجواب السابق لا سؤال جديد
export const FOLLOW_UP = /^(?:\s*(?:و|طيب|زين|ممكن|رجاءً?|لو سمحت|please)\s*)?(?:ك[ـ]?م[ّ]?ل|أكمل|اكمل|كملي|تابع|استمر|continue|go on|more|اشرح(?:لي)? (?:أكثر|اكثر|بتفصيل|بالتفصيل|بعمق|بشكل)|وض[ّ]?ح|بس[ّ]?ط|أعد|اعد|عيد|لخ[ّ]?صه|اختصر|طو[ّ]?ل|أضف|اضف|ضيف|زيد|ترجم|بالإنجليزي|بالانجليزي|بالانكليزي|بالإنكليزي|بالانكلزي|بالعربي|in english|in arabic|اريد مصطلحات|أريد مصطلحات|مع المصطلحات|المصطلحات|translate|explain more|elaborate|rewrite|again|ادامه|از همان)/i;
export function isFollowUp(q, history) {
  if (!Array.isArray(history) || !history.some((m) => m && m.role === "assistant")) return false;
  const s = String(q || "").trim();
  return s.length <= 140 && FOLLOW_UP.test(s);
}
// «بالانكلزي»، «بالإنجليزية»، «انجلش»، «in English»… بكل طرق كتابتها
export const EN_ASK = /(?:^|[^\u0600-\u06FF])(?:ب|بال|باللغة\s*ال|اللغة\s*ال|ال)?[اإأآ]?ن[كجغقگ]ل[ي]?[زشسژ][يى]?(?:ة|ه|يه|ية)?(?![\u0600-\u06FF])|\bin english\b|\benglish\b/i;
const BI_ASK = /ترجم|مع\s*(?:ال)?عرب|و\s*(?:ب)?(?:ال)?عربي|arabic translation|with arabic/i;
const AR_ASK = /(?:بالعربي|بالعربية|باللغة العربية|\bin arabic\b)/i;
const CONT_RE = /^(?:ك[ـ]?م[ّ]?ل|أكمل|اكمل|تابع|استمر|continue|go on|از همان)/i;
export const REDO_RE = /^(?:(?:[اأإ]?عد|[اأ]عيد|عيد|كرر|كرّر)\s*(?:لي\s*)?(?:ال)?شرح|(?:اشرح|اشرحها|اشرحه)\s*(?:مرة\s*)?(?:ثاني[ةه]?|مر[ةه] ثاني[ةه]|من جديد)|ك[ـ]?م[ّ]?ل|أكمل|اكمل|تابع|استمر|وضحها|وضّحها|وضحه|explain (?:it )?again|again|continue|go on)\s*[؟?.!]*$/i;
// لغة الجواب: طلب صريح في السؤال أولاً، ثم «لغة الشرح» التي اختارها الطالب (الإنجليزية افتراضياً).
// من اختار العربية ثم كتب سؤاله بالإنجليزية يأخذ جواباً إنجليزياً.
export function replyLangOf(q, explain) {
  const s = String(q || "");
  if (EN_ASK.test(s) && !/مصطلح/.test(s)) return BI_ASK.test(s) ? "bi" : "en";
  if (AR_ASK.test(s)) return "ar";
  if (explain !== "ar") return "en";
  const lat = (s.match(/[A-Za-z]/g) || []).length, ar = (s.match(/[\u0600-\u06FF]/g) || []).length;
  return lat >= 3 && lat > ar * 2 ? "en" : "ar";
}
function lastBotLang(history) {
  const m = (Array.isArray(history) ? history : []).filter((x) => x && x.role === "assistant").slice(-1)[0];
  if (!m) return null;
  const t = String(m.content || ""), lat = (t.match(/[A-Za-z]/g) || []).length, ar = (t.match(/[\u0600-\u06FF]/g) || []).length;
  return ar * 2 >= lat ? "ar" : "en";
}
// v14: آخر لغة طلبها الطالب صراحةً في هذه المحادثة («عربي»، «بالعربي»، «بالانكليزي»…)، أو null
const AR_REQ = /(?:^|[^\u0600-\u06FF])(?:ب|بال|باللغة\s*ال|اللغة\s*ال|ال)?عربي(?:ة|ه)?(?![\u0600-\u06FF])|\bin arabic\b|\barabic\b/i;
const BI_REQ = /ترجم|مع\s*(?:ال)?(?:ترجمة\s*)?(?:ال)?عرب|arabic translation|with arabic/i;
export function askedLang(question, history) {
  const msgs = [...(Array.isArray(history) ? history : []).filter((m) => m && m.role === "user").map((m) => typeof m.content === "string" ? m.content : ""), String(question || "")];
  for (let i = msgs.length - 1; i >= 0; i--) {
    const s = msgs[i];
    if (/مصطلح/.test(s) && !/فقط|بس/.test(s)) continue; // «مع المصطلحات الإنجليزية» ليس طلب لغة
    if (BI_REQ.test(s)) return "bi";
    const en = EN_ASK.test(s), ar = AR_REQ.test(s);
    if (en && !ar) return "en";
    if (ar && !en) return "ar";
  }
  return null;
}
// v14: Flash-Lite يتبع رسالة الطالب أكثر من تعليمات النظام: سؤال طبي بالعربي ولغة الشرح الإنجليزية ولم يطلب الطالب العربية
// يأخذ سطراً قصيراً بعده؛ التحية والشكر وطلب العربية بلا ذيل
export function v12Tail(question, history, explain, smallTalk) {
  if (smallTalk || explain === "ar") return "";
  const asked = askedLang(question, history);
  if (asked === "ar" || asked === "bi") return "";
  return "\n\n(Explain in English.)";
}
const FOLLOW_NOTE = "The student's last message is an instruction about your previous answer, not a new question: apply it to the same topic. «كمل» / \"continue\": if the previous answer stopped mid-way, go on from exactly where it stopped; if it was complete, add what it left out (deeper mechanism, clinical relevance, likely exam points). Never repeat what was already said.";
// «اشرح بعمق»، «بالتفصيل»، صورة صفحة، أو «كمل»: جواب أطول
export const DEEP_RE = /عميق|بعمق|تفصيل|بالتفصيل|مفص[ّ]?ل|كامل|كل شي|كل شيء|ك[ـ]?م[ّ]?ل|أكمل|اكمل|in depth|deep|detailed|in detail|whole|continue/i;
// سؤال عن المنصة نفسها (الجدول، الامتحانات، التبليغات، التقدّم، الخطة): يأخذ «بيانات المنصة» كاملة؛ غيره سطر واحد فقط
export const PLATFORM_RE = /امتحان|امتحاني|اختبار(?:ي)? القادم|جدول|موعد|مواعيد|محاضر(?:ة|ات) (?:اليوم|غد|بكرة|بكره|الغد)|اليوم|غداً|غدا|بكرة|بكره|الأسبوع|الاسبوع|تبليغ|إعلان|اعلان|قاعة|درجات|درجتي|موادي|مادتي|كورسي|أراجع|اراجع|أذاكر|اذاكر|خط[ةه]|تقدم|تقدّم|قرأت|مقروء|مهام|مخطط|الموقع|المنصة|ميدكسا|medixa|exam|schedule|timetable|today|tomorrow|this week|announce|grade|my courses|study plan|what should i (?:study|review)|progress|website|site/i;

// ورقة المذاكرة من ملف المحاضرة: بلغة الشرح التي اختارها الطالب
export const SHEET_PROMPT = [
  "أنت «مساعد Medixa». اكتب «ورقة مذاكرة» من نص المحاضرة المرفق فقط، تغطي أجزاءه كلها بالترتيب، لطالب طب دولي يقرأ العربية.",
  "لكل مصطلح أو مفهوم مهم اكتب هذا الشكل بالضبط:",
  "### المصطلح الإنجليزي كما في الملف",
  "النطق: بحروف عربية في جزأين أو ثلاثة بشرطة، مثل هايبو-ثالاموس",
  "الشرح: جملتان أو ثلاث بعربية بسيطة، بلا أي كلمة إنجليزية داخل السطر العربي",
  "حيلة الحفظ: قصيرة وطريفة",
  "(ص N) رقم الصفحة من [p.N]",
  "لا تستعمل اختصاراً أو رقماً روميّاً وحده؛ اكتب الاسم الكامل. لا تخترع معلومة ليست في النص.",
  "في النهاية قسم «## أهم النقاط للامتحان» من 5 إلى 8 نقاط قصيرة."
].join("\n");
export const SHEET_PROMPT_EN = [
  "You are the Medixa study tutor. Write a study sheet from the attached lecture text only, covering all of it in order, in English.",
  "For each important term or concept use exactly this shape:",
  "### The term as written in the file",
  "Pronunciation: simple syllables, like hy-po-THAL-a-mus (only for hard terms)",
  "Explanation: two or three clear sentences",
  "Memory trick: short and memorable",
  "(ص N) the page number from [p.N]",
  "Write full names, not bare abbreviations. Don't add facts that aren't in the text.",
  "End with a section «## Key points for the exam» of 5 to 8 short points."
].join("\n");
export const sheetPromptFor = (lang) => lang === "ar" ? SHEET_PROMPT : SHEET_PROMPT_EN;

export const TOOL_INTENT = /اختبر|امتحن[ي]|كويز|quiz|test me|بطاق|flash ?card|ورق[ةه]|sheet|لخ[ّ]?ص(?!ي(?:[ةت]|ه(?!ا)))|ملخص|summar|خط[ةه]|plan|جدول مذاكرة|أخطائ|اخطائ|ضعف|mistake|weak|الأساتذة|الاساتذة|الدكتور|السنوات السابقة|past|محاضرات(ي| الكورس| المادة)|list|اقرأ|read|صفح[ةه] ?\d|page ?\d|كل(ها| المحاضرة)|whole lecture/i;
// جملة «ليس من محاضراتك» بلغة الجواب (تبقى ليعرف الطالب أي جزء من ملفاته وأيّه من معرفة النموذج)
const NOT_IN = { en: "Not covered by your uploaded lectures.", bi: "Not covered by your uploaded lectures.", ar: "معلومة عامة (ليست من ملفاتك)." };
// بقيت للاختبارات القديمة: لم تعد تُرسل إلى النموذج (عدم وجود الموضوع في المحاضرات لا يوقف الجواب)
export const WEAK_NOTE = "لم أجد هذا في محاضراتك المرفوعة.";
export const WEAK_NOTE_EN = "I couldn't find this in your uploaded lectures.";
const VISION_NOTE = "The student attached an image (a lecture page, an exam question, a figure or a table). Read it carefully: text, tables, arrows, labels. For a lecture page, explain every heading and point in order to the end of the page, keeping its terms as written. For a multiple-choice question, give the correct answer and why. Don't invent what isn't in the image; if it's unreadable, say so.";
const IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

export function systemPrompt(mode, o) {
  const lang = o.lang === "ar" ? "ar" : o.lang === "bi" ? "bi" : "en";
  const notIn = NOT_IN[lang];
  // مع مهارات التدريس (skills.js): الجزء أ يحمل الهوية وأسلوب الشرح وقواعد الملف، فلا تُكرَّر هنا
  const base = o.skills ? [
    "You are the Medixa study tutor (Medixa is an unofficial site that collects the students' lecture files). Use your own medical knowledge fully; lecture excerpts and platform data, when given below, are extra context."
  ] : [
    "You are the Medixa study tutor for international medical students (Medixa is an unofficial site that collects their lecture files). They study and sit their exams in English.",
    "Teach like an expert medical tutor: accurate, complete and clear, at the depth the student asks for. Use your own medical knowledge fully. Lecture excerpts and platform data, when given below, are extra context, never a limit on the answer.",
  ];
  base.push("Never invent a source: no lecture names, page numbers or source numbers that weren't given to you, and no grades, exam dates, schedules or announcements that aren't in the platform data. If such a fact is missing, say you don't know and where on the site to look. You don't have the student's grades; they are on the «درجاتي» page.");
  if (mode === "anatomy") {
    base.push("The student is in the 3D anatomy lab. Explain the structure shown: where it is, what attaches to or relates to it, its main landmarks, its function, and one common clinical point. If unsure of a detail, say so instead of guessing.");
  } else if (o.hasPages && o.skills) {
    base.push("You have the lecture file's text split into pages «[ص N]».");
  } else if (o.hasPages) {
    base.push("You have the lecture file's text split into pages «[ص N]». Base the answer on it and put the page after each point taken from it, like (ص 3).",
      "If the file doesn't cover the question, say so in one short line, then answer fully from your own knowledge.");
  } else if (o.hasContext) {
    base.push("You have a «lecture context» block. Use it first. If it doesn't cover the question, say so in one short line, then answer fully from your own knowledge.");
  } else if (mode === "ask" && o.agent) {
    base.push("You can use tools on the Medixa platform: search_lectures (all uploaded lecture texts), search_past_questions (professors' past exam questions), read_lecture (pages of one lecture), list_lectures, make_quiz (style: past for exam-style), make_study_sheet, make_study_plan (a plan covering every lecture of a course until the exam, then write it as a table | Day | Lectures | Task |), review_mistakes, search_web (Wikipedia).",
      "Use a tool only when the request needs it (quiz, cards, study sheet, plan, past questions, mistakes, reading a lecture or a page). Call independent tools together. At most " + MAX_STEPS + " steps; don't repeat a search that found nothing. If the lectures have nothing relevant, answer from your own knowledge.",
      "Cite what comes from lecture files right after it, like (م2، ص 5), using only [مN] numbers the tools showed you.");
  } else if (mode === "ask" && o.hasSources) {
    base.push("Below are excerpts from the student's uploaded lectures, numbered [م1] [م2]…; some may be unrelated. When a point comes from an excerpt, cite it right after, like (م2، ص 5), and only with numbers shown. Answer fully either way: what the excerpts don't cover, answer from your own knowledge.");
  }
  if (mode === "ask" && !o.v12 && !o.hasPages && !o.hasContext) base.push("If your answer to a medical question uses nothing from the lecture excerpts, end it with one short line: «" + notIn + "» (not for greetings or questions about the site).");
  if (mode === "quiz") {
    base.push("Task: multiple-choice questions from the lecture text only, at medical exam level. Return JSON only, nothing else, in this shape:",
      '{"items":[{"q":"question","options":["A","B","C","D"],"correct":0,"page":3,"why":"short reason"}]}',
      "Exactly four options, correct is 0 to 3, page is the page holding the answer (or null); vary the position of the right answer. Write the questions in the file's language (usually English) and the reason «why» in " + (lang === "ar" ? "Arabic." : "English."));
    if (o.quizSkill) base.push(quizRules(lang === "ar" ? "ar" : "en"));
  } else if (mode === "cards" && o.cardSkill) {
    base.push("Task: review flashcards (short question / short answer) from the lecture text only. Return JSON only, nothing else, in this shape:",
      '{"items":[{"q":"short question","a":"short answer","page":3}]}',
      "One card per important fact; page is the page number (or null).", cardRules(lang === "ar" ? "ar" : "en"));
  } else if (mode === "cards") {
    base.push("Task: review flashcards (short question / short answer) from the lecture text only. Return JSON only, nothing else, in this shape:",
      '{"items":[{"q":"short question","a":"short answer","page":3}]}',
      "One card per important fact; the answer is one or two lines; page is the page number (or null). Write in the file's language" + (lang === "ar" ? ", with a short Arabic translation in brackets after the answer where possible." : "."));
  } else if (!o.rulesLast) base.push(answerRules(lang)); // في السؤال العادي تأتي القواعد في آخر الرسالة (أقرب إلى الجواب)
  return base.join("\n");
}

/* ---------- النماذج ---------- */
export function aiText(out) {
  if (!out) return "";
  if (typeof out === "string") return out.trim();
  if (typeof out.response === "string" && out.response.trim()) return out.response.trim();
  const c = out.choices && out.choices[0];
  if (c) { const t = (c.message && c.message.content) || c.text; if (typeof t === "string" && t.trim()) return t.trim(); }
  if (typeof out.output_text === "string" && out.output_text.trim()) return out.output_text.trim();
  if (Array.isArray(out.output)) {
    const parts = [];
    for (const it of out.output) if (it && it.type === "message" && Array.isArray(it.content)) for (const x of it.content) if (x && typeof x.text === "string") parts.push(x.text);
    if (parts.join("").trim()) return parts.join("").trim();
  }
  return "";
}

// مزوّدون بواجهة متوافقة مع OpenAI، كلها بخطط مجانية. المفاتيح أسرار في Cloudflare فقط.
const PROVIDERS = {
  gemini: { key: "GEMINI_API_KEY", model: "GEMINI_MODEL", def: "gemini-flash-latest", lite: "GEMINI_LITE_MODEL", liteDef: "gemini-flash-lite-latest", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions" },
  // Groq المجاني: gpt-oss-120b نحو 100 طلب في اليوم و8 آلاف كلمة في الدقيقة؛ عند 429 ننتقل إلى llama-3.3-70b-versatile
  groq: { key: "GROQ_API_KEY", model: "GROQ_MODEL", def: "openai/gpt-oss-120b", lite: "GROQ_FALLBACK_MODEL", liteDef: "llama-3.3-70b-versatile", url: "https://api.groq.com/openai/v1/chat/completions" },
  openrouter: { key: "OPENROUTER_API_KEY", model: "OPENROUTER_MODEL", def: "deepseek/deepseek-chat-v3-0324:free", url: "https://openrouter.ai/api/v1/chat/completions" }
};

export function providerChain(env) {
  const order = String(env.AI_PROVIDERS || "gemini,groq,openrouter,workers").split(",").map((s) => s.trim()).filter(Boolean);
  const out = [];
  // WORKERS_CHAT=0 (مقارنة النماذج فقط): Workers AI يبقى للبحث بالمعنى، ولا يجيب بدل النموذج المختبَر
  const chatWorkers = !!env.AI && String(env.WORKERS_CHAT == null ? "1" : env.WORKERS_CHAT) !== "0";
  for (const name of order) {
    if (name === "workers") { if (chatWorkers) out.push({ name: "workers" }); continue; }
    const p = PROVIDERS[name];
    if (p && env[p.key]) out.push({ name, url: p.url, key: env[p.key], model: env[p.model] || p.def, ...(p.lite ? { lite: env[p.lite] || p.liteDef } : {}) });
  }
  if (chatWorkers && !out.some((x) => x.name === "workers")) out.push({ name: "workers" });
  return out;
}

// حدود الخطة المجانية: Gemini Flash نحو 20 طلباً في اليوم، وFlash-Lite نحو 500. عند 429 (انتهت الحصة) ننتقل إلى Lite (ومثله Groq)
// بالمفتاح نفسه، ونتجنّب النموذج المنتهي بضع دقائق فلا يُضيّع كل سؤال محاولةً فاشلة.
const COOL = new Map();
const COOL_MS = 5 * 60 * 1000;
const cooling = (name, model) => (COOL.get(name + "|" + model) || 0) > Date.now();
export function resetCooling() { COOL.clear(); }
// نماذج Gemini 3: الحرارة الافتراضية 1.0 (أقل منها قد يدخلها في تكرار)، والتفكير يُحسب من حد الكلمات فنرفعه كي لا يُقطع الجواب
export function bodyFor(p, model, messages, maxTokens, env, extra = {}) {
  const gem = /^gemini/.test(p.name);
  return { model, messages, max_tokens: gem ? Math.max(maxTokens, 4096) : maxTokens, ...(gem ? {} : { temperature: 0.3 }), ...extraParams({ ...p, model }, env), ...extra };
}
export async function providerFetch(p, fetchImpl, messages, maxTokens, env, extra, signal) {
  const models = [p.model, p.lite].filter((m, i, a) => m && a.indexOf(m) === i);
  const live = models.filter((m) => !cooling(p.name, m));
  for (const m of live) {
    const r = await fetchImpl(p.url, { method: "POST", signal, headers: { "content-type": "application/json", authorization: "Bearer " + p.key }, body: JSON.stringify(bodyFor(p, m, messages, maxTokens, env, extra)) });
    if (r.status === 429) { COOL.set(p.name + "|" + m, Date.now() + COOL_MS); continue; }
    try { r.medixaModel = m; } catch { /* كائن مجمّد في الاختبار */ }
    return r;
  }
  throw new Error(p.name + " 429");
}
// Workers AI بلا مهلة قد يعلّق الجواب دقائق؛ 25 ثانية ثم ننتقل
// إعدادات خاصة ببعض نماذج Workers AI (من صفحات Cloudflare): Gemma 4 يفكّر قبل الجواب افتراضياً (نحو 33 ثانية في فحص 23 ديسمبر)
// فنطفئ التفكير، وQwen 3.8 تفكيره «xhigh» افتراضياً وخرجه أغلى النماذج (290,909 neuron لكل مليون)، فنجعله «low».
export function workersParams(model, env = {}) {
  if (String(env.AI_REASONING || "") === "default") return {};
  if (/gemma-4/.test(model)) return { chat_template_kwargs: { enable_thinking: false } };
  if (/qwen3\.8/.test(model)) return { reasoning_effort: "low" };
  return {};
}
export const aiRun = (env, model, input, ms = 25000) => {
  let t;
  const lim = Math.min(ms, Number(env.AI_TIMEOUT_MS) || ms);
  input = { ...workersParams(model, env), ...input };
  return Promise.race([env.AI.run(model, input), new Promise((_, bad) => { t = setTimeout(() => bad(new Error("workers timeout")), lim); })]).finally(() => clearTimeout(t));
};

// تفكير أقصر = جواب أسرع: لنماذج gpt-oss على Groq ونماذج Gemini فقط (يمكن إيقافه بـ AI_REASONING=default).
export function extraParams(p, env) {
  if (String(env.AI_REASONING || "") === "default") return {};
  if ((p.name === "groq" && /gpt-oss/.test(p.model)) || (p.name === "gemini" && /gemini/.test(p.model || ""))) return { reasoning_effort: env.AI_EFFORT === "medium" ? "medium" : "low" }; // طلب الشرح يفكّر أكثر (AI_EFFORT يضعه المعالج)
  return {};
}

async function callOpenAI(p, messages, maxTokens, fetchImpl, env = {}) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 28000);
  try {
    const r = await providerFetch(p, fetchImpl, messages, maxTokens, env, {}, ctl.signal);
    if (!r.ok) throw new Error(p.name + " " + r.status);
    return aiText(await r.json());
  } finally { clearTimeout(timer); }
}

// نماذج Workers AI بالترتيب. CF_AI_STRICT=1 (مقارنة النماذج فقط): النموذج المطلوب وحده، حتى لا يُنسب جواب نموذج احتياطي إليه
export const workersModels = (env) => (String(env.CF_AI_STRICT || "") === "1" ? [env.CF_AI_MODEL || "@cf/openai/gpt-oss-120b"]
  : [env.CF_AI_MODEL || "@cf/openai/gpt-oss-120b", "@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/openai/gpt-oss-20b"].filter((m, i, a) => a.indexOf(m) === i));
// llama-3.1-8b-instruct-fp8 أوقفته Cloudflare في 20 نوفمبر 2026 (يرد 410)، فحلّ محله gpt-oss-20b الأرخص
async function runWorkers(env, messages, maxTokens) {
  const models = workersModels(env);
  let last;
  for (const model of models) {
    try {
      const text = aiText(await aiRun(env, model, { messages, max_tokens: maxTokens }));
      if (text) return text;
      last = new Error("empty_response");
    } catch (e) { last = e; }
  }
  throw last;
}

export async function runChain(env, messages, maxTokens, fetchImpl = fetch) {
  let last = new Error("no_provider");
  for (const p of providerChain(env)) {
    try {
      const text = p.name === "workers" ? await runWorkers(env, messages, maxTokens) : await callOpenAI(p, messages, maxTokens, fetchImpl, env);
      if (text) return { text, via: p.name };
      last = new Error(p.name + " empty");
    } catch (e) { last = e; console.error("assistant provider", String(e && e.message).slice(0, 120)); }
  }
  throw last;
}

/* ---------- البث (الكلمات تظهر فور وصولها) ---------- */
async function readSse(body, onData) {
  const reader = body.getReader(), dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) !== -1) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") return;
      try { onData(JSON.parse(data)); } catch { /* سطر ناقص */ }
    }
  }
}
export function deltaOf(o) {
  if (!o || typeof o !== "object") return "";
  if (typeof o.response === "string") return o.response;
  if (o.type === "response.output_text.delta" && typeof o.delta === "string") return o.delta; // صيغة Responses (gpt-oss على Workers AI)
  const c = o.choices && o.choices[0];
  if (c && c.delta && typeof c.delta.content === "string") return c.delta.content;
  if (c && typeof c.text === "string") return c.text;
  return "";
}

// مزوّد واحد بالبث. مهلة 12 ثانية بلا أي بيانات = ننتقل للتالي.
async function streamOne(p, env, messages, maxTokens, fetchImpl, emit, info = {}) {
  let text = "";
  const push = (d) => { if (d) { text += d; emit(d); } };
  if (p.name === "workers") {
    const models = p.vision ? [env.CF_AI_VISION_MODEL || "@cf/meta/llama-4-scout-17b-16e-instruct"]
      : workersModels(env);
    let last = new Error("empty_response");
    for (const model of models) {
      try {
        let out; info.model = model;
        try { out = await aiRun(env, model, { messages, max_tokens: maxTokens, stream: true }, 15000); }
        catch { out = await aiRun(env, model, { messages, max_tokens: maxTokens }); } // نموذج لا يدعم البث: جواب كامل دفعة واحدة
        if (out && typeof out.getReader === "function") await readSse(out, (o) => push(deltaOf(o)));
        else push(aiText(out));
        if (text) return text;
      } catch (e) { last = e; if (text) throw e; }
    }
    throw last;
  }
  const ctl = new AbortController();
  // الصورة مع التفكير قد تتأخر أول كلمة فيها أكثر من 12 ثانية
  let idle = setTimeout(() => { info.why = "no first byte"; ctl.abort(); }, p.vision ? 25000 : 12000);
  const total = setTimeout(() => ctl.abort(), 90000);
  try {
    const r = await providerFetch(p, fetchImpl, messages, maxTokens, env, { stream: true }, ctl.signal);
    info.model = r.medixaModel || p.model;
    if (!r.ok) { let why = ""; try { why = (await r.text()).replace(/\s+/g, " ").slice(0, 100); } catch { /* بلا نص */ } info.why = info.model + " " + r.status + (why ? " " + why : ""); throw new Error(p.name + " " + r.status); }
    if (/event-stream/.test(r.headers.get("content-type") || "") && r.body) {
      await readSse(r.body, (o) => { clearTimeout(idle); idle = setTimeout(() => ctl.abort(), 20000); push(deltaOf(o)); if (o && o.choices && o.choices[0] && o.choices[0].finish_reason === "length") info.cut = true; });
    } else push(aiText(await r.json()));
    return text;
  } finally { clearTimeout(idle); clearTimeout(total); }
}

/* v12: كل نموذج بمحاولة ومهلة خاصة به. قبلها كانت مهلة 12 ثانية واحدة تشمل نموذجي Gemini معاً،
   فإن تأخر الأول قُطع الاتصال كله ولم يُجرَّب Flash-Lite أبداً، وكان كل سؤال ينتهي عند Workers AI.
   نسجّل لكل محاولة: النموذج، الحالة، متى وصلت الترويسة ومتى وصلت أول كلمة، ونص الخطأ — هذا ما يُحفظ للتشخيص. */
export const firstByteMs = (p, env) => Number(env.AI_FIRST_BYTE_MS) > 0 ? Number(env.AI_FIRST_BYTE_MS) : p.vision ? 40000 : p.name === "gemini" ? 30000 : 15000;
export async function streamModel(p, model, env, messages, maxTokens, fetchImpl, push, att) {
  const ctl = new AbortController(), t0 = Date.now();
  let idle = setTimeout(() => { att.why = "no first byte in " + Math.round((Date.now() - t0) / 1000) + "s"; ctl.abort(); }, firstByteMs(p, env));
  const total = setTimeout(() => { att.why = att.why || "over 120s"; ctl.abort(); }, 120000);
  let got = false;
  try {
    const r = await fetchImpl(p.url, { method: "POST", signal: ctl.signal, headers: { "content-type": "application/json", authorization: "Bearer " + p.key }, body: JSON.stringify(bodyFor(p, model, messages, maxTokens, env, { stream: true })) });
    att.status = r.status; att.head = Date.now() - t0;
    if (!r.ok) { let why = ""; try { why = (await r.text()).replace(/\s+/g, " "); } catch { /* بلا نص */ } quotaHints(att, why); att.why = "HTTP " + r.status + (why ? " " + why.slice(0, 300) : ""); return ""; }
    let text = "";
    const take = (o) => {
      if (o && o.model && !att.served) att.served = String(o.model).slice(0, 60); // الاسم الذي أجاب فعلاً (مهم لـ «-latest»)
      if (o && o.error) { att.why = "stream error " + JSON.stringify(o.error).slice(0, 200); return; }
      const d = deltaOf(o);
      if (d) { if (!got) { got = true; att.first = Date.now() - t0; } text += d; push(d); }
      if (o && o.choices && o.choices[0] && o.choices[0].finish_reason) att.finish = o.choices[0].finish_reason;
      clearTimeout(idle); idle = setTimeout(() => { att.why = "stalled 30s"; ctl.abort(); }, 30000);
    };
    if (/event-stream/.test(r.headers.get("content-type") || "") && r.body) await readSse(r.body, take);
    else { const j = await r.json(); take(j); const t = aiText(j); if (t && !text) { text = t; push(t); att.first = Date.now() - t0; } }
    if (!text && !att.why) att.why = "empty" + (att.finish ? " (finish " + att.finish + ")" : "");
    return text;
  } catch (e) {
    if (!att.why) att.why = String(e && e.name === "AbortError" ? "aborted" : (e && e.message) || e).slice(0, 200);
    if (got) throw e; // انقطع بعد أن بدأ يكتب: يبدأ التالي من جديد
    return "";
  } finally { clearTimeout(idle); clearTimeout(total); att.ms = Date.now() - t0; }
}
/* تخطّي النموذج المتعطل في كل الطلبات (جدول ai_cooldown)، لأن نسخ الخادم قصيرة العمر فلا تتذكر وحدها:
   429 بحصة اليوم ← حتى بداية يوم Google (منتصف الليل بتوقيت المحيط الهادئ)، 429 بالدقيقة ← دقيقتان،
   لا يرسل أول كلمة في مهلته ← 10 دقائق، اسم نموذج غير موجود ← 6 ساعات، رفض آخر ← 10 دقائق، خطأ خادم ← دقيقة. */
// نص خطأ 429 كاملاً قبل قصّه: «PerDay» و«retry in 9h» يأتيان في آخره، فكان Flash يُجرَّب كل دقيقتين بعد نفاد حصته اليومية
export function quotaHints(att, body) {
  const b = String(body || "");
  if (/PerDay|per ?day|daily/i.test(b)) att.daily = true;
  const m = b.match(/retry in ([\d.]+)\s*(ms|s|m|h)\b/i) || b.match(/"retryDelay"\s*:\s*"([\d.]+)(s)"/i);
  if (m) att.retryMs = Math.round(parseFloat(m[1]) * ({ ms: 1, s: 1000, m: 60000, h: 3600000 })[m[2].toLowerCase()]);
}
export function cooldownFor(att, now) {
  const why = String(att.why || "");
  if (att.status === 429) {
    if (att.retryMs > 2 * 60000) return now + Math.min(att.retryMs, 24 * 3600000);
    if (att.daily || /per ?day|PerDay|daily/i.test(why)) { const d = new Date(now); const next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 8); return next > now ? next : next + 86400000; }
    return now + 2 * 60000;
  }
  if (/no first byte/.test(why)) return now + 10 * 60000;
  if (att.status === 404) return now + 6 * 3600000;
  if (att.status === 400 || att.status === 401 || att.status === 403) return now + 10 * 60000;
  if (att.status >= 500) return now + 60000;
  return 0;
}
export async function loadCooldown(env, now) {
  const m = new Map();
  try { for (const r of (await env.DB.prepare("SELECT k, until, why FROM ai_cooldown WHERE until > ?").bind(now).all()).results || []) m.set(r.k, r); } catch { /* الجدول لم يُنشأ بعد */ }
  return m;
}
async function saveCooldown(env, k, until, why) {
  try { await env.DB.prepare("INSERT OR REPLACE INTO ai_cooldown(k, until, why) VALUES(?,?,?)").bind(k, until, String(why || "").slice(0, 200)).run(); } catch { /* لا شيء */ }
}
async function streamOneV12(p, env, messages, maxTokens, fetchImpl, emit, info) {
  if (p.name === "workers") { const a = { model: "workers" }; info.attempts.push(a); const t0 = Date.now(); try { const t = await streamOne(p, env, messages, maxTokens, fetchImpl, emit, info); a.model = info.model; a.ms = Date.now() - t0; return t; } catch (e) { a.why = String(e && e.message || e).slice(0, 120); a.ms = Date.now() - t0; throw e; } }
  // تحية أو كلام قصير: النموذج الخفيف أولاً (أسرع بكثير، وحصته أكبر)، ويبقى الأقوى للشرح
  // الفحص الحقيقي (22 ديسمبر): Flash تأخرت أول كلمة فيه 13 إلى 30 ثانية وأكثر، وFlash-Lite بين نصف ثانية و8 ثوانٍ بأجوبة جيدة.
  // فالنص يذهب إلى Lite أولاً، والصورة إلى Flash أولاً (أدق في قراءة الصور، 16 ثانية في الفحص). GEMINI_ORDER=main يعيد Flash أولاً.
  const liteFirst = p.name === "gemini" ? (String(env.GEMINI_ORDER || "") === "main" ? info.fast : !p.vision) : info.fast;
  const models = (liteFirst ? [p.lite, p.model] : [p.model, p.lite]).filter((m, i, a) => m && a.indexOf(m) === i);
  const cd = info.cd || new Map();
  for (const m of models) {
    const key = p.name + "|" + m, c = cd.get(key);
    if (c) { info.attempts.push({ model: m, why: "skipped until " + new Date(c.until).toISOString().slice(11, 16) + " UTC: " + (c.why || "") }); continue; }
    if (cooling(p.name, m)) { info.attempts.push({ model: m, why: "skipped: 429 in the last 5 min" }); continue; }
    const att = { model: m }; info.attempts.push(att);
    const text = await streamModel(p, m, env, messages, maxTokens, fetchImpl, emit, att);
    if (att.status === 429) COOL.set(key, Date.now() + COOL_MS);
    if (!(text && text.trim())) { const until = cooldownFor(att, Date.now()); if (until) { cd.set(key, { until, why: attLine(att) }); await saveCooldown(env, key, until, attLine(att)); } }
    if (text && text.trim()) { info.model = att.served || m; if (att.finish === "length") info.cut = true; return text; }
  }
  return "";
}
const attLine = (a) => [a.model, a.status ? "HTTP " + a.status : null, a.head != null ? "head " + a.head + "ms" : null, a.first != null ? "first " + a.first + "ms" : null, a.why].filter(Boolean).join(" · ");

/* ---------- حدود يومية ومراقبة لكل مزوّد (ميزانية صفر) ----------
   الحصص المجانية (من صفحات المزوّدين، 23 ديسمبر 2026): Workers AI ‏10,000 neuron يومياً (تتجدد 00:00 UTC، وفي الخطة المجانية
   يُرفض الطلب بعدها ولا يُحاسَب، أما Workers Paid فيُحاسَب فوقها)؛ Gemini المجاني حدود يومية لكل نموذج (Flash نحو 20 طلباً)؛
   Groq المجاني نحو 100 طلب يومياً لـ gpt-oss-120b. نتوقف قبل الحد بهامش، فلا فاتورة ولا انتظار لطلب سيُرفض. */
export const dayUTC = (now) => new Date(now).toISOString().slice(0, 10);
// neurons لكل مليون كلمة (دخل، خرج) من صفحة أسعار Workers AI
const NEURONS = { "@cf/openai/gpt-oss-120b": [31818, 68182], "@cf/openai/gpt-oss-20b": [18182, 27273], "@cf/meta/llama-3.3-70b-instruct-fp8-fast": [26668, 204805], "@cf/meta/llama-4-scout-17b-16e-instruct": [24545, 77273], "@cf/meta/llama-3.1-8b-instruct-fp8": [13778, 26128], "@cf/meta/llama-3.1-8b-instruct-fp8-fast": [4119, 34868], "@cf/qwen/qwen3-30b-a3b-fp8": [4625, 30475], "@cf/google/gemma-4-26b-a4b-it": [9091, 27273], "@cf/qwen/qwen3.8-27b": [40909, 290909] };
export const neuronsFor = (model, tin, tout) => { const r = NEURONS[model] || [31818, 204805]; return (tin * r[0] + tout * r[1]) / 1e6; }; // نموذج غير معروف: الأغلى احتياطاً
export const estTokens = (x) => Math.ceil(String(typeof x === "string" ? x : JSON.stringify(x || "")).length / 4);
export function dailyCap(env, provider) {
  const n = (k, d) => (Number(env[k]) >= 0 && env[k] != null && env[k] !== "" ? Number(env[k]) : d);
  if (provider === "workers") return { neurons: n("WORKERS_AI_DAILY_NEURONS", 7000) }; // يبقى نحو 3000 للبحث بالمعنى وقراءة الملفات
  if (provider === "gemini") return { requests: n("GEMINI_DAILY_CAP", 450) };
  if (provider === "groq") return { requests: n("GROQ_DAILY_CAP", 90) };
  return { requests: n(provider.toUpperCase() + "_DAILY_CAP", 50) };
}
export async function loadUsage(env, now) {
  const m = new Map();
  try { for (const r of (await env.DB.prepare("SELECT provider, SUM(requests) AS requests, SUM(errors) AS errors, SUM(neurons) AS neurons, SUM(ms_total) AS ms FROM ai_usage WHERE day = ? GROUP BY provider").bind(dayUTC(now)).all()).results || []) m.set(r.provider, r); } catch { /* الجدول لم يُنشأ بعد */ }
  return m;
}
export function overCap(env, provider, usage) {
  const u = usage.get(provider), cap = dailyCap(env, provider);
  if (!u) return false;
  if (cap.requests != null && u.requests >= cap.requests) return "daily cap " + u.requests + "/" + cap.requests + " requests";
  if (cap.neurons != null && u.neurons >= cap.neurons) return "daily cap " + Math.round(u.neurons) + "/" + cap.neurons + " neurons";
  return false;
}
export async function recordUsage(env, now, provider, a, tin, tout) {
  if (!env.DB || !a || !a.model || /^skipped/.test(a.why || "")) return;
  const ok = !a.why && (a.status == null || a.status === 200);
  const model = a.served || a.model, neurons = provider === "workers" ? neuronsFor(model, tin, ok ? tout : 0) : 0;
  try {
    await env.DB.prepare("INSERT INTO ai_usage (day, provider, model, requests, errors, ms_total, tokens_in, tokens_out, neurons) VALUES (?,?,?,1,?,?,?,?,?) ON CONFLICT(day, provider, model) DO UPDATE SET requests = requests + 1, errors = errors + excluded.errors, ms_total = ms_total + excluded.ms_total, tokens_in = tokens_in + excluded.tokens_in, tokens_out = tokens_out + excluded.tokens_out, neurons = neurons + excluded.neurons")
      .bind(dayUTC(now), provider, String(model).slice(0, 80), ok ? 0 : 1, Math.round(a.ms || 0), tin, ok ? tout : 0, neurons).run();
  } catch { /* الجدول لم يُنشأ بعد */ }
}
// كل المزوّدين انتهت حصتهم أو في انتظار تجددها: رسالة واضحة بدل «حاول بعد قليل»
export const quotaGone = (attempts) => Array.isArray(attempts) && attempts.length > 0 && attempts.every((a) => /^skipped|daily cap|HTTP 429|429/.test(String(a.why || "") + (a.status === 429 ? " 429" : "")));

// يجرّب المزوّدين بالترتيب. إن انقطع مزوّد بعد أن بدأ يكتب نرسل reset ونبدأ من جديد مع التالي.
// مزوّدون يفهمون الصور: Gemini، ونماذج Groq البصرية، وWorkers AI (llama-4-scout).
export function visionCapable(p) {
  if (p.name === "gemini" || p.name === "workers") return true;
  if (p.name === "groq") return /llama-4|vision|scout|maverick/i.test(p.model);
  return false;
}

export async function streamChain(env, messages, maxTokens, fetchImpl, emit, reset, { vision = false, v12 = false, fast = false, v14 = false, caps = false } = {}) {
  const metered = v14 || caps; // حدود المزوّدين اليومية وعدّ الاستهلاك: v14، ومن رفع المشرف حده أو فتحه (لا يتجاوز الحصة المجانية)
  let last = new Error(vision ? "no_vision_provider" : "no_provider");
  const fails = []; // لماذا لم يُجب كل مزوّد قبل الذي أجاب (يُحفظ مع الرسالة للتشخيص)
  if (v12) {
    const attempts = [], cd = env.DB ? await loadCooldown(env, Date.now()) : new Map(), usage = metered && env.DB ? await loadUsage(env, Date.now()) : new Map();
    const tin = estTokens(messages);
    for (const p0 of providerChain(env)) {
      if (vision && !visionCapable(p0)) continue;
      const p = vision ? { ...p0, vision: true } : p0;
      const capped = metered && overCap(env, p.name, usage);
      if (capped) { attempts.push({ provider: p.name, model: p.model || p.name, why: "skipped: " + capped }); continue; }
      let started = false, out = ""; const info = { attempts: [], cd, fast: fast && !vision };
      try {
        const text = await streamOneV12(p, env, messages, maxTokens, fetchImpl, (d) => { started = true; out += d; emit(d); }, info);
        if (metered) for (const a of info.attempts) await recordUsage(env, Date.now(), p.name, a, tin, estTokens(a === info.attempts[info.attempts.length - 1] ? text || out : ""));
        attempts.push(...info.attempts.map((a) => ({ provider: p.name, ...a })));
        if (text && text.trim()) return { text, via: p.name, model: info.model || null, cut: !!info.cut, fails: attempts.slice(0, -1).map((a) => a.provider + ": " + attLine(a)), attempts };
        last = new Error(p.name + " empty");
      } catch (e) { if (metered) for (const a of info.attempts) await recordUsage(env, Date.now(), p.name, a, tin, 0); attempts.push(...info.attempts.map((a) => ({ provider: p.name, ...a }))); last = e; console.error("assistant stream", p.name, String(e && e.message).slice(0, 120)); }
      if (started) reset();
    }
    last.attempts = attempts;
    throw last;
  }
  for (const p0 of providerChain(env)) {
    if (vision && !visionCapable(p0)) continue;
    const p = vision ? { ...p0, vision: true } : p0;
    let started = false; const info = {};
    try {
      const text = await streamOne(p, env, messages, maxTokens, fetchImpl, (d) => { started = true; emit(d); }, info);
      if (text && text.trim()) return { text, via: p.name, model: info.model || null, cut: !!info.cut, fails };
      fails.push(p.name + ": empty");
      last = new Error(p.name + " empty");
    } catch (e) { last = e; fails.push(p.name + ": " + (info.why || String(e && e.message || e).slice(0, 60))); console.error("assistant stream", p.name, String(e && e.message).slice(0, 120)); }
    if (started) reset();
  }
  throw last;
}

/* ---------- البحث في محاضرات المنصة قبل الجواب ---------- */
const withTimeout = (pr, ms) => Promise.race([pr, new Promise((ok) => setTimeout(() => ok(null), ms))]);

// سؤال عربي بلا مصطلحات إنجليزية: نموذج صغير سريع على Workers AI يحوّله إلى كلمات بحث إنجليزية (أقل من ثانية عادةً).
export async function englishTerms(env, question) {
  if (!env.AI) return [];
  try {
    const out = await withTimeout(env.AI.run(env.CF_AI_FAST_MODEL || "@cf/meta/llama-3.1-8b-instruct-fast", {
      messages: [
        { role: "system", content: "Convert the medical student's question into 3 to 8 English search keywords (medical terms as used in English lecture slides). Output only the keywords separated by spaces." },
        { role: "user", content: question }
      ], max_tokens: 48, temperature: 0
    }), 2500);
    return keywords(aiText(out)).filter((w) => /^[a-z]/.test(w)).slice(0, 8);
  } catch { return []; }
}

export const courseIdsOf = (sem) => Object.keys(COURSE_SEMESTERS).filter((id) => COURSE_SEMESTERS[id].semester === sem);

export async function findSources(env, question, history, sem, isAdmin) {
  if (!(await hasIndexed(env))) return [];
  const prev = (history || []).filter((m) => m.role === "user").slice(-1).map((m) => m.content).join(" ");
  let words = keywords(question);
  if (words.length < 2 && prev) words = [...words, ...keywords(prev)];
  // سؤال عربي يذكر مصطلحاً بالعربية («خلايا سيرتولي»): مصطلحه الإنجليزي من القائمة المعتمدة أولاً، فالمحاضرات مكتوبة بالإنجليزية
  const fromAr = [...new Set(enTermsFromArabic(question).flatMap((t) => keywords(t)))].filter((w) => !words.includes(w));
  if (fromAr.length) words = [...fromAr, ...words];
  if (latinCount(words) < 2) words = [...(await englishTerms(env, question + (prev ? " (" + prev + ")" : ""))), ...words];
  // بحث هجين (كلمات + معنى) يصحّح نفسه؛ weak يعني أن المحاضرات لا تجيب السؤال على الأرجح
  const r = await retrieve(env, { query: question, words, courses: sem && !isAdmin ? courseIdsOf(sem) : null, expand: englishTerms });
  const out = r.items; out.weak = r.weak; out.corrected = r.corrected; out.reranked = r.reranked; out.words = words;
  return out;
}

/* «الجواب من المحاضرة» (source-answer.js): جملة إنجليزية كاملة بدل كلمات متفرقة، والنتيجة الضعيفة تصل إلى النموذج بعلامتها بدل أن تُحذف
   (سؤال 64 يوماً: الجواب في الصفحة 20 ولم يصل)، ومعها الصفحة قبل أفضل نتيجة وبعدها. */
export async function findSources5(env, question, history, sem, isAdmin) {
  if (!(await hasIndexed(env))) return [];
  const prev = (history || []).filter((m) => m.role === "user").slice(-1).map((m) => m.content).join(" ");
  const q = stripRef(question);
  // الجملة المترجمة والكلمات معاً: ترجمة واحدة تفوتها كلمة الشريحة أحياناً (lobules)
  const [en, extra] = latinShare(q) >= 0.8 ? ["", []] : await Promise.all([englishQuestion(env, q, aiText), englishTerms(env, q)]);
  let words = [...new Set([...keywords(en), ...extra, ...enTermsFromArabic(q).flatMap((t) => keywords(t)), ...keywords(q)])];
  if (words.length < 2 && prev) words = [...words, ...keywords(prev)];
  if (latinCount(words) < 2) words = [...(await englishTerms(env, q + (prev ? " (" + prev + ")" : ""))), ...words];
  const r = await retrieve(env, { query: en || q, words, courses: sem && !isAdmin ? courseIdsOf(sem) : null, expand: englishTerms });
  let out = r.items;
  if (asksLecture(question)) out = out.filter((x) => x.courseId !== SITE_COURSE); // دليل الموقع ليس محاضرة
  const scope = sem && !isAdmin ? courseIdsOf(sem) : null;
  const ex = await withExact(out, ownTerms(q), (terms) => searchKb(env, terms, { courses: scope, limit: 12 }));
  out = ex.items; const weak = r.weak && !ex.exact;
  if (weak) out = out.slice(0, 4); else out = [...out, ...(await neighbours(env, out))];
  out.soft = weak; out.corrected = r.corrected; out.reranked = r.reranked; out.words = words;
  return out;
}

/* ---------- حد الأسئلة لكل طالب (يضبطه المشرف) ----------
   لا أحد في الجدول = الحد العام للجميع كما كان. حد أعلى أو «مفتوح» لا يتجاوز حدود المزوّدين المجانية للموقع كله (dailyCap). */
export const LIMIT_MAX = 500;
export async function userLimit(env, uid) {
  try { return await env.DB.prepare("SELECT daily, open FROM ai_limits WHERE user_id = ?").bind(uid).first(); } catch { return null; } // الجدول لم يُنشأ بعد
}
export async function listLimits(env, { q, day, base, ids = [] }) {
  const usedOf = "(SELECT used FROM ai_quota WHERE user_id = u.id AND day_key = ?)";
  const uname = "(SELECT name FROM usernames WHERE user_id = u.id AND released_at IS NULL)";
  let set = [];
  try { set = (await env.DB.prepare("SELECT u.id, u.name, " + uname + " AS username, l.daily, l.open, l.updated_at, " + usedOf + " AS used FROM ai_limits l JOIN users u ON u.id = l.user_id ORDER BY l.updated_at DESC LIMIT 200").bind(day).all()).results || []; } catch { /* الجدول لم يُنشأ بعد */ }
  const term = String(q || "").trim().replace(/^@/, "").slice(0, 40);
  let found = [];
  if (term.length >= 2) {
    const like = "%" + term.replace(/[%_]/g, "") + "%";
    found = (await env.DB.prepare("SELECT u.id, u.name, " + uname + " AS username, " + usedOf + " AS used, (SELECT daily FROM ai_limits WHERE user_id = u.id) AS daily, (SELECT open FROM ai_limits WHERE user_id = u.id) AS open FROM users u WHERE u.active = 1 AND (u.name LIKE ? OR u.id IN (SELECT user_id FROM usernames WHERE released_at IS NULL AND name LIKE ?)) ORDER BY u.name LIMIT 12").bind(day, like, like).all()).results || [];
  }
  const row = (r) => ({ id: r.id, name: r.name, username: r.username || null, used: Number(r.used || 0), daily: r.open ? null : r.daily == null ? null : Number(r.daily), open: !!r.open, custom: r.open != null || r.daily != null });
  // حالة حسابات بعينها (صفوف صفحة «الحسابات»): من ليس في الجدول على الحد العام
  let of = [];
  if (ids.length) {
    try { of = (await env.DB.prepare("SELECT user_id AS id, daily, open, " + usedOf.replace("u.id", "ai_limits.user_id") + " AS used FROM ai_limits WHERE user_id IN (" + ids.map(() => "?").join(",") + ")").bind(day, ...ids).all()).results || []; } catch { /* الجدول لم يُنشأ بعد */ }
  }
  return { ok: true, base, max: LIMIT_MAX, limits: set.map(row), found: found.map(row), of: of.map((r) => ({ id: r.id, daily: r.open ? null : r.daily == null ? null : Number(r.daily), open: !!r.open })) };
}
export async function setLimit(env, b, { by, now, base }) {
  const uid = Number(b.user_id);
  if (!Number.isInteger(uid) || uid <= 0) return { ok: false, error: "bad_user" };
  const u = await env.DB.prepare("SELECT id FROM users WHERE id = ?").bind(uid).first();
  if (!u) return { ok: false, error: "bad_user" };
  if (b.reset === true) { await env.DB.prepare("DELETE FROM ai_limits WHERE user_id = ?").bind(uid).run(); return { ok: true, user_id: uid, daily: base, open: false, custom: false }; }
  if (b.open === true) {
    await env.DB.prepare("INSERT INTO ai_limits(user_id, daily, open, set_by, updated_at) VALUES(?, NULL, 1, ?, ?) ON CONFLICT(user_id) DO UPDATE SET daily = NULL, open = 1, set_by = excluded.set_by, updated_at = excluded.updated_at").bind(uid, by, now).run();
    return { ok: true, user_id: uid, daily: null, open: true, custom: true };
  }
  const d = Number(b.daily);
  if (!Number.isInteger(d) || d < 1 || d > LIMIT_MAX) return { ok: false, error: "bad_daily", max: LIMIT_MAX };
  await env.DB.prepare("INSERT INTO ai_limits(user_id, daily, open, set_by, updated_at) VALUES(?, ?, 0, ?, ?) ON CONFLICT(user_id) DO UPDATE SET daily = excluded.daily, open = 0, set_by = excluded.set_by, updated_at = excluded.updated_at").bind(uid, d, by, now).run();
  return { ok: true, user_id: uid, daily: d, open: false, custom: true };
}

/* ---------- طلب زيادة الحد: يرسله الطالب حين تنفد أسئلته، والمشرف وحده يقرر ----------
   طلب واحد في اليوم لكل طالب، ولا يُقبل إلا وقد نفدت أسئلته فعلاً. الطلب لا يغيّر الحد بنفسه. */
const reqRow = (r) => r ? { id: r.id, status: r.status, day: r.day_key, note: r.note || "", granted: r.granted_open ? null : r.granted == null ? null : Number(r.granted), open: !!r.granted_open, created_at: r.created_at, handled_at: r.handled_at || null } : null;
export async function myRequest(env, uid) {
  try { return reqRow(await env.DB.prepare("SELECT * FROM ai_limit_requests WHERE user_id = ? ORDER BY id DESC LIMIT 1").bind(uid).first()); } catch { return null; }
}
// آخر طلب خلال 3 أيام، حتى يرى الطالب أنه أُرسل وما قُرر فيه
export async function recentRequest(env, uid, now) {
  const r = await myRequest(env, uid);
  return r && (r.status === "open" || (r.handled_at || r.created_at) > now - 3 * 864e5) ? r : null;
}
export async function createRequest(env, user, { day, used, limit, open, note, now }) {
  if (open || used < limit) return { ok: false, error: "not_out", message: "يمكنك طلب الزيادة بعد أن تنفد أسئلتك اليوم." };
  const clean = String(note == null ? "" : note).replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
  const r = await env.DB.prepare("INSERT OR IGNORE INTO ai_limit_requests(user_id, day_key, note, status, created_at) VALUES(?,?,?, 'open', ?)").bind(user.id, day, clean, now).run();
  const mine = await myRequest(env, user.id);
  if (!r || !r.meta || r.meta.changes === 0) return { ok: true, request: mine, already: true };
  return { ok: true, request: mine, created: true };
}
export async function listRequests(env) {
  const uname = "(SELECT name FROM usernames WHERE user_id = u.id AND released_at IS NULL)";
  try {
    const rows = (await env.DB.prepare("SELECT r.*, u.name, " + uname + " AS username FROM ai_limit_requests r JOIN users u ON u.id = r.user_id WHERE r.status = 'open' OR r.handled_at > ? ORDER BY CASE r.status WHEN 'open' THEN 0 ELSE 1 END, r.created_at DESC LIMIT 50").bind(Date.now() - 7 * 864e5).all()).results || [];
    return rows.map((r) => ({ ...reqRow(r), user_id: r.user_id, name: r.name, username: r.username || null }));
  } catch { return []; }
}
// قرار المشرف: approve مع daily أو open، أو refuse. القبول يضبط الحد بالطريقة نفسها التي يضبطه بها يدوياً
export async function decideRequest(env, b, { me, now, base }) {
  const id = Number(b.request_id);
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: "bad_request_id" };
  const r = await env.DB.prepare("SELECT * FROM ai_limit_requests WHERE id = ?").bind(id).first();
  if (!r) return { ok: false, error: "bad_request_id" };
  if (r.status !== "open") return { ok: false, error: "already_decided", request: reqRow(r) };
  let set = null;
  if (b.decision === "approve") {
    set = await setLimit(env, { user_id: r.user_id, daily: b.daily, open: b.open === true }, { by: me.id, now, base });
    if (!set.ok) return set;
    await env.DB.prepare("UPDATE ai_limit_requests SET status = 'approved', granted = ?, granted_open = ?, handled_at = ?, handled_by = ? WHERE id = ? AND status = 'open'").bind(set.open ? null : set.daily, set.open ? 1 : 0, now, me.id, id).run();
  } else if (b.decision === "refuse") {
    await env.DB.prepare("UPDATE ai_limit_requests SET status = 'refused', handled_at = ?, handled_by = ? WHERE id = ? AND status = 'open'").bind(now, me.id, id).run();
  } else return { ok: false, error: "bad_decision" };
  const after = reqRow(await env.DB.prepare("SELECT * FROM ai_limit_requests WHERE id = ?").bind(id).first());
  return { ok: true, request: after, limit: set, user_id: r.user_id };
}

/* ---------- تدقيق المصادر: أرقام [مN] في الجواب يجب أن تكون مما وجده البحث فعلاً ----------
   يحذف الرقم المختلق، ويُبقي في قائمة المصادر ما ذُكر في الجواب فقط. */
export function checkCitations(text, total) {
  const cited = new Set(), bad = new Set();
  const re = /(?<![\u0621-\u064a])م\s?(\d{1,2})(?!\d)/g; let m;
  while ((m = re.exec(text))) { const n = Number(m[1]); if (n >= 1 && n <= total) cited.add(n); else bad.add(n); }
  if (!bad.size) return { text, cited, changed: false };
  let out = text;
  for (const n of bad) {
    out = out.replace(new RegExp("\\(\\s*م\\s?" + n + "(?:\\s*[،,]\\s*ص\\s*\\d+)?\\s*\\)", "g"), "")
      .replace(new RegExp("\\[\\s*م\\s?" + n + "\\s*\\]", "g"), "")
      .replace(new RegExp("(?<![\\u0621-\\u064a])م\\s?" + n + "(?!\\d)\\s*[،,]\\s*", "g"), "");
  }
  return { text: out.replace(/ +([.،,])/g, "$1").replace(/ {2,}/g, " "), cited, changed: true };
}

/* ---------- ترتيب الجواب بعد وصوله (نقاط ضعف رأيناها في محادثات محمد، 23 ديسمبر) ----------
   - نقطة فارغة «- » قبل المصطلح، وقسم «من محاضراتك في ميدكسا» يقول «لا توجد ملفات…» في سؤال عام بلا مصادر
   - حرف جواب سؤال الاختيار يأتي بعد العناوين
   - «هلو! أهلاً بك يا زميلي…» في أول الشرح والطالب لم يحيِّ
   noSources: لم يُعطَ النموذج مقاطع ولا نص محاضرة، فكل قسم محاضرات في الجواب حشو. */
const LEC_HEAD = /^\s*\**\s*(?:من محاضراتك في ميدكسا|From your Medixa lectures)\s*\**\s*[:：]?\s*$/i;
const GEN_HEAD = /^\s*\**\s*(?:من المعرفة الطبية العامة|General medical knowledge)\s*\**\s*[:：]?\s*$/i;
const ANY_HEAD = /^\s*\*\*[^*\n]{2,60}\*\*\s*[:：]?\s*$/;
const GREET = /^\s*(?:هلو|هلا|مرحب[اً]?|أهلاً|اهلاً|اهلا|أهلا|السلام عليكم|hello|hi|hey)(?![\u0621-\u064a])/i;
export function tidyAnswer(text, { question = "", mcq = false, noSources = false, smallTalk = false } = {}) {
  let t = dropEcho(text), lines = t.split("\n");
  // نقاط فارغة
  lines = lines.filter((l) => !/^\s*[-*•]\s*$/.test(l));
  // قسم محاضرات بلا مصادر: يُحذف بعنوانه حتى العنوان التالي، ويُحذف عنوان «المعرفة العامة» الذي يبقى وحده
  if (noSources) {
    const out = []; let skip = false, dropped = false;
    for (const l of lines) {
      if (LEC_HEAD.test(l)) { skip = true; dropped = true; continue; }
      if (skip && ANY_HEAD.test(l) && !LEC_HEAD.test(l)) skip = false;
      if (!skip) out.push(l);
    }
    if (dropped) {
      const heads = out.filter((l) => ANY_HEAD.test(l) && GEN_HEAD.test(l));
      lines = heads.length === 1 ? out.filter((l) => !GEN_HEAD.test(l)) : out;
    }
  }
  // حرف الجواب أولاً
  if (mcq) {
    const first = lines.findIndex((l) => l.trim());
    const at = lines.findIndex((l) => /^\s*\**\s*\(?[A-Ea-e]\)\s*\S/.test(l) || /^\s*\**\s*[A-E]\s*\**\s*$/.test(l));
    if (at > first && first >= 0) { const [ln] = lines.splice(at, 1); lines.splice(first, 0, ln, ""); }
  }
  t = lines.join("\n");
  // تحية في أول الجواب والطالب لم يحيِّ: تُحذف الفقرة الأولى إن كانت قصيرة بلا معلومة ولا صفحة
  if (!smallTalk && GREET.test(t) && !GREET.test(String(question || ""))) {
    const cut = t.search(/\n\s*\n/), head = cut > 0 ? t.slice(0, cut) : "";
    if (head && head.length <= 220 && !/\(\s*(?:ص|م\s?\d)/.test(head) && !/\*\*/.test(head)) t = t.slice(cut).replace(/^\s+/, "");
    else t = t.replace(/^\s*(?:هلو|هلا|مرحب[اً]?|أهلاً|اهلاً|اهلا|أهلا|hello|hi|hey)[^.!؟?\n]*[.!؟?]\s*/i, "");
  }
  return t.replace(/\n{3,}/g, "\n\n").trim();
}

/* ---------- سياق المنصة ---------- */
async function userKeys(env, uid) {
  const rs = await env.DB.prepare("SELECT k, v FROM user_data WHERE user_id = ? AND k IN ('ms.sem','ms.read','ms.review','ms.study','ms.last','ms.planner','ms.tasks')").bind(uid).all();
  const o = {};
  for (const r of rs.results || []) { try { o[r.k] = JSON.parse(r.v); } catch { /* تالف */ } }
  return o;
}
const cname = (id) => (COURSE_SEMESTERS[id] && COURSE_SEMESTERS[id].name) || id;
const nums = (a) => (Array.isArray(a) ? a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y).join("، ") : "");

export async function studentKeys(env, user) {
  try { return await userKeys(env, user.id); } catch { return {}; } // user_data غير موجود
}
export const semOf = (k) => ([1, 2, 3].includes(k["ms.sem"]) ? k["ms.sem"] : null);

// k: مفاتيح الطالب (studentKeys). الاستعلامات الثلاثة (الجدول، الامتحانات، التبليغات) تجري معاً لا واحداً بعد الآخر.
export async function platformContext(env, user, now, k) {
  const lines = [];
  const today = dayKeyOf(now);
  const days = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const dayName = (d) => days[new Date(d + "T00:00:00Z").getUTCDay()];
  lines.push("اليوم: " + dayName(today) + " " + today + " (توقيت بغداد).");
  if (!k) [k] = await Promise.all([studentKeys(env, user), loadCustomSubjects(env)]);
  else await loadCustomSubjects(env);
  const sem = semOf(k);
  const isAdmin = user.role === "admin";
  lines.push(sem ? "كورس الطالب: الكورس " + sem + "." : "الطالب لم يختر كورسه بعد.");
  if (sem) {
    const mine = Object.keys(COURSE_SEMESTERS).filter((id) => COURSE_SEMESTERS[id].semester === sem);
    lines.push("مواد كورسه (" + mine.length + "): " + mine.map(cname).join("، ") + ".");
  }
  // التقدّم
  const read = k["ms.read"] && typeof k["ms.read"] === "object" ? k["ms.read"] : {};
  const rv = k["ms.review"] && typeof k["ms.review"] === "object" ? k["ms.review"] : {};
  const prog = Object.keys(read).filter((id) => nums(read[id])).slice(0, 20).map((id) => cname(id) + ": " + nums(read[id]));
  lines.push(prog.length ? "المحاضرات التي علّمها مقروءة — " + prog.join(" | ") : "لم يعلّم أي محاضرة مقروءة بعد.");
  const rev = Object.keys(rv).filter((id) => nums(rv[id])).slice(0, 20).map((id) => cname(id) + ": " + nums(rv[id]));
  if (rev.length) lines.push("علّمها للمراجعة — " + rev.join(" | "));
  const st = k["ms.study"] && typeof k["ms.study"] === "object" ? k["ms.study"] : {};
  const studied = Object.keys(st).slice(0, 15).map((key) => {
    const ans = (st[key] && st[key].ans) || {}; const vals = Object.values(ans);
    const m = /^(.*)-(\d+)$/.exec(key);
    return vals.length ? (m ? cname(m[1]) + " محاضرة " + m[2] : key) + ": " + vals.filter((v) => v === 1).length + "/" + vals.length + " صحيحة" : "";
  }).filter(Boolean);
  if (studied.length) lines.push("وضع الدراسة (آخر إجابات) — " + studied.join(" | "));
  if (k["ms.last"]) lines.push("آخر مادة فتحها: " + cname(k["ms.last"]) + ".");
  const plan = (Array.isArray(k["ms.planner"]) ? k["ms.planner"] : []).filter((x) => x && !x.done && x.date >= today).slice(0, 6)
    .map((x) => clip(x.title, 60) + " (" + x.date + (x.time ? " " + x.time : "") + ")");
  if (plan.length) lines.push("جلسات في مخطط دراسته: " + plan.join(" | "));
  const tasks = (Array.isArray(k["ms.tasks"]) ? k["ms.tasks"] : []).filter((x) => x && !x.done).slice(0, 6).map((x) => clip(x.title, 60));
  if (tasks.length) lines.push("مهام غير منجزة: " + tasks.join(" | "));

  // الجدول والامتحانات: جدول كورس الطالب نفسه (المشرف: الكورس الثالث)
  const SEM = TIMETABLE_SEMESTERS.includes(sem) ? sem : isAdmin ? 3 : null;
  const kinds = { theory: "نظري", practical: "عملي", quiz: "كويز", other: "" };
  const [tt, exs, ann] = await Promise.all([
    SEM === null ? "الجدول الجامعي والامتحانات: لم يختر هذا الطالب كورسه بعد؛ لا تعرفها له." : loadAll(env, SEM, true).then(({ lectures, exceptions }) => {
      const items = expand(lectures, exceptions, today, addDays(today, 6)).filter((x) => x.state !== "moved").slice(0, 30);
      return items.length ? "الجدول الجامعي (7 أيام):\n" + items.map((x) => "- " + dayName(x.date) + " " + x.date + " " + x.start + "-" + x.end + " " + clip(x.subject, 60) + (x.topic ? " — " + clip(x.topic, 60) : "") + (x.room ? " — قاعة " + clip(x.room, 30) : "") + (x.state === "cancelled" ? " (ملغاة)" : x.state === "rescheduled" ? " (موعد معدّل)" : "")).join("\n") : "الجدول الجامعي: لا محاضرات منشورة في الأيام السبعة القادمة.";
    }).catch(() => "الجدول الجامعي: غير متاح الآن."),
    SEM === null ? "" : env.DB.prepare("SELECT subject, kind, date, start_time, room FROM exams WHERE semester = ? AND date >= ? ORDER BY date, start_time LIMIT 8").bind(SEM, today).all().then((r) => {
      const ex = r.results || [];
      return ex.length ? "الامتحانات القادمة:\n" + ex.map((x) => "- " + x.date + (x.start_time ? " " + x.start_time : "") + " " + clip(x.subject, 60) + " " + (kinds[x.kind] || "") + (x.room ? " — " + clip(x.room, 30) : "")).join("\n") : "الامتحانات القادمة: لا يوجد امتحان مسجّل.";
    }).catch(() => "الامتحانات: غير متاحة الآن."),
    // التبليغات العامة وتبليغات كورس الطالب فقط (announcement_scope)
    env.DB.prepare("SELECT a.title, a.body, a.created_at FROM announcements a LEFT JOIN announcement_scope s ON s.announcement_id = a.id WHERE s.semester IS NULL OR s.semester = ? OR ? = 1 ORDER BY a.created_at DESC LIMIT 3").bind(sem || 0, isAdmin ? 1 : 0).all()
      .catch(() => env.DB.prepare("SELECT title, body, created_at FROM announcements ORDER BY created_at DESC LIMIT 3").all())
      .then((r) => { const an = r.results || []; return an.length ? "آخر التبليغات:\n" + an.map((x) => "- " + dayKeyOf(x.created_at) + ": " + clip(x.title, 100) + (x.body ? " — " + clip(x.body, 200) : "")).join("\n") : ""; })
      .catch(() => "")
  ]);
  for (const x of [tt, exs, ann]) if (x) lines.push(x);
  lines.push("صفحات الموقع: الرئيسية، صفحة كل مادة (ملفات المحاضرات وعارض PDF)، قارئ الكتابة والتظليل، وضع الدراسة، بنك الأسئلة، مخطط الدراسة، الجدول، التقويم والامتحانات، درجاتي، الدردشة، الرسائل الخاصة، مختبر التشريح، دفتري.");
  return lines.join("\n");
}

/* ---------- نص المحاضرة وتنظيف المخرجات ---------- */
export function cleanPages(pages) {
  const out = []; let used = 0;
  for (const x of Array.isArray(pages) ? pages : []) {
    const p = Number(x && x.p), t = String((x && x.t) || "").replace(/\s+/g, " ").trim();
    if (!Number.isInteger(p) || p < 1 || p > 2000 || !t) continue;
    const room = PAGES_CHARS - used; if (room < 80) break;
    const s = t.slice(0, room); used += s.length;
    out.push({ p, t: s });
  }
  return out;
}

export function parseItems(text, mode) {
  let s = String(text || "").replace(/```(?:json)?/gi, "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  let arr = null;
  if (a !== -1 && b > a) { try { const o = JSON.parse(s.slice(a, b + 1)); arr = Array.isArray(o) ? o : o.items; } catch { /* جرّب المصفوفة */ } }
  if (!arr) { const c = s.indexOf("["), d = s.lastIndexOf("]"); if (c !== -1 && d > c) { try { arr = JSON.parse(s.slice(c, d + 1)); } catch { /* لا شيء */ } } }
  if (!Array.isArray(arr)) return [];
  const page = (v) => (Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 2000 ? Number(v) : null);
  const out = [];
  for (const it of arr.slice(0, 15)) {
    if (!it || typeof it !== "object") continue;
    if (mode === "cards") {
      const q = clip(it.q || it.question, 400).trim(), ans = clip(it.a || it.answer, 800).trim();
      if (q && ans) out.push({ q, a: ans, page: page(it.page) });
    } else {
      const q = clip(it.q || it.question, 500).trim();
      const options = Array.isArray(it.options) ? it.options.map((o) => clip(o, 200).trim()) : [];
      const correct = Number(it.correct);
      if (q && options.length === 4 && options.every(Boolean) && Number.isInteger(correct) && correct >= 0 && correct <= 3) {
        const hints = (Array.isArray(it.hints) ? it.hints : []).slice(0, 2).map((h) => clip(h, 200).trim()).filter(Boolean);
        out.push({ q, options, correct, page: page(it.page), why: clip(it.why, 400).trim(), ...(hints.length ? { hints } : {}) });
      }
    }
  }
  return out;
}

/* ---------- ذاكرة المحادثات (لكل طالب محادثاته فقط، 50 محادثة على الأكثر) ---------- */
const CONV_RE = /^[A-Za-z0-9-]{8,40}$/;
// «كمل» يحتاج الجواب السابق كاملاً: كان يُقصّ إلى 1500 حرف، فيظن النموذج أن الجواب توقف هناك ويعيد ما بعده.
// آخر جواب يبقى حتى LAST_ANSWER حرف، والأقدم يُقصّ كما كان
export const LAST_ANSWER = 9000;
export function keepLastAnswer(msgs, n, u = n) {
  let last = -1;
  msgs.forEach((m, i) => { if (m && m.role === "assistant") last = i; });
  return msgs.map((m, i) => ({ role: m.role, content: clip(m.content, i === last ? LAST_ANSWER : m.role === "assistant" ? n : u) }));
}
async function convHistory(env, user, id) {
  if (!CONV_RE.test(String(id || ""))) return null;
  try {
    const c = await env.DB.prepare("SELECT id FROM ai_conversations WHERE id = ? AND user_id = ?").bind(id, user.id).first();
    if (!c) return null;
    const rows = (await env.DB.prepare("SELECT role, content, meta FROM ai_messages WHERE conv_id = ? ORDER BY id DESC LIMIT 10").bind(id).all()).results || [];
    // جواب من بيانات الطالب الخاصة (درجات، رسائل دردشة) لا يُرسل إلى أي نموذج في الأسئلة التالية
    return keepLastAnswer(rows.reverse().map((r) => ({ role: r.role, content: r.role === "assistant" && /"priv":1/.test(r.meta || "") ? PRIV_STUB : r.content })), 1500);
  } catch { return null; }
}
async function saveTurn(env, user, conv, isNew, question, answer, meta, now, replaceLast = false) {
  const stmts = [];
  // «أعد الجواب» أو «عدّل السؤال»: يحلّ السؤال والجواب الجديدان محل آخر سؤال وجواب
  if (replaceLast && !isNew) {
    const last = (await env.DB.prepare("SELECT id, role FROM ai_messages WHERE conv_id = ? AND user_id = ? ORDER BY id DESC LIMIT 2").bind(conv, user.id).all()).results || [];
    if (last.length === 2 && last[0].role === "assistant" && last[1].role === "user") stmts.push(env.DB.prepare("DELETE FROM ai_messages WHERE id IN (?, ?) AND user_id = ?").bind(last[0].id, last[1].id, user.id));
  }
  if (isNew) stmts.push(env.DB.prepare("INSERT INTO ai_conversations(id, user_id, title, created_at, updated_at) VALUES(?,?,?,?,?)").bind(conv, user.id, clip(question.replace(/\s+/g, " "), 70), now, now));
  else stmts.push(env.DB.prepare("UPDATE ai_conversations SET updated_at = ? WHERE id = ? AND user_id = ?").bind(now, conv, user.id));
  stmts.push(env.DB.prepare("INSERT INTO ai_messages(conv_id, user_id, role, content, meta, created_at) VALUES(?,?,?,?,?,?)").bind(conv, user.id, "user", clip(question, 2000), null, now));
  stmts.push(env.DB.prepare("INSERT INTO ai_messages(conv_id, user_id, role, content, meta, created_at) VALUES(?,?,?,?,?,?)").bind(conv, user.id, "assistant", clip(answer, 12000), meta ? JSON.stringify(meta).slice(0, 20000) : null, now + 1));
  await env.DB.batch(stmts);
  if (isNew) {
    let old;
    try { old = (await env.DB.prepare("SELECT id FROM ai_conversations WHERE user_id = ? ORDER BY pinned DESC, updated_at DESC LIMIT -1 OFFSET 50").bind(user.id).all()).results || []; }
    catch { old = (await env.DB.prepare("SELECT id FROM ai_conversations WHERE user_id = ? ORDER BY updated_at DESC LIMIT -1 OFFSET 50").bind(user.id).all()).results || []; }
    for (const o of old) await env.DB.batch([env.DB.prepare("DELETE FROM ai_messages WHERE conv_id = ?").bind(o.id), env.DB.prepare("DELETE FROM ai_conversations WHERE id = ?").bind(o.id)]);
  }
  return conv;
}
async function handleConversations(p, req, env, user) {
  const m = /^\/api\/assistant\/conversations(?:\/([A-Za-z0-9-]{8,40}))?$/.exec(p);
  if (!m) return null;
  const sameOrigin = () => { const o = req.headers.get("origin"); return !o || o === new URL(req.url).origin; };
  try {
    if (!m[1] && req.method === "GET") {
      // القائمة: المثبّتة أولاً ثم الأحدث، مع أول سؤال وآخره للبحث والعرض. q يبحث في العناوين ونصوص الرسائل.
      const q = clip(new URL(req.url).searchParams.get("q"), 80).trim();
      const list = async (withPin) => {
        const cols = "c.id, c.title, c.updated_at" + (withPin ? ", c.pinned" : ", 0 AS pinned");
        const order = withPin ? "c.pinned DESC, c.updated_at DESC" : "c.updated_at DESC";
        if (!q) return (await env.DB.prepare("SELECT " + cols + " FROM ai_conversations c WHERE c.user_id = ? ORDER BY " + order + " LIMIT 50").bind(user.id).all()).results || [];
        const like = "%" + q.replace(/[%_\\]/g, (x) => "\\" + x) + "%";
        return (await env.DB.prepare("SELECT " + cols + ", (SELECT substr(content, 1, 140) FROM ai_messages a WHERE a.conv_id = c.id AND a.user_id = c.user_id AND a.content LIKE ?2 ESCAPE '\\' ORDER BY a.id LIMIT 1) AS hit FROM ai_conversations c WHERE c.user_id = ?1 AND (c.title LIKE ?2 ESCAPE '\\' OR EXISTS (SELECT 1 FROM ai_messages a WHERE a.conv_id = c.id AND a.user_id = c.user_id AND a.content LIKE ?2 ESCAPE '\\')) ORDER BY " + order + " LIMIT 50").bind(user.id, like).all()).results || [];
      };
      let rows;
      try { rows = await list(true); } catch { rows = await list(false); } // 0031 لم يُطبَّق بعد
      return json({ ok: true, items: rows.map((r) => ({ id: r.id, title: r.title, updated_at: r.updated_at, pinned: !!r.pinned, hit: r.hit || null })), ...(isV14(env, user) ? { v14: true } : {}) });
    }
    if (!m[1]) return fail("not_found", 404);
    const own = await env.DB.prepare("SELECT id, title FROM ai_conversations WHERE id = ? AND user_id = ?").bind(m[1], user.id).first();
    if (!own) return fail("not_found", 404);
    if (req.method === "GET") {
      let rows;
      try { rows = (await env.DB.prepare("SELECT id, role, content, meta, rating FROM ai_messages WHERE conv_id = ? ORDER BY id LIMIT 200").bind(m[1]).all()).results || []; }
      catch { rows = (await env.DB.prepare("SELECT id, role, content, meta FROM ai_messages WHERE conv_id = ? ORDER BY id LIMIT 200").bind(m[1]).all()).results || []; } // 0032 لم يُطبَّق
      return json({ ok: true, id: own.id, title: own.title, messages: rows.map((r) => { let meta = null; try { meta = r.meta ? JSON.parse(r.meta) : null; } catch { /* تالف */ } return { id: r.id, role: r.role, content: r.content, sources: meta && meta.sources || [], rating: r.rating || 0, ...(meta && (meta.priv || meta.via === "medixa") ? { priv: 1 } : {}), ...(meta && meta.deep ? { deep: 1 } : {}) }; }) });
    }
    if (req.method === "PATCH") { // إعادة التسمية والتثبيت
      if (!sameOrigin()) return fail("forbidden", 403);
      let b = null; try { b = await req.json(); } catch { /* فارغ */ }
      b = b && typeof b === "object" ? b : {};
      const title = typeof b.title === "string" ? b.title.replace(/\s+/g, " ").trim().slice(0, 80) : null;
      if (title === "") return fail("bad_title", 400, "اكتب اسماً للمحادثة.");
      if (title !== null) await env.DB.prepare("UPDATE ai_conversations SET title = ? WHERE id = ? AND user_id = ?").bind(title, m[1], user.id).run();
      if (typeof b.pinned === "boolean") await env.DB.prepare("UPDATE ai_conversations SET pinned = ? WHERE id = ? AND user_id = ?").bind(b.pinned ? 1 : 0, m[1], user.id).run();
      return json({ ok: true });
    }
    if (req.method === "DELETE") {
      if (!sameOrigin()) return fail("forbidden", 403);
      await env.DB.batch([env.DB.prepare("DELETE FROM ai_messages WHERE conv_id = ? AND user_id = ?").bind(m[1], user.id), env.DB.prepare("DELETE FROM ai_conversations WHERE id = ? AND user_id = ?").bind(m[1], user.id)]);
      return json({ ok: true });
    }
    return fail("not_found", 404);
  } catch { return fail("not_ready", 503, "ذاكرة المحادثات غير جاهزة بعد."); }
}

const sse = (o) => "data: " + JSON.stringify(o) + "\n\n";

export async function handleAssistant(req, env, opts = {}) {
  const url = new URL(req.url);
  const p = url.pathname.replace(/\/+$/, "");
  if (!p.startsWith("/api/assistant/")) return null;
  // فحص عام: أسماء المزوّدين المضبوطين فقط (لا مفاتيح ولا استدعاء لأي نموذج)
  if (p === "/api/assistant/status" && req.method === "GET") return json({ ok: true, providers: providerChain(env).map((x) => x.name) });
  if (!env.DB) return fail("not_configured", 503, "الخدمة غير مفعّلة.");
  const now = (opts.now || Date.now)();
  const user = await (opts.currentUser || currentUser)(req, env, now);
  if (!user) return fail("unauthorized", 401, "سجّل الدخول لاستخدام المساعد.");

  // مراقبة «العقد» (المشرف فقط): كل مزوّد ونموذج اليوم — الطلبات والأخطاء ومتوسط الزمن والاستهلاك والحد اليومي والتوقف المؤقت
  if (p === "/api/assistant/nodes" && req.method === "GET") {
    if (user.role !== "admin") return fail("forbidden", 403);
    let rows = [];
    try { rows = (await env.DB.prepare("SELECT provider, model, requests, errors, ms_total, tokens_in, tokens_out, neurons FROM ai_usage WHERE day = ? ORDER BY provider, model").bind(dayUTC(now)).all()).results || []; } catch { /* الجدول لم يُنشأ بعد */ }
    const cd = await loadCooldown(env, now);
    const nodes = providerChain(env).map((x) => ({ provider: x.name, models: x.name === "workers" ? [env.CF_AI_MODEL || "@cf/openai/gpt-oss-120b"] : [x.model, x.lite].filter(Boolean), cap: dailyCap(env, x.name) }));
    return json({ ok: true, day: dayUTC(now), nodes, usage: rows.map((r) => ({ ...r, avg_ms: r.requests ? Math.round(r.ms_total / r.requests) : null })), cooldown: [...cd.values()].map((c) => ({ ...c, until: new Date(c.until).toISOString() })) });
  }
  // «ذاكرة» المساعد: حالة الفهرس وتسريعه (المشرف فقط)
  // قراءة الملفات المصوّرة (المشرف فقط): GET القائمة أو نص صفحة، وPOST do=read|save|exclude|off
  if (p === "/api/assistant/kb/ocr") {
    if (user.role !== "admin") return fail("forbidden", 403);
    const id = String(url.searchParams.get("id") || "");
    if (id && !/^[0-9a-f-]{36}$/.test(id)) return fail("bad_id", 400);
    try {
      if (req.method === "GET") {
        if (id && url.searchParams.get("page")) return json(await ocrPage(env, id, url.searchParams.get("page")));
        return json({ ok: true, ...(await ocrList(env)) });
      }
      if (req.method !== "POST") return fail("not_found", 404);
      const origin = req.headers.get("origin");
      if (origin && origin !== url.origin) return fail("forbidden", 403);
      const act = url.searchParams.get("do");
      if (act === "off") return json(await ocrOff(env));
      if (!id) return fail("bad_id", 400);
      if (act === "read") {
        if (!env.GEMINI_API_KEY && !(opts.kbDeps && opts.kbDeps.ocrFile)) return json({ ok: false, error: "no_gemini_key" });
        return json(await ocrRead(env, opts.kbDeps || defaultDeps(env), id, now));
      }
      if (act === "save") return json(await ocrSave(env, id, { now }));
      if (act === "exclude") return json(await ocrExclude(env, id));
      return fail("bad_action", 400);
    } catch (e) {
      return json({ ok: false, error: "exception", message: String((e && e.message) || e).slice(0, 300) });
    }
  }
  if (p === "/api/assistant/kb" || p === "/api/assistant/kb/sync") {
    if (user.role !== "admin") return fail("forbidden", 403);
    if (p === "/api/assistant/kb/sync") {
      if (req.method !== "POST") return fail("not_found", 404);
      const origin = req.headers.get("origin");
      if (origin && origin !== url.origin) return fail("forbidden", 403);
      const r = await syncKb(env, { now, force: true, maxDocs: 3, deps: opts.kbDeps });
      return json({ ok: !r.error, sync: r, status: r.error ? null : await kbStatus(env) });
    }
    try { return json({ ok: true, status: await kbStatus(env), ai: !!env.AI }); } catch { return fail("not_ready", 503, "الفهرس لم يُنشأ بعد."); }
  }
  const cvRes = await handleConversations(p, req, env, user);
  if (cvRes) return cvRes;
  const stRes = await handleStudy(p, req, env, user, now);
  if (stRes) return stRes;
  // فحص جودة الأجوبة على النماذج الحقيقية (المشرف فقط): أسئلة من نص المحاضرات المفهرسة نفسها
  if (p === "/api/assistant/eval") {
    if (user.role !== "admin") return fail("forbidden", 403);
    if (req.method !== "POST") return fail("not_found", 404);
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return fail("forbidden", 403);
    const eo = { now, fetch: opts.fetch, n: Number(url.searchParams.get("n")) || 4, origin: url.origin };
    const set = url.searchParams.get("set");
    if (set === "cases") return json({ ok: true, cases: CHECK.map((c) => ({ id: c.id, turns: c.turns })) });
    if (set === "probe") return json(await runProbe(env, user, eo));
    if (set === "check") return json(await runCheckCase(env, user, eo, url.searchParams.get("case")));
    // only=: نماذج بعينها (للمشرف حين يعيد فحص نموذج تعطل)، ويُقبل حتى إن لم يكن في تشغيل اليوم
    const only = String(url.searchParams.get("only") || "").split(",").map((x) => x.trim()).filter(Boolean);
    if (set === "medtargets") { const lv = url.searchParams.get("level"), all = lv === "all", qs = await medRunList(env, all || lv === "arterms" || lv === "dir" || lv === "trap" || lv === "src" || lv === "depth" ? lv : "hard"); return json({ ok: true, targets: MED_TARGETS.filter((x) => (only.length ? only.includes(x.id) : all || x.run)).map((x) => ({ id: x.id, provider: x.provider, model: x.model, limit: x.limit || null })), questions: qs.length, list: qs.map((x) => ({ id: x.id, level: x.level || "lecture", area: x.area })), slow_ms: MED_SLOW_MS }); }
    if (set === "retrieval") return json(await runRetrievalCheck(env, { only: only.length ? only : null }));
    // خطأ غير متوقع أثناء فحص نموذج: رسالته نصاً (JSON) بدل صفحة خطأ، حتى يُعرف السبب الحقيقي
    if (set === "med") {
      try { return json(await runMedTarget(env, user, { ...eo, n: Number(url.searchParams.get("n")) || 0, q: url.searchParams.get("q"), qid: url.searchParams.get("qid") }, url.searchParams.get("target"))); }
      catch (e) { return json({ ok: false, error: "exception", message: String((e && (e.stack || e.message)) || e).slice(0, 600) }); }
    }
    return json(set === "compare" ? await runCompare(env, user, eo) : await runEval(env, user, eo));
  }
  // يتعلّم وحده: مع كل طلب نطابق الفهرس مع المرفوعات ونقرأ ملفاً جديداً واحداً (مرة كل دقيقتين على الأكثر، بعد الرد)
  if (opts.waitUntil) opts.waitUntil(syncKb(env, { now, deps: opts.kbDeps }).catch(() => null));

  const baseLimit = Number(env.DAILY_QUOTA_UNITS) > 0 ? Number(env.DAILY_QUOTA_UNITS) : 30;
  const day = dayKeyOf(now);
  // حد شخصي يضبطه المشرف لطالب بعينه (جدول ai_limits)، وإلا الحد العام
  const mine = await userLimit(env, user.id);
  const open = !!(mine && mine.open), limit = mine && !open && mine.daily > 0 ? mine.daily : baseLimit;
  const quotaNow = async () => {
    const r = await env.DB.prepare("SELECT used FROM ai_quota WHERE user_id=? AND day_key=?").bind(user.id, day).first();
    const used = Number((r && r.used) || 0);
    return open ? { limit: null, used, remaining: null, open: true } : { limit, used, remaining: Math.max(0, limit - used) };
  };

  // حدود الطلاب (المشرف فقط): GET القائمة أو بحث ?q=، وPOST {user_id, daily} أو {user_id, open:true} أو {user_id, reset:true}
  if (p === "/api/assistant/limits") {
    if (user.role !== "admin") return fail("forbidden", 403);
    if (req.method === "GET") {
      const ids = String(url.searchParams.get("ids") || "").split(",").map(Number).filter((x) => Number.isInteger(x) && x > 0).slice(0, 100);
      return json({ ...(await listLimits(env, { q: url.searchParams.get("q"), day, base: baseLimit, ids })), requests: await listRequests(env) });
    }
    if (req.method !== "POST") return fail("not_found", 404);
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return fail("forbidden", 403);
    let lb = null;
    try { lb = await req.json(); } catch { /* فارغ */ }
    lb = lb && typeof lb === "object" ? lb : {};
    const target = lb.request_id != null
      ? await env.DB.prepare("SELECT u.id, u.name FROM ai_limit_requests r JOIN users u ON u.id = r.user_id WHERE r.id = ?").bind(Number(lb.request_id) || 0).first().catch(() => null)
      : await env.DB.prepare("SELECT id, name FROM users WHERE id = ?").bind(Number(lb.user_id) || 0).first().catch(() => null);
    const out = lb.request_id != null ? await decideRequest(env, lb, { me: user, now, base: baseLimit }) : await setLimit(env, lb, { by: user.id, now, base: baseLimit });
    if (out.ok) {
      await audit(env, user, target, lb.request_id != null ? "ai_limit_request" : "ai_limit", lb.request_id != null ? { request: Number(lb.request_id), decision: lb.decision, daily: out.limit ? out.limit.daily : null, open: !!(out.limit && out.limit.open) } : { daily: out.daily, open: out.open, reset: !out.custom }, "ok", now);
      if (lb.request_id != null && out.user_id) {
        const msg = lb.decision === "approve" ? { title: "قُبل طلبك لزيادة أسئلة المساعد", body: out.limit && out.limit.open ? "صارت أسئلتك بلا حد شخصي." : "صار حدك " + (out.limit && out.limit.daily) + " سؤالاً يومياً.", url: "assistant.html", tag: "ai-limit" } : { title: "طلب زيادة أسئلة المساعد", body: "لم يُقبل طلبك هذه المرة، ويبقى حدك كما هو.", url: "assistant.html", tag: "ai-limit" };
        const task = notifyUser(env, out.user_id, msg).catch(() => null);
        if (opts.waitUntil) opts.waitUntil(task);
      }
    }
    return json(out);
  }
  // طلب الطالب زيادة الحد: GET حالة آخر طلب، وPOST يرسل طلباً (فقط بعد أن تنفد أسئلته اليوم)
  if (p === "/api/assistant/limit-request") {
    if (req.method === "GET") return json({ ok: true, request: await myRequest(env, user.id) });
    if (req.method !== "POST") return fail("not_found", 404);
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return fail("forbidden", 403);
    let rb = null;
    try { rb = await req.json(); } catch { /* فارغ */ }
    const q = await quotaNow();
    const out = await createRequest(env, user, { day, used: q.used, limit, open, note: rb && rb.note, now });
    if (out.created) {
      const admins = (await env.DB.prepare("SELECT id FROM users WHERE role = 'admin' AND active = 1 LIMIT 5").all()).results || [];
      const task = Promise.all(admins.map((a) => notifyUser(env, a.id, { title: "طلب زيادة أسئلة المساعد", body: "طالب نفدت أسئلته اليوم ويطلب حداً أعلى.", url: "admin.html", tag: "ai-limit-request" }).catch(() => null))).catch(() => null);
      if (opts.waitUntil) opts.waitUntil(task);
    }
    return json(out, out.ok ? 200 : 400);
  }

  if (p === "/api/assistant/me" && req.method === "GET") return json({ ok: true, quota: await quotaNow(), request: await recentRequest(env, user.id, now), smart: providerChain(env).some((x) => x.name !== "workers"), knows: await hasIndexed(env) });
  if (p !== "/api/assistant/ask" || req.method !== "POST") return fail("not_found", 404);

  const origin = req.headers.get("origin");
  if (origin && origin !== url.origin) return fail("forbidden", 403);
  let b = null;
  try { b = await req.json(); } catch { /* فارغ */ }
  b = b && typeof b === "object" ? b : {};
  const mode = MODES.includes(b.mode) ? b.mode : "ask";
  const pages = cleanPages(b.pages);
  const structure = clip(b.structure, 120).trim(), region = clip(b.region, 80).trim();
  let question = clip(b.question, 600).trim();
  // صورة يرفقها الطالب (صورة من الكاميرا أو صفحة المحاضرة) للسؤال والتشريح فقط، حتى 1.5 ميغا تقريباً
  const image = (mode === "ask" || mode === "anatomy") && typeof b.image === "string" && b.image ? b.image : null;
  if (image && (image.length > 1600000 || !IMAGE_RE.test(image))) return fail("bad_image", 400, "الصورة غير صالحة أو كبيرة جداً.");
  if (!question && image) question = "اشرح لي ما في هذه الصورة.";
  if (!question && mode === "quiz") question = "اصنع 5 أسئلة اختيار من متعدد.";
  if (!question && mode === "cards") question = "اصنع 8 بطاقات مراجعة.";
  if (!question && mode === "sheet") question = "اكتب ورقة مذاكرة لهذه المحاضرة.";
  if (!question && mode === "session") question = "اشرح هذا الجزء ثم اختبرني عليه.";
  // جلسة المذاكرة: للمشرف ومن في ASSISTANT_V14_USERS أولاً، قبل أن تصل الطلاب
  if (mode === "session" && !isV14(env, user)) return fail("not_allowed", 403, "جلسة المذاكرة غير متاحة لحسابك بعد.");
  // «فكّر بعمق»: ثلاثة نماذج مجانية على سؤال واحد ثم نموذج يجمع أجوبتها (assistant-deep.js). للسؤال المكتوب مع البث فقط
  const deepPress = b.deep === true && mode === "ask" && !image && b.stream === true;
  if (deepPress && !isV14(env, user)) return fail("not_allowed", 403, "التفكير العميق غير متاح لحسابك بعد.");
  if (deepPress) {
    const cap = Number(env.DEEP_DAILY) > 0 ? Number(env.DEEP_DAILY) : DEEP_DAILY;
    const d = await env.DB.prepare("SELECT COALESCE(SUM(requests),0) AS n FROM ai_usage WHERE day = ? AND provider = 'deep'").bind(dayUTC(now)).first().catch(() => null);
    if (Number((d && d.n) || 0) >= cap) return fail("deep_busy", 429, "انتهت ضغطات التفكير العميق لهذا اليوم في الموقع. اسأل سؤالك بالطريقة العادية، ويعود غداً.");
  }
  if (!question && mode === "anatomy" && structure) question = "اشرح لي هذه البنية.";
  if (!question) return fail("bad_request", 400, "اكتب سؤالك.");
  if ((mode === "quiz" || mode === "cards" || mode === "sheet" || mode === "session") && !pages.length && !clip(b.context, 50).trim()) return fail("no_lecture", 400, "اختر محاضرة أولاً ليصنع المساعد الأسئلة من ملفها.");
  if (!providerChain(env).length) return fail("ai_not_configured", 503, "المساعد الذكي غير مفعّل بعد على الخادم.");

  const globalCap = Number(env.GLOBAL_DAILY_UNITS) > 0 ? Number(env.GLOBAL_DAILY_UNITS) : 0;
  if (globalCap) {
    const g = await env.DB.prepare("SELECT COALESCE(SUM(used),0) AS n FROM ai_quota WHERE day_key=?").bind(day).first();
    if (Number((g && g.n) || 0) >= globalCap) return fail("busy", 429, "المساعد مزدحم حالياً. حاول لاحقاً.");
  }
  // حجز ذرّي لوحدة واحدة: لا يتجاوز الطالب حده بطلبات متوازية
  const evalRun = opts.evalRun === true; // فحص المشرف: بلا حصة ولا حفظ في المحادثات
  if (!evalRun) {
    await env.DB.prepare("INSERT OR IGNORE INTO ai_quota(user_id, day_key, used) VALUES(?,?,0)").bind(user.id, day).run();
    const got = open ? await env.DB.prepare("UPDATE ai_quota SET used = used + 1 WHERE user_id=? AND day_key=?").bind(user.id, day).run()
      : await env.DB.prepare("UPDATE ai_quota SET used = used + 1 WHERE user_id=? AND day_key=? AND used < ?").bind(user.id, day, limit).run();
    if (got && got.meta && got.meta.changes === 0) {
      const rq = await myRequest(env, user.id);
      return json({ ok: false, error: "quota", message: "انتهت حصتك اليومية من الأسئلة. عد غداً، أو اطلب من المشرف زيادة حدك.", quota: await quotaNow(), request: rq && rq.day === day ? rq : null, can_request: !(rq && rq.day === day) }, 429);
    }
  }
  // التفكير العميق أربعة نداءات، فيُحجز معه سؤالان آخران (3 من حصة اليوم) دفعة واحدة، ويُعاد كله إن فشل
  const units = deepPress && !evalRun ? DEEP_UNITS : 1;
  if (units > 1) {
    const extra = units - 1;
    const got2 = open ? await env.DB.prepare("UPDATE ai_quota SET used = used + ? WHERE user_id=? AND day_key=?").bind(extra, user.id, day).run()
      : await env.DB.prepare("UPDATE ai_quota SET used = used + ? WHERE user_id=? AND day_key=? AND used + ? <= ?").bind(extra, user.id, day, extra, limit).run();
    if (got2 && got2.meta && got2.meta.changes === 0) {
      await env.DB.prepare("UPDATE ai_quota SET used = MAX(0, used - 1) WHERE user_id=? AND day_key=?").bind(user.id, day).run();
      return json({ ok: false, error: "deep_quota", message: "التفكير العميق يحتاج " + units + " أسئلة من حصتك، والباقي لك اليوم أقل من ذلك. اسأل بالطريقة العادية.", quota: await quotaNow() }, 429);
    }
  }
  const refund = () => evalRun ? Promise.resolve() : env.DB.prepare("UPDATE ai_quota SET used = MAX(0, used - ?) WHERE user_id=? AND day_key=?").bind(units, user.id, day).run(); // لا نخصم عن فشل

  const course = clip(b.courseName, 120), lecture = clip(b.lectureTitle, 160), context = clip(b.context, 6000);
  // شرح ميدكسا المكتوب والمراجع مسبقاً لصفحات السؤال (data/study): يبني عليه النموذج بدل إعادة صياغة الشريحة. نص يرسله الطالب نفسه عن محاضرته، فلا يمس غيره
  const stored = mode === "ask" && pages.length && (isV14(env, user) || opts.v14 === true) && String(env.ASSISTANT_STORED || "1") !== "0" ? clip(b.stored, 5000) : "";
  const json_ = mode === "quiz" || mode === "cards" || mode === "session";
  const fetchImpl = opts.fetch || fetch;
  // الذاكرة: محادثة محفوظة في الحساب (آخر 10 رسائل) وإلا ما أرسلته الواجهة
  let remembered = mode === "ask" && b.conversation ? await convHistory(env, user, b.conversation) : null;
  // جواب أوقفه الطالب أو انقطع لا يُحفظ، والواجهة ترسله (ينتهي بـ «…»): نضيفه إلى الذاكرة كي يفهم «كمل» ما قبله
  if (remembered && Array.isArray(b.history)) {
    const h = b.history.slice(-2);
    if (h.length === 2 && h[0] && h[1] && h[0].role === "user" && h[1].role === "assistant" && /\n…$/.test(String(h[1].content || "")))
      remembered = [...remembered, { role: "user", content: clip(h[0].content, 1200) }, { role: "assistant", content: clip(h[1].content, LAST_ANSWER) }];
  }
  const replaceLast = b.replaceLast === true && !!remembered;
  if (replaceLast && remembered.length >= 2 && remembered[remembered.length - 1].role === "assistant") remembered = remembered.slice(0, -2);
  const history = remembered || (mode === "ask" || mode === "anatomy" ? keepLastAnswer((Array.isArray(b.history) ? b.history : []).slice(-6)
    .filter((m) => m && (m.role === "user" || m.role === "assistant")), 3000, 1200) : []);
  // الوكيل (أدوات على المنصة) للسؤال العام مع البث؛ سؤال عن ملف مختار يبقى مباشراً وسريعاً
  // متابعة للجواب السابق («كمل»، «أضف المصطلحات الإنجليزية»): بلا وكيل ولا تعليمات «لم أجد»، والبحث بموضوع السؤال السابق
  const follow = mode === "ask" && !image && isFollowUp(question, history);
  // «كمل» وحدها تكمل بلغة الجواب السابق
  // لغة الشرح التي اختارها الطالب (الإنجليزية افتراضياً)؛ «كمل» وحدها تكمل بلغة الجواب السابق
  const skills = skillsOn(env);
  const explainAsked = skills ? (b.explain === "en" ? "en" : "ar") : b.explain === "ar" ? "ar" : "en"; // مع المهارات: العربية ما لم يختر الطالب الإنجليزية
  const v14 = isV14(env, user) || opts.v14 === true;
  const kmode = v14 && mode === "ask" ? kmodeOf(b.kmode) : "both"; // وضع المعرفة يلتزم به الخادم (غير المشمولين: «الاثنان» = سلوك اليوم)
  // v12 للجميع منذ 23 ديسمبر 2026 (بموافقة محمد). للرجوع إلى المساعد القديم للطلاب: ASSISTANT_V12=0 في إعدادات Cloudflare Pages
  // (المشرف وحساباته في ASSISTANT_V12_USERS يبقون على v12)
  const v12 = user.role === "admin" || V12_USERS(env).includes(String(user.id)) || String(env.ASSISTANT_V12 == null ? "1" : env.ASSISTANT_V12).trim() !== "0" || opts.v12 === true;
  // «اعد الشرح» و«كمل» بلا طلب لغة: بلغة الجواب الذي قبلها (رأينا «اعد الشرح» بعد شرح عربي يرجع بالإنجليزية، 23 ديسمبر)
  const sameLang = !EN_ASK.test(question) && !AR_ASK.test(question) && REDO_RE.test(question.trim()) && lastBotLang(history);
  const explain = v12 && sameLang ? sameLang : explainAsked;
  const replyLang = v12 ? explain : follow && CONT_RE.test(question.trim()) && lastBotLang(history) ? lastBotLang(history) : replyLangOf(question, explain);
  const deep = !!image || follow || DEEP_RE.test(question);
  // طلب شرح (v14 أولاً): عمق لكل نقطة، وخرج أطول، وتفكير متوسط بدل القليل. سؤال الاختيار له REASONING_V14
  const useSkills = skills && v12 && mode === "ask";
  let skill = useSkills && !image && !smallTalkQ(question) ? pickSkill(question, history) : 0; // وضع واحد على الأكثر
  // الجلسة والحالة تستمران مع ردود الطالب: رقم وضع آخر جواب محفوظ في meta المحادثة (بلا تغيير في الجداول)
  if (useSkills && (!skill || skill === 11) && !image && remembered && b.conversation) {
    const last = await env.DB.prepare("SELECT meta FROM ai_messages WHERE conv_id = ? AND user_id = ? AND role = 'assistant' ORDER BY id DESC LIMIT 1").bind(String(b.conversation), user.id).first().catch(() => null);
    let prevSkill = 0; try { prevSkill = Number(last && last.meta && JSON.parse(last.meta).skill) || 0; } catch { /* meta تالف */ }
    skill = stickySkill(question, prevSkill) || skill;
  }
  // محرك الشرح العميق (deep-explain.js). opts.deepEx للقياس «قبل وبعد» من فحص المشرف
  const deepUser = skills && (opts.deepEx != null ? !!opts.deepEx : deepExplainOn(env, user)); // ASSISTANT_SKILLS=0 يعيد كل شيء كما كان
  const deepEx = deepUser && useSkills && skill === 1 && !image && pages.length > 0;
  // المحرك الرابع: لحساب المشرف والمجرّبين أولاً. opts.deepVer للقياس «قبل وبعد»
  const v4 = deepUser && (opts.deepVer != null ? Number(opts.deepVer) >= 4 : isV14(env, user) && deepV4On(env));
  const img4 = v4 && useSkills && !!image && explain === "ar" && pickSkill(question, history) === 1;
  const around = deepEx ? cleanAround(b.around, pages) : [], section = deepEx ? clip(b.section, 160) : "";
  const cacheOn = deepEx && !evalRun && pages.length <= 2 && cacheable(question);
  const teach = skills ? v14 && skill === 1 : v14 && mode === "ask" && !image && !smallTalkQ(question) && EXPLAIN_RE.test(question) && !isMcqQ(question) && String(env.ASSISTANT_TEACH || "1") !== "0";
  const maxOut = deepEx ? 8000 : teach ? 6000 : deep || skill === 1 ? 4000 : 2500;
  const lastUser = history.filter((m) => m.role === "user").slice(-1)[0], lastBot = history.filter((m) => m.role === "assistant").slice(-1)[0];
  const searchQ = follow ? clip(((lastUser && lastUser.content) || "") + " " + ((lastBot && lastBot.content) || ""), 500) : question;
  // الوكيل (أدوات، طلبان أو أكثر) فقط لما يحتاج أداة: اختبار، بطاقات، ورقة، خطة، أخطائي، أسئلة سابقة، قراءة صفحة.
  // سؤال الشرح العادي جواب مباشر بطلب واحد مهما كانت نتيجة البحث
  let agentOn = !deepPress && b.stream === true && mode === "ask" && !image && !follow && !pages.length && !context.trim() && (v12 ? TOOL_INTENT_V12 : TOOL_INTENT).test(question) && String(env.AGENT || "1") !== "0";
  const PLAT = v12 ? PLATFORM_RE_V12 : PLATFORM_RE;
  // «درجات Gleason» و«درجات الحروق» ليست درجات الطالب (كان الجواب «راجع صفحة درجاتي»)
  // و«vaccination schedule» ليس جدول الطالب
  const platQ = !v4 ? question : (asksLecture(question) ? question.replace(/(?<![\u0621-\u064a])(?:ال)?درجات(?![\u0621-\u064a])/g, " ") : question).replace(/\b(?:vaccin\w*|immuni[sz]ation|dos(?:e|age|ing)|deworming|treatment|feeding)\s+schedules?\b/gi, " ");
  // بيانات المنصة كاملة (الجدول، الامتحانات، التبليغات، التقدّم) لسؤال عنها فقط؛ غيرها سطر واحد لا يزاحم الشرح
  const needPlatform = mode === "ask" && (agentOn || skill === 11 || skill === 12 || skill === 16 || PLAT.test(platQ) || (follow && lastUser && PLAT.test(lastUser.content)));
  // v12: تحية أو كلام قصير بلا كلمة بحث («هلو»، «عربي»، «شكراً»): لا بحث في المحاضرات ولا نموذج إضافي يترجم الكلمات
  const smallTalk = v12 && !follow && !image && isSmallTalk(question);
  const reg = makeRegistry();
  let courses = null;
  // «الجواب من المحاضرة»: لحساب المشرف والمجرّبين أولاً. opts.srcVer للقياس «قبل وبعد»
  const src5 = deepUser && useSkills && isV14(env, user) && (opts.srcVer != null ? Number(opts.srcVer) >= 5 : sourceOn(env)) && kmode !== "medical" && !image && !follow && !smallTalk && !agentOn && !needPlatform && !pages.length && !context.trim() && !deepPress && ![4, 5, 10, 11, 12, 13, 16].includes(skill);

  // يبني الرسائل: سياق المنصة والبحث في المحاضرات يجريان معاً
  const prepare = async () => {
    if (mode === "session") {
      const of = Math.max(1, Math.min(40, Number(b.part && b.part.of) || 1)), part = Math.max(1, Math.min(of, Number(b.part && b.part.n) || 1));
      const missed = (Array.isArray(b.missed) ? b.missed : []).slice(0, 4).map((x) => clip(x, 200)).filter(Boolean);
      const src = pages.map((x) => "[ص " + x.p + "] " + x.t).join("\n");
      const sys = sessionPrompt({ explain, part, of, course, lecture, missed }) + (skills ? "\n- Begin explain with two lines: where this part sits in the lecture and why it matters." : "") + (explain === "ar" ? "\n" + glossaryBlock(src) : "");
      return { messages: [{ role: "system", content: (deepUser ? noSay(sys) : sys) + "\n\nLecture text:\n" + src }, { role: "user", content: question }], cards: [] };
    }
    if (mode === "sheet") { // ورقة مذاكرة لملف المحاضرة المختار: المصطلح، النطق، الشرح، حيلة الحفظ، الصفحة
      const src = pages.length ? pages.map((x) => "[p." + x.p + "] " + x.t).join("\n") : context;
      return { messages: [{ role: "system", content: (deepUser ? noSay(sheetPromptFor(replyLang)) : sheetPromptFor(replyLang)) + (course ? "\nالمادة: " + course : "") + (lecture ? "\nالمحاضرة: " + lecture : "") + "\n\nنص المحاضرة:\n" + src }, { role: "user", content: question }], cards: [] };
    }
    let platform = "", found = [];
    // معدلي، وآخر محاضرة نزلت، وآخر رسالة في الدردشة: من ميدكسا نفسها بصلاحيات الطالب، بلا نموذج ولا خصم من الحصة
    // للمشرف ومن في ASSISTANT_V14_USERS أولاً (مثل شرح 77)، ثم للطلاب بـ ASSISTANT_V14=1 بعد أن يجربه محمد على الموقع الحقيقي
    if (v14 && mode === "ask" && !image && String(env.ASSISTANT_PLATFORM || "1") !== "0") {
      const pa = await (async () => {
        const k = await studentKeys(env, user); await loadCustomSubjects(env);
        // «وقبلها؟»: البحث نفسه بالصفحة التالية، من meta آخر جواب في محادثة الطالب نفسه
        let prev = null;
        if (remembered && b.conversation) {
          const m = await env.DB.prepare("SELECT meta FROM ai_messages WHERE conv_id = ? AND user_id = ? AND role = 'assistant' ORDER BY id DESC LIMIT 1").bind(String(b.conversation), user.id).first().catch(() => null);
          try { const o = m && m.meta ? JSON.parse(m.meta) : null; if (o && o.pi) prev = { pi: String(o.pi), po: Number(o.po) || 0 }; } catch { /* meta تالف */ }
        }
        return platformAnswer(env, user, question, { explain, sem: semOf(k), manifest: (opts.kbDeps || defaultDeps(env)).manifest || null, quota: async () => { const q = await quotaNow(); return evalRun || q.open ? q : { ...q, used: Math.max(0, q.used - 1), remaining: Math.min(q.limit, q.remaining + 1) }; }, now, prev }); // هذا السؤال محجوز الآن ويُردّ، فلا يُحتسب
      })().catch((e) => { console.error("platform answer", String(e && e.message).slice(0, 120)); return null; });
      if (pa) return { direct: pa.text, cards: [], links: pa.links || [], priv: pa.priv, intent: pa.intent, pi: pa.pi, po: pa.po };
    }
    if (mode === "ask") {
      const k = await studentKeys(env, user);
      const sem = semOf(k);
      courses = sem && user.role !== "admin" ? courseIdsOf(sem) : null;
      // الصورة هي موضوع السؤال: لا نبحث بكلمات «اشرح هذه الصورة» فتظهر مصادر لا علاقة لها (إلا في وضع «مصادري فقط»: لا جواب بلا مصدر)
      // وضع «المعرفة الطبية»: لا بحث في المحاضرات أصلاً
      const searchIt = kmode !== "medical" && !pages.length && !context.trim() && (!image || kmode === "source") && !smallTalk;
      [platform, found] = await Promise.all([
        needPlatform ? platformContext(env, user, now, k) : "Today: " + dayKeyOf(now) + (sem ? ". The student is in semester " + sem + "." : "."),
        searchIt ? (src5 ? findSources5 : findSources)(env, searchQ, follow ? [] : history, sem, user.role === "admin").catch(() => []) : []
      ]);
    }
    // مقاطع ضعيفة الصلة بالسؤال: لا نرسلها (تزاحم الجواب ولا تفيده) ولا تظهر مصادر
    if (found.weak) found = [];
    // «مصادري فقط» بلا أي مصدر (لا ملف ولا مقاطع ولا بيانات منصة مطلوبة): لا نسأل النموذج، فلا يجيب من ذاكرته ولا يُستهلك من الحصة
    if (mode === "ask" && kmode === "source" && !smallTalk && !follow && !pages.length && !context.trim() && !found.length && !needPlatform && !agentOn)
      return { direct: explain === "ar" ? "لم أجد هذا في مصادر ميدكسا المتاحة لك (المحاضرات المرفوعة لموادك).\n\nجرّب كلمات أخرى، أو اختر المحاضرة من «اختر محاضرة»، أو غيّر الوضع إلى «المعرفة الطبية» لجواب من المعرفة العامة." : "This isn't in your available Medixa sources (the lectures uploaded for your courses).\n\nTry other words, pick the lecture with «اختر محاضرة», or switch to «المعرفة الطبية» for an answer from general medical knowledge.", cards: [] };
    const rulesLast = mode === "ask" || mode === "anatomy";
    const parts = [systemPrompt(mode, { lang: replyLang, hasPages: pages.length > 0, hasContext: !!context.trim(), hasSources: found.length > 0, agent: agentOn, rulesLast, v12, skills: useSkills, quizSkill: skills && mode === "quiz", cardSkill: skills && mode === "cards" })];
    if (mode === "ask") parts.push((needPlatform ? "Platform data (from the site's database):\n" : "") + platform);
    // «راجع» و«أين وصلت»: أخطاء الطالب نفسه المحفوظة (قراءة فقط)، حتى لا يخترع النموذج أخطاء أو أرقاماً
    if (skill === 13 || skill === 16) {
      const wrong = await listMistakes(env, user.id, { limit: 8 }).catch(() => []);
      parts.push("Student's saved mistakes (from the site, most repeated first):\n" + (wrong.length ? wrong.map((m) => "- " + clip(m.q, 200) + " | correct: " + clip(m.options[m.correct], 100) + " | missed " + m.misses + "x" + (m.why ? " | why: " + clip(m.why, 150) : "")).join("\n") : "none saved."));
    }
    if (mode === "anatomy") parts.push("البنية الظاهرة الآن في المختبر: " + (structure || "غير محددة") + (region ? "\nالمنطقة: " + region : ""));
    if (course) parts.push("Course: " + course);
    if (lecture) parts.push("Lecture: " + lecture);
    if (pages.length) parts.push("Lecture file text:\n" + pages.map((x) => "[ص " + x.p + "] " + x.t).join("\n"));
    if (stored) parts.push(STORED_NOTE + "\n" + stored);
    else if (context) parts.push("Lecture context:\n" + context);
    else if (found.length) parts.push("Lecture excerpts:\n" + formatResults(reg, found, 1100) + (found.soft ? "\n(Weak match: these excerpts may not hold the answer. Use one only if it really answers the question.)" : ""));
    if (image) parts.push(VISION_NOTE);
    if (follow) parts.push(FOLLOW_NOTE);
    // أسماء عربية معتمدة فقط للمصطلحات الظاهرة هنا، وإلا يبقى المصطلح الإنجليزي (النماذج تخترع ترجمات خاطئة)
    if (rulesLast && (explain === "ar" || replyLang !== "en")) parts.push(glossaryBlock([question, parts.slice(1).join("\n")].join("\n")));
    // النص الذي تُطابَق به الاقتباسات: صفحات الملف، وإلا مقاطع المحاضرات
    const sources = { pages: [...pages, ...around], excerpts: !pages.length && found.length ? parts.find((x) => x.startsWith("Lecture excerpts:")) || "" : "" };
    if (deepEx) {
      // تعليمات الشرح العميق تحل محل الجزء أ والوضع 1
      const system = [v4 ? deepRules4(explain) : deepRules(explain), course ? "Course: " + course : "", lecture ? "Lecture: " + lecture : "", ...contextBlocks({ around, section, pages }), kmode !== "both" ? kmodeRule(kmode, explain, { sources: true, image: false }) : ""].filter(Boolean).join("\n\n");
      let cached = null, key = null;
      if (cacheOn) { key = await cacheKey({ ver: v4 ? DEEP_V4 : null, explain, kmode, pages, around, section, course, lecture }); if (!wantsFresh(question)) cached = await readCache(env, key); }
      return { messages: [{ role: "system", content: system }, ...(cacheOn ? [] : history), { role: "user", content: question }], cards: reg.cards(), sources, cached, key };
    }
    if (useSkills) parts.push([
      languageRule(explain),
      smallTalk ? "" : partA(explain),
      smallTalk ? "" : skillBlock(skill, { course, lecture }),
      img4 ? IMAGE_V4(explain) : "",
      v14 && kmode !== "both" ? kmodeRule(kmode, explain, { sources: found.length > 0 || pages.length > 0 || !!context.trim(), image: !!image }) : "",
      v14 && skill !== 4 && !smallTalk ? REASONING_V14 : "",
      src5 ? sourceRules(explain, { has: found.length > 0, asked: asksLecture(question), shape: !skill, only: kmode === "source" }) : ""
    ].filter(Boolean).join("\n\n"));
    else if (rulesLast) parts.push(v12 ? languageRule(explain) + "\n" + FORMAT_V12 + (v14 && mode === "ask" ? "\n" + REASONING_V14 + "\n" + kmodeRule(kmode, explain, { sources: found.length > 0 || pages.length > 0 || !!context.trim(), teach, image: !!image }) + (teach ? "\n" + teachRule(explain) : "") : "") : answerRules(replyLang)); // آخر ما يقرؤه النموذج قبل السؤال
    const asked = v12 ? question + v12Tail(question, history, explain, smallTalk) : question + langTail(replyLang); // v12: ذيل الإنجليزية فقط حين لم يطلب الطالب العربية
    const userMsg = image ? { role: "user", content: [{ type: "text", text: asked }, { type: "image_url", image_url: { url: image } }] } : { role: "user", content: asked };
    const sysText = deepUser ? noSay(parts.join("\n\n")) : parts.join("\n\n");
    return { messages: [{ role: "system", content: src5 ? fixPrompt(sysText) : sysText }, ...history, userMsg], cards: reg.cards(), sources, src: src5 ? { items: found.map((x) => ({ n: reg.add(x), page: x.courseId === SITE_COURSE ? null : x.page, text: x.text })), asked: asksLecture(question), explain } : null };
  };

  // البث: الكلمات تصل للطالب فور كتابتها بدل انتظار الجواب كاملاً
  if (b.stream === true && !json_) {
    const ts = new TransformStream();
    const w = ts.writable.getWriter(), enc = new TextEncoder();
    // الطالب أوقف الجواب أو أغلق الصفحة: لا نحفظ جواباً لم يصله (الواجهة تحتفظ بما وصل ويستطيع أن يقول «كمل»)
    let gone = false;
    const send = (o) => w.write(enc.encode(sse(o))).catch(() => { gone = true; return null; });
    // نبضة كل 15 ثانية أثناء التفكير الطويل حتى لا يُقطع الاتصال ويعرف المتصفح أن الجواب ما زال قادماً
    const beat = setInterval(() => { w.write(enc.encode(": ping\n\n")).catch(() => null); }, 15000);
    const run = (async () => {
      try {
        const prep = await prepare(), { messages } = prep;
        if (reg.size) send({ sources: reg.cards() });
        let r = null;
        if (prep.direct) { if (prep.links && prep.links.length) send({ sources: prep.links }); send({ d: prep.direct }); r = { text: prep.direct, via: prep.intent ? "medixa" : "none", model: null, direct: true, priv: !!prep.priv, links: prep.links, pi: prep.pi || null, po: prep.po || 0 }; }
        if (!r && agentOn) {
          try { r = await runAgent({ env, messages, kmode, fetchImpl, emit: send, courses, reg, englishTerms, runChain, systemPrompt, sheetPrompt: deepUser ? noSay(sheetPromptFor(replyLang)) : sheetPromptFor(replyLang), lang: replyLang, parseItems, aiText, extraParams, providerChain, providerFetch, aiRun, deadline: Date.now() + (Number(env.AGENT_DEADLINE_MS) || 45000), userId: user.id }); }
          catch (e) { console.error("agent fallback", String(e && e.message).slice(0, 120)); }
        }
        let deepInfo = null, dr0 = null;
        if (!r && prep.cached) { send({ d: prep.cached }); r = { text: prep.cached, via: "cache", model: null, direct: true }; }
        if (!r && deepPress) {
          send({ deep: "thinking" });
          const dr = await runDeep({ env, messages, fetchImpl, streamChain, ...(deepUser ? { maxOut: 6000, judgeExtra: JUDGE_NUMBERS } : {}) }); dr0 = dr;
          await env.DB.prepare("INSERT INTO ai_usage (day, provider, model, requests, errors, ms_total, tokens_in, tokens_out, neurons) VALUES (?,?,?,1,0,?,0,0,0) ON CONFLICT(day, provider, model) DO UPDATE SET requests = requests + 1, ms_total = ms_total + excluded.ms_total").bind(dayUTC(now), "deep", "press", dr.ms).run().catch(() => null);
          deepInfo = { agree: dr.agree, of: dr.of, mcq: dr.mcq, joined: dr.joined, models: dr.models.map((m) => ({ id: m.id, ok: m.ok, letter: m.letter })) };
          // نموذج واحد فقط أجاب: الجواب ليس أعمق من السؤال العادي، فلا يُحسب إلا سؤالاً واحداً
          if (dr.of < 2 && units > 1 && !evalRun) await env.DB.prepare("UPDATE ai_quota SET used = MAX(0, used - ?) WHERE user_id=? AND day_key=?").bind(units - 1, user.id, day).run().catch(() => null);
          r = { text: dr.answer, via: "deep", model: "deep:" + dr.models.filter((m) => m.ok).map((m) => m.id).join("+") };
          send({ d: r.text });
        }
        const checker = useSkills && !smallTalk && prep.sources && (prep.sources.pages.length || prep.sources.excerpts) ? makeQuoteChecker({ ...prep.sources, explain, strict: skill === 1 }) : null;
        const out = (d) => { const x = checker ? checker.push(d) : d; if (x) send({ d: x }); };
        if (!r) {
          r = await streamChain(deepEx ? (v4 ? gemmaNext(deepEnv4(env)) : deepEnv(env)) : src5 ? gemmaNext(env) : teach ? { ...env, AI_EFFORT: "medium" } : env, messages, maxOut, fetchImpl, out, () => { if (checker) checker.reset(); send({ reset: 1 }); }, { vision: !!image, v12, fast: smallTalk, v14, caps: !!mine });
          if (checker) { const rest = checker.flush(); if (rest) send({ d: rest }); r.text = checker.text(r.text); }
          // مراجعة ثانية: الأسطر العامة وحدها تُكتب من جديد بآلية محددة. تعثّرت؟ يبقى الجواب الأول
          if (deepEx && v4 && explain === "ar" && r.text && !r.cut) {
            const weak = weakLines(r.text).slice(0, 12);
            if (weak.length) {
              const f = await streamChain(deepEnv4(env), [{ role: "system", content: "أنت أستاذ طب دقيق." }, { role: "user", content: refinePrompt(weak, { pages, course, lecture }) }], 3000, fetchImpl, () => {}, () => {}, { v12, v14, caps: !!mine }).catch(() => null);
              const fixed = f && f.text ? applyRefine(r.text, weak, f.text) : { text: r.text, changed: 0 };
              r.refined = { weak: weak.length, changed: fixed.changed };
              if (fixed.changed) r.text = fixed.text;
            }
            const last = finish4(r.text);
            if ((r.refined && r.refined.changed) || last !== r.text) { r.text = last; send({ reset: 1 }); send({ d: r.text }); }
          }
        } else if (checker && !r.direct && r.text) { const fixed = checker.text(r.text); if (fixed !== r.text) { r.text = fixed; send({ reset: 1 }); send({ d: fixed }); } }
        // حارس الأرقام: جواب عن صفحات ملف فيه رقم ليس فيها يُعلَّم سطره
        if (deepUser && mode === "ask" && pages.length && !r.direct && r.text) {
          const marked = (v4 ? flagNumbers4 : flagNumbers)(r.text, [question, ...pages.map((x) => x.t), ...((prep.sources && prep.sources.pages) || []).map((x) => x.t)].join("\n"), explain);
          if (marked !== r.text) { r.text = marked; send({ reset: 1 }); send({ d: marked }); }
        }
        // كل صفحة واقتباس في الجواب من مقطع حقيقي، وإلا يُحذف
        if (prep.src && !r.direct && r.text) { const t = finishSource(r.text, prep.src); if (t !== r.text) { r.text = t; send({ reset: 1 }); send({ d: t }); } }
        // بلا مصادر أيضاً: «(م0، ص 0)» يخترعه النموذج أحياناً، فيظهر شارة صفحة وهمية
        if (reg.size || /م\s?\d/.test(r.text || "")) {
          const chk = checkCitations(r.text, reg.size);
          if (chk.changed) { r.text = chk.text; send({ reset: 1 }); send({ d: chk.text }); }
          if (reg.size) send({ sources: reg.cards().filter((c) => chk.cited.has(c.n)) }); // تبقى فقط المصادر التي ذكرها الجواب فعلاً
        }
        if (mode === "ask" && !r.direct && r.text && String(env.ASSISTANT_TIDY || "1") !== "0") {
          const tidy = tidyAnswer(r.text, { question, mcq: isMcqQ(question) && skill !== 4, noSources: !reg.size && !pages.length && !context.trim(), smallTalk });
          if (tidy !== String(r.text).trim()) { r.text = tidy; send({ reset: 1 }); send({ d: tidy }); }
        }
        if (prep.key && !r.direct && !r.cut && r.text) await writeCache(env, prep.key, r.text);
        let conversation = null, msg = null;
        if (mode === "ask" && !evalRun && !gone) {
          const isNew = !remembered;
          const id = isNew ? (crypto.randomUUID ? crypto.randomUUID() : String(now) + "-" + Math.random().toString(36).slice(2, 10)) : b.conversation;
          const cards = reg.size ? reg.cards() : [], chk = cards.length ? checkCitations(r.text, cards.length) : null;
          const keep = chk ? cards.filter((c) => chk.cited.has(c.n)) : [];
          conversation = await saveTurn(env, user, id, isNew, question + (image ? " [صورة]" : ""), r.text, { ...(keep.length ? { sources: keep } : r.links && r.links.length ? { sources: r.links } : {}), ...(r.priv ? { priv: 1 } : {}), ...(r.pi ? { pi: r.pi, po: r.po || 0 } : {}), via: r.via || null, model: r.model || null, lang: replyLang, ...(teach ? { teach: 1 } : {}), ...(skill ? { skill } : {}), ...(deepInfo ? { deep: { agree: deepInfo.agree, of: deepInfo.of, ...(dr0 && dr0.models.some((m) => m.why) ? { why: dr0.models.filter((m) => m.why).map((m) => m.id + ": " + m.why) } : {}) } } : {}), ...(v14 ? { kmode } : {}), ...(v12 ? { v: 12 } : {}), ...(r.refined ? { refined: r.refined } : {}), ...(r.fails && r.fails.length ? { fails: r.fails.slice(0, 4) } : {}), ...(r.attempts ? { attempts: r.attempts.slice(0, 6).map((a) => ({ p: a.provider, m: a.model, s: a.status, h: a.head, f: a.first, ms: a.ms, w: a.why ? String(a.why).slice(0, 200) : undefined, sv: a.served })) } : {}) }, now, replaceLast).catch(() => null);
          if (conversation) {
            const row = await env.DB.prepare("SELECT id FROM ai_messages WHERE conv_id = ? AND user_id = ? AND role = 'assistant' ORDER BY id DESC LIMIT 1").bind(conversation, user.id).first().catch(() => null);
            msg = row ? row.id : null;
          }
        }
        if (r.direct) await refund().catch(() => null); // جواب «غير موجود في المصادر» لا يُحسب من حصة الطالب
        send({ done: 1, via: r.via, ...(r.priv ? { priv: 1 } : {}), ...(deepInfo ? { deep: deepInfo } : {}), ...(v14 ? { kmode } : {}), steps: r.steps || 0, conversation, msg, cut: r.cut ? 1 : undefined, ...(evalRun ? { model: r.model || null, fails: r.fails || [], attempts: r.attempts || null, refined: r.refined || null } : {}), quota: await quotaNow() });
      } catch (e) {
        console.error("assistant", String(e && e.message).slice(0, 200));
        if (evalRun && e && e.attempts) send({ attempts: e.attempts });
        await refund().catch(() => null);
        const gone = (v14 || !!mine) && quotaGone(e && e.attempts);
        send({ error: gone ? "ai_quota" : "ai_failed", message: gone ? "انتهت الحصة المجانية للمساعد لهذا اليوم، ويعود حين تتجدد بعد ساعات. الموقع والمحاضرات والملفات تعمل كالعادة." : "تعذّر الحصول على جواب الآن. حاول بعد قليل.", quota: await quotaNow().catch(() => null) });
      } finally { clearInterval(beat); await w.close().catch(() => null); }
    })();
    if (opts.waitUntil) opts.waitUntil(run);
    return new Response(ts.readable, { status: 200, headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
  }

  try {
    const { messages, cards, direct, links, priv, intent, sources, src } = await prepare();
    if (direct) { await refund(); return json({ ok: true, mode, answer: direct, sources: links || [], via: intent ? "medixa" : "none", ...(priv ? { priv: 1 } : {}), ...(v14 ? { kmode } : {}), quota: await quotaNow() }); }
    // الجلسة تمر بحدود المزوّدين اليومية وعدّ الاستهلاك (metered) مثل السؤال العادي، فلا تتجاوز الحصة المجانية
    const r = image ? await streamChain(env, messages, maxOut, fetchImpl, () => {}, () => {}, { vision: true })
      : mode === "session" ? await streamChain(env, messages, 3000, fetchImpl, () => {}, () => {}, { v12: true, v14: true })
      : await runChain(env, messages, json_ || mode === "sheet" ? 3000 : maxOut, fetchImpl);
    const quota = await quotaNow();
    if (mode === "session") {
      const ss = parseSession(r.text);
      if (!ss.explain || !ss.items.length) throw new Error("bad_json");
      if (explain === "ar") ss.explain = fixArabic(ss.explain, pages.map((x) => x.t).join("\n"));
      return json({ ok: true, mode, title: ss.title, explain: ss.explain, items: ss.items, via: r.via, quota });
    }
    if (json_) {
      const items = parseItems(r.text, mode);
      if (!items.length) throw new Error("bad_json");
      return json({ ok: true, mode, items, via: r.via, quota });
    }
    if (src && r.text) r.text = finishSource(r.text, src);
    const chk = cards.length || /م\s?\d/.test(r.text || "") ? checkCitations(r.text, cards.length) : null;
    const cited = chk ? chk.text : r.text;
    const answer0 = useSkills && sources && (sources.pages.length || sources.excerpts) ? makeQuoteChecker({ ...sources, explain, strict: skill === 1 }).text(cited) : cited;
    const answer = mode === "ask" && String(env.ASSISTANT_TIDY || "1") !== "0" ? tidyAnswer(answer0, { question, mcq: isMcqQ(question) && skill !== 4, noSources: !cards.length && !pages.length && !context.trim(), smallTalk: smallTalkQ(question) }) : answer0;
    return json({ ok: true, mode, answer, sources: chk && chk.cited.size ? cards.filter((c) => chk.cited.has(c.n)) : cards, via: r.via, quota });
  } catch (e) {
    console.error("assistant", String(e && e.message).slice(0, 200));
    await refund();
    if (mode === "session" && quotaGone(e && e.attempts)) return fail("ai_quota", 429, "انتهت الحصة المجانية للمساعد لهذا اليوم، ويعود حين تتجدد بعد ساعات.");
    return fail("ai_failed", 502, "تعذّر الحصول على جواب الآن. حاول بعد قليل.");
  }
}

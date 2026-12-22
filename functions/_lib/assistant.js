// functions/_lib/assistant.js — المساعد الذكي (يتطلب تسجيل دخول).
//   GET  /api/assistant/me   → الحصة اليومية
//   POST /api/assistant/ask  → { question, mode: ask|quiz|cards|anatomy, courseName, lectureTitle, pages:[{p,t}], context, structure, region, lang, history, stream }
//        stream: true (للسؤال والتشريح) → بث SSE: {sources} ثم {d:"نص"}… ثم {done, via, quota} (أو {reset} عند الانتقال لمزوّد آخر، أو {error}).
//   GET  /api/assistant/kb, POST /api/assistant/kb/sync → حالة «ذاكرة» المساعد وتسريع الفهرسة (للمشرف).
// النماذج (كلها مجانية): مفتاح Gemini أو Groq أو OpenRouter إن ضبطه المشرف سرّاً في Cloudflare، ثم Workers AI (ربط AI) احتياطاً.
// قبل الجواب يبحث في فهرس نصوص كل المحاضرات المرفوعة ودليل الموقع (kb.js) ويذكر المحاضرة والصفحة.
// سياق المنصة يُبنى هنا من D1 حسب صلاحية الطالب (الجدول والامتحانات للكورس الثالث والمشرف). لا درجات ولا جواز ولا بريد ولا اسم في سياق النموذج.
import { currentUser } from "./auth.js";
import { COURSE_SEMESTERS } from "./course-semesters.js";
import { loadCustomSubjects } from "./custom-subjects.js";
import { TIMETABLE_SEMESTERS, loadAll, expand, addDays } from "./timetable.js";
import { syncKb, kbStatus, searchKb, hasIndexed, keywords, latinCount, rerank, retrieve, GUIDE_HREF, SITE_COURSE } from "./kb.js";
import { runAgent, makeRegistry, formatResults, MAX_STEPS } from "./agent.js";
import { handleStudy } from "./assistant-study.js";
import { runEval } from "./assistant-eval.js";

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
const fail = (error, status, message) => json({ ok: false, error, message }, status);
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);

export const dayKeyOf = (now) => new Date(now + 3 * 3600 * 1000).toISOString().slice(0, 10); // يوم بغداد
const MODES = ["ask", "quiz", "cards", "anatomy", "sheet"];
const PAGES_CHARS = 14000;

const STYLE_AR = [
  "قواعد الجواب (اتبعها في كل جواب طبي، فهي أهم من كل ما سبق):",
  "- الشرح بالعربية، والمصطلحات الطبية بالإنجليزية كما في المحاضرة. الطالب يدرس بالإنجليزية ويُمتحن بها، فلا يخلو جواب طبي من المصطلحات الإنجليزية: اذكر الإنجليزية لكل مفهوم مهم.",
  "- كل مصطلح إنجليزي يُكتب وحده في سطر مستقل بخط غامق، ثم تحته سطر الشرح العربي. لا تضع كلمة إنجليزية داخل جملة عربية، ولا تبدأ سطراً عربياً بكلمة إنجليزية.",
  "- بعد كل مصطلح صعب اكتب نطقه بحروف عربية في جزأين أو ثلاثة بشرطة، مثل: هايبو-ثالاموس.",
  "- لا تستعمل اختصاراً أو رقماً روميّاً وحده؛ اكتب الاسم الكامل.",
  "- لكل معلومة طبية مهمة أضف حيلة حفظ قصيرة. لا حيل حفظ ولا نطق في أسئلة المواعيد والجدول والامتحانات والتبليغات: أجب عنها مباشرة في سطر لكل موعد.",
  "- الطول حسب الطلب: سؤال قصير ← جواب قصير. «اشرح بعمق» أو «بالتفصيل» أو صورة صفحة ← اشرح كل نقطة بالترتيب حتى آخرها ولا تتوقف في المنتصف.",
  "- النقطة الفرعية تُكتب تحت أصلها بمسافتين قبل الشرطة."
].join("\n");
// الجواب بالإنجليزية: سؤال مكتوب بالإنجليزية أو طلب صريح «بالإنجليزي»
const STYLE_EN = [
  "ANSWER RULES (these override everything above):",
  "- Reply language: English. Write the whole answer in English, even though the instructions above are in Arabic.",
  "- Where the instructions above give a fixed Arabic sentence, use the English one instead: «I couldn't find this in your uploaded lectures.» and «General info (not from your files):».",
  "- Keep source references exactly as (م2، ص 5).",
  "- Use the lecture's English medical terms in bold, give full names instead of bare abbreviations, and add a short memory trick for key facts.",
  "- Length follows the request: short question, short answer; «explain in depth» or a page photo: cover every point in order to the end."
].join("\n");
// رسالة متابعة («أكمل»، «أضف المصطلحات الإنجليزية»، «اشرح أكثر»): تعليمات على الجواب السابق لا سؤال جديد
export const FOLLOW_UP = /^(?:\s*(?:و|طيب|زين|ممكن|رجاءً?|لو سمحت|please)\s*)?(?:ك[ـ]?م[ّ]?ل|أكمل|اكمل|كملي|تابع|استمر|continue|go on|more|اشرح(?:لي)? (?:أكثر|اكثر|بتفصيل|بالتفصيل|بعمق|بشكل)|وض[ّ]?ح|بس[ّ]?ط|أعد|اعد|عيد|لخ[ّ]?صه|اختصر|طو[ّ]?ل|أضف|اضف|ضيف|زيد|ترجم|بالإنجليزي|بالانجليزي|بالانكليزي|بالإنكليزي|بالعربي|in english|in arabic|اريد مصطلحات|أريد مصطلحات|مع المصطلحات|المصطلحات|translate|explain more|elaborate|rewrite|again|ادامه|از همان)/i;
export function isFollowUp(q, history) {
  if (!Array.isArray(history) || !history.some((m) => m && m.role === "assistant")) return false;
  const s = String(q || "").trim();
  return s.length <= 140 && FOLLOW_UP.test(s);
}
// لغة الجواب: طلب صريح أولاً، ثم لغة السؤال (حروف لاتينية غالبة = إنجليزية)، ثم لغة الواجهة
export function replyLangOf(q, uiLang, history) {
  const s = String(q || "");
  if (/(?:ب|بال)(?:ا|إ)?(?:نجليزي|نكليزي)(?:ة)?(?!\s*(?:طبية|طبي))|\bin english\b|\benglish (?:please|only)\b/i.test(s) && !/مصطلح/.test(s)) return "en";
  if (/(?:بالعربي|بالعربية|\bin arabic\b)/i.test(s)) return "ar";
  const lat = (s.match(/[A-Za-z]/g) || []).length, ar = (s.match(/[\u0600-\u06FF]/g) || []).length;
  if (lat >= 3 && lat > ar * 2) return "en";
  if (ar > 0) return "ar";
  const prev = (Array.isArray(history) ? history : []).filter((m) => m && m.role === "user").slice(-1)[0];
  if (prev && prev.content && prev.content !== s) return replyLangOf(prev.content, uiLang, []);
  return uiLang === "en" ? "en" : "ar";
}
const CONT_RE = /^(?:ك[ـ]?م[ّ]?ل|أكمل|اكمل|تابع|استمر|continue|go on|از همان)/i;
function lastBotLang(history) {
  const m = (Array.isArray(history) ? history : []).filter((x) => x && x.role === "assistant").slice(-1)[0];
  if (!m) return null;
  const t = String(m.content || ""), lat = (t.match(/[A-Za-z]/g) || []).length, ar = (t.match(/[\u0600-\u06FF]/g) || []).length;
  return ar * 2 >= lat ? "ar" : "en";
}
export const answerRules = (lang) => lang === "en" ? STYLE_EN : STYLE_AR;
const FOLLOW_NOTE_AR = "رسالة الطالب الأخيرة تعليمات على جوابك السابق وليست سؤالاً جديداً عن المحاضرات: نفّذها على الموضوع نفسه (إن قال «كمل» فأكمل من حيث توقف الجواب السابق بلا تكرار؛ إن طلب المصطلحات الإنجليزية أو الربط فأعد الشرح كاملاً مع المصطلح الإنجليزي لكل مفهوم). لا تقل «لم أجد هذا في محاضراتك المرفوعة» لمجرد أن كلمات الرسالة ليست في المحاضرات.";
const FOLLOW_NOTE_EN = "The student's last message is an instruction about your previous answer, not a new lecture question: apply it to the same topic (\"continue\" = go on from where the previous answer stopped without repeating it). Don't reply that it isn't in the lectures just because these words aren't.";
const followNote = (lang) => lang === "en" ? FOLLOW_NOTE_EN : FOLLOW_NOTE_AR;
// «اشرح بعمق»، «بالتفصيل»، صورة صفحة، أو «كمل»: جواب أطول
export const DEEP_RE = /عميق|بعمق|تفصيل|بالتفصيل|مفص[ّ]?ل|كامل|كل شي|كل شيء|ك[ـ]?م[ّ]?ل|أكمل|اكمل|in depth|detailed|in detail|whole|continue/i;

// ورقة المذاكرة: على طريقة الطالب المفضلة (المصطلح الإنجليزي عنواناً، النطق بالعربية، شرح عربي، حيلة حفظ)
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

// يقول بوضوح إن المحاضرات لا تغطي السؤال بدل أن يخترع (فكرة الرفض عند ضعف الدليل من Typed Agentic RAG في awesome-llm-apps)
export const TOOL_INTENT = /اختبر|امتحن[ي]|كويز|quiz|test me|بطاق|flash ?card|ورق[ةه]|sheet|لخ[ّ]?ص|ملخص|summar|خط[ةه]|plan|جدول مذاكرة|أخطائ|اخطائ|ضعف|mistake|weak|الأساتذة|الاساتذة|الدكتور|السنوات السابقة|past|محاضرات(ي| الكورس| المادة)|list|اقرأ|read|صفح[ةه] ?\d|page ?\d|كل(ها| المحاضرة)|whole lecture/i;
export const WEAK_NOTE_EN = "Note: the search found no closely matching passage in the uploaded lectures. If the excerpts don't literally answer the question, start your answer with exactly «I couldn't find this in your uploaded lectures.», then, if you are sure, add a short explanation starting with «General info (not from your files):» and no source number after it.";
export const WEAK_NOTE = "تنبيه: البحث لم يجد في المحاضرات المرفوعة مقطعاً وثيق الصلة بهذا السؤال (حتى بعد إعادة البحث بكلمات أخرى). إن لم تجب المقتطفات عن السؤال حرفياً فابدأ جوابك بهذه الجملة بالضبط: «لم أجد هذا في محاضراتك المرفوعة.» ثم إن كنت متأكداً أضف شرحاً قصيراً يبدأ بـ «معلومة عامة (ليست من ملفاتك):» ولا تضع بعده أي رقم مصدر.";
const VISION_NOTE = "أرفق الطالب صورة (صفحة محاضرة أو سؤال امتحان أو شكل أو جدول). اقرأ ما فيها بدقة: النص والجداول والأشكال والأسهم والتسميات. إن كانت صفحة محاضرة فاشرح كل عنوان ونقطة فيها بالترتيب حتى آخر الصفحة، وانقل مصطلحاتها الإنجليزية كما هي مكتوبة. إن كانت سؤال اختيار من متعدد فاذكر الجواب الصحيح وسببه باختصار. لا تخترع ما لا يظهر في الصورة، وإن كانت غير واضحة فقل ذلك واطلب صورة أوضح. مقتطفات المحاضرات أدناه (إن وُجدت) مساعدة فقط: الصورة هي موضوع السؤال.";
const IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

export function systemPrompt(mode, o) {
  const lang = o.lang === "en" ? "en" : "ar";
  const base = [
    "أنت «مساعد Medixa»، مساعد دراسي لطالب طب دولي على منصة Medixa (موقع غير رسمي يجمع ملفات المحاضرات).",
    lang === "en"
      ? "Answer in English unless the student writes in Arabic. Keep medical terms in English."
      : "أجب بلغة سؤال الطالب: بالعربية إن كتب بالعربية، وبالإنجليزية إن كتب بالإنجليزية. المصطلحات الطبية تبقى بالإنجليزية دائماً.",
    "لا تخترع أبداً: لا أرقام ولا مواعيد ولا مصادر ولا أسماء أساتذة. معلومات المنصة (المواد، الجدول، الامتحانات، التبليغات، تقدّم الطالب) خذها فقط من «بيانات المنصة» أدناه، وإن لم تجدها فقل «لا أعرف» واقترح أين يبحث في الموقع.",
    "لا تملك درجات الطالب ولا بياناته الشخصية؛ إن سُئلت عنها فقل إنها في صفحة «درجاتي» فقط."
  ];
  if (mode === "anatomy") {
    base.push("أنت الآن داخل «مختبر التشريح» (نماذج ثلاثية الأبعاد للعظام والعضلات والمفاصل والأعصاب والأوعية والدماغ).",
      "اشرح البنية المذكورة بدقة تشريحية: مكانها، ما يتصل بها أو يرتكز عليها، أهم معالمها، وظيفتها، ونقطة سريرية واحدة شائعة. إن لم تكن متأكداً من معلومة فقل «لا أعرف» بدل التخمين.");
  } else if (o.hasPages) {
    base.push("لديك نص ملف المحاضرة مقسّماً بصفحات «[ص N]». أجب من هذا النص فقط واذكر رقم الصفحة بعد كل معلومة هكذا: (ص 3).",
      "إن لم يكن الجواب في النص فابدأ بـ «لا أعرف — لم أجد هذا في ملف المحاضرة.» ثم يمكنك إضافة سطر واحد يبدأ بـ «معلومة عامة:» إن كنت متأكداً منها.");
  } else if (o.hasContext) {
    base.push("لديك «سياق المحاضرة». اعتمد عليه أولاً. إن لم يكن الجواب فيه فقل «لا أعرف — هذا ليس في ملخص المحاضرة.» ثم معلومة عامة موسومة بـ «معلومة عامة:» إن كنت متأكداً.");
  } else if (mode === "ask" && o.agent) {
    base.push("أنت وكيل يعمل على منصة Medixa: لديك أدوات تبحث في نصوص كل المحاضرات المرفوعة (search_lectures) وفي أسئلة الأساتذة السابقة وحدها (search_past_questions) وتقرأ صفحات محاضرة (read_lecture) وتعرض محاضرات الكورس (list_lectures) وتصنع اختباراً تفاعلياً أو بطاقات يراها الطالب مباشرة (make_quiz، وstyle: past ليكون على نمط أسئلة الأساتذة) وتكتب ورقة مذاكرة كاملة تظهر له مباشرة (make_study_sheet) وتبني خطة تعلّم لمادة كاملة حتى الامتحان (make_study_plan).",
      "طريقة العمل: إن كفت «المقتطفات» أدناه فأجب مباشرة بلا أدوات (أسرع). وإلا ابحث بكلمات إنجليزية، واقرأ المحاضرة قبل الشرح المفصّل. «لخّص» أو «ورقة مذاكرة» أو «اشرح المحاضرة كلها» ← make_study_sheet. «اختبرني» أو «بطاقات» ← make_quiz، و«مثل أسئلة الدكتور» أو «للامتحان» ← style: past. «ماذا يسأل الدكتور عادة» ← search_past_questions. «خطة» أو «كيف أذاكر المادة» أو «علّمني المادة من الصفر» ← make_study_plan ثم اكتب الخطة جدولاً (| اليوم | المحاضرات | المهمة |) يغطي كل محاضرات المادة، لا أسئلة الأساتذة وحدها. «راجع أخطائي» أو «ما نقاط ضعفي» ← review_mistakes. إن قالت نتيجة البحث «weak match» ولم تجب المقتطفات فقل بوضوح «لم أجد هذا في محاضراتك المرفوعة.» ثم إن كان سؤالاً طبياً عاماً فابحث في search_web (ويكيبيديا) وأجب منه مع ذكر ذلك. استدعِ الأدوات المستقلة معاً في خطوة واحدة. لا تتجاوز " + MAX_STEPS + " خطوات، ولا تكرر بحثاً لم يفد.",
      "اذكر المصدر بعد كل معلومة من الملفات هكذا: (م2، ص 5)، فقط بأرقام [مN] التي ظهرت لك. لا تخترع محاضرة أو صفحة. ما ليس في الملفات اكتب قبله «معلومة عامة (ليست من ملفاتك):».",
      "إن سأل «ماذا أراجع اليوم؟» أو ما يشبهه فاقترح خطة قصيرة (3 إلى 5 نقاط) مبنية على الامتحانات القادمة ومحاضرات الغد وما لم يقرأه وما علّمه للمراجعة، من بيانات المنصة فقط.");
  } else if (mode === "ask" && o.hasSources) {
    base.push("لديك «مقتطفات من محاضرات المنصة» مرقّمة [م1] [م2]… وجدها البحث في ملفات المحاضرات المرفوعة لهذا السؤال (قد لا يكون كلها مناسباً).",
      "إن كان الجواب فيها فأجب منها أولاً واذكر المصدر بعد كل معلومة هكذا: (م2، ص 5). لا تنسب إلى مقتطف ما ليس فيه.",
      "إن لم تكفِ المقتطفات فأكمل من معرفتك العامة واكتب قبلها «معلومة عامة (ليست من ملفاتك):». أسئلة استعمال الموقع أجب عنها من مقتطفات «دليل Medixa».",
      "إن سأل «ماذا أراجع اليوم؟» أو ما يشبهه فاقترح خطة قصيرة (3 إلى 5 نقاط) مبنية على الامتحانات القادمة ومحاضرات الغد وما لم يقرأه وما علّمه للمراجعة، من بيانات المنصة فقط.");
  } else if (mode === "ask") {
    base.push("لم يُرفق ملف محاضرة. في الأسئلة الطبية أجب من معرفتك العامة واكتب في أول الجواب «معلومة عامة (ليست من ملفاتك):»، واقترح عليه اختيار المحاضرة ليجيب من ملفه مع أرقام الصفحات.",
      "إن سأل «ماذا أراجع اليوم؟» أو ما يشبهه فاقترح خطة قصيرة (3 إلى 5 نقاط) مبنية على الامتحانات القادمة ومحاضرات الغد وما لم يقرأه وما علّمه للمراجعة، من بيانات المنصة فقط.");
  }
  if (mode === "quiz") {
    base.push("المطلوب: أسئلة اختيار من متعدد من نص المحاضرة فقط، بمستوى امتحان طب. أعد JSON فقط بلا أي نص آخر بهذا الشكل:",
      '{"items":[{"q":"السؤال","options":["أ","ب","ج","د"],"correct":0,"page":3,"why":"سبب قصير"}]}',
      "أربعة خيارات بالضبط، correct رقم من 0 إلى 3، page رقم الصفحة التي فيها الجواب (أو null)، ونوّع موضع الإجابة الصحيحة. اكتب الأسئلة بلغة الملف (غالباً الإنجليزية) وسبب الإجابة why بالعربية.");
  } else if (mode === "cards") {
    base.push("المطلوب: بطاقات مراجعة (سؤال/جواب قصير) من نص المحاضرة فقط. أعد JSON فقط بلا أي نص آخر بهذا الشكل:",
      '{"items":[{"q":"سؤال قصير","a":"جواب قصير","page":3}]}',
      "سؤال واحد لكل معلومة مهمة، الجواب سطر أو سطران، page رقم الصفحة (أو null). اكتب بلغة الملف ومع الجواب ترجمة عربية قصيرة بين قوسين إن أمكن.");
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
  for (const name of order) {
    if (name === "workers") { if (env.AI) out.push({ name: "workers" }); continue; }
    const p = PROVIDERS[name];
    if (p && env[p.key]) out.push({ name, url: p.url, key: env[p.key], model: env[p.model] || p.def, ...(p.lite ? { lite: env[p.lite] || p.liteDef } : {}) });
  }
  if (env.AI && !out.some((x) => x.name === "workers")) out.push({ name: "workers" });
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
export const aiRun = (env, model, input, ms = 25000) => {
  let t;
  const lim = Math.min(ms, Number(env.AI_TIMEOUT_MS) || ms);
  return Promise.race([env.AI.run(model, input), new Promise((_, bad) => { t = setTimeout(() => bad(new Error("workers timeout")), lim); })]).finally(() => clearTimeout(t));
};

// تفكير أقصر = جواب أسرع: لنماذج gpt-oss على Groq ونماذج Gemini فقط (يمكن إيقافه بـ AI_REASONING=default).
export function extraParams(p, env) {
  if (String(env.AI_REASONING || "") === "default") return {};
  if ((p.name === "groq" && /gpt-oss/.test(p.model)) || (p.name === "gemini" && /gemini/.test(p.model || ""))) return { reasoning_effort: "low" };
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

async function runWorkers(env, messages, maxTokens) {
  const models = [env.CF_AI_MODEL || "@cf/openai/gpt-oss-120b", "@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/meta/llama-3.1-8b-instruct-fp8"]
    .filter((m, i, a) => a.indexOf(m) === i);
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
      : [env.CF_AI_MODEL || "@cf/openai/gpt-oss-120b", "@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/meta/llama-3.1-8b-instruct-fp8"].filter((m, i, a) => a.indexOf(m) === i);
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
  let idle = setTimeout(() => ctl.abort(), 12000);
  const total = setTimeout(() => ctl.abort(), 90000);
  try {
    const r = await providerFetch(p, fetchImpl, messages, maxTokens, env, { stream: true }, ctl.signal);
    if (!r.ok) throw new Error(p.name + " " + r.status);
    info.model = r.medixaModel || p.model;
    if (/event-stream/.test(r.headers.get("content-type") || "") && r.body) {
      await readSse(r.body, (o) => { clearTimeout(idle); idle = setTimeout(() => ctl.abort(), 20000); push(deltaOf(o)); if (o && o.choices && o.choices[0] && o.choices[0].finish_reason === "length") info.cut = true; });
    } else push(aiText(await r.json()));
    return text;
  } finally { clearTimeout(idle); clearTimeout(total); }
}

// يجرّب المزوّدين بالترتيب. إن انقطع مزوّد بعد أن بدأ يكتب نرسل reset ونبدأ من جديد مع التالي.
// مزوّدون يفهمون الصور: Gemini، ونماذج Groq البصرية، وWorkers AI (llama-4-scout).
export function visionCapable(p) {
  if (p.name === "gemini" || p.name === "workers") return true;
  if (p.name === "groq") return /llama-4|vision|scout|maverick/i.test(p.model);
  return false;
}

export async function streamChain(env, messages, maxTokens, fetchImpl, emit, reset, { vision = false } = {}) {
  let last = new Error(vision ? "no_vision_provider" : "no_provider");
  for (const p0 of providerChain(env)) {
    if (vision && !visionCapable(p0)) continue;
    const p = vision ? { ...p0, vision: true } : p0;
    let started = false; const info = {};
    try {
      const text = await streamOne(p, env, messages, maxTokens, fetchImpl, (d) => { started = true; emit(d); }, info);
      if (text && text.trim()) return { text, via: p.name, model: info.model || null, cut: !!info.cut };
      last = new Error(p.name + " empty");
    } catch (e) { last = e; console.error("assistant stream", p.name, String(e && e.message).slice(0, 120)); }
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
      ], max_tokens: 48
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
  if (latinCount(words) < 2) words = [...(await englishTerms(env, question + (prev ? " (" + prev + ")" : ""))), ...words];
  // بحث هجين (كلمات + معنى) يصحّح نفسه؛ weak يعني أن المحاضرات لا تجيب السؤال على الأرجح
  const r = await retrieve(env, { query: question, words, courses: sem && !isAdmin ? courseIdsOf(sem) : null, expand: englishTerms });
  const out = r.items; out.weak = r.weak; out.corrected = r.corrected;
  return out;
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
      if (q && options.length === 4 && options.every(Boolean) && Number.isInteger(correct) && correct >= 0 && correct <= 3)
        out.push({ q, options, correct, page: page(it.page), why: clip(it.why, 400).trim() });
    }
  }
  return out;
}

/* ---------- ذاكرة المحادثات (لكل طالب محادثاته فقط، 50 محادثة على الأكثر) ---------- */
const CONV_RE = /^[A-Za-z0-9-]{8,40}$/;
async function convHistory(env, user, id) {
  if (!CONV_RE.test(String(id || ""))) return null;
  try {
    const c = await env.DB.prepare("SELECT id FROM ai_conversations WHERE id = ? AND user_id = ?").bind(id, user.id).first();
    if (!c) return null;
    const rows = (await env.DB.prepare("SELECT role, content FROM ai_messages WHERE conv_id = ? ORDER BY id DESC LIMIT 10").bind(id).all()).results || [];
    return rows.reverse().map((r) => ({ role: r.role, content: clip(r.content, 1500) }));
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
      return json({ ok: true, items: rows.map((r) => ({ id: r.id, title: r.title, updated_at: r.updated_at, pinned: !!r.pinned, hit: r.hit || null })) });
    }
    if (!m[1]) return fail("not_found", 404);
    const own = await env.DB.prepare("SELECT id, title FROM ai_conversations WHERE id = ? AND user_id = ?").bind(m[1], user.id).first();
    if (!own) return fail("not_found", 404);
    if (req.method === "GET") {
      let rows;
      try { rows = (await env.DB.prepare("SELECT id, role, content, meta, rating FROM ai_messages WHERE conv_id = ? ORDER BY id LIMIT 200").bind(m[1]).all()).results || []; }
      catch { rows = (await env.DB.prepare("SELECT id, role, content, meta FROM ai_messages WHERE conv_id = ? ORDER BY id LIMIT 200").bind(m[1]).all()).results || []; } // 0032 لم يُطبَّق
      return json({ ok: true, id: own.id, title: own.title, messages: rows.map((r) => { let meta = null; try { meta = r.meta ? JSON.parse(r.meta) : null; } catch { /* تالف */ } return { id: r.id, role: r.role, content: r.content, sources: meta && meta.sources || [], rating: r.rating || 0 }; }) });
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

  // «ذاكرة» المساعد: حالة الفهرس وتسريعه (المشرف فقط)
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
    return json(await runEval(env, user, { now, fetch: opts.fetch, n: Number(url.searchParams.get("n")) || 4, origin: url.origin }));
  }
  // يتعلّم وحده: مع كل طلب نطابق الفهرس مع المرفوعات ونقرأ ملفاً جديداً واحداً (مرة كل دقيقتين على الأكثر، بعد الرد)
  if (opts.waitUntil) opts.waitUntil(syncKb(env, { now, deps: opts.kbDeps }).catch(() => null));

  const limit = Number(env.DAILY_QUOTA_UNITS) > 0 ? Number(env.DAILY_QUOTA_UNITS) : 30;
  const day = dayKeyOf(now);
  const quotaNow = async () => {
    const r = await env.DB.prepare("SELECT used FROM ai_quota WHERE user_id=? AND day_key=?").bind(user.id, day).first();
    const used = Number((r && r.used) || 0);
    return { limit, used, remaining: Math.max(0, limit - used) };
  };

  if (p === "/api/assistant/me" && req.method === "GET") return json({ ok: true, quota: await quotaNow(), smart: providerChain(env).some((x) => x.name !== "workers"), knows: await hasIndexed(env) });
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
  if (!question && mode === "anatomy" && structure) question = "اشرح لي هذه البنية.";
  if (!question) return fail("bad_request", 400, "اكتب سؤالك.");
  if ((mode === "quiz" || mode === "cards" || mode === "sheet") && !pages.length && !clip(b.context, 50).trim()) return fail("no_lecture", 400, "اختر محاضرة أولاً ليصنع المساعد الأسئلة من ملفها.");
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
    const got = await env.DB.prepare("UPDATE ai_quota SET used = used + 1 WHERE user_id=? AND day_key=? AND used < ?").bind(user.id, day, limit).run();
    if (got && got.meta && got.meta.changes === 0) return fail("quota", 429, "انتهت حصتك اليومية من الأسئلة. عد غداً.");
  }
  const refund = () => evalRun ? Promise.resolve() : env.DB.prepare("UPDATE ai_quota SET used = MAX(0, used - 1) WHERE user_id=? AND day_key=?").bind(user.id, day).run(); // لا نخصم عن فشل

  const course = clip(b.courseName, 120), lecture = clip(b.lectureTitle, 160), context = clip(b.context, 6000);
  const json_ = mode === "quiz" || mode === "cards";
  const fetchImpl = opts.fetch || fetch;
  // الذاكرة: محادثة محفوظة في الحساب (آخر 10 رسائل) وإلا ما أرسلته الواجهة
  let remembered = mode === "ask" && b.conversation ? await convHistory(env, user, b.conversation) : null;
  // جواب أوقفه الطالب أو انقطع لا يُحفظ، والواجهة ترسله (ينتهي بـ «…»): نضيفه إلى الذاكرة كي يفهم «كمل» ما قبله
  if (remembered && Array.isArray(b.history)) {
    const h = b.history.slice(-2);
    if (h.length === 2 && h[0] && h[1] && h[0].role === "user" && h[1].role === "assistant" && /\n…$/.test(String(h[1].content || "")))
      remembered = [...remembered, { role: "user", content: clip(h[0].content, 1200) }, { role: "assistant", content: clip(h[1].content, 3000) }];
  }
  const replaceLast = b.replaceLast === true && !!remembered;
  if (replaceLast && remembered.length >= 2 && remembered[remembered.length - 1].role === "assistant") remembered = remembered.slice(0, -2);
  const history = remembered || (mode === "ask" || mode === "anatomy" ? (Array.isArray(b.history) ? b.history : []).slice(-6)
    .filter((m) => m && (m.role === "user" || m.role === "assistant"))
    .map((m) => ({ role: m.role, content: clip(m.content, m.role === "assistant" ? 3000 : 1200) })) : []);
  // الوكيل (أدوات على المنصة) للسؤال العام مع البث؛ سؤال عن ملف مختار يبقى مباشراً وسريعاً
  // متابعة للجواب السابق («كمل»، «أضف المصطلحات الإنجليزية»): بلا وكيل ولا تعليمات «لم أجد»، والبحث بموضوع السؤال السابق
  const follow = mode === "ask" && !image && isFollowUp(question, history);
  // «كمل» وحدها تكمل بلغة الجواب السابق
  const replyLang = follow && CONT_RE.test(question.trim()) && lastBotLang(history) ? lastBotLang(history) : replyLangOf(question, b.lang, history);
  const deep = !!image || follow || DEEP_RE.test(question);
  const maxOut = deep ? 3000 : 1800;
  const lastUser = history.filter((m) => m.role === "user").slice(-1)[0], lastBot = history.filter((m) => m.role === "assistant").slice(-1)[0];
  const searchQ = follow ? clip(((lastUser && lastUser.content) || "") + " " + ((lastBot && lastBot.content) || ""), 500) : question;
  let agentOn = b.stream === true && mode === "ask" && !image && !follow && !pages.length && !context.trim() && String(env.AGENT || "1") !== "0";
  const reg = makeRegistry();
  let courses = null;

  // يبني الرسائل: سياق المنصة والبحث في المحاضرات يجريان معاً
  const prepare = async () => {
    if (mode === "sheet") { // ورقة مذاكرة لملف المحاضرة المختار: المصطلح، النطق، الشرح، حيلة الحفظ، الصفحة
      const src = pages.length ? pages.map((x) => "[p." + x.p + "] " + x.t).join("\n") : context;
      return { messages: [{ role: "system", content: SHEET_PROMPT + (course ? "\nالمادة: " + course : "") + (lecture ? "\nالمحاضرة: " + lecture : "") + "\n\nنص المحاضرة:\n" + src }, { role: "user", content: question }], cards: [] };
    }
    let platform = "", found = [];
    if (mode === "ask") {
      const k = await studentKeys(env, user);
      const sem = semOf(k);
      courses = sem && user.role !== "admin" ? courseIdsOf(sem) : null;
      const searchIt = !pages.length && !context.trim();
      [platform, found] = await Promise.all([
        platformContext(env, user, now, k),
        searchIt ? findSources(env, searchQ, follow ? [] : history, sem, user.role === "admin").catch(() => []) : []
      ]);
    }
    // أسرع وأوفر: سؤال شرح عادي وجد له البحث مقاطع قوية ← جواب مباشر بطلب واحد يبدأ فوراً،
    // والوكيل (طلبان أو أكثر) لما يحتاج أداة: اختبار، ورقة، خطة، أخطائي، أسئلة سابقة، قراءة صفحة، أو بحث ضعيف
    if (agentOn && found.length && !found.weak && !TOOL_INTENT.test(question)) agentOn = false;
    const rulesLast = mode === "ask" || mode === "anatomy";
    const parts = [systemPrompt(mode, { lang: replyLang, hasPages: pages.length > 0, hasContext: !!context.trim(), hasSources: found.length > 0, agent: agentOn, rulesLast })];
    if (mode === "ask") parts.push("بيانات المنصة:\n" + platform);
    if (mode === "anatomy") parts.push("البنية الظاهرة الآن في المختبر: " + (structure || "غير محددة") + (region ? "\nالمنطقة: " + region : ""));
    if (course) parts.push("المادة: " + course);
    if (lecture) parts.push("المحاضرة: " + lecture);
    if (pages.length) parts.push("نص ملف المحاضرة:\n" + pages.map((x) => "[ص " + x.p + "] " + x.t).join("\n"));
    else if (context) parts.push("سياق المحاضرة:\n" + context);
    else if (found.length) {
      parts.push("مقتطفات من محاضرات المنصة:\n" + formatResults(reg, found, 1100));
      if (found.weak && !image && !follow) parts.push(replyLang === "en" ? WEAK_NOTE_EN : WEAK_NOTE);
    }
    else if (agentOn) parts.push("مقتطفات من محاضرات المنصة: لم يجد البحث التلقائي شيئاً؛ استعمل الأدوات إن كان السؤال عن محتوى المحاضرات.");
    if (image) parts.push(VISION_NOTE);
    if (follow) parts.push(followNote(replyLang));
    if (rulesLast) parts.push(answerRules(replyLang)); // آخر ما يقرؤه النموذج قبل السؤال: يلتزم به النموذج الصغير أكثر
    const userMsg = image ? { role: "user", content: [{ type: "text", text: question }, { type: "image_url", image_url: { url: image } }] } : { role: "user", content: question };
    return { messages: [{ role: "system", content: parts.join("\n\n") }, ...history, userMsg], cards: reg.cards() };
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
        const { messages } = await prepare();
        if (reg.size) send({ sources: reg.cards() });
        let r = null;
        if (agentOn) {
          try { r = await runAgent({ env, messages, fetchImpl, emit: send, courses, reg, englishTerms, runChain, systemPrompt, sheetPrompt: SHEET_PROMPT, parseItems, aiText, extraParams, providerChain, providerFetch, aiRun, deadline: Date.now() + (Number(env.AGENT_DEADLINE_MS) || 45000), userId: user.id }); }
          catch (e) { console.error("agent fallback", String(e && e.message).slice(0, 120)); }
        }
        if (!r) r = await streamChain(env, messages, maxOut, fetchImpl, (d) => send({ d }), () => send({ reset: 1 }), { vision: !!image });
        if (reg.size) {
          const chk = checkCitations(r.text, reg.size);
          if (chk.changed) { r.text = chk.text; send({ reset: 1 }); send({ d: chk.text }); }
          if (chk.cited.size) send({ sources: reg.cards().filter((c) => chk.cited.has(c.n)) });
        }
        let conversation = null, msg = null;
        if (mode === "ask" && !evalRun && !gone) {
          const isNew = !remembered;
          const id = isNew ? (crypto.randomUUID ? crypto.randomUUID() : String(now) + "-" + Math.random().toString(36).slice(2, 10)) : b.conversation;
          const cards = reg.size ? reg.cards() : [], chk = cards.length ? checkCitations(r.text, cards.length) : null;
          const keep = chk && chk.cited.size ? cards.filter((c) => chk.cited.has(c.n)) : cards;
          conversation = await saveTurn(env, user, id, isNew, question + (image ? " [صورة]" : ""), r.text, { ...(keep.length ? { sources: keep } : {}), via: r.via || null, model: r.model || null, lang: replyLang }, now, replaceLast).catch(() => null);
          if (conversation) {
            const row = await env.DB.prepare("SELECT id FROM ai_messages WHERE conv_id = ? AND user_id = ? AND role = 'assistant' ORDER BY id DESC LIMIT 1").bind(conversation, user.id).first().catch(() => null);
            msg = row ? row.id : null;
          }
        }
        send({ done: 1, via: r.via, steps: r.steps || 0, conversation, msg, cut: r.cut ? 1 : undefined, quota: await quotaNow() });
      } catch (e) {
        console.error("assistant", String(e && e.message).slice(0, 200));
        await refund().catch(() => null);
        send({ error: "ai_failed", message: "تعذّر الحصول على جواب الآن. حاول بعد قليل.", quota: await quotaNow().catch(() => null) });
      } finally { clearInterval(beat); await w.close().catch(() => null); }
    })();
    if (opts.waitUntil) opts.waitUntil(run);
    return new Response(ts.readable, { status: 200, headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
  }

  try {
    const { messages, cards } = await prepare();
    const r = image ? await streamChain(env, messages, maxOut, fetchImpl, () => {}, () => {}, { vision: true }) : await runChain(env, messages, json_ || mode === "sheet" ? 3000 : maxOut, fetchImpl);
    const quota = await quotaNow();
    if (json_) {
      const items = parseItems(r.text, mode);
      if (!items.length) throw new Error("bad_json");
      return json({ ok: true, mode, items, via: r.via, quota });
    }
    const chk = cards.length ? checkCitations(r.text, cards.length) : null;
    return json({ ok: true, mode, answer: chk ? chk.text : r.text, sources: chk && chk.cited.size ? cards.filter((c) => chk.cited.has(c.n)) : cards, via: r.via, quota });
  } catch (e) {
    console.error("assistant", String(e && e.message).slice(0, 200));
    await refund();
    return fail("ai_failed", 502, "تعذّر الحصول على جواب الآن. حاول بعد قليل.");
  }
}

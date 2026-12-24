// node --no-warnings tests/assistant_v12_check.mjs — v12 (المشرف أولاً): أصل مشكلة 22 ديسمبر.
// 1) «هلو» ثم «عربي» ثم «تكلم عربي» أُجيبت كلها بالإنجليزية: قائمة كلمات خمّنت اللغة، وذيل «(Answer in English.)» ألصق برسالته فغلب طلبه.
// 2) Gemini لم يجب ولا مرة: مهلة 12 ثانية واحدة تشمل نموذجيه معاً، فإن تأخر الأول قُطع كل شيء ولم يُجرَّب Flash-Lite، وانتهى كل سؤال عند Workers AI.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant, cooldownFor, V12_USERS, languageRule, FORMAT_V12, TOOL_INTENT, TOOL_INTENT_V12, PLATFORM_RE, PLATFORM_RE_V12, isSmallTalk, resetCooling, askedLang, v12Tail, keepLastAnswer, LAST_ANSWER, quotaHints, kmodeOf, kmodeRule, REASONING_V14, neuronsFor, overCap, quotaGone, dailyCap, isV14 } from "../functions/_lib/assistant.js";
import { trapLetter, TRAP_SET, runProbe, CHECK, MED_SET, MED_TARGETS, gradeMcq, runMedTarget, mcqLetter, MED_HARD, medQuestions, servedMatches, medRunList } from "../functions/_lib/assistant-eval.js";
import { workersModels, providerChain, workersParams } from "../functions/_lib/assistant.js";
import { toolsFor } from "../functions/_lib/agent.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0025_assistant_kb", "0027_ai_conversations", "0028_kb_meta", "0030_kb_vec", "0031_ai_conv_pin", "0036_ai_eval_runs", "0039_ai_cooldown", "0040_ai_usage"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));

// ---- كلمات بحدودها
ok(TOOL_INTENT.test("give me an explanation of the nephron") && !TOOL_INTENT_V12.test("give me an explanation of the nephron"), "«explanation» لم تعد تشغّل الوكيل (كانت تحوي plan)");
ok(!TOOL_INTENT_V12.test("What is the mechanism of action of metformin?") && !TOOL_INTENT_V12.test("already spread specialist pasta"), "سؤال شرح عادي ← جواب مباشر");
ok(["make me a quiz", "اختبرني من المحاضرة", "study plan for renal", "اكتب لي ورقة مذاكرة", "read page 4", "راجع أخطائي"].every((q) => TOOL_INTENT_V12.test(q)), "طلبات الأدوات الحقيقية ما زالت تشغّل الوكيل");
ok(PLATFORM_RE.test("the opposite side") && !PLATFORM_RE_V12.test("the opposite side") && PLATFORM_RE_V12.test("متى امتحاني القادم؟") && PLATFORM_RE_V12.test("what is my schedule today"), "بيانات المنصة لسؤال عنها فقط");
ok(["هلو", "عربي", "تكلم عربي", "شكراً!", "hello", "السلام عليكم"].every(isSmallTalk) && !["nephron", "اشرح لي الكلية", "ما هو الكبد"].some(isSmallTalk), "التحية وطلب اللغة بلا بحث في المحاضرات");

// ---- المعالج مع مزوّد وهمي
let t = Date.UTC(2026, 11, 22, 21);
const enc = new TextEncoder();
const sseOf = (chunks, model) => new ReadableStream({ start(c) {
  for (const ch of chunks) c.enqueue(enc.encode("data: " + JSON.stringify({ model, choices: [{ delta: { content: ch } }] }) + "\n\n"));
  c.enqueue(enc.encode("data: [DONE]\n\n")); c.close();
} });
let sent = [], plan = [], aiCalls = 0;
const hang = (init) => new Promise((_, bad) => init.signal.addEventListener("abort", () => bad(Object.assign(new Error("aborted"), { name: "AbortError" }))));
const fetchMock = async (url, init) => {
  const body = JSON.parse(init.body); sent.push({ url, body });
  const step = plan.shift() || { status: 500 };
  if (step.hang) return hang(init);
  if (step.status) return new Response(step.body || "{}", { status: step.status });
  if (step.json) return new Response(JSON.stringify(step.json), { status: 200, headers: { "content-type": "application/json" } });
  return new Response(sseOf(step.sse, step.model || body.model), { status: 200, headers: { "content-type": "text/event-stream" } });
};
const AI = { run: async (model, input) => { aiCalls++; return { response: "workers answer" }; } };
const ask = async (body, env, role = "admin") => {
  const req = new Request("https://m.test/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify({ stream: true, ...body }) });
  const res = await handleAssistant(req, env, { currentUser: async () => ({ id: 1, role }), now: () => (t += 60000), fetch: fetchMock });
  return (await new Response(res.body).text()).split("\n\n").filter((l) => l.startsWith("data:")).map((l) => JSON.parse(l.replace(/^data: /, "")));
};
const sys = (i = 0) => sent[i].body.messages[0].content;
const userText = (i = 0) => { const m = sent[i].body.messages.at(-1); return Array.isArray(m.content) ? m.content[0].text : m.content; };
const env = { DB, AI, ASSISTANT_SKILLS: "0", GEMINI_API_KEY: "g", DAILY_QUOTA_UNITS: "50", AI_FIRST_BYTE_MS: "150", GEMINI_ORDER: "main" }; // Flash أولاً لاختبار التخطي
const envDef = { ...env, GEMINI_ORDER: undefined }; // الترتيب الافتراضي بعد الفحص الحقيقي
const lastMeta = () => JSON.parse(DB._db.prepare("SELECT meta FROM ai_messages WHERE role='assistant' ORDER BY id DESC LIMIT 1").get().meta || "{}");
const text = (ev) => ev.filter((e) => typeof e.d === "string").map((e) => e.d).join("");

const clearCool = () => { resetCooling(); DB._db.exec("DELETE FROM ai_cooldown"); };
// 1) Flash لا يرسل شيئاً ← يُجرَّب Flash-Lite بمهلته الخاصة ويجيب (قبلها: لا Lite أبداً، والجواب من Workers)
clearCool();
plan = [{ hang: true }, { sse: ["The nephron filters blood…"], model: "gemini-3.5-flash-lite" }]; sent = [];
let ev = await ask({ question: "What does the nephron do?" }, env);
ok(sent.length === 2 && sent[0].body.model === "gemini-flash-latest" && sent[1].body.model === "gemini-flash-lite-latest", "تأخّر Flash ← Flash-Lite بالمفتاح نفسه");
ok(text(ev) === "The nephron filters blood…" && ev.find((e) => e.done).via === "gemini", "الجواب من Gemini لا من الاحتياط");
let meta = lastMeta();
ok(meta.v === 12 && meta.model === "gemini-3.5-flash-lite" && /no first byte/.test(meta.fails[0]) && meta.attempts.length === 2, "يُحفظ: النموذج الذي أجاب فعلاً، وسبب فشل ما قبله، ووقت كل محاولة");
const cd = DB._db.prepare("SELECT k, until, why FROM ai_cooldown").all();
ok(cd.length === 1 && cd[0].k === "gemini|gemini-flash-latest" && /no first byte/.test(cd[0].why), "النموذج الذي لم يجب يُتخطّى في كل الطلبات (لا في نسخة الخادم وحدها)");
plan = [{ sse: ["Next answer"] }]; sent = [];
ev = await ask({ question: "And the loop of Henle?" }, env);
ok(sent.length === 1 && sent[0].body.model === "gemini-flash-lite-latest" && /skipped until/.test(lastMeta().attempts[0].w), "السؤال التالي لا ينتظر Flash 30 ثانية أخرى");

// 1أ) الترتيب الافتراضي بعد الفحص الحقيقي: النص إلى Flash-Lite أولاً، والصورة إلى Flash أولاً
clearCool();
plan = [{ sse: ["The nephron…"] }]; sent = [];
await ask({ question: "What does the nephron do?" }, envDef);
ok(sent.length === 1 && sent[0].body.model === "gemini-flash-lite-latest", "سؤال نصي ← Flash-Lite أولاً (Flash تأخر 13 إلى 30 ثانية في الفحص الحقيقي)");
plan = [{ sse: ["C) Abducens nerve (VI)…"] }]; sent = [];
await ask({ question: "حل السؤال", image: "data:image/png;base64,iVBORw0KGgo=" }, envDef);
ok(sent.length === 1 && sent[0].body.model === "gemini-flash-latest", "صورة ← Flash أولاً (أدق في قراءة الصور)");
// 1ب) «هلو»: النموذج الخفيف أولاً، بلا بحث في المحاضرات
clearCool(); aiCalls = 0;
plan = [{ sse: ["أهلاً! كيف أساعدك؟"], model: "gemini-3.5-flash-lite" }]; sent = [];
ev = await ask({ question: "هلو" }, env);
ok(sent.length === 1 && sent[0].body.model === "gemini-flash-lite-latest" && text(ev) === "أهلاً! كيف أساعدك؟", "التحية تذهب إلى Flash-Lite أولاً (أسرع، وحصته أكبر)");
ok(aiCalls === 0, "«هلو» بلا بحث ولا نموذج يترجم كلمات البحث");

// 1ج) مدة التخطي حسب السبب
const now0 = Date.UTC(2026, 11, 22, 21, 0);
ok(cooldownFor({ status: 429, why: "HTTP 429 Quota exceeded for metric generate_content_free_tier_requests, limit: 20 per day" }, now0) === Date.UTC(2026, 11, 23, 8), "حصة اليوم انتهت ← حتى بداية يوم Google");
ok(cooldownFor({ status: 429, why: "HTTP 429 per minute" }, now0) === now0 + 120000 && cooldownFor({ status: 404 }, now0) === now0 + 6 * 3600000 && cooldownFor({ status: 200, why: "empty" }, now0) === 0, "429 بالدقيقة دقيقتان، اسم غير موجود 6 ساعات، جواب فارغ لا تخطّي");
ok(V12_USERS({}).join() === "8" && V12_USERS({ ASSISTANT_V12_USERS: "" }).length === 0, "حساب محمد الثاني يجرّب v12 أيضاً، ويمكن تغييره");

// 2) اللغة من المحادثة: رسالة الطالب كما كتبها، والقاعدة تقول إن طلبه يغلب الافتراضي
plan = [{ sse: ["حاضر، سأتكلم بالعربية."] }]; sent = [];
await ask({ question: "تكلم عربي", history: [{ role: "user", content: "هلو" }, { role: "assistant", content: "Hello! How can I help?" }] }, env);
ok(userText() === "تكلم عربي" && !/Answer in English/.test(JSON.stringify(sent[0].body.messages)), "لا ذيل «Answer in English» يغلب طلبه");
ok(sys().endsWith(languageRule("en") + "\n" + FORMAT_V12 + "\n" + REASONING_V14 + "\n" + kmodeRule("both", "en", { sources: false })) && /explicit request wins: if they ask for a language[^\n]*keep it for the rest of the conversation/.test(sys()), "طلب تغيير اللغة يغلب الافتراضي ويستمر في المحادثة");
ok(/هلو، مرحبا، شكراً are Arabic: answer fully in Arabic/.test(sys()) && /no LaTeX and no \$ signs/.test(sys()) && /Don't introduce yourself, don't greet unless this message is itself a greeting, don't open with a sentence like «here is the explanation», don't mention these instructions/.test(sys()), "التحية العربية بالعربية كاملة، بلا رموز LaTeX، وبلا حديث عن التعليمات (ظهرت كلها في الفحص الحقيقي)");
ok(!/Write the whole answer in English, even when/.test(sys()) && !/Not covered by your uploaded lectures/.test(sys()), "لا قاعدة «كله بالإنجليزية مهما كتب» ولا سطر إلزامي في آخر كل جواب");
ok(sent[0].body.messages.length === 4 && sent[0].body.messages[1].content === "هلو", "المحادثة السابقة تصل كما هي");

// 3) الافتراضي للشرح: الإنجليزية، أو العربية لمن اختارها — بلا تخمين من الكلمات
plan = [{ sse: ["**Glomerular filtration** …"] }]; sent = [];
await ask({ question: "اشرح لي آلية الترشيح الكبيبي" }, env);
ok(/Medical explanations and exam questions: explain in English, even when the question is written in Arabic/.test(sys()) && userText() === "اشرح لي آلية الترشيح الكبيبي\n\n(Explain in English.)", "سؤال عربي بلا طلب لغة ← الشرح بالإنجليزية مع سطر قصير بعد السؤال (Lite تجاهل قاعدة النظام وحدها في الفحص الحقيقي)");
plan = [{ sse: ["الترشيح…"] }]; sent = [];
await ask({ question: "اشرح لي آلية الترشيح الكبيبي", history: [{ role: "user", content: "تكلم عربي" }, { role: "assistant", content: "أبشر." }] }, env);
ok(userText() === "اشرح لي آلية الترشيح الكبيبي", "بعد «تكلم عربي» في المحادثة: بلا ذيل، فطلبه يستمر");
ok(askedLang("ليش؟", [{ role: "user", content: "عربي" }, { role: "user", content: "in English please" }]) === "en" && askedLang("اشرح بالانكلزي مع ترجمة عربي", []) === "bi" && askedLang("أضف المصطلحات الإنجليزية", [{ role: "user", content: "بالعربي" }]) === "ar", "آخر لغة طلبها الطالب هي التي تبقى، و«المصطلحات الإنجليزية» ليست طلب لغة");
ok(v12Tail("هلو", [], "en", true) === "" && v12Tail("اشرح الكلية", [], "ar", false) === "", "التحية ومن اختار العربية: بلا ذيل");
plan = [{ sse: ["**Glomerular filtration**\nالترشيح…"] }]; sent = [];
await ask({ question: "اشرح لي آلية الترشيح الكبيبي", explain: "ar" }, env);
ok(/Medical explanations and exam questions: explain in Arabic/.test(sys()), "من اختار «العربية مع المصطلحات» ← الشرح عربي");
// أسماء عربية معتمدة: النماذج المجانية سمّت الـ hypothalamus «المهاد» والـ posterior pituitary «النخاع الخلفي» في جواب حقيقي (23 ديسمبر)
plan = [{ sse: ["**Hypothalamus**\nالوطاء…"] }]; sent = [];
await ask({ question: "ما علاقة الـ hypothalamus بالـ posterior pituitary؟", explain: "ar" }, env);
ok(/name a medical term in Arabic only with the name listed here/.test(sys()) && sys().includes("posterior pituitary = الفص الخلفي للغدة النخامية") && sys().includes("hypothalamus = الوِطاء (تحت المهاد)") && !sys().includes("macula densa ="), "شرح عربي ← قائمة الأسماء العربية المعتمدة للمصطلحات الظاهرة فقط");
plan = [{ sse: ["The hypothalamus…"] }]; sent = [];
await ask({ question: "What links the hypothalamus to the posterior pituitary?" }, env);
ok(!/Arabic medical names/.test(sys()), "سؤال وشرح بالإنجليزية ← بلا القائمة");
{
  const g = await import("../functions/_lib/glossary-ar.js");
  ok(g.wrongArabic("تُفرز النوى الجانبية في المهاد هرموناً يُخزّن في النخاع الخلفي").join() === "hypothalamus,posterior pituitary,paraventricular nucleus", "الفحص يلتقط الترجمات الخاطئة الثلاث التي رأيناها");
  ok(!g.wrongArabic("يقع الوطاء تحت المهاد، والفص الخلفي للغدة النخامية يخزّن الهرمون").length && !g.wrongArabic("المهادي").length, "ولا يعترض على الاسم الصحيح أو على «تحت المهاد»");
  ok(g.termsIn("Type II pneumocytes and Sertoli cells; the macula densa").map((k) => k.en).join() === "type ii pneumocyte,macula densa,sertoli cells", "يعرف المصطلح بصيغة الجمع وبلا حساسية لحالة الأحرف");
  const kb = await import("../functions/_lib/kb.js"), ev = await import("../functions/_lib/assistant-eval.js");
  ok(kb.rerankQuery("What does my lecture say about surfactant and type II cells?", ["surfactant", "type"]) === "What does my lecture say about surfactant and type II cells?" && kb.rerankQuery("ماذا تقول محاضرتي عن الـ surfactant؟", ["surfactant", "محاضرتي"]) === "surfactant", "الترتيب: السؤال الإنجليزي كاملاً، والعربي بكلماته الإنجليزية فقط");
  const fx = ev.RETRIEVAL_SET.find((c) => c.id === "ret-surfactant");
  ok(ev.RETRIEVAL_SET.length === 9 && ev.retrievalHit(fx, [{ courseId: "x", page: 1 }, { courseId: "physiology-respiratory", page: 17 }]) && !ev.retrievalHit(fx, [{ courseId: "x" }, { courseId: "y" }, { courseId: "z" }, { courseId: "physiology-respiratory", page: 16 }]), "فحص البحث: الصفحة الصحيحة بين أول 3 نتائج فقط");
  ok(ev.DIR_SET.filter((x) => !x.open).every((x) => /^[A-D]$/.test(x.key) && new RegExp(x.key + "\\) ").test(x.q)) && (await ev.medRunList({}, "dir")).length === 9, "أسئلة الاتجاه: لكل سؤال اختيار جواب من بين خياراته، والقائمة تُطلب بـ level=dir");
  ok(ev.adhDirectionSlip("يُحفّز إفراز الـ ADH عندما يرتفع ضغط الدم") && ev.adhDirectionSlip("increase in blood pressure stimulates ADH") && !ev.adhDirectionSlip("يزداد إفراز الـ ADH عند ارتفاع أسمولية البلازما أو انخفاض ضغط الدم، ويقل عند ارتفاع ضغط الدم"), "يرصد خطأ اتجاه ADH الذي رأيناه ولا يعترض على الجملة الصحيحة");
  ok(g.enTermsFromArabic("ما هي خلايا سيرتولي وأين توجد؟").join() === "sertoli cells" && g.enTermsFromArabic("ما وظيفة الخلايا الرئويّة من النوع الثاني؟").join() === "type II pneumocytes alveolar cells" && !g.enTermsFromArabic("ما أهمية التعاطف في المهنة الطبية؟").length, "سؤال عربي ← المصطلح الإنجليزي للبحث من القائمة والصيغ الشائعة (حتى مع التشكيل)");
  ok(g.AR_TERMS.every(([en, ar]) => /^[a-z0-9' -]+$/.test(en) && /[\u0600-\u06FF]/.test(ar)) && new Set(g.AR_TERMS.map(([en]) => en)).size === g.AR_TERMS.length, "القائمة: كل مصطلح مرة واحدة ومعه اسم عربي");
}

// 4) خطأ حقيقي من Gemini يُحفظ نصه (مثل اسم نموذج غير موجود أو مفتاح مرفوض)، ثم Lite، ثم Workers
clearCool();
plan = [{ status: 404, body: '{"error":{"code":404,"message":"models/gemini-flash-latest is not found"}}' }, { status: 429, body: '{"error":{"code":429,"message":"quota"}}' }]; sent = [];
ev = await ask({ question: "What is the mechanism of action of metformin?" }, env);
meta = lastMeta();
ok(ev.find((e) => e.done).via === "workers" && meta.attempts.length === 3, "Flash 404 ← Lite 429 ← Workers");
ok(/HTTP 404 .*is not found/.test(meta.fails[0]) && /HTTP 429/.test(meta.fails[1]), "نص الخطأ الحقيقي محفوظ للتشخيص");
plan = [{ sse: ["ok"] }]; sent = [];
await ask({ question: "What is metformin?" }, env);
ok(sent.length === 0 && lastMeta().via === "workers", "Flash (اسم غير موجود) وLite (429) يُتخطّيان مباشرة إلى Workers بلا انتظار");

// 5) v12 مفتوح للطلاب افتراضياً، وASSISTANT_V12=0 يعيدهم إلى المساعد القديم
clearCool();
plan = [{ sse: ["الكلية…"] }]; sent = [];
await ask({ question: "ما هي الكلية؟" }, { ...env, GEMINI_API_KEY: undefined, GROQ_API_KEY: "k" }, "student");
ok(userText() === "ما هي الكلية؟\n\n(Explain in English.)" && /Language:/.test(sys()), "الطالب يأخذ المساعد الجديد بلا إعداد");
plan = [{ sse: ["The nephron…"] }]; sent = [];
await ask({ question: "ما هي الكلية؟" }, { ...env, GEMINI_API_KEY: undefined, GROQ_API_KEY: "k", ASSISTANT_V12: "0" }, "student");
ok(/\(Answer in English\.\)$/.test(userText()) && !/Language:/.test(sys()), "ASSISTANT_V12=0 يعيد الطلاب إلى المساعد القديم");
plan = [{ sse: ["ok"] }]; sent = [];
await ask({ question: "ما هي الكلية؟" }, { ...env, GEMINI_API_KEY: undefined, GROQ_API_KEY: "k", ASSISTANT_V12: "0" }, "admin");
ok(/Language:/.test(sys()), "والمشرف يبقى على الجديد حتى مع ASSISTANT_V12=0");

// 6) فحص النماذج: طلب صغير لكل نموذج، بالبث وبدونه، ونص الخطأ كما هو
clearCool();
plan = [
  { status: 400, body: '{"error":{"message":"User location is not supported for the API use."}}' },
  { status: 400, body: '{"error":{"message":"User location is not supported for the API use."}}' },
  { json: { model: "gemini-3.5-flash-lite", choices: [{ message: { content: "Hello!" }, finish_reason: "stop" }] } },
  { sse: ["Hi"], model: "gemini-3.5-flash-lite" }
]; sent = [];
const pr = await runProbe(env, { id: 1 }, { now: t, fetch: fetchMock });
ok(pr.rows.length === 5 && /location is not supported/.test(pr.rows[0].why) && /HTTP 400 .*location/.test(pr.rows[1].why), "الفحص يعرض سبب الرفض الحقيقي");
ok(pr.rows[2].text === "Hello!" && pr.rows[2].served === "gemini-3.5-flash-lite" && pr.rows[3].text === "Hi" && pr.rows[3].first != null, "ويعرض النموذج الذي أجاب فعلاً وزمن أول كلمة");
ok(pr.rows[4].provider === "workers" && pr.rows[4].text === "workers answer", "وWorkers AI");
ok(DB._db.prepare("SELECT COUNT(*) AS c FROM ai_eval_runs WHERE kind='probe'").get().c === 1, "النتيجة تُحفظ لتُقرأ");
ok(CHECK[0].turns.join("|") === "هلو|عربي|تكلم عربي" && CHECK.filter((c) => !c.only).reduce((s, c) => s + c.turns.length, 0) <= 14 && CHECK.some((c) => c.only === "workers" && c.turns.includes("اشرحها بالعربي")), "محادثته نفسها أول الفحص، وأقل من 15 طلباً");

// «كمل»: الجواب السابق يصل كاملاً (كان يُقصّ إلى 1500 حرف فيعيد النموذج ما بعده)
{
  const long = "A".repeat(4000) + " ENDMARK";
  const k = keepLastAnswer([{ role: "assistant", content: "B".repeat(5000) }, { role: "user", content: "q" }, { role: "assistant", content: long }], 1500);
  ok(k[2].content === long && k[0].content.length === 1500 && LAST_ANSWER >= 8000, "آخر جواب كامل في الذاكرة، والأقدم مقصوص");
  plan = [{ sse: ["more"] }]; sent = [];
  await ask({ question: "كمل", history: [{ role: "user", content: "Explain the kidney in depth" }, { role: "assistant", content: long }] }, env);
  ok(sent[0].body.messages.some((m) => m.role === "assistant" && m.content === long), "«كمل» يرى الجواب السابق كله");
}

// حصة Flash اليومية: نص الخطأ الكامل يقرّر مدة الانتظار، لا أول 300 حرف منه
{
  const t0 = Date.UTC(2026, 11, 22, 23, 50);
  const a = { status: 429 }; quotaHints(a, "[{ \"error\": { \"code\": 429, \"message\": \"You exceeded your current quota ... limit: 20 ...\", \"details\": [{ \"quotaId\": \"GenerateRequestsPerDayPerProjectPerModel-FreeTier\" }] } }]");
  ok(a.daily === true && cooldownFor(a, t0) === Date.UTC(2026, 11, 23, 8), "الحصة اليومية ← انتظار حتى 08:00 UTC");
  const b = { status: 429 }; quotaHints(b, "Please retry in 34.5s.");
  ok(cooldownFor(b, t0) === t0 + 2 * 60000, "حد الدقيقة ← دقيقتان");
  const c = { status: 429 }; quotaHints(c, '{"retryDelay": "21600s"}');
  ok(cooldownFor(c, t0) === t0 + 21600000, "مهلة طويلة يذكرها الخادم تُحترم");
}

// الطالب العادي (بلا ASSISTANT_V14): مساعد اليوم كما هو بالضبط، والجديد للمشرف وحده
{
  clearCool(); DB._db.exec("DELETE FROM ai_usage");
  ok(isV14({}, { id: 5, role: "admin" }) && !isV14({}, { id: 5, role: "student" }) && isV14({ ASSISTANT_V14_USERS: "8,5" }, { id: 5, role: "student" }) && isV14({ ASSISTANT_V14: "1" }, { id: 5, role: "student" }) && !isV14({ ASSISTANT_V14: "0" }, { id: 5, role: "student" }), "المشرف وحده افتراضياً، وسطر واحد يفتحه لحسابات بعينها أو للجميع");
  plan = [{ sse: ["The countercurrent…"] }]; sent = [];
  let ev4 = await ask({ question: "What is the countercurrent multiplier?", kmode: "source" }, env, "student");
  ok(sent.length === 1 && sys().endsWith(languageRule("en") + "\n" + FORMAT_V12) && !/Knowledge mode|Medical reasoning/.test(sys()), "الطالب: نفس تعليمات اليوم حرفياً، ووضع «محاضراتي فقط» المرسل يُتجاهل");
  ok(!("kmode" in ev4.find((e) => e.done)) && !("kmode" in lastMeta()) && lastMeta().v === 12, "ولا شيء جديد في الرد أو في المحفوظ");
  ok(DB._db.prepare("SELECT COUNT(*) AS c FROM ai_usage").get().c === 0, "ولا عدّاد ولا حدود على طلباته");
  DB._db.prepare("INSERT INTO ai_usage (day, provider, model, requests, errors, ms_total, tokens_in, tokens_out, neurons) VALUES (?, 'gemini', 'x', 450, 0, 0, 0, 0, 0)").run(new Date().toISOString().slice(0, 10));
  plan = [{ sse: ["ok"] }]; sent = [];
  await ask({ question: "What is renin?" }, env, "student");
  ok(sent.length === 1 && /generativelanguage/.test(sent[0].url), "الحد اليومي لا يوقفه");
  DB._db.exec("DELETE FROM ai_usage"); clearCool();
  plan = [{ status: 429, body: "{}" }, { status: 429, body: "{}" }, { status: 429, body: "{}" }, { status: 429, body: "{}" }]; sent = [];
  const envNoAI = { ...env, AI: undefined };
  ev4 = await ask({ question: "What is renin?" }, envNoAI, "student");
  ok(ev4.some((e) => e.error === "ai_failed"), "ورسالة الخطأ كما هي اليوم");
  clearCool();
  const lst = async (role) => (await (await handleAssistant(new Request("https://m.test/api/assistant/conversations"), env, { currentUser: async () => ({ id: 1, role }), now: () => t })).json());
  const ls = await lst("student"), la = await lst("admin");
  ok(ls.ok && !("v14" in ls) && la.v14 === true, "قائمة المحادثات تخبر الواجهة فقط لمن فُتح له");
}

const envV14 = { ...env, ASSISTANT_V14: "1" }; // الطلاب في الاختبارات أدناه مفتوح لهم المساعد الجديد
// أوضاع المعرفة الثلاثة: يلتزم بها الخادم
{
  clearCool();
  ok(kmodeOf("source") === "source" && kmodeOf("xyz") === "both" && kmodeOf(undefined) === "both", "الوضع الافتراضي: محاضراتي + المعرفة الطبية");
  plan = [{ sse: ["should not be called"] }]; sent = [];
  let ev2 = await ask({ question: "What is the countercurrent multiplier?", kmode: "source" }, envV14, "student");
  ok(sent.length === 0 && /isn't in your available Medixa sources/.test(ev2.filter((e) => e.d).map((e) => e.d).join("")) && ev2.find((e) => e.done).kmode === "source", "«محاضراتي فقط» بلا مصدر ← لا نموذج ولا جواب من الذاكرة");
  ok(lastMeta().kmode === "source" && lastMeta().via === "none", "ويُحفظ الوضع مع الجواب");
  plan = [{ sse: ["لم أجد"] }]; sent = [];
  ev2 = await ask({ question: "اشرح الكلية", kmode: "source", explain: "ar" }, envV14, "student");
  ok(sent.length === 0 && /غير موجود|لم أجد هذا في مصادر ميدكسا/.test(ev2.filter((e) => e.d).map((e) => e.d).join("")), "وبالعربية لمن اختار العربية");
  plan = [{ sse: ["hi"] }]; sent = [];
  await ask({ question: "هلو", kmode: "source" }, envV14, "student");
  ok(sent.length === 1, "التحية في «محاضراتي فقط» يرد عليها النموذج");
  plan = [{ sse: ["The countercurrent…"] }]; sent = [];
  await ask({ question: "What is the countercurrent multiplier?", kmode: "medical" }, envV14, "student");
  ok(/Knowledge mode: general medical knowledge/.test(sys()) && !/Lecture excerpts:/.test(sys()) && /Medical reasoning:/.test(sys()), "«المعرفة الطبية»: بلا مقاطع، مع قواعد الاستدلال الطبي");
  plan = [{ sse: ["ok"] }]; sent = [];
  await ask({ question: "What is the countercurrent multiplier?" }, envV14, "student");
  // لا مقطع من المحاضرات: لا قسم «من محاضراتك» فارغ، بل سطر واحد يقول إن الجواب من المعرفة العامة (قياس 23 ديسمبر)
  ok(/Knowledge mode: Medixa sources \+ medical knowledge/.test(sys()) && /No lecture excerpts matched/.test(sys()) && !/From your Medixa lectures/.test(sys()) && /isn't in your uploaded lectures/.test(sys()), "الافتراضي بلا مقاطع: سطر واحد بدل قسم فارغ");
  ok(/From your Medixa lectures/.test(kmodeRule("both", "en")) && /General medical knowledge/.test(kmodeRule("both", "en")) && kmodeRule("both", "en") === kmodeRule("both", "en", { sources: true }), "الافتراضي مع مقاطع: قسمان منفصلان كما كان");
  ok(/لم أجد هذا في محاضراتك المرفوعة/.test(kmodeRule("both", "ar", { sources: false })), "والسطر بالعربية لمن اختارها");
  // رقم صفحة اخترعه النموذج ولا مصدر أصلاً: يُحذف قبل أن يصل (كان يظهر شارة «م0 · ص 0»)
  plan = [{ sse: ["لا توجد ملفات محاضرات لهذا (م0، ص 0). ", "الجرعة 800 mg (م1، ص 4)."] }]; sent = [];
  ev2 = await ask({ question: "loading dose for Vd 40 L?" }, envV14, "student");
  { const shown = ev2.reduce((s, e) => (e.reset ? "" : s + (typeof e.d === "string" ? e.d : "")), "");
    ok(!/م\s?\d/.test(shown) && /800 mg/.test(shown) && !ev2.some((e) => e.sources), "بلا مصادر: لا رقم صفحة ولا شارة وهمية في الجواب");
    ok(!/م\s?\d/.test(lastMeta() && DB._db.prepare("SELECT content FROM ai_messages WHERE role='assistant' ORDER BY id DESC LIMIT 1").get().content), "ولا في الجواب المحفوظ"); }
  ok(/step that decides it[^\n]*then the correct option on its own line/.test(REASONING_V14) && !/the correct option first/.test(REASONING_V14), "سؤال الاختيار: الخطوة الحاسمة ثم الحرف (كان الحرف أولاً فناقض شرحه مرة)");
  ok(/من محاضراتك في ميدكسا/.test(kmodeRule("both", "ar")) && /غير موجود في مصادر ميدكسا/.test(kmodeRule("source", "ar")), "عناوين الأقسام بالعربية لمن اختارها");
  ok(!toolsFor("source").some((t) => t.function.name === "search_web") && toolsFor("both").some((t) => t.function.name === "search_web"), "«محاضراتي فقط»: لا ويكيبيديا في أدوات الوكيل");
}

// حدود يومية لكل مزوّد ومراقبة: لا تجاوز للحصص المجانية، ورسالة واضحة حين تنتهي
{
  clearCool();
  DB._db.exec("DELETE FROM ai_usage");
  plan = [{ sse: ["one"] }]; sent = [];
  await ask({ question: "What is renin?" }, envV14, "student");
  const u = DB._db.prepare("SELECT provider, model, requests, errors, tokens_in, tokens_out FROM ai_usage").all();
  ok(u.length === 1 && u[0].provider === "gemini" && u[0].requests === 1 && u[0].errors === 0 && u[0].tokens_in > 100 && u[0].tokens_out >= 1, "كل طلب يُسجّل: المزوّد والنموذج والكلمات التقديرية");
  ok(Math.round(neuronsFor("@cf/openai/gpt-oss-120b", 3000, 800)) === 150 && dailyCap({}, "workers").neurons === 7000 && dailyCap({ GEMINI_DAILY_CAP: "5" }, "gemini").requests === 5, "حساب neurons لـ Workers AI والحدود قابلة للتغيير");
  DB._db.prepare("UPDATE ai_usage SET requests = 450").run();
  plan = [{ sse: ["should not be used"] }]; sent = [];
  let ev3 = await ask({ question: "What is renin?" }, envV14, "student");
  ok(!sent.some((x) => /generativelanguage/.test(x.url)) && ev3.find((e) => e.done) && lastMeta().via === "workers", "Gemini بلغ حده اليومي ← يُتخطّى مباشرة إلى Workers");
  ok(overCap(env, "gemini", new Map([["gemini", { requests: 450 }]])) && !overCap(env, "gemini", new Map([["gemini", { requests: 10 }]])), "الحد اليومي يُحترم");
  ok(quotaGone([{ why: "skipped: daily cap 450/450 requests" }, { status: 429, why: "HTTP 429 quota" }]) && !quotaGone([{ why: "no first byte in 30s" }]), "كل المزوّدين انتهت حصتهم ← رسالة «انتهت الحصة المجانية»");
  const r = await handleAssistant(new Request("https://m.test/api/assistant/nodes"), envV14, { currentUser: async () => ({ id: 1, role: "admin" }), now: () => Date.now() });
  const nj = await r.json();
  ok(nj.ok && nj.nodes.some((n) => n.provider === "gemini") && nj.usage.some((x) => x.provider === "gemini" && x.avg_ms != null), "المشرف يرى كل عقدة: الطلبات والأخطاء ومتوسط الزمن والحد");
  const rs = await handleAssistant(new Request("https://m.test/api/assistant/nodes"), envV14, { currentUser: async () => ({ id: 2, role: "student" }), now: () => t });
  ok(rs.status === 403, "والطالب لا يراها");
  DB._db.exec("DELETE FROM ai_usage");
}

// تعطّل المزوّدين ونفاد الحصص (للحسابات المفتوح لها المساعد الجديد)
{
  const used = () => Number((DB._db.prepare("SELECT SUM(used) AS u FROM ai_quota WHERE user_id = 1").get() || {}).u || 0);
  clearCool(); DB._db.exec("DELETE FROM ai_usage");
  plan = [{ status: 500, body: "{}" }, { status: 500, body: "{}" }]; sent = [];
  let ev5 = await ask({ question: "What is renin?" }, envV14, "student");
  const rows = DB._db.prepare("SELECT provider, SUM(errors) AS e, SUM(requests) AS r FROM ai_usage GROUP BY provider").all();
  ok(text(ev5) === "workers answer" && lastMeta().via === "workers" && rows.find((x) => x.provider === "gemini").e >= 1 && rows.find((x) => x.provider === "workers").r === 1, "Gemini يتعطل ← يجيب Workers AI، ويُسجّل الخطأ في العدّاد");
  clearCool(); DB._db.exec("DELETE FROM ai_usage");
  const d = new Date().toISOString().slice(0, 10);
  DB._db.prepare("INSERT INTO ai_usage (day, provider, model, requests, errors, ms_total, tokens_in, tokens_out, neurons) VALUES (?, 'gemini', 'x', 450, 0, 0, 0, 0, 0), (?, 'workers', 'y', 40, 0, 0, 0, 0, 7000)").run(d, d);
  const u0 = used(), calls0 = aiCalls;
  plan = [{ sse: ["must not be used"] }]; sent = [];
  ev5 = await ask({ question: "What is renin?" }, envV14, "student");
  const er = ev5.find((e) => e.error);
  ok(sent.length === 0 && aiCalls === calls0 && er && er.error === "ai_quota" && /انتهت الحصة المجانية/.test(er.message), "كل المزوّدين بلغوا حدهم ← لا طلب لأي مزوّد، ورسالة «انتهت الحصة المجانية»");
  ok(used() === u0, "ولا يُخصم السؤال من حصة الطالب");
  DB._db.exec("DELETE FROM ai_usage"); clearCool();
  plan = [{ status: 429, body: "{}" }, { status: 429, body: "{}" }]; sent = [];
  ev5 = await ask({ question: "What is renin?" }, { ...envV14, AI: { run: async () => { throw new Error("workers down"); } } }, "student");
  ok(ev5.find((e) => e.error).error === "ai_failed" && used() === u0, "عطل حقيقي (لا نفاد حصة) ← «حاول بعد قليل» دون خصم");
  clearCool(); DB._db.exec("DELETE FROM ai_usage");
}

// الأمان: صلاحيات الطالب
{
  const call = (path, role, init = {}, id = 2) => handleAssistant(new Request("https://m.test" + path, init), envV14, { currentUser: async () => ({ id, role }), now: () => t, fetch: fetchMock });
  ok((await call("/api/assistant/eval?set=medtargets", "student", { method: "POST" })).status === 403 && (await call("/api/assistant/eval?set=med&target=gemini-lite", "student", { method: "POST" })).status === 403, "الطالب لا يشغّل مقارنة النماذج");
  ok((await call("/api/assistant/kb", "student")).status === 403 && (await call("/api/assistant/kb/sync", "student", { method: "POST" })).status === 403, "ولا يرى الفهرس ولا يعيد بناءه");
  const conv = DB._db.prepare("SELECT id FROM ai_conversations WHERE user_id = 1 LIMIT 1").get();
  ok(conv && (await call("/api/assistant/conversations/" + conv.id, "student")).status === 404, "ولا يقرأ محادثة طالب آخر");
  const xo = await handleAssistant(new Request("https://m.test/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json", origin: "https://evil.test" }, body: JSON.stringify({ question: "hi" }) }), envV14, { currentUser: async () => ({ id: 1, role: "student" }), now: () => t, fetch: fetchMock });
  ok(xo.status === 403, "طلب من موقع آخر يُرفض");
  plan = [{ sse: ["ok"] }]; sent = [];
  await ask({ question: "What is renin?", kmode: "source", v14: true }, env, "student");
  ok(sent.length === 1 && !/Knowledge mode/.test(sys()), "الطالب لا يفتح المساعد الجديد لنفسه بحقل في الطلب");
  plan = [{ sse: ["ok"] }]; sent = [];
  await ask({ question: "What is renin?", kmode: "<script>x</script>" }, envV14, "student");
  ok(/Knowledge mode: Medixa sources \+ medical knowledge/.test(sys()) && !/script/.test(sys()), "وضع غير معروف ← الافتراضي، ولا يدخل نص الطالب في التعليمات");
}

// مقارنة النماذج على أسئلة طبية بإجابات معروفة
{
  ok(MED_SET.length === 8 && MED_SET.every((m) => /^[A-E]$/.test(m.key)) && MED_TARGETS.some((x) => x.model === "@cf/openai/gpt-oss-120b"), "8 أسئلة بإجابات معروفة ومرشحون من Workers AI وGemini");
  ok(gradeMcq("**B) Right coronary artery**", "B") && gradeMcq("The answer is C.", "C") && !gradeMcq("A) wrong", "B") && !gradeMcq("", "A"), "التصحيح الآلي يقرأ الحرف الأول");
  const sk = await runMedTarget(env, { id: 1 }, { now: t, fetch: fetchMock, origin: "https://m.test" }, "groq-gpt-oss-120b");
  ok(sk.ok && /no GROQ_API_KEY/.test(sk.skipped), "مزوّد بلا مفتاح يُتخطّى ولا يُدّعى");
  clearCool(); DB._db.exec("DELETE FROM ai_usage");
  plan = [{ sse: ["**B) Right coronary artery** — inferior leads."] }, { sse: ["C) Metformin"] }]; sent = [];
  const mr = await runMedTarget(env, { id: 1, role: "admin" }, { now: t, fetch: fetchMock, origin: "https://m.test", n: 2 }, "gemini-lite");
  ok(mr.ok && mr.total === 2 && mr.correct === 2 && sent.every((x) => x.body.model === "gemini-flash-lite-latest") && /Knowledge mode: general medical knowledge/.test(sent[0].body.messages[0].content), "كل نموذج وحده، بوضع «المعرفة الطبية»، والنتيجة تُحسب");
  DB._db.exec("DELETE FROM ai_usage");
}

// أداة المقارنة بعد فحص 23 ديسمبر: المصحّح، ونسبة الجواب إلى النموذج الصحيح، وسؤال واحد لكل طلب
{
  ok(["**B**\n- Leads", "C  \n\nMetformin", "C. **Metformin**", "D    **Explanation", "(E) High", "A) Vibrio", "**A) GFR**", "Answer: B", "The answer is C.", "الجواب: D"].map(mcqLetter).join("") === "BCCDEAABCD", "المصحّح يقرأ الحرف بكل الصيغ التي ظهرت في الفحص الحقيقي");
  ok(mcqLetter("A patient with…") === null && mcqLetter("") === null, "ولا يقرأ أول كلمة إنجليزية حرفاً");
  ok(MED_HARD.length === 8 && MED_HARD.filter((x) => /[\u0600-\u06FF]/.test(x.q)).length === 2 && new Set(MED_HARD.map((x) => x.key)).size >= 4, "8 أسئلة أصعب، منها سؤالان بالعربية، والإجابات موزعة");
  ok(!MED_TARGETS.some((x) => /qwen3-30b|deepseek/.test(x.model)) && ["@cf/openai/gpt-oss-20b", "@cf/google/gemma-4-26b-a4b-it", "@cf/meta/llama-4-scout-17b-16e-instruct", "@cf/qwen/qwen3.8-27b"].every((m) => MED_TARGETS.some((x) => x.model === m && x.run)) && MED_TARGETS.find((x) => /qwen3\.8/.test(x.model)).limit === 4, "النماذج التي طلبها محمد في التشغيل، بلا النموذج الموقوف، وQwen 3.8 بأسئلة أقل لغلائه");
  ok(JSON.stringify(workersParams("@cf/google/gemma-4-26b-a4b-it")) === '{"chat_template_kwargs":{"enable_thinking":false}}' && workersParams("@cf/qwen/qwen3.8-27b").reasoning_effort === "low" && !Object.keys(workersParams("@cf/openai/gpt-oss-120b")).length, "Gemma 4 بلا تفكير طويل، وQwen 3.8 بتفكير قليل، والباقي كما هو");
  ok(!workersModels({}).some((m) => /llama-3\.1-8b-instruct-fp8$/.test(m)) && workersModels({}).includes("@cf/openai/gpt-oss-20b"), "لا نموذج أوقفته Cloudflare في قائمة الاحتياط");
  const rl = await medRunList(env, "hard");
  ok(/\(Arabic\)/.test(rl[0].area) && /\(Arabic\)/.test(rl[1].area) && rl.filter((x) => x.level === "hard").length === 8 && rl.every((x) => x.level !== "basic"), "تشغيل اليوم: الصعبة (العربية أولاً) وأسئلة المحاضرات");
  ok(workersModels({ CF_AI_MODEL: "@cf/x", CF_AI_STRICT: "1" }).join() === "@cf/x" && workersModels({ CF_AI_MODEL: "@cf/x" }).length === 3, "في المقارنة: نموذج Workers المطلوب وحده بلا احتياطي");
  ok(!providerChain({ AI, GEMINI_API_KEY: "g", AI_PROVIDERS: "gemini", WORKERS_CHAT: "0" }).some((p) => p.name === "workers") && providerChain({ AI, GEMINI_API_KEY: "g", AI_PROVIDERS: "gemini" }).some((p) => p.name === "workers"), "وGemini بلا Workers خلفه في المقارنة فقط");
  ok(servedMatches({ provider: "gemini", model: "gemini-flash-latest" }, { via: "workers", model: "@cf/openai/gpt-oss-120b" }) === false && servedMatches({ provider: "gemini", model: "gemini-flash-lite-latest" }, { via: "gemini", model: "gemini-3.5-flash-lite" }) && !servedMatches({ provider: "gemini", model: "gemini-flash-latest" }, { via: "gemini", model: "gemini-3.5-flash-lite" }) && !servedMatches({ provider: "workers", model: "@cf/qwen/qwen3-30b-a3b-fp8" }, { via: "workers", model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast" }), "جواب نموذج آخر لا يُنسب إلى المطلوب");
  const qs = await medQuestions(env);
  ok(qs.length >= 16 && qs.slice(0, 16).every((x) => x.level === "basic" || x.level === "hard"), "16 سؤالاً طبياً ثم أسئلة من المحاضرات المفهرسة");
  clearCool(); DB._db.exec("DELETE FROM ai_usage");
  plan = [{ sse: ["**D**\n- Hypercalcemia with low PTH…"], model: "gemini-3.5-flash-lite" }]; sent = [];
  const one = await runMedTarget(env, { id: 1, role: "admin" }, { now: t, fetch: fetchMock, origin: "https://m.test", qid: "hard-myeloma" }, "gemini-lite");
  ok(one.ok && one.total === 1 && one.items[0].id === "hard-myeloma" && one.items[0].correct && one.items[0].matched && sent.length === 1, "سؤال واحد لكل طلب (رقمه في الرابط)، ويُصحّح «**D**»");
  plan = [{ status: 500, body: "{}" }, { status: 500, body: "{}" }]; sent = []; const c0 = aiCalls;
  const miss = await runMedTarget(env, { id: 1, role: "admin" }, { now: t, fetch: fetchMock, origin: "https://m.test", q: "0" }, "gemini-flash");
  ok(aiCalls === c0 && miss.items[0].correct === false && miss.answered === 0, "Gemini يتعطل في المقارنة ← لا يجيب Workers بدلاً منه، ولا يُحسب صحيحاً");
  clearCool(); DB._db.exec("DELETE FROM ai_usage");
}

// فحص 23 ديسمبر الثاني: نموذجان رجع لهما الخادم بصفحة خطأ فلم يُعرف السبب
{
  const adm = (path, e = env) => handleAssistant(new Request("https://m.test" + path, { method: "POST", headers: { origin: "https://m.test" } }), e, { currentUser: async () => ({ id: 1, role: "admin" }), now: () => t, fetch: fetchMock });
  const only = await (await adm("/api/assistant/eval?set=medtargets&only=workers-qwen3.8-27b,workers-llama-4-scout")).json();
  ok(only.ok && only.targets.map((x) => x.id).sort().join() === "workers-llama-4-scout,workers-qwen3.8-27b", "only= يفحص النموذجين المطلوبين وحدهما");
  const allT = await (await adm("/api/assistant/eval?set=medtargets")).json();
  ok(allT.targets.length === MED_TARGETS.filter((x) => x.run).length, "وبلا only تبقى قائمة اليوم كما هي");
  const boom = { ...env }; Object.defineProperty(boom, "AI", { get() { throw new Error("binding exploded"); }, enumerable: true });
  const ex = await adm("/api/assistant/eval?set=med&target=workers-llama-4-scout&qid=hard-ppv", boom);
  const exj = await ex.json();
  ok(ex.headers.get("content-type").includes("json") && exj.ok === false && exj.error === "exception" && /binding exploded/.test(exj.message), "خطأ غير متوقع يعود نصاً مقروءاً بسببه، لا صفحة خطأ");
  const ui = readFileSync(new URL("../site/js/ai-chat.js", import.meta.url), "utf8");
  ok(/function postRaw/.test(ui) && /"HTTP " \+ r\.status/.test(ui) && /only=/.test(ui), "الواجهة تعرض رقم HTTP وأول النص حين لا يكون الرد مقروءاً، وتقبل ?cmp=");
}

// «الأسئلة الأصعب» (23 ديسمبر): لكل سؤال مفتاح ومصدر وحساب، وخيارات A إلى E، وأسئلة المحاضرات تحمل المادة
ok(TRAP_SET.length === 20 && new Set(TRAP_SET.map((x) => x.id)).size === 20 && TRAP_SET.every((x) => /^[A-E]$/.test(x.key) && x.src && x.why && [...x.q.matchAll(/ ([A-E])\) /g)].map((m) => m[1]).join("") === "ABCDE"), "الأسئلة الأصعب: مفتاح ومصدر وحساب وخمسة خيارات لكل سؤال");
ok(TRAP_SET.filter((x) => x.lec).every((x) => x.course) && TRAP_SET.filter((x) => /Arabic/.test(x.area)).length >= 5 && TRAP_SET.filter((x) => x.lec).length === 5, "فيها أسئلة عربية وأسئلة من محاضراته");
ok((await medRunList({ DB }, "trap")).every((x) => x.level === "trap") && (await medRunList({ DB }, "trap")).length === 20, "مستوى trap في قائمة التشغيل");
ok(trapLetter("1.5 x 12 + 8 = 26; measured 34 is higher.\n**B) Metabolic acidosis with a coexisting respiratory acidosis**\nA is wrong") === "B" && trapLetter("الحساب: 650 × 0.2 = 130\nB\nلأن") === "B" && trapLetter("Absolute risk reduction 4%.\nThe correct answer is D (25).") === "D" && trapLetter("A patient like this…\nE") === "E", "الحرف بعد سطر الحساب يُقرأ صحيحاً");
console.log("assistant v12 check: " + n + " ok");

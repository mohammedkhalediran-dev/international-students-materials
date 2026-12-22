// node --no-warnings tests/assistant_v12_check.mjs — v12 (المشرف أولاً): أصل مشكلة 22 ديسمبر.
// 1) «هلو» ثم «عربي» ثم «تكلم عربي» أُجيبت كلها بالإنجليزية: قائمة كلمات خمّنت اللغة، وذيل «(Answer in English.)» ألصق برسالته فغلب طلبه.
// 2) Gemini لم يجب ولا مرة: مهلة 12 ثانية واحدة تشمل نموذجيه معاً، فإن تأخر الأول قُطع كل شيء ولم يُجرَّب Flash-Lite، وانتهى كل سؤال عند Workers AI.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant, languageRule, FORMAT_V12, TOOL_INTENT, TOOL_INTENT_V12, PLATFORM_RE, PLATFORM_RE_V12, isSmallTalk, resetCooling } from "../functions/_lib/assistant.js";
import { runProbe, CHECK } from "../functions/_lib/assistant-eval.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0025_assistant_kb", "0027_ai_conversations", "0028_kb_meta", "0030_kb_vec", "0031_ai_conv_pin", "0036_ai_eval_runs"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));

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
const env = { DB, AI, GEMINI_API_KEY: "g", DAILY_QUOTA_UNITS: "50", AI_FIRST_BYTE_MS: "150" };
const lastMeta = () => JSON.parse(DB._db.prepare("SELECT meta FROM ai_messages WHERE role='assistant' ORDER BY id DESC LIMIT 1").get().meta || "{}");
const text = (ev) => ev.filter((e) => typeof e.d === "string").map((e) => e.d).join("");

// 1) Flash لا يرسل شيئاً ← يُجرَّب Flash-Lite بمهلته الخاصة ويجيب (قبلها: لا Lite أبداً، والجواب من Workers)
resetCooling(); aiCalls = 0;
plan = [{ hang: true }, { sse: ["أهلاً! كيف أساعدك؟"], model: "gemini-3.5-flash-lite" }]; sent = [];
let ev = await ask({ question: "هلو" }, env);
ok(sent.length === 2 && sent[0].body.model === "gemini-flash-latest" && sent[1].body.model === "gemini-flash-lite-latest", "تأخّر Flash ← Flash-Lite بالمفتاح نفسه");
ok(text(ev) === "أهلاً! كيف أساعدك؟" && ev.find((e) => e.done).via === "gemini", "الجواب من Gemini لا من الاحتياط");
let meta = lastMeta();
ok(meta.v === 12 && meta.model === "gemini-3.5-flash-lite" && /no first byte/.test(meta.fails[0]) && meta.attempts.length === 2, "يُحفظ: النموذج الذي أجاب فعلاً، وسبب فشل ما قبله، ووقت كل محاولة");
ok(aiCalls === 0, "«هلو» بلا بحث ولا نموذج يترجم كلمات البحث");

// 2) اللغة من المحادثة: رسالة الطالب كما كتبها، والقاعدة تقول إن طلبه يغلب الافتراضي
plan = [{ sse: ["حاضر، سأتكلم بالعربية."] }]; sent = [];
await ask({ question: "تكلم عربي", history: [{ role: "user", content: "هلو" }, { role: "assistant", content: "Hello! How can I help?" }] }, env);
ok(userText() === "تكلم عربي" && !/Answer in English/.test(JSON.stringify(sent[0].body.messages)), "لا ذيل «Answer in English» يغلب طلبه");
ok(sys().endsWith(languageRule("en") + "\n" + FORMAT_V12) && /switch at once and keep that language/.test(sys()) && /beats the default/.test(sys()), "طلب تغيير اللغة يغلب الافتراضي ويستمر في المحادثة");
ok(!/Write the whole answer in English, even when/.test(sys()) && !/Not covered by your uploaded lectures/.test(sys()), "لا قاعدة «كله بالإنجليزية مهما كتب» ولا سطر إلزامي في آخر كل جواب");
ok(sent[0].body.messages.length === 4 && sent[0].body.messages[1].content === "هلو", "المحادثة السابقة تصل كما هي");

// 3) الافتراضي للشرح: الإنجليزية، أو العربية لمن اختارها — بلا تخمين من الكلمات
plan = [{ sse: ["**Glomerular filtration** …"] }]; sent = [];
await ask({ question: "اشرح لي آلية الترشيح الكبيبي" }, env);
ok(/Default for medical explanations[^\n]*explain in English/.test(sys()) && userText() === "اشرح لي آلية الترشيح الكبيبي", "سؤال عربي بلا طلب لغة ← الافتراضي الإنجليزي في التعليمات، والرسالة كما هي");
plan = [{ sse: ["**Glomerular filtration**\nالترشيح…"] }]; sent = [];
await ask({ question: "اشرح لي آلية الترشيح الكبيبي", explain: "ar" }, env);
ok(/Default for medical explanations[^\n]*explain in Arabic/.test(sys()), "من اختار «العربية مع المصطلحات» ← الافتراضي عربي");

// 4) خطأ حقيقي من Gemini يُحفظ نصه (مثل اسم نموذج غير موجود أو مفتاح مرفوض)، ثم Lite، ثم Workers
resetCooling();
plan = [{ status: 404, body: '{"error":{"code":404,"message":"models/gemini-flash-latest is not found"}}' }, { status: 429, body: '{"error":{"code":429,"message":"quota"}}' }]; sent = [];
ev = await ask({ question: "What is the mechanism of action of metformin?" }, env);
meta = lastMeta();
ok(ev.find((e) => e.done).via === "workers" && meta.attempts.length === 3, "Flash 404 ← Lite 429 ← Workers");
ok(/HTTP 404 .*is not found/.test(meta.fails[0]) && /HTTP 429/.test(meta.fails[1]), "نص الخطأ الحقيقي محفوظ للتشخيص");
plan = [{ sse: ["ok"] }]; sent = [];
await ask({ question: "What is metformin?" }, env);
ok(sent.length === 1 && sent[0].body.model === "gemini-flash-latest", "النموذج الذي أعاد 429 يُتخطّى بضع دقائق، والآخر يُجرَّب");

// 5) الطالب على المسار القديم حتى يُفعَّل v12 للجميع
resetCooling();
plan = [{ sse: ["The nephron…"] }]; sent = [];
await ask({ question: "ما هي الكلية؟" }, { ...env, GEMINI_API_KEY: undefined, GROQ_API_KEY: "k" }, "student");
ok(/\(Answer in English\.\)$/.test(userText()), "الطالب: لا تغيير قبل التفعيل");
plan = [{ sse: ["الكلية…"] }]; sent = [];
await ask({ question: "ما هي الكلية؟" }, { ...env, GEMINI_API_KEY: undefined, GROQ_API_KEY: "k", ASSISTANT_V12: "1" }, "student");
ok(userText() === "ما هي الكلية؟" && /Language:/.test(sys()), "ASSISTANT_V12=1 يفعّله للجميع");

// 6) فحص النماذج: طلب صغير لكل نموذج، بالبث وبدونه، ونص الخطأ كما هو
resetCooling();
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
ok(CHECK[0].turns.join("|") === "هلو|عربي|تكلم عربي" && CHECK.reduce((s, c) => s + c.turns.length, 0) <= 14, "محادثته نفسها أول الفحص، وأقل من 15 طلباً");

console.log("assistant v12 check: " + n + " ok");

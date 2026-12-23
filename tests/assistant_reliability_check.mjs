// node --no-warnings tests/assistant_reliability_check.mjs — المساعد لا يعلق: حصة Gemini المجانية تنتهي ← Flash-Lite،
// المسار القديم (ASSISTANT_V12=0): ما زال طريق الرجوع للطلاب إن أُطفئ المساعد الجديد
// Workers AI المعلّق يُقطع بمهلة فيصل للطالب خطأ واضح بدل الانتظار بلا نهاية، والوكيل البطيء يتحوّل لجواب مباشر.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant, resetCooling, aiRun, TOOL_INTENT } from "../functions/_lib/assistant.js";
import { syncKb } from "../functions/_lib/kb.js";
import { searchWeb } from "../functions/_lib/agent.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0025_assistant_kb", "0027_ai_conversations", "0028_kb_meta", "0030_kb_vec", "0031_ai_conv_pin", "0032_ai_study"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
DB._db.prepare("INSERT INTO user_data(user_id,k,v,t) VALUES(1,'ms.sem','3',1)").run();
const enc = new TextEncoder();
const sseOf = (chunks) => new ReadableStream({ start(c) { for (const ch of chunks) c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: ch }] }) + "\n\n")); c.enqueue(enc.encode("data: [DONE]\n\n")); c.close(); } });
const calls = (...list) => [{ tool_calls: list.map(([name, args], i) => ({ index: i, id: "c" + i + name, type: "function", function: { name, arguments: JSON.stringify(args) } })) }];
let sent = [], plan = [];
const fetchMock = async (url, init) => {
  const body = JSON.parse(init.body); sent.push({ url, body });
  const step = typeof plan === "function" ? plan(body) : (plan.shift() || { status: 500 });
  if (step.status && step.status !== 200) return new Response("{}", { status: step.status });
  return new Response(sseOf(step.sse), { status: 200, headers: { "content-type": "text/event-stream" } });
};
const t = Date.UTC(2026, 11, 22, 10);
const ask = async (env, question) => {
  const req = new Request("https://m.test/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify({ stream: true, mode: "ask", question }) });
  const t0 = Date.now();
  const res = await handleAssistant(req, { ASSISTANT_V12: "0", ...env }, { currentUser: async () => ({ id: 1, role: "student" }), now: () => t, fetch: fetchMock });
  const ev = (await new Response(res.body).text()).split("\n\n").filter((l) => l.startsWith("data: ")).map((l) => JSON.parse(l.slice(6)));
  return { ev, ms: Date.now() - t0, text: ev.reduce((s, e) => (e.reset ? "" : s + (e.d || "")), "") };
};

// ---- Workers AI معلّق: مهلة ثم خطأ واضح، لا انتظار بلا نهاية
let aiCalls = 0;
const hungAI = { run: () => { aiCalls++; return new Promise(() => {}); } };
await assert.rejects(aiRun({ AI: hungAI }, "m", {}, 30), /workers timeout/);
ok(true, "aiRun يقطع Workers AI المعلّق");
resetCooling(); sent = []; plan = () => ({ status: 429 });
let r = await ask({ DB, GEMINI_API_KEY: "gk", AI: hungAI, AI_TIMEOUT_MS: "40", DAILY_QUOTA_UNITS: "50" }, "ما هو جهاز المتممة؟");
ok(r.ev.some((e) => e.error) && r.ms < 5000, "حصة Gemini منتهية وWorkers معلّق: خطأ واضح خلال ثوانٍ (" + r.ms + "ms)");
ok(aiCalls > 0 && sent.some((s) => s.body.model === "gemini-flash-lite-latest"), "جرّب Flash ثم Lite ثم Workers قبل الاستسلام");
ok(DB._db.prepare("SELECT used FROM ai_quota WHERE user_id = 1").get().used === 0, "الفشل لا يُخصم من حصة الطالب");

// ---- Flash انتهت حصته ← Flash-Lite يجيب داخل الوكيل نفسه (بالأدوات)
resetCooling(); sent = [];
plan = [{ status: 429 }, { sse: [{ content: "جواب من Lite" }] }];
r = await ask({ DB, GEMINI_API_KEY: "gk", DAILY_QUOTA_UNITS: "50" }, "اختبرني على المتممة");
ok(r.text === "جواب من Lite" && r.ev.find((e) => e.done).via === "gemini", "Lite يجيب حين تنتهي حصة Flash");
ok(sent[0].body.model === "gemini-flash-latest" && sent[1].body.model === "gemini-flash-lite-latest" && Array.isArray(sent[1].body.tools), "الوكيل ينتقل إلى Lite مع أدواته");
ok(sent[1].body.temperature === undefined && sent[1].body.max_tokens >= 4096, "Gemini بحرارته الافتراضية وحدّ يتسع للتفكير والجواب");
sent = []; plan = [{ sse: [{ content: "مرة ثانية" }] }];
r = await ask({ DB, GEMINI_API_KEY: "gk", DAILY_QUOTA_UNITS: "50" }, "سؤال ثانٍ");
ok(sent.length === 1 && sent[0].body.model === "gemini-flash-lite-latest" && r.text === "مرة ثانية", "السؤال التالي يذهب إلى Lite مباشرة بلا محاولة فاشلة");

// ---- الوكيل البطيء: يتوقف ويجيب مباشرة بلا أدوات
resetCooling(); sent = [];
plan = [{ sse: [{ content: "جواب مباشر" }] }];
r = await ask({ DB, GEMINI_API_KEY: "gk", AGENT_DEADLINE_MS: "-1", DAILY_QUOTA_UNITS: "50" }, "اختبرني على المتممة");
ok(r.text === "جواب مباشر" && sent.length === 1 && !sent[0].body.tools, "تجاوز الوكيل وقته ← جواب مباشر");

// ---- نبضة أثناء الانتظار الطويل لا تُفسد البث
resetCooling(); sent = [];
plan = [{ sse: calls(["list_lectures", {}]) }, { sse: [{ content: "تم" }] }];
r = await ask({ DB, GEMINI_API_KEY: "gk", DAILY_QUOTA_UNITS: "50" }, "ما محاضراتي؟");
ok(r.text === "تم" && r.ev.some((e) => e.step), "الأدوات تعمل كالمعتاد");

// ---- Groq: حدّه 429 ← llama-3.3-70b-versatile بالمفتاح نفسه، والتفكير القصير لنماذج gpt-oss فقط
resetCooling(); sent = [];
plan = [{ status: 429 }, { status: 429 }, { status: 429 }, { sse: [{ content: "من llama" }] }];
r = await ask({ DB, GEMINI_API_KEY: "gk", GROQ_API_KEY: "qk", AGENT: "0", DAILY_QUOTA_UNITS: "50" }, "سؤال");
ok(r.text === "من llama" && r.ev.find((e) => e.done).via === "groq", "Gemini وLite منتهيان ← Groq، وحدّه ← llama");
ok(sent.map((x) => x.body.model).join() === "gemini-flash-latest,gemini-flash-lite-latest,openai/gpt-oss-120b,llama-3.3-70b-versatile", "الترتيب: Flash ثم Lite ثم gpt-oss ثم llama");
ok(sent[2].body.reasoning_effort === "low" && sent[3].body.reasoning_effort === undefined && sent[3].body.temperature === 0.3, "reasoning_effort لنموذج gpt-oss وحده");

// ---- سؤال شرح وجد له البحث مقاطع قوية ← جواب مباشر بطلب واحد (أسرع ويوفّر الحصة)
const L = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const texts = { [L]: "### Page 1\nThe complement system is part of innate immunity. Complement proteins opsonize bacteria.\n### Page 2\nThe membrane attack complex C5b-9 lyses bacteria; complement deficiency causes recurrent infections." };
const manifest = [{ id: L, courseId: "medical-immunology", number: 5, title: "Complement", size: 10, kind: "file", type: "lecture" }];
await syncKb({ DB }, { now: t, deps: { manifest: async () => manifest, file: async (id) => new TextEncoder().encode(texts[id]).buffer, toText: async (_, b) => new TextDecoder().decode(b) }, maxDocs: 5 });
resetCooling(); sent = [];
plan = [{ sse: [{ content: "معقد الهجوم الغشائي يحلّ البكتيريا (م1، ص 2)." }] }];
r = await ask({ DB, GEMINI_API_KEY: "gk", DAILY_QUOTA_UNITS: "50" }, "what does the membrane attack complex C5b-9 do?");
ok(sent.length === 1 && !sent[0].body.tools && /Lecture excerpts:/.test(sent[0].body.messages[0].content) && r.ev.some((e) => e.sources), "مقاطع قوية ← جواب مباشر بطلب واحد مع المصادر");
sent = []; plan = [{ sse: calls(["make_quiz", { lecture: "L1" }]) }, { sse: [{ content: "تفضل" }] }];
r = await ask({ DB, GEMINI_API_KEY: "gk", DAILY_QUOTA_UNITS: "50" }, "اختبرني على membrane attack complex");
ok(Array.isArray(sent[0].body.tools), "طلب اختبار يبقى عند الوكيل بأدواته");
ok(TOOL_INTENT.test("لخص لي المحاضرة") && TOOL_INTENT.test("راجع أخطائي") && TOOL_INTENT.test("ماذا يسأل الأساتذة") && !TOOL_INTENT.test("ما هو جهاز المتممة؟") && !TOOL_INTENT.test("explain the nephron"), "التمييز بين سؤال الشرح وطلب الأداة");

// ---- مرجع عام مجاني (ويكيبيديا) حين لا تغطي المحاضرات السؤال
const wiki = async (u) => {
  if (/list=search/.test(u)) return new Response(JSON.stringify({ query: { search: [{ title: "Loop of Henle" }, { title: "Nephron" }] } }), { status: 200 });
  return new Response(JSON.stringify({ query: { pages: { 1: { title: "Loop of Henle", extract: "The loop of Henle is the portion of a nephron..." }, 2: { title: "Nephron", extract: "The nephron is the functional unit..." } } } }), { status: 200 });
};
const w = await searchWeb("loop of Henle", wiki);
ok(w.length === 2 && w[0].title === "Loop of Henle" && /portion of a nephron/.test(w[0].text), "searchWeb: عناوين وملخصات من ويكيبيديا");
ok((await searchWeb("x", async () => new Response("", { status: 503 }))).length === 0, "ويكيبيديا لا تعمل ← لا شيء بلا خطأ");

console.log("ASSISTANT RELIABILITY OK: " + n + " checks");
process.exit(0);

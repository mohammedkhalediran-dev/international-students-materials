// node --no-warnings tests/assistant_super_check.mjs — المرحلة الثالثة: الصور، أسئلة الأساتذة السابقة، ورقة المذاكرة، الأدوات المتوازية.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant } from "../functions/_lib/assistant.js";
import { syncKb, listDocs, searchKb } from "../functions/_lib/kb.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0025_assistant_kb", "0027_ai_conversations", "0028_kb_meta", "0030_kb_vec"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
DB._db.prepare("INSERT INTO user_data(user_id,k,v,t) VALUES(1,'ms.sem','3',1)").run();
const L = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", X = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const texts = {
  [L]: "### Page 1\nThe complement system is part of innate immunity.\n### Page 2\nThe membrane attack complex C5b-9 lyses bacteria.",
  [X]: "### Page 1\nQ1. Which complement component forms the membrane attack complex? a) C3a b) C5b-9 c) C1q d) IgM"
};
let manifest = [
  { id: L, courseId: "medical-immunology", number: 5, title: "Complement", size: 10, kind: "file", type: "lecture" },
  { id: X, courseId: "medical-immunology", number: 0, title: "Final 2025", size: 12, kind: "file", type: "exam" }
];
const deps = { manifest: async () => manifest, file: async (id) => new TextEncoder().encode(texts[id]).buffer, toText: async (_, b) => new TextDecoder().decode(b) };
const t = Date.UTC(2026, 11, 22, 10);
await syncKb({ DB }, { now: t, deps, maxDocs: 5 });

// ---- نوع الملف وأسئلة السنوات السابقة
ok((await listDocs({ DB }, ["medical-immunology"], 10, "exam")).map((r) => r.doc_id).join() === "u:" + X, "الأسئلة السابقة مميزة عن المحاضرات");
ok((await searchKb({ DB }, ["complement"], { utype: "exam" })).every((r) => r.docId === "u:" + X), "البحث في الأسئلة السابقة وحدها");
manifest[1] = { ...manifest[1], type: "lecture" };
await syncKb({ DB }, { now: t + 3 * 60000, deps });
ok(!(await listDocs({ DB }, null, 10, "exam")).length, "تغيير نوع الملف يسري");
manifest[1] = { ...manifest[1], type: "exam" };
await syncKb({ DB }, { now: t + 6 * 60000, deps });

// ---- مزوّد وهمي
const enc = new TextEncoder();
const sseOf = (chunks) => new ReadableStream({ start(c) { for (const ch of chunks) c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: ch }] }) + "\n\n")); c.enqueue(enc.encode("data: [DONE]\n\n")); c.close(); } });
const calls = (...list) => [{ tool_calls: list.map(([name, args], i) => ({ index: i, id: "c" + i + name, type: "function", function: { name, arguments: JSON.stringify(args) } })) }];
let sent = [], plan = [];
const fetchMock = async (url, init) => {
  const body = JSON.parse(init.body); sent.push({ url, body });
  const step = plan.shift() || { status: 500 };
  if (step.status && step.status !== 200) return new Response("{}", { status: step.status });
  if (step.json) return new Response(JSON.stringify({ choices: [{ message: { content: step.json } }] }), { status: 200 });
  return new Response(sseOf(step.sse), { status: 200, headers: { "content-type": "text/event-stream" } });
};
const env = { DB, ASSISTANT_SKILLS: "0", GROQ_API_KEY: "qk", DAILY_QUOTA_UNITS: "50" };
const ask = async (body, e = env) => {
  const req = new Request("https://m.test/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify({ stream: true, ...body }) });
  const res = await handleAssistant(req, e, { currentUser: async () => ({ id: 1, role: "student" }), now: () => t, fetch: fetchMock });
  if (res.headers.get("content-type").includes("json")) return { status: res.status, j: await res.json() };
  return (await new Response(res.body).text()).split("\n\n").filter(Boolean).map((l) => JSON.parse(l.replace(/^data: /, "")));
};
const answer = (ev) => { let s = ""; for (const e of ev) { if (e.reset) s = ""; if (e.d) s += e.d; } return s; };

// ---- ورقة المذاكرة + بحث الأسئلة السابقة معاً في خطوة واحدة (متوازية)
plan = [
  { sse: calls(["make_study_sheet", { lecture: "L1" }], ["search_past_questions", { query: "membrane attack complex" }]) },
  { json: "### Membrane attack complex\nالنطق: ممبرين-أتاك\nالشرح: يثقب جدار البكتيريا.\nحيلة الحفظ: خمسة إلى تسعة.\n(ص 2)" },
  { sse: [{ content: "هذه ورقة المذاكرة، وسؤال الدكتور عادةً عن C5b-9 (م2)." }] }
];
let ev = await ask({ question: "لخّص لي محاضرة complement وماذا يسأل الدكتور عنها" });
const sheet = ev.find((e) => e.sheet);
ok(sheet && /### Membrane attack complex/.test(sheet.sheet.text) && sheet.sheet.source.number === 5, "ورقة المذاكرة تظهر للطالب مباشرة مع مصدرها");
const sheetReq = sent.find((s) => !s.body.stream);
ok(/The term as written in the file/.test(sheetReq.body.messages[0].content) && /\[p\.2\]/.test(sheetReq.body.messages[0].content), "ورقة المذاكرة بطريقة الطالب ومن نص المحاضرة بصفحاتها");
const toolMsgs = sent.at(-1).body.messages.filter((m) => m.role === "tool");
ok(toolMsgs.length === 2 && /Past exam questions:/.test(toolMsgs[1].content) && /Final 2025/.test(toolMsgs[1].content) && !/lyses bacteria/.test(toolMsgs[1].content), "بحث الأسئلة السابقة لا يخلطها بالمحاضرات");
ok(ev.filter((e) => e.step && e.step.state === "run").length === 2 && answer(ev).includes("C5b-9"), "أداتان في خطوة واحدة ثم الجواب");

// ---- اختبار على نمط أسئلة الأساتذة
plan = [
  { sse: calls(["make_quiz", { lecture: "L1", style: "past", count: 3 }]) },
  { json: '{"items":[{"q":"Which forms the MAC?","options":["C3a","C5b-9","C1q","IgM"],"correct":1,"page":2,"why":"C5b-9"}]}' },
  { sse: [{ content: "بالتوفيق!" }] }
]; sent = [];
ev = await ask({ question: "اختبرني على complement مثل أسئلة الدكتور" });
const qreq = sent.find((s) => !s.body.stream);
ok(/أسئلة الأساتذة السابقة لهذه المادة/.test(qreq.body.messages[0].content) && /Q1\. Which complement component/.test(qreq.body.messages[0].content) && /على نمط/.test(qreq.body.messages[1].content), "الاختبار على نمط أسئلة الأساتذة ومن المحاضرة");
ok(ev.find((e) => e.quiz) && ev.find((e) => e.step && e.step.info && /نمط الأساتذة/.test(e.step.info)), "الواجهة ترى أن الأسئلة على نمط الأساتذة");

// ---- الصور
const IMG = "data:image/jpeg;base64," + Buffer.from("fakejpeg").toString("base64");
env.GEMINI_API_KEY = "gk";
plan = [{ sse: [{ content: "الجواب الصحيح b) C5b-9." }] }]; sent = [];
ev = await ask({ question: "ما الجواب؟", image: IMG });
const vreq = sent[0];
const last = vreq.body.messages.at(-1);
ok(vreq.url.includes("generativelanguage") && Array.isArray(last.content) && last.content[1].image_url.url === IMG && !vreq.body.tools, "الصورة تذهب لنموذج يرى الصور (Gemini) بلا أدوات");
ok(/The student attached an image/.test(vreq.body.messages[0].content) && answer(ev).includes("C5b-9"), "تعليمات قراءة الصورة والجواب");
delete env.GEMINI_API_KEY;
plan = []; sent = [];
let wcalls = [];
const AI = { async run(model, o) { wcalls.push({ model, o }); if (/scout/.test(model)) return { response: "من Workers" }; return { response: "x" }; } };
ev = await ask({ question: "اشرح الشكل", image: IMG }, { ...env, AI });
ok(sent.length === 0 && wcalls.some((w) => /llama-4-scout/.test(w.model) && Array.isArray(w.o.messages.at(-1).content)) && answer(ev) === "من Workers", "Groq النصي يُتجاوز، وWorkers AI يرى الصورة (llama-4-scout)");
let r = await ask({ question: "x", image: "data:image/gif;base64,AAAA" });
ok(r.status === 400 && r.j.error === "bad_image", "صورة غير مقبولة: 400");
r = await ask({ question: "x", image: "data:image/png;base64," + "A".repeat(1700000) });
ok(r.status === 400, "صورة كبيرة جداً: 400");
plan = [{ sse: [{ content: "x" }] }]; sent = [];
ev = await ask({ question: "x", image: IMG });
ok(ev.at(-1).error === "ai_failed", "لا مزوّد يرى الصور: رسالة خطأ واضحة لا جواب خاطئ");

// ---- ورقة مذاكرة لملف المحاضرة المختار (وضع sheet)
plan = [{ json: "### Opsonization\nالشرح: تغليف البكتيريا.\n(ص 3)" }]; sent = [];
r = await ask({ mode: "sheet", stream: false, courseName: "Immunology", pages: [{ p: 3, t: "Opsonization by C3b enhances phagocytosis." }] });
ok(r.status === 200 && r.j.mode === "sheet" && /Opsonization/.test(r.j.answer), "ورقة المذاكرة من الملف المختار");
ok(/Memory trick/.test(sent[0].body.messages[0].content) && /\[p\.3\] Opsonization/.test(sent[0].body.messages[0].content) && sent[0].body.max_tokens >= 3000, "تعليمات الورقة ونص الملف بصفحاته");
r = await ask({ mode: "sheet", stream: false });
ok(r.status === 400 && r.j.error === "no_lecture", "ورقة بلا محاضرة: يطلب اختيارها");

console.log("ASSISTANT SUPER OK: " + n + " checks");

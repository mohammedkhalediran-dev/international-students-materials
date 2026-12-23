// node --no-warnings tests/assistant_rag_check.mjs — المرحلة الرابعة: البحث الهجين (كلمات + معنى)، الاسترجاع الذي يصحّح نفسه،
// المسار القديم (ASSISTANT_V12=0): ما زال طريق الرجوع للطلاب إن أُطفئ المساعد الجديد
// الرفض الصريح عند ضعف الدليل، تدقيق أرقام المصادر، وخطة التعلّم (وضع المعلّم).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant, checkCitations, WEAK_NOTE, WEAK_NOTE_EN } from "../functions/_lib/assistant.js";
import { syncKb, kbStatus, vectorSearch, hybridSearch, retrieve, toBits, bitSim } from "../functions/_lib/kb.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0025_assistant_kb", "0027_ai_conversations", "0028_kb_meta", "0030_kb_vec"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
DB._db.prepare("INSERT INTO user_data(user_id,k,v,t) VALUES(1,'ms.sem','3',1)").run();

// ---- نموذج معنى وهمي: النصوص التي تذكر المفهوم نفسه (بأي لغة) تأخذ البصمة نفسها
const CONCEPTS = [/complement|membrane attack|المتممة|المتمم/i, /neutrophil|العدلات|phagocyt/i];
const pattern = (seed) => { const v = []; let x = seed * 2654435761 >>> 0; for (let i = 0; i < 1024; i++) { x = (x * 1103515245 + 12345) >>> 0; v.push((x >>> 16) & 1 ? 1 : -1); } return v; };
const P = CONCEPTS.map((_, i) => pattern(i + 7));
const hash = (s) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
let embedCalls = 0;
const embed = async (texts) => { embedCalls++; return texts.map((t) => { const i = CONCEPTS.findIndex((re) => re.test(t)); return i >= 0 ? P[i] : pattern(hash(t) + 99); }); };

ok(bitSim(new Uint8Array(Buffer.from(toBits(P[0]), "base64")), new Uint8Array(Buffer.from(toBits(P[0]), "base64"))) === 1, "بصمتان متطابقتان: تشابه 1");
const cross = bitSim(new Uint8Array(Buffer.from(toBits(P[0]), "base64")), new Uint8Array(Buffer.from(toBits(P[1]), "base64")));
ok(cross > 0.35 && cross < 0.65, "مفهومان مختلفان: تشابه قرب النصف");

// ---- الفهرس وبصمات المعنى
const L = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", M = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", X = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const texts = {
  [L]: "### Page 1\nThe complement system: C3 convertase.\n### Page 2\nThe membrane attack complex C5b-9 lyses bacteria.",
  [M]: "### Page 1\nNeutrophils perform phagocytosis in acute inflammation.",
  [X]: "### Page 1\nQ1. Which complement component forms the membrane attack complex? Q2. Complement C3 deficiency causes?"
};
let manifest = [
  { id: L, courseId: "medical-immunology", number: 5, title: "Complement system", size: 10, kind: "file", type: "lecture" },
  { id: M, courseId: "medical-immunology", number: 6, title: "Neutrophils", size: 10, kind: "file", type: "lecture" },
  { id: X, courseId: "medical-immunology", number: 0, title: "Final 2025", size: 12, kind: "file", type: "exam" }
];
const deps = { manifest: async () => manifest, file: async (id) => new TextEncoder().encode(texts[id]).buffer, toText: async (_, b) => new TextDecoder().decode(b), embed };
let t = Date.UTC(2026, 11, 22, 10);
const r1 = await syncKb({ DB }, { now: t, deps, maxDocs: 5 });
const st = await kbStatus({ DB });
ok(r1.embedded > 0 && st.vectors === st.chunks, "كل مقطع مفهرس له بصمة معنى");

// ---- سؤال عربي بلا أي كلمة إنجليزية يجد الشريحة الإنجليزية بالمعنى
const v = await vectorSearch({ DB }, "ما هو جهاز المتممة؟", { courses: ["medical-immunology"], embedFn: embed });
ok(v.length && v[0].docId === "u:" + L && v[0].number === 5, "البحث بالمعنى: عربي ← محاضرة إنجليزية");
const h = await hybridSearch({ DB }, { terms: ["المتممة"], query: "ما هو جهاز المتممة؟", courses: ["medical-immunology"], embedFn: embed });
ok(h.some((x) => x.docId === "u:" + L) && h.filter((x) => x.docId === "u:" + L).length <= 2, "البحث الهجين يجمع الكلمات والمعنى، مقطعان على الأكثر من الملف");
ok(!(await vectorSearch({ DB }, "complement", { courses: ["medical-immunology"], utype: "exam", embedFn: embed })).some((x) => x.docId !== "u:" + X), "البحث بالمعنى يحترم نوع الملف");
ok((await vectorSearch({ DB, KB_VECTORS: "0", AI: {} }, "complement", {})).length === 0, "KB_VECTORS=0 يوقف البحث بالمعنى");

// ---- حذف ملف يحذف بصماته
manifest = manifest.filter((e) => e.id !== M);
await syncKb({ DB }, { now: t += 3 * 60000, deps });
ok(DB._db.prepare("SELECT COUNT(*) AS n FROM kb_vec WHERE doc_id = ?").get("u:" + M).n === 0, "حذف الملف يحذف بصماته");
manifest.push({ id: M, courseId: "medical-immunology", number: 6, title: "Neutrophils", size: 10, kind: "file", type: "lecture" });
await syncKb({ DB }, { now: t += 3 * 60000, deps, maxDocs: 5 });

// ---- الاسترجاع الذي يصحّح نفسه: مرتّب وهمي يعطي درجة عالية لما يذكر complement
const rerankAI = (good) => ({
  async run(model, o) {
    if (/reranker/.test(model)) return { response: o.contexts.map((c, i) => ({ id: i, score: good.test(c.text) ? 3 : -6 })) };
    if (/bge-m3/.test(model)) return { data: await embed(o.text) };
    return { response: "" };
  }
});
const envR = { DB, AI: rerankAI(/complement/i) };
let expanded = 0;
const r2 = await retrieve(envR, { query: "innate immunity proteins", words: ["phagocytosis"], courses: ["medical-immunology"], expand: async () => { expanded++; return ["complement"]; } });
ok(expanded === 1 && r2.corrected && !r2.weak && r2.items[0].docId === "u:" + L && r2.items[0].score > 0.9, "نتيجة ضعيفة ← كلمات جديدة وبحث ثانٍ أفضل");
const r3 = await retrieve(envR, { query: "kidney", words: ["phagocytosis"], courses: ["medical-immunology"], expand: async () => [] });
ok(r3.weak && !r3.corrected && r3.items.length <= 2, "لا شيء أفضل ← ضعيف، ونُبقي مقطعين فقط");
const r4 = await retrieve(envR, { query: "complement", words: ["complement"], courses: ["medical-immunology"], expand: async () => { throw new Error("x"); } });
ok(!r4.weak && r4.items.every((x) => x.score >= 0.1), "نتيجة قوية: بلا إعادة بحث، والمقاطع غير المتصلة تُحذف");

// ---- تدقيق أرقام المصادر
const c1 = checkCitations("الجواب (م1، ص 2) وأيضاً (م7، ص 3) وفي عام 2020 [م9].", 2);
ok(c1.changed && !/م7|م9/.test(c1.text) && /\(م1، ص 2\)/.test(c1.text) && /2020/.test(c1.text) && c1.cited.has(1) && c1.cited.size === 1, "رقم مصدر مختلق يُحذف، والصحيح وسنة 2020 يبقيان");
ok(!checkCitations("بلا مصادر", 3).changed, "جواب بلا أرقام لا يتغير");

// ---- المعالج: ضعف الدليل يصل للنموذج، والمصادر بعد الجواب هي المذكورة فقط
const enc = new TextEncoder();
const sseOf = (chunks) => new ReadableStream({ start(c) { for (const ch of chunks) c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: ch }] }) + "\n\n")); c.enqueue(enc.encode("data: [DONE]\n\n")); c.close(); } });
const calls = (...list) => [{ tool_calls: list.map(([name, args], i) => ({ index: i, id: "c" + i + name, type: "function", function: { name, arguments: JSON.stringify(args) } })) }];
let sent = [], plan = [];
const fetchMock = async (url, init) => {
  const body = JSON.parse(init.body); sent.push({ url, body });
  const step = plan.shift() || { status: 500 };
  if (step.status) return new Response("{}", { status: step.status });
  return new Response(sseOf(step.sse), { status: 200, headers: { "content-type": "text/event-stream" } });
};
const ask = async (body, env) => {
  const req = new Request("https://m.test/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify({ stream: true, ...body }) });
  const res = await handleAssistant(req, { ASSISTANT_V12: "0", ...env }, { currentUser: async () => ({ id: 1, role: "student" }), now: () => t, fetch: fetchMock });
  return (await new Response(res.body).text()).split("\n\n").filter(Boolean).map((l) => JSON.parse(l.replace(/^data: /, "")));
};
const answer = (ev) => { let s = ""; for (const e of ev) { if (e.reset) s = ""; if (e.d) s += e.d; } return s; };
const envH = { DB, GROQ_API_KEY: "k", DAILY_QUOTA_UNITS: "50", AGENT: "0", AI: rerankAI(/zzzz/) };

plan = [{ sse: [{ content: "لم أجد هذا في محاضراتك المرفوعة." }] }];
await ask({ question: "what is the treatment of kidney stones phagocytosis" }, envH);
ok(!sent[0].body.messages[0].content.includes("Lecture excerpts:") && sent[0].body.messages[0].content.includes("Not covered by your uploaded lectures.") && !sent[0].body.messages[0].content.includes(WEAK_NOTE_EN), "الدليل ضعيف ← لا مقاطع ضعيفة ولا رفض، والجواب كامل ثم سطر «ليس من محاضراتك»");

envH.AI = rerankAI(/complement/i); sent = [];
plan = [{ sse: [{ content: "يكوّن C5b-9 معقد الهجوم (م1، ص 2) " }, { content: "ويثبّته C8 (م5، ص 9)." }] }];
let ev = await ask({ question: "what forms the membrane attack complex complement" }, envH);
ok(!sent[0].body.messages[0].content.includes(WEAK_NOTE) && !sent[0].body.messages[0].content.includes(WEAK_NOTE_EN), "دليل قوي ← بلا تعليمات الرفض");
const finalSrc = ev.filter((e) => e.sources).at(-1).sources;
ok(!/م5/.test(answer(ev)) && /\(م1، ص 2\)/.test(answer(ev)) && finalSrc.length === 1 && finalSrc[0].n === 1, "الرقم المختلق يُحذف والمصادر المعروضة هي المذكورة فقط");
const saved = DB._db.prepare("SELECT content, meta FROM ai_messages WHERE role='assistant' ORDER BY rowid DESC LIMIT 1").get();
ok(saved && !/م5/.test(saved.content) && JSON.parse(saved.meta).sources.length === 1, "المحفوظ في المحادثة هو الجواب المدقّق");

// ---- وضع المعلّم: خطة تغطي كل محاضرات المادة، ووزن أسئلة الأساتذة لكل محاضرة
envH.AGENT = "1"; sent = [];
plan = [
  { sse: calls(["make_study_plan", { course: "medical-immunology", days: 7 }]) },
  { sse: [{ content: "| اليوم | المحاضرات | المهمة |\n|---|---|---|\n| 1 | Complement system | قراءة |" }] }
];
ev = await ask({ question: "ابن لي خطة مذاكرة لمادة المناعة" }, envH);
const tool = sent.at(-1).body.messages.find((m) => m.role === "tool");
const compLine = tool.content.split("\n").find((l) => /Complement system/.test(l)), neutLine = tool.content.split("\n").find((l) => /Neutrophils/.test(l));
ok(tool && /7 days/.test(tool.content) && /cover EVERY lecture/.test(tool.content) && !/Final 2025 —/.test(tool.content), "الخطة تشمل المحاضرات كلها لا ملفات الأسئلة");
ok(Number(/mentions: (\d+)/.exec(compLine)[1]) > Number(/mentions: (\d+)/.exec(neutLine)[1]), "المحاضرة الأكثر وروداً في أسئلة الأساتذة تأخذ وزناً أكبر");
ok(ev.some((e) => e.step && e.step.label === "يبني خطة تعلّم" && e.step.state === "done") && /\| اليوم \|/.test(answer(ev)), "خطوة «يبني خطة تعلّم» ثم الجدول");
sent = []; plan = [{ sse: calls(["make_study_plan", { course: "nope" }]) }, { sse: [{ content: "ok" }] }];
await ask({ question: "خطة" }, envH);
ok(/Unknown course id/.test(sent.at(-1).body.messages.find((m) => m.role === "tool").content), "مادة غير معروفة: يطلب الرمز الصحيح");

// قاعدة لم يُطبَّق فيها 0031 (التثبيت) بعد: القائمة تعمل بلا عمود pinned
{
  const res = await handleAssistant(new Request("https://m.test/api/assistant/conversations", { headers: { origin: "https://m.test" } }), envH, { currentUser: async () => ({ id: 1, role: "student" }), now: () => t, fetch: fetchMock });
  const j = await res.json();
  ok(res.status === 200 && j.items.length >= 1 && j.items.every((x) => x.pinned === false), "القائمة تعمل قبل ترحيل التثبيت");
}

console.log("ASSISTANT RAG OK: " + n + " checks");

// node --no-warnings tests/assistant_kb_check.mjs — «ذاكرة» المساعد (فهرس المحاضرات الذاتي التحديث)، البحث قبل الجواب، والبث.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant, deltaOf } from "../functions/_lib/assistant.js";
import { syncKb, searchKb, splitPages, chunkPages, keywords, kbStatus, SITE_GUIDE } from "../functions/_lib/kb.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0025_assistant_kb"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
const put = (u, k, v) => DB._db.prepare("INSERT INTO user_data(user_id,k,v,t) VALUES(?,?,?,1)").run(u, k, JSON.stringify(v));
put(1, "ms.sem", 3);

// ---- تقسيم النص
const md = "# lecture.pdf\n## Contents\n### Page 1\nThe nephron is the functional unit of the kidney.\n### Page 2\nThe loop of Henle concentrates urine. " + "Sodium is reabsorbed. ".repeat(80) + "\n### Page 3\n\n";
const pages = splitPages(md);
ok(pages.length === 2 && pages[0].p === 1 && pages[1].p === 2 && !pages[0].t.includes("Contents"), "الصفحات من عناوين «Page N» والفارغة تُترك");
ok(splitPages("plain text without pages")[0].p === null, "نص بلا صفحات ← صفحة غير معروفة");
const chunks = chunkPages(pages);
ok(chunks.length >= 3 && chunks.every((c) => c.t.length <= 1101) && chunks.filter((c) => c.p === 2).length >= 2, "الصفحة الطويلة تُقسّم مقاطع");
ok(keywords("ما هي وظيفة loop of Henle في الكلية؟").join() === "وظيفة,loop,henle,الكلية", "كلمات البحث بلا كلمات شائعة");

// ---- المرفوعات الوهمية
let manifest = [
  { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", courseId: "kidney-physiology", number: 3, title: "Renal tubules", size: 100, kind: "file" },
  { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", courseId: "medical-immunology", number: 1, title: "Overview", size: 200, kind: "file" },
  { id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", courseId: "medical-immunology", number: 2, title: "Link only", kind: "link", url: "https://x.test" }
];
const texts = {
  "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa": md,
  "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb": "### Page 1\nInnate immunity includes neutrophils and macrophages.\n### Page 4\nAdaptive immunity: T cells and B cells produce antibodies."
};
let fails = new Set(), reads = 0;
const deps = {
  manifest: async () => manifest,
  file: async (id) => { reads++; if (fails.has(id)) throw new Error("boom"); return new TextEncoder().encode(texts[id]).buffer; },
  toText: async (name, buf) => new TextDecoder().decode(buf)
};
const env = { DB };
let t = Date.UTC(2026, 11, 21, 9);
let r = await syncKb(env, { now: t, deps, maxDocs: 1 });
ok(r.added === 2 && r.indexed.length === 1 && reads === 1, "أول مزامنة: ملفان جديدان (الرابط لا يُفهرس) وملف واحد يُقرأ");
ok((await syncKb(env, { now: t + 1000, deps })).skipped === "throttled", "المزامنة التالية تنتظر دقيقتين");
r = await syncKb(env, { now: t + 3 * 60000, deps });
ok(r.indexed.join() === "indexed" && reads === 2, "بعد المهلة يُفهرس الملف الثاني");
let st = await kbStatus(env);
ok(st.counts.indexed === 2 && st.chunks > SITE_GUIDE.length, "الحالة: ملفان مفهرسان ودليل الموقع");

let s = await searchKb(env, ["henle"]);
ok(s.length && s[0].courseId === "kidney-physiology" && s[0].page === 2 && s[0].number === 3, "البحث يجد المحاضرة والصفحة ورقم المحاضرة");
s = await searchKb(env, ["antibod"]);
ok(s[0] && s[0].page === 4, "البحث بالجذر (antibod* ← antibodies)");
s = await searchKb(env, ["henle"], { courses: ["medical-immunology"] });
ok(!s.some((x) => x.courseId === "kidney-physiology"), "تصفية حسب مواد كورس الطالب");
s = await searchKb(env, ["الدردشة"]);
ok(s[0] && s[0].courseId === "_site", "دليل الموقع قابل للبحث بالعربية");

// تعديل العنوان: لا إعادة قراءة. حذف: يُنسى.
manifest[0] = { ...manifest[0], title: "Renal tubules and loop", number: 4 };
r = await syncKb(env, { now: t + 6 * 60000, deps });
ok(r.updated === 1 && reads === 2 && (await searchKb(env, ["henle"]))[0].number === 4, "تعديل العنوان/الرقم يسري بلا إعادة قراءة الملف");
manifest = manifest.filter((e) => e.courseId !== "kidney-physiology");
r = await syncKb(env, { now: t + 9 * 60000, deps });
ok(r.removed === 1 && !(await searchKb(env, ["henle"])).length, "الملف المحذوف يُزال من الذاكرة");

// ملف يفشل: يعاد لاحقاً ثم يتوقف بعد 3 محاولات
manifest.push({ id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", courseId: "medical-immunology", number: 3, title: "Bad", size: 5, kind: "file" });
fails.add("dddddddd-dddd-4ddd-8ddd-dddddddddddd");
for (let i = 0; i < 4; i++) { t += 60 * 60000; await syncKb(env, { now: t, deps, force: true }); }
st = await kbStatus(env);
ok(st.counts.failed === 1 && st.failed[0].error === "boom", "ملف تالف: 3 محاولات ثم «فشل» يظهر للمشرف");

// بلا جداول (قاعدة قديمة): لا ينكسر
ok((await syncKb({ DB: createMockD1() }, { deps, force: true })).error === "sync_failed", "بلا جداول الفهرس: لا استثناء");

// ---- السؤال: البحث قبل الجواب
const users = { 1: { id: 1, name: "س", role: "student" }, 9: { id: 9, name: "م", role: "admin" } };
let sent = [], plan = [];
const sseBody = (parts, breakAfter) => {
  const e = new TextEncoder(); let i = 0;
  return new ReadableStream({
    pull(c) {
      if (breakAfter !== undefined && i > breakAfter) { c.error(new Error("cut")); return; }
      if (i < parts.length) { c.enqueue(e.encode("data: " + JSON.stringify({ choices: [{ delta: { content: parts[i++] } }] }) + "\n\n")); return; }
      c.enqueue(e.encode("data: [DONE]\n\n")); c.close();
    }
  });
};
const fetchMock = async (url, init) => {
  const body = JSON.parse(init.body); sent.push({ url, body });
  const step = plan.shift() || { status: 500 };
  if (step.status !== 200) return new Response("{}", { status: step.status });
  if (step.sse) return new Response(sseBody(step.sse, step.cut), { status: 200, headers: { "content-type": "text/event-stream" } });
  return new Response(JSON.stringify({ choices: [{ message: { content: step.text } }] }), { status: 200 });
};
let fastCalls = 0;
const AI = { async run(model, o) { if (/8b-instruct-fast/.test(model)) { fastCalls++; return { response: "innate immunity neutrophils macrophages" }; } return { response: "workers" }; } };
const aenv = { DB, AI, GROQ_API_KEY: "qk", DAILY_QUOTA_UNITS: "50" };
const call = async (uid, body, path = "/api/assistant/ask", method) => {
  const req = new Request("https://m.test" + path, body === undefined ? { method: method || "GET", headers: { origin: "https://m.test" } } : { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify(body) });
  const waits = [];
  const res = await handleAssistant(req, aenv, { currentUser: async () => users[uid] || null, now: () => t, fetch: fetchMock, kbDeps: deps, waitUntil: (p) => waits.push(p) });
  return res;
};
const jcall = async (...a) => { const res = await call(...a); return { s: res.status, j: await res.json() }; };

plan = [{ status: 200, text: "المناعة الفطرية تشمل العدلات (م1، ص 1)" }]; sent = [];
let x = await jcall(1, { question: "ما هي المناعة الفطرية؟" });
const sys = sent[0].body.messages[0].content;
ok(fastCalls === 1, "سؤال عربي ← كلمات بحث إنجليزية من نموذج صغير سريع");
ok(sys.includes("مقتطفات من محاضرات المنصة") && sys.includes("[م1]") && /neutrophils/.test(sys) && sys.includes("(م2، ص 5)"), "المقتطفات وتعليمات ذكر المصدر في السياق");
ok(x.s === 200 && x.j.sources.length && x.j.sources[0].href === "course.html?id=medical-immunology#lec-1" && x.j.sources[0].page === 1, "المصادر مع رابط المحاضرة");
ok(sent[0].body.reasoning_effort === "low", "تفكير قصير لنموذج gpt-oss على Groq (أسرع)");

plan = [{ status: 200, text: "من الملف" }]; sent = []; fastCalls = 0;
x = await jcall(1, { question: "What are neutrophils?", pages: [{ p: 2, t: "Neutrophils are granulocytes" }] });
ok(!sent[0].body.messages[0].content.includes("مقتطفات من محاضرات المنصة") && x.j.sources.length === 0 && fastCalls === 0, "محاضرة مختارة: يجيب من ملفها فقط بلا بحث");

// ---- البث
const readStream = async (res) => {
  const txt = await new Response(res.body).text();
  return txt.split("\n\n").filter(Boolean).map((l) => JSON.parse(l.replace(/^data: /, "")));
};
plan = [{ status: 200, sse: ["المناعة ", "الفطرية ", "سريعة."] }];
let res = await call(1, { question: "neutrophils macrophages role", stream: true });
let ev = await readStream(res);
ok(res.headers.get("content-type").includes("text/event-stream"), "استجابة بث");
ok(ev[0].sources && ev.filter((e) => e.d).map((e) => e.d).join("") === "المناعة الفطرية سريعة." && ev.at(-1).done && ev.at(-1).via === "groq", "المصادر أولاً ثم الكلمات ثم النهاية");

const used0 = (await jcall(1, undefined, "/api/assistant/me")).j.quota.used;
aenv.GEMINI_API_KEY = "gk";
plan = [{ status: 200, sse: ["نص ", "ناقص"], cut: 0 }, { status: 200, sse: ["جواب ", "كامل"] }];
ev = await readStream(await call(1, { question: "neutrophils", stream: true }));
const iReset = ev.findIndex((e) => e.reset);
ok(iReset > 0 && ev.slice(iReset).filter((e) => e.d).map((e) => e.d).join("") === "جواب كامل" && ev.at(-1).via === "groq", "انقطاع المزوّد الأول: reset ثم التالي من البداية");
delete aenv.GEMINI_API_KEY;

const savedAI = aenv.AI; delete aenv.AI;
plan = [{ status: 500 }];
const before = (await jcall(1, undefined, "/api/assistant/me")).j.quota.used;
ev = await readStream(await call(1, { question: "neutrophils", stream: true }));
const after = (await jcall(1, undefined, "/api/assistant/me")).j.quota.used;
ok(ev.at(-1).error === "ai_failed" && after === before, "كل المزوّدين فشلوا: رسالة خطأ بلا خصم من الحصة");
aenv.AI = savedAI;
ok(used0 >= 1, "الحصة تُحسب مع البث");

plan = [{ status: 200, text: '{"items":[{"q":"a","a":"b","page":1}]}' }];
x = await jcall(1, { mode: "cards", stream: true, pages: [{ p: 1, t: "x" }] });
ok(x.s === 200 && x.j.items.length === 1, "البطاقات والأسئلة تبقى JSON حتى مع stream");

ok(deltaOf({ response: "a" }) === "a" && deltaOf({ choices: [{ delta: { content: "b" } }] }) === "b" && deltaOf({ choices: [{ delta: { reasoning: "x" } }] }) === "", "قراءة مقاطع Workers AI وOpenAI، وتجاهل التفكير الداخلي");

// ---- لوحة المشرف للذاكرة
ok((await jcall(1, undefined, "/api/assistant/kb")).s === 403, "حالة الذاكرة للمشرف فقط");
x = await jcall(9, undefined, "/api/assistant/kb");
ok(x.s === 200 && x.j.status.counts.indexed >= 1 && x.j.ai === true, "المشرف يرى الحالة");
manifest.push({ id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", courseId: "medical-immunology", number: 5, title: "Complement", size: 9, kind: "file" });
texts["eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee"] = "### Page 1\nThe complement system lyses bacteria.";
x = await jcall(9, undefined, "/api/assistant/kb/sync", "POST");
const reqSync = new Request("https://m.test/api/assistant/kb/sync", { method: "POST", headers: { origin: "https://m.test" } });
const r2 = await handleAssistant(reqSync, aenv, { currentUser: async () => users[9], now: () => t + 10, fetch: fetchMock, kbDeps: deps });
const j2 = await r2.json();
ok(j2.ok && (await searchKb(aenv, ["complement"])).length === 1, "«علّمه الآن» يفهرس الملف الجديد فوراً");

console.log("ASSISTANT KB OK: " + n + " checks");

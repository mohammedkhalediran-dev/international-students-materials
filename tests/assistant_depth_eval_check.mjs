// node --no-warnings tests/assistant_depth_eval_check.mjs — مقارنة العمق للمشرف (23 ديسمبر): هل الضعف في قواعدنا أم في النموذج؟
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant, resetCooling } from "../functions/_lib/assistant.js";
import { PLAIN_PROMPT, DEPTH_QS } from "../functions/_lib/assistant-eval.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0001_init", "0013_ai_chat", "0025_assistant_kb", "0027_ai_conversations", "0036_ai_eval_runs", "0039_ai_cooldown", "0040_ai_usage", "0042_ai_limits", "0043_ai_limit_requests"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
DB._db.exec("INSERT INTO kb_docs(doc_id, course_id, number, title, kind, status) VALUES('d3','physiology-kidney',3,'Renal Tubular Reabsorption and Secretion','lecture','done')");
const ins = DB._db.prepare("INSERT INTO kb_fts(body, title, doc_id, course_id, page) VALUES(?,?,?,?,?)");
ins.run("Remember that the glomerulus filters a large amount of fluid from the blood. " + "x".repeat(2000), "t", "d3", "physiology-kidney", 1);
ins.run("a 10% decrease in tubular reabsorption would increase urine volume almost 13-fold. " + "y".repeat(2000), "t", "d3", "physiology-kidney", 1);
ins.run("Page two: transcellular and paracellular routes.", "t", "d3", "physiology-kidney", 2);
const enc = new TextEncoder();
let sent = [];
const fetchMock = async (url, init) => {
  const body = JSON.parse(init.body); sent.push(body);
  return new Response(new ReadableStream({ start(c) { c.enqueue(enc.encode("data: " + JSON.stringify({ model: body.model, choices: [{ delta: { content: "شرح عميق " + sent.length } }] }) + "\n\n")); c.enqueue(enc.encode("data: [DONE]\n\n")); c.close(); } }), { status: 200, headers: { "content-type": "text/event-stream" } });
};
const AI = { run: async (model, input) => { sent.push({ model, messages: input.messages, workers: true }); return { response: "شرح Workers" }; } };
const env = { DB, AI, GEMINI_API_KEY: "g", AI_PROVIDERS: "gemini,workers", DAILY_QUOTA_UNITS: "30" };
let t = Date.UTC(2026, 11, 23, 23, 30);
const run = async (qs, role = "admin", e = env) => {
  const req = new Request("https://m.test/api/assistant/eval?set=depth&" + qs, { method: "POST", headers: { origin: "https://m.test" } });
  const res = await handleAssistant(req, e, { currentUser: async () => ({ id: role === "admin" ? 1 : 2, role }), now: () => (t += 1000), fetch: fetchMock });
  return { s: res.status, j: await res.json() };
};
const quota = () => DB._db.prepare("SELECT COALESCE(SUM(used),0) AS n FROM ai_quota").get().n;
resetCooling();
let r = await run("target=gemini-lite&variant=rules&qid=page1", "student");
ok(r.s === 403 && !sent.length, "الطالب لا يصل إلى مقارنة العمق");
r = await run("target=gemini-lite&variant=rules&qid=page1");
ok(r.j.ok && r.j.turns.length === 1 && /شرح عميق/.test(r.j.turns[0].a), "النموذج الخفيف بطريق الطالب نفسه");
const sys1 = sent[sent.length - 1].messages[0].content; if (process.env.DBG) console.log(JSON.stringify({m: sent[sent.length-1].model, teach: /Teaching depth/.test(sys1), p1: /\[ص 1\] Remember/.test(sys1), p2: /Page two/.test(sys1), n: sent.length, head: sys1.slice(0,200)}));
ok(/Teaching depth/.test(sys1) && /\[ص 1\] Remember that the glomerulus/.test(sys1) && !/Page two/.test(sys1) && sent[sent.length - 1].model === "gemini-flash-lite-latest", "بتعليماتنا كاملة وأول 3000 حرف من الصفحة 1 فقط، كما ترسلها الواجهة");
sent = [];
r = await run("target=workers-gpt-oss-120b&variant=plain&qid=page1");
const w = sent.find((x) => x.workers);
ok(r.j.ok && w && w.model === "@cf/openai/gpt-oss-120b" && w.messages[0].content.startsWith(PLAIN_PROMPT) && /13-fold/.test(w.messages[0].content) && /Page two/.test(w.messages[0].content) && !/Teaching depth/.test(w.messages[0].content), "النموذج القوي بتعليمات قصيرة والمحاضرة كلها، بلا قواعدنا");
ok(w.messages.length === 2 && w.messages[1].content === "اشرح لي الصفحة 1", "والسؤال نفسه");
sent = [];
r = await run("target=workers-gpt-oss-120b&variant=rules&qid=again");
ok(r.j.ok && r.j.turns.length === 2 && r.j.turns[1].q === "اعد الشرح" && sent.filter((x) => x.workers).length === 2, "السؤال الثاني: «اشرح لي الصفحة 1» ثم «اعد الشرح» (طلبان)");
ok(quota() === 0, "لا يُخصم شيء من حصة أي طالب أو من حصة المشرف");
const saved = DB._db.prepare("SELECT result FROM ai_eval_runs WHERE kind='depth'").all();
ok(saved.length === 3 && JSON.parse(saved[0].result).turns[0].a, "النتائج كاملة في ai_eval_runs");
r = await run("target=nope&variant=rules&qid=page1");
ok(!r.j.ok && r.j.error === "bad_request", "نموذج غير معروف: لا تشغيل");
// الحد اليومي
r = await run("target=gemini-lite&variant=rules&qid=page1", "admin", { ...env, DEPTH_DAILY: "3" });
ok(!r.j.ok && r.j.error === "depth_cap", "بعد الحد اليومي (DEPTH_DAILY): لا طلبات جديدة");
ok(DEPTH_QS.length === 2, "سؤالان من محادثات محمد");
console.log("ASSISTANT DEPTH EVAL OK: " + n + " checks");

// node --no-warnings tests/assistant_lang_check.mjs — لغة الجواب وجودته: سؤال إنجليزي ← جواب إنجليزي، قواعد المصطلحات في آخر التعليمات،
// صورة صفحة ← بلا تعليمات «لم أجد» وجواب أطول، و«كمل» أو «اريد مصطلحات انكليزية» بعد جواب انقطع ← متابعة للموضوع نفسه لا بحث جديد.
// يعيد حالة المستخدم في 22 ديسمبر: صورة صفحة من فسيولوجيا الكلية ثم طلب المصطلحات الإنجليزية.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant, answerRules, replyLangOf, isFollowUp, WEAK_NOTE, WEAK_NOTE_EN, systemPrompt } from "../functions/_lib/assistant.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0025_assistant_kb", "0027_ai_conversations", "0028_kb_meta", "0030_kb_vec"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
DB._db.exec(readFileSync(new URL("../migrations/0031_ai_conv_pin.sql", import.meta.url), "utf8"));

// ---- كشف لغة الجواب والمتابعة
const H = [{ role: "user", content: "اشرحلي بشكل عميق جدا هذا السكرين" }, { role: "assistant", content: "النقاط الرئيسية:\n- لماذا نحتاج الكلى؟\n- تنظ\n…" }];
ok(replyLangOf("What does the loop of Henle do?", "ar", []) === "en", "سؤال إنجليزي والواجهة عربية ← جواب إنجليزي");
ok(replyLangOf("اشرح الكلية بالإنجليزي", "ar", []) === "en", "«بالإنجليزي» صراحة ← إنجليزي");
ok(replyLangOf("اريد مصطلحات انكليزية طبية مو بس عربي اربط كل شي سوى", "ar", H) === "ar", "«مصطلحات انكليزية» ← شرح عربي مع المصطلحات، لا جواب إنجليزي كامل");
ok(replyLangOf("explain GFR بالعربي", "en", []) === "ar", "«بالعربي» صراحة ← عربي");
ok(isFollowUp("اريد مصطلحات انكليزية طبية مو بس عربي اربط كل شي سوى", H) && isFollowUp("كمل شرح", H) && isFollowUp("continue", H), "طلبات المتابعة تُعرف");
ok(!isFollowUp("ما وظيفة الكلية؟", H) && !isFollowUp("كمل شرح", []), "سؤال جديد، أو «كمل» بلا جواب سابق ← ليس متابعة");
ok(!systemPrompt("quiz", { lang: "ar", hasPages: true }).includes(answerRules("ar")), "الاختبار JSON بلا قواعد الكتابة");
ok(systemPrompt("ask", { lang: "ar" }).includes(answerRules("ar")) && systemPrompt("ask", { lang: "en" }).includes(answerRules("en")), "بلا rulesLast تبقى القواعد داخل التعليمات");

// ---- المعالج مع مزوّد وهمي
let t = Date.UTC(2026, 11, 22, 16);
const enc = new TextEncoder();
const sseOf = (chunks, finish) => new ReadableStream({ start(c) {
  for (const ch of chunks) c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: { content: ch } }] }) + "\n\n"));
  if (finish) c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: {}, finish_reason: finish }] }) + "\n\n"));
  c.enqueue(enc.encode("data: [DONE]\n\n")); c.close();
} });
let sent = [], plan = [];
const fetchMock = async (url, init) => {
  const body = JSON.parse(init.body); sent.push({ url, body });
  const step = plan.shift() || { status: 500 };
  if (step.status) return new Response("{}", { status: step.status });
  return new Response(sseOf(step.sse, step.finish), { status: 200, headers: { "content-type": "text/event-stream" } });
};
const ask = async (body, env) => {
  const req = new Request("https://m.test/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify({ stream: true, ...body }) });
  const res = await handleAssistant(req, env, { currentUser: async () => ({ id: 1, role: "student" }), now: () => (t += 60000), fetch: fetchMock });
  return (await new Response(res.body).text()).split("\n\n").filter(Boolean).filter((l) => l.startsWith("data:")).map((l) => JSON.parse(l.replace(/^data: /, "")));
};
const sys = () => sent[0].body.messages[0].content;
const env = { DB, GROQ_API_KEY: "k", GROQ_MODEL: "meta-llama/llama-4-scout-17b-16e-instruct", DAILY_QUOTA_UNITS: "50" };

// 1) سؤال مكتوب بالإنجليزية
plan = [{ sse: ["The loop of Henle concentrates urine."] }]; sent = [];
let ev = await ask({ question: "What does the loop of Henle do?", lang: "ar" }, env);
ok(sys().endsWith(answerRules("en")) && !sys().includes(answerRules("ar")), "سؤال إنجليزي ← قواعد الجواب الإنجليزي في آخر التعليمات، بلا القواعد العربية");
ok(ev.some((e) => e.done), "الجواب يكتمل");

// 2) سؤال عربي: قواعد المصطلحات الإنجليزية آخر ما يقرؤه النموذج
plan = [{ sse: ["**Nephron**\nالوحدة الوظيفية للكلية."] }]; sent = [];
await ask({ question: "ما هي الكلية ووظيفتها؟", lang: "ar" }, env);
ok(sys().endsWith(answerRules("ar")) && /سطر مستقل/.test(answerRules("ar")) && !/الجواب قصير/.test(answerRules("ar")), "سؤال عربي ← قاعدة «المصطلح الإنجليزي في سطر مستقل» في آخر التعليمات، بلا «الجواب قصير»");
ok(sent[0].body.max_tokens === 1800, "سؤال عادي ← 1800");

// 3) الدور الأول: صورة صفحة «اشرحلي بشكل عميق جدا» — والجواب طويل فيقطعه حد الكلمات
const q1 = "اشرحلي بشكل عميق جدا هذا السكرين الّي يخص مادة فسيولوجي اوف كيدني";
plan = [{ sse: ["هذا المقطع يخص فسيولوجيا الكلية.\n- لماذا نحتاج الكلى؟\n  - تنظ"], finish: "length" }]; sent = [];
ev = await ask({ question: q1, lang: "ar", image: "data:image/png;base64,iVBORw0KGgo=" }, env);
ok(!sys().includes(WEAK_NOTE) && !sys().includes(WEAK_NOTE_EN), "صورة ← بلا تعليمات «لم أجد» حتى لو ضعف البحث");
ok(/اشرح كل عنوان ونقطة فيها بالترتيب/.test(sys()) && sys().endsWith(answerRules("ar")), "صورة صفحة ← اشرح كل نقطة، ثم قواعد المصطلحات في الآخر");
ok(sent[0].body.max_tokens === 3000, "«بشكل عميق» أو صورة ← حد أعلى للجواب (3000)");
const done1 = ev.find((e) => e.done);
ok(done1 && done1.cut === 1, "قطعه حد الكلمات ← done يحمل cut فيظهر زر «أكمل الجواب»");
const row = DB._db.prepare("SELECT meta FROM ai_messages WHERE role='assistant' ORDER BY id DESC LIMIT 1").get();
const meta = JSON.parse(row.meta);
ok(meta.via === "groq" && /llama-4-scout/.test(meta.model) && meta.lang === "ar", "يُحفظ أي مزوّد ونموذج أجاب (للتشخيص)");

// 4) الدور الثاني كما حدث: الأول أوقفه الطالب فلم يُحفظ، والواجهة ترسل ما وصل منه في history
const partial = [{ role: "user", content: q1 }, { role: "assistant", content: "هذا المقطع يخص فسيولوجيا الكلية.\n- لماذا نحتاج الكلى؟\n- تنظ\n…" }];
const q2 = "اريد مصطلحات انكليزية طبية مو بس عربي اربط كل شي سوى";
plan = [{ sse: ["**Kidney**\nالكلية تنظم الماء والأملاح."] }]; sent = [];
ev = await ask({ question: q2, lang: "ar", history: partial }, env);
ok(sent.length === 1 && !sent[0].body.tools, "متابعة ← جواب مباشر بلا وكيل ولا بحث بالأدوات");
ok(!sys().includes(WEAK_NOTE) && /تعليمات على جوابك السابق/.test(sys()), "متابعة ← بلا «لم أجد»، ومعها: نفّذ الطلب على الموضوع نفسه");
const msgs = sent[0].body.messages;
ok(msgs.some((m) => m.role === "assistant" && /تنظ/.test(m.content)) && msgs.at(-1).content === q2, "الجواب الناقص يصل للنموذج قبل الطلب الجديد");
ok(sent[0].body.max_tokens === 3000, "إعادة الشرح كاملاً ← حد أعلى");

// 5) محادثة محفوظة + دور ناقص لم يُحفظ: يُضاف إلى الذاكرة كي تفهم «كمل» ما قبله
const conv = ev.find((e) => e.done).conversation;
ok(conv, "الدور الثاني حُفظ في محادثة");
const partial2 = [{ role: "user", content: "اشرح الترشيح الكبيبي" }, { role: "assistant", content: "**Glomerular Filtration**\nالترشيح الكبيبي هو\n…" }];
plan = [{ sse: ["يكمل الشرح."] }]; sent = [];
await ask({ question: "كمل", lang: "ar", conversation: conv, history: partial2 }, env);
const m2 = sent[0].body.messages;
ok(m2.some((m) => /Glomerular Filtration/.test(m.content)) && m2.some((m) => /Kidney/.test(m.content)), "«كمل» في محادثة محفوظة ← يرى المحفوظ والجزء الناقص معاً");
ok(/كمل» فأكمل من حيث توقف/.test(m2[0].content), "«كمل» ← أكمل من حيث توقف بلا تكرار");

// 6) «continue» بعد جواب عربي يكمل بالعربية
plan = [{ sse: ["تكملة."] }]; sent = [];
await ask({ question: "Continue from where you stopped", lang: "en", history: partial }, env);
ok(sys().endsWith(answerRules("ar")), "زر «أكمل الجواب» بواجهة إنجليزية بعد جواب عربي ← يكمل بالعربية");

console.log("PASS assistant language & follow-up: " + n + " checks");

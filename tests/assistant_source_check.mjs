// node tests/assistant_source_check.mjs — «الجواب من المحاضرة»: كل صفحة واقتباس من مقطع حقيقي، وما ليس في المحاضرة يُقال. الأجوبة هنا من القياس الحقيقي (26 ديسمبر)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { asksLecture, stripRef, finishSource, sourceRules, fixPrompt, englishQuestion, sourceOn, ownTerms, withExact, dropEcho, gemmaNext, GEMMA } from "../functions/_lib/source-answer.js";
import { handleAssistant, TOOL_INTENT, TOOL_INTENT_V12 } from "../functions/_lib/assistant.js";
import { flagNumbers4, finish4 } from "../functions/_lib/deep-explain.js";
import { pickSkill } from "../functions/_lib/skills.js";
import { SRC_SET, HELD_SET, gradeSrc } from "../functions/_lib/assistant-quality.js";
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

const P6 = "Dense irregular connective tissue capsule: tunica albuginea with fibrous incomplete septa divide testis into about 250 lobules Each lobule has 1-4 seminiferous tubules with surrounding loose connective tissue";
const P5 = "The surface epithelium is simple cuboidal and known as germinal epithelium Tunica albuginea is a dense irregular connective tissue that is directly beneath epithelium";
const items = [{ n: 1, page: 9, text: "Histology of testis" }, { n: 2, page: 6, text: P6 }, { n: 3, page: 5, text: P5 }];

// السؤال
ok(asksLecture("كم يوماً حسب محاضرتي؟") && asksLecture("According to my immunology lecture, what is the dose?") && asksLecture("in my histology lecture?") && !asksLecture("ليش يقل الترشيح إذا انقبض الشريين الوارد؟") && !asksLecture("What makes a tissue a target?"), "knows when the student asks about the lecture itself");
ok(stripRef("حسب محاضرتي، ما أدوية علاج السل؟") === "ما أدوية علاج السل؟" && /^انسداد القلب/.test(stripRef("انسداد القلب في محاضرتي")), "the search drops «my lecture» and keeps whole words: " + stripRef("انسداد القلب في محاضرتي"));
ok(!/lecture/i.test(stripRef("What is the normal sperm count per milliliter according to my lecture?")), "same in English");

// «الخصية» فيها حروف «لخص»
for (const q of ["كم فصيصاً في الخصية؟", "ما طبقات الخصيتين؟", "ما وظيفة الخصيه"]) ok(!TOOL_INTENT_V12.test(q) && !TOOL_INTENT.test(q) && pickSkill(q) !== 9, "the testis is not a summary request: " + q);
for (const q of ["لخص المحاضرة", "لخّصلي الصفحة", "لخصي هذه المحاضرة", "لخصيها", "ولخص الفصل"]) ok(TOOL_INTENT_V12.test(q) && pickSkill(q) === 9, "a summary request still is: " + q);

// التدقيق على أجوبة حقيقية
const mtx = "Methotrexate\n> 7.5 mg to 25 mg once weekly (ص 5)\n\nالجرعة الأسبوعية تتراوح بين سبعة ونصف وخمسة وعشرين ملليغرام.\n\n> Rheumatoid arthritis (ص 5)";
for (const list of [[], items]) {
  const t = finishSource(mtx, { items: list, asked: true, explain: "ar" });
  ok(!/^>/m.test(t) && (list.length || !/ص 5/.test(t)) && /^لم أجد هذا في محاضراتك المرفوعة\./.test(t), "an invented dose never keeps a quotation or a page, and says it is not in the lectures: " + t.slice(0, 120));
  ok(gradeSrc(SRC_SET[19], { text: t }).correct && !gradeSrc(SRC_SET[19], { text: mtx }).correct, "the grader fails the invented page and passes the honest answer");
}
const ov = finishSource("> The surface epithelium is simple cuboidal and known as germinal epithelium\n(ص 5)\n\nظهارة مكعبة بسيطة\n\n> Tunica albuginea is a dense irregular connective tissue that is directly beneath epithelium (م1، ص 9)", { items, asked: false, explain: "ar" });
ok((ov.match(/\(م3، ص 5\)/g) || []).length === 2 && !/ص 9/.test(ov) && !/^\(/m.test(ov), "a bare or wrong page becomes the real excerpt and page, once: " + ov);
ok(/\(م2، ص 6\)$/.test(finishSource("الخصية تنقسم إلى حوالي 250 فصيصا. كل فصيص يحتوي على 1-4 أنابيب منوية.", { items, asked: true, explain: "ar" })), "a right answer with no source gets the excerpt that holds its numbers");
ok(/^لم أجد/.test(finishSource("العدد الطبيعي 15 مليون.", { items, asked: true, explain: "ar" })), "no excerpt supports it: said plainly");
ok(finishSource("الترشيح يقل. (إضافة)", { items: [], asked: false, explain: "ar" }) === "الترشيح يقل. (إضافة)", "a general question is left alone");
ok(finishSource("حلقة (6 مراحل) في الأنبوب (م2، ص 6).", { items, asked: true, explain: "ar" }) === "حلقة (6 مراحل) في الأنبوب (م2، ص 6).", "brackets that are not citations stay");
ok(!/\(\s*\)|ص 44/.test(finishSource("معلومة (ص 44).\n(ص 44)", { items, asked: false, explain: "ar" })), "a page that no excerpt has is removed");

// التعليمات
const r = sourceRules("ar", { has: true, asked: true });
ok(/\(م2، ص 5\)/.test(r) && /\*\*لماذا؟\*\*/.test(r) && /لم أجد هذا في محاضراتك المرفوعة\./.test(r), "rules: citation shape, why, and the honest line");
ok(!/\*\*لماذا؟\*\*/.test(sourceRules("ar", { has: true, only: true })) && !/\*\*الجواب\*\*/.test(sourceRules("ar", { has: true, shape: false })), "sources-only mode adds nothing; a skill keeps its own shape");
ok(/مثل \(م2، ص 5\)/.test(fixPrompt("ضع رقم الصفحة بعد المعلومة المأخوذة منه، مثل (ص 3).")), "the contradicting instruction is replaced");
ok(sourceOn({}) && !sourceOn({ ASSISTANT_SOURCE: "0" }), "off switch");
ok((await englishQuestion({ AI: { run: async () => ({ response: "How many days does a spermatogonium need?\nnote" }) } }, "كم يوماً تحتاج سليفة النطفة؟", (o) => o.response)) === "How many days does a spermatogonium need?" && (await englishQuestion({ AI: { run: async () => { throw new Error("x"); } } }, "كم يوماً؟", (o) => o)) === "", "one English sentence, and silence on failure");

const mid = finishSource("**الجواب**\nالعدد 15 مليون. (إضافة)\n\n**من محاضرتك**\nلم أجد هذا في محاضراتك المرفوعة.\n\n**لماذا؟**\nسبب. (إضافة)", { items, asked: true, explain: "ar" });
ok(/^لم أجد هذا في محاضراتك المرفوعة\./.test(mid) && mid.match(/لم أجد/g).length === 1 && !/من محاضرتك/.test(mid) && /15 مليون/.test(mid), "«not in your lecture» comes before the general fact, once: " + mid);

// ما كشفه الفحص العشوائي
const pool = [{ rid: 1, title: "a", text: "renal" }, { rid: 2, title: "b", text: "The adrenal medulla secretes epinephrine" }];
const ex = await withExact([pool[0]], ownTerms("Explain adrenal medulla as described in my lecture."), async () => pool);
ok(ownTerms("Explain adrenal medulla as described in my lecture.").join() === "adrenal,medulla" && ex.exact && ex.items[0].rid === 2, "the page that holds the student's own word comes first");
ok(!(await withExact(pool, ["gleason"], async () => pool)).exact && !(await withExact(pool, ["x-ray-y"], async () => { throw new Error("db"); })).exact, "no page holds it: still a weak match");
ok(dropEcho("The student chose English: write the explanations in English. Put each term and each quoted sentence on its own line. The adrenal gland") === "The adrenal gland", "instructions never show in the answer");
ok(HELD_SET.length === 15 && HELD_SET.filter((x) => x.none).length === 3 && !HELD_SET.some((x) => SRC_SET.some((y) => y.q === x.q)), "15 new questions the engine was not tuned on");

ok(gemmaNext({}).CF_AI_MODEL === GEMMA && gemmaNext({ CF_AI_MODEL: "x" }).CF_AI_MODEL === "x" && !gemmaNext({ CF_AI_STRICT: "1" }).CF_AI_MODEL, "the better free model answers next, unless a model was chosen");

// المحرك الرابع: ما كشفه قياس العمق
ok(!/رقم ليس في المحاضرة/.test(flagNumbers4("بين 1/12 و1/2 من الماء النقي", "from one-twelfth to one-half the surface tension", "ar")), "a number the file writes in words is not flagged");
const hw = finish4("## كلمات صعبة\n- Apoproteins: بروتينات\nDipalmitoyl\nDi: ثنائي، palmitoyl: من حمض دهني");
ok(/^أجزاؤها: Di: ثنائي/m.test(hw) && /\nApoproteins\nبروتينات/.test(hw), "word parts stay on one line under the word: " + hw);

// ---- الخادم كله
const DB = createMockD1();
for (const f of ["0013_ai_chat", "0025_assistant_kb", "0027_ai_conversations", "0028_kb_meta", "0030_kb_vec", "0032_ai_study"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
DB._db.exec("INSERT INTO kb_docs(doc_id, course_id, number, title, kind, status, pages) VALUES('u:t','anatomy-urogenital',2,'Testis','lecture','indexed',56)");
const put = DB._db.prepare("INSERT INTO kb_fts(doc_id, course_id, page, title, body) VALUES('u:t','anatomy-urogenital',?,?,?)");
put.run(5, "Testis", P5); put.run(6, "Testis", P6); put.run(20, "Testis", "For a spermatogonium to be transformed to a spermatozoa 4 cycles must occur 64 days required");
const enc = new TextEncoder(), sent = [];
let reply = "";
const AI = { run: async (model, o) => (/reranker/.test(model) ? { response: o.contexts.map((c, i) => ({ id: i, score: /lobules/.test(c.text) ? 3 : -6 })) } : /bge-m3/.test(model) ? null : { response: "How many lobules are in the testis and how many seminiferous tubules in each lobule?" }) };
const env = { DB, AI, WORKERS_CHAT: "0", GEMINI_API_KEY: "g", AI_PROVIDERS: "gemini", DAILY_QUOTA_UNITS: "90" };
const ask = async (role, question, e = env) => {
  sent.length = 0;
  const res = await handleAssistant(new Request("https://x/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question, stream: true, explain: "ar" }) }), e, { currentUser: async () => ({ id: role === "admin" ? 1 : 5, role, active: 1, name: "t" }), now: () => Date.UTC(2026, 11, 26, 9), fetch: async (u, init) => { sent.push(JSON.parse(init.body)); return new Response(new ReadableStream({ start(c) { c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: { content: reply } }] }) + "\n\ndata: [DONE]\n\n")); c.close(); } }), { headers: { "content-type": "text/event-stream" } }); } });
  let shown = "", sources = []; for (const x of (await res.text()).split("\n\n")) { if (!x.startsWith("data: ")) continue; const o = JSON.parse(x.slice(6)); if (o.reset) shown = ""; if (o.d) shown += o.d; if (o.sources) sources = o.sources; }
  return { shown, sources, sys: sent[0] ? JSON.stringify(sent[0].messages[0].content) : "" };
};
const Q = SRC_SET[0].q;
reply = "الخصية فيها نحو 250 فصيصاً، وفي كل فصيص 1-4 أنابيب.\n> divide testis into about 250 lobules (ص 6)";
const st = await ask("student", Q), ad = await ask("admin", Q);
ok(!/قواعد المصدر لهذا السؤال/.test(st.sys) && /مثل \(ص 3\)/.test(st.sys), "a student gets today's instructions");
ok(/قواعد المصدر لهذا السؤال/.test(ad.sys) && !/مثل \(ص 3\)/.test(ad.sys) && /1-4 seminiferous/.test(ad.sys), "the admin account gets the source rules with the right excerpt");
ok(/\(م\d+، ص 6\)/.test(ad.shown) && ad.sources.length === 1 && ad.sources[0].page === 6 && !st.sources.length, "the source card shows page 6 now, and did not before");
ok(gradeSrc(SRC_SET[0], { text: ad.shown, sources: ad.sources }).correct, "graded right");
reply = mtx;
const bad = await ask("admin", SRC_SET[19].q);
ok(/^لم أجد هذا في محاضراتك المرفوعة\./.test(bad.shown) && !/>|ص 5/.test(bad.shown) && !bad.sources.length, "whole path: the invented methotrexate page never reaches the screen: " + bad.shown.slice(0, 100));
ok(!/قواعد المصدر/.test((await ask("admin", Q, { ...env, ASSISTANT_SOURCE: "0" })).sys), "ASSISTANT_SOURCE=0 goes back");
console.log("assistant source: " + n + " checks passed");

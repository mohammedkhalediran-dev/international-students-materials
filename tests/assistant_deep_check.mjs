// node --no-warnings tests/assistant_deep_check.mjs — «فكّر بعمق» (طلب محمد 23 ديسمبر: «كلاهما»)
// ثلاثة نماذج مجانية معاً على السؤال، ثم نموذج يجمع أجوبتها. للمشرف ومن في ASSISTANT_V14_USERS أولاً.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createMockD1 } from "./mock_d1.mjs";
import { handleAssistant, resetCooling } from "../functions/_lib/assistant.js";
import { runDeep, finalLetter, stripFinal, isMcq, deepEnv, DEEP_PROPOSERS, DEEP_JUDGE, proposerPrompt, judgePrompt } from "../functions/_lib/assistant-deep.js";

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// ---- أجزاء صغيرة
ok(finalLetter("...\nFINAL: C") === "C" && finalLetter("FINAL: A\nlater FINAL: (d)") === "D" && finalLetter("no letter") === null, "حرف الاختيار من السطر الأخير FINAL");
ok(stripFinal("Answer text.\nFINAL: B") === "Answer text." && stripFinal("**FINAL: C**") === "", "سطر FINAL لا يصل الطالب");
ok(isMcq("Which hormone? A) CRH B) TRH C) GnRH D) GHIH") && !isMcq("What is GFR?"), "يعرف سؤال الاختيار");
ok(DEEP_PROPOSERS.length === 3 && new Set(DEEP_PROPOSERS.map((p) => p.provider)).size === 2 && DEEP_PROPOSERS.every((p) => /lite|@cf\//.test(p.model)), "ثلاثة نماذج مجانية من مزوّدين اثنين");
const ew = deepEnv({ AI_PROVIDERS: "gemini,workers" }, DEEP_PROPOSERS[1]), eg = deepEnv({ AI_PROVIDERS: "gemini,workers" }, DEEP_PROPOSERS[0]);
ok(ew.AI_PROVIDERS === "workers" && ew.CF_AI_STRICT === "1" && ew.CF_AI_MODEL === "@cf/openai/gpt-oss-120b" && eg.AI_PROVIDERS === "gemini" && eg.GEMINI_MODEL === "gemini-flash-lite-latest" && eg.WORKERS_CHAT === "0", "كل نموذج وحده بلا احتياطي يُنسب إليه جواب غيره");
ok(/FINAL: B/.test(proposerPrompt("S", true)) && !/FINAL/.test(proposerPrompt("S", false)) && /Never mention tutors/.test(judgePrompt("S", false, ["a", "b"])) && /### Tutor 2\nb/.test(judgePrompt("S", false, ["a", "b"])), "تعليمات النماذج والجامع");

// ---- runDeep بنداءات وهمية
const call = (plan) => { const seen = []; return { seen, fn: async (env, messages, max, f, e, r, o) => { seen.push({ env, messages, o }); const k = env.AI_PROVIDERS === "workers" ? env.CF_AI_MODEL : env.GEMINI_MODEL || "chain"; const step = plan[k + (messages[0].content.includes("Three tutors") ? ":judge" : "")]; if (step instanceof Error) throw step; if (step == null) throw new Error("down"); return { text: step, model: k }; } }; };
const msgs = [{ role: "system", content: "RULES" }, { role: "user", content: "earlier" }, { role: "assistant", content: "old" }, { role: "user", content: "Which hormone stimulates TSH and prolactin? A) CRH B) Dopamine C) TRH D) GnRH" }];
let c = call({ "gemini-flash-lite-latest": "TRH acts on both.\nFINAL: C", "@cf/openai/gpt-oss-120b": "TRH\nFINAL: C", "@cf/google/gemma-4-26b-a4b-it": "Dopamine\nFINAL: B", "@cf/openai/gpt-oss-120b:judge": "TRH stimulates thyrotrophs and lactotrophs.\nFINAL: C" });
let d = await runDeep({ env: { AI_PROVIDERS: "gemini,workers" }, messages: msgs, streamChain: c.fn });
ok(c.seen.length === 4 && c.seen.slice(0, 3).every((x) => x.o.v14 === true && x.o.v12 === true && x.messages.length === 4 && x.messages[3].content === msgs[3].content && x.messages[0].content.startsWith("RULES")), "ثلاثة نداءات بالسياق نفسه (التعليمات والذاكرة والسؤال)، وكلها محسوبة في حدود المزوّدين");
ok(c.seen[3].messages[0].content.includes("### Tutor 3\nDopamine") && !c.seen[3].messages[0].content.includes("Dopamine\nFINAL"), "الجامع يرى الأجوبة الثلاثة بلا أسطر FINAL");
ok(d.answer === "TRH stimulates thyrotrophs and lactotrophs." && d.letter === "C" && d.agree === 2 && d.of === 3 && d.joined && d.models.map((m) => m.letter).join() === "C,C,B", "الجواب المجموع، و«اتفق نموذجان من 3» على حرفه");
c = call({ "gemini-flash-lite-latest": "TRH\nFINAL: C", "@cf/openai/gpt-oss-120b": "TRH\nFINAL: C", "@cf/google/gemma-4-26b-a4b-it": null, "chain:judge": "Chain judge.\nFINAL: C" });
d = await runDeep({ env: {}, messages: msgs, streamChain: c.fn });
ok(d.answer === "Chain judge." && d.of === 2 && d.agree === 2 && d.models[2].ok === false, "نموذج سقط والجامع سقط: يجمع المساعد العادي");
c = call({ "gemini-flash-lite-latest": "Only one.\nFINAL: D" });
d = await runDeep({ env: {}, messages: msgs, streamChain: c.fn });
ok(d.answer === "Only one." && d.of === 1 && !d.joined && c.seen.length === 3, "نموذج واحد أجاب: جوابه كما هو بلا جامع");
c = call({ "gemini-flash-lite-latest": "A\nFINAL: B", "@cf/openai/gpt-oss-120b": "B\nFINAL: C", "@cf/google/gemma-4-26b-a4b-it": "C\nFINAL: C", "@cf/openai/gpt-oss-120b:judge": "", "chain:judge": "" });
d = await runDeep({ env: {}, messages: msgs, streamChain: c.fn });
ok(d.answer === "B" && d.letter === "C" && d.agree === 2, "بلا جامع: جواب الأكثرية");
c = call({});
await assert.rejects(runDeep({ env: {}, messages: msgs, streamChain: c.fn }), /deep_no_answer/); n++;
c = call({ "gemini-flash-lite-latest": "GFR is 125.", "@cf/openai/gpt-oss-120b": "125 mL/min", "@cf/google/gemma-4-26b-a4b-it": "about 125", "@cf/openai/gpt-oss-120b:judge": "About 125 mL/min." });
d = await runDeep({ env: {}, messages: [{ role: "system", content: "S" }, { role: "user", content: "What is normal GFR?" }], streamChain: c.fn });
ok(d.answer === "About 125 mL/min." && d.agree === null && !d.mcq && !/FINAL/.test(c.seen[0].messages[0].content), "سؤال مفتوح: بلا حرف ولا عدّ اتفاق");

// ---- المعالج
const DB = createMockD1();
for (const f of ["0001_init", "0013_ai_chat", "0027_ai_conversations", "0039_ai_cooldown", "0040_ai_usage", "0042_ai_limits", "0043_ai_limit_requests"]) DB._db.exec(readFileSync(new URL("../migrations/" + f + ".sql", import.meta.url), "utf8"));
const enc = new TextEncoder();
let geminiReply = "Gemini: TRH.\nFINAL: C", fetched = [];
const fetchMock = async (url, init) => {
  const body = JSON.parse(init.body); fetched.push(body);
  const txt = /Three tutors/.test(body.messages[0].content) ? "Joined by chain.\nFINAL: C" : geminiReply;
  return new Response(new ReadableStream({ start(cc) { cc.enqueue(enc.encode("data: " + JSON.stringify({ model: body.model, choices: [{ delta: { content: txt } }] }) + "\n\n")); cc.enqueue(enc.encode("data: [DONE]\n\n")); cc.close(); } }), { status: 200, headers: { "content-type": "text/event-stream" } });
};
let aiSeen = [];
const AI = { run: async (model, input) => { aiSeen.push({ model, sys: input.messages[0].content }); if (/Three tutors/.test(input.messages[0].content)) return { response: "TRH stimulates both thyrotrophs and lactotrophs (judge).\nFINAL: C" }; return { response: model.includes("gemma") ? "Dopamine.\nFINAL: B" : "TRH.\nFINAL: C" }; } };
const env = { DB, AI, GEMINI_API_KEY: "g", AI_PROVIDERS: "gemini,workers", DAILY_QUOTA_UNITS: "5" };
let t = Date.UTC(2026, 11, 23, 23);
const ask = async (body, role = "admin", uid = role === "admin" ? 1 : 2, e = env) => {
  const req = new Request("https://m.test/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json", origin: "https://m.test" }, body: JSON.stringify({ stream: true, ...body }) });
  const res = await handleAssistant(req, e, { currentUser: async () => ({ id: uid, role }), now: () => (t += 1000), fetch: fetchMock });
  if (!/event-stream/.test(res.headers.get("content-type") || "")) return { status: res.status, j: await res.json() };
  return { status: res.status, ev: (await new Response(res.body).text()).split("\n\n").filter((l) => l.startsWith("data:")).map((l) => JSON.parse(l.replace(/^data: /, ""))) };
};
const used = (uid) => (DB._db.prepare("SELECT used FROM ai_quota WHERE user_id = ?").get(uid) || { used: 0 }).used;
const Q = "Which hypothalamic hormone stimulates both TSH and prolactin release? A) CRH B) Dopamine C) TRH D) GnRH E) GHIH";
resetCooling();
let r = await ask({ question: Q, deep: true }, "student");
ok(r.status === 403 && r.j.error === "not_allowed" && used(2) === 0 && !fetched.length && !aiSeen.length, "الطالب لا يصله التفكير العميق بعد، ولا يُخصم منه شيء");
r = await ask({ question: Q, deep: true });
const done = r.ev.find((e) => e.done), txt = r.ev.filter((e) => typeof e.d === "string").map((e) => e.d).join("");
ok(r.ev.some((e) => e.deep === "thinking") && /judge/.test(txt) && !/FINAL/.test(txt), "يعلن أنه يفكر، ثم يصل الجواب المجموع بلا سطر FINAL");
ok(done && done.via === "deep" && done.deep && done.deep.agree === 2 && done.deep.of === 3 && done.deep.joined && done.deep.models.length === 3, "ومعه ما حدث: اتفق نموذجان من 3");
ok(fetched.length === 1 && fetched[0].model === "gemini-flash-lite-latest" && aiSeen.filter((a) => !/Three tutors/.test(a.sys)).map((a) => a.model).sort().join() === "@cf/google/gemma-4-26b-a4b-it,@cf/openai/gpt-oss-120b" && aiSeen.filter((a) => /Three tutors/.test(a.sys)).length === 1, "ثلاثة نماذج (Gemini Lite وgpt-oss وGemma) ثم جامع واحد، بلا وكيل ولا نداءات أخرى");
ok(used(1) === 3 && done.quota && done.quota.used === 3, "الضغطة تُحسب 3 أسئلة من حصة اليوم");
const usage = Object.fromEntries(DB._db.prepare("SELECT provider || ':' || model AS k, requests FROM ai_usage").all().map((x) => [x.k, x.requests]));
ok(usage["deep:press"] === 1 && usage["gemini:gemini-flash-lite-latest"] === 1 && usage["workers:@cf/openai/gpt-oss-120b"] === 2 && usage["workers:@cf/google/gemma-4-26b-a4b-it"] === 1, "كل نداء يُعدّ في استهلاك مزوّده، والضغطة في عدّاد التفكير العميق اليومي");
const meta = JSON.parse(DB._db.prepare("SELECT meta FROM ai_messages WHERE role='assistant' ORDER BY id DESC LIMIT 1").get().meta || "{}");
ok(meta.deep && meta.deep.agree === 2 && meta.via === "deep", "المحادثة تحفظ أن الجواب من التفكير العميق");
// الحصة: بقي 2 من 5، والضغطة تحتاج 3
r = await ask({ question: Q, deep: true });
ok(r.status === 429 && r.j.error === "deep_quota" && /3 أسئلة/.test(r.j.message) && used(1) === 3, "الحصة لا تكفي: رسالة واضحة، ولا يُخصم شيء");
r = await ask({ question: "What is TRH?" });
ok(r.ev.find((e) => e.done) && used(1) === 4, "والسؤال العادي ما زال يعمل بسؤال واحد");
// فشل كل النماذج: تُرد الأسئلة الثلاثة
DB._db.exec("UPDATE ai_quota SET used = 0 WHERE user_id = 1"); resetCooling(); DB._db.exec("DELETE FROM ai_cooldown");
const envDown = { ...env, AI: { run: async () => { throw new Error("down"); } } };
geminiReply = ""; 
r = await ask({ question: Q, deep: true }, "admin", 1, envDown);
ok(r.ev.some((e) => e.error) && used(1) === 0, "كل النماذج فشلت: خطأ، وتُرد الأسئلة الثلاثة");
// نموذج واحد أجاب (كما حدث في فحص الموقع 24 ديسمبر): يُحسب سؤالاً واحداً، ويُحفظ سبب فشل الآخرَين
geminiReply = "Gemini: TRH.\nFINAL: C"; resetCooling(); DB._db.exec("DELETE FROM ai_cooldown");
r = await ask({ question: Q, deep: true }, "admin", 1, envDown);
const done1 = r.ev.find((e) => e.done), meta1 = JSON.parse(DB._db.prepare("SELECT meta FROM ai_messages WHERE role='assistant' ORDER BY id DESC LIMIT 1").get().meta || "{}");
ok(done1 && done1.deep && done1.deep.of === 1 && used(1) === 1 && done1.quota.used === 1, "نموذج واحد أجاب: يُحسب سؤالاً واحداً لا ثلاثة");
ok(meta1.deep && Array.isArray(meta1.deep.why) && meta1.deep.why.length === 2 && meta1.deep.why.every((w) => /^(gpt-oss-120b|gemma-4-26b): ./.test(w)), "ويُحفظ سبب فشل النموذجين الآخرين للتشخيص");
DB._db.exec("UPDATE ai_quota SET used = 0 WHERE user_id = 1");
// الحد اليومي للموقع كله
geminiReply = "Gemini: TRH.\nFINAL: C"; resetCooling(); DB._db.exec("DELETE FROM ai_cooldown");
r = await ask({ question: Q, deep: true }, "admin", 1, { ...env, DEEP_DAILY: "1" });
ok(r.status === 429 && r.j.error === "deep_busy" && used(1) === 0, "بعد حد الموقع اليومي (DEEP_DAILY): لا ضغطة، ولا خصم");
// بلا بث أو مع صورة: ليس تفكيراً عميقاً
fetched = []; aiSeen = [];
r = await ask({ question: "What is TRH?", deep: true, stream: false }, "admin", 1);
ok(r.status === 200 && !r.j.deep && used(1) === 1, "بلا بث: سؤال عادي بسؤال واحد");

console.log("ASSISTANT DEEP OK: " + n + " checks");

// functions/_lib/assistant-deep.js — «فكّر بعمق» (طلب محمد 23 ديسمبر: «كلاهما»؛ يأتي بعد جلسة المذاكرة).
// الطالب يختار سؤالاً صعباً فيُسأل ثلاثة نماذج مجانية معاً (عائلتان ومزوّدان)، ثم يجمع نموذج رابع أجوبتها في جواب واحد.
// الفكرة من Mixture-of-Agents (طبقة جمع واحدة تعطي أكبر المكسب) ومن نمط التصويت في «Building effective agents».
// كل نداء يمر بـ streamChain مع v14: حدود المزوّدين اليومية وعدّ الاستهلاك كأي سؤال، فلا تُتجاوز الحصة المجانية.
// اتفاق النماذج لا يثبت صحة الجواب: الواجهة تقول ما حدث فقط («اتفق نموذجان من 3»).

export const DEEP_PROPOSERS = [
  { id: "gemini-lite", provider: "gemini", model: "gemini-flash-lite-latest" },
  { id: "gpt-oss-120b", provider: "workers", model: "@cf/openai/gpt-oss-120b" },
  { id: "gemma-4-26b", provider: "workers", model: "@cf/google/gemma-4-26b-a4b-it" }
];
export const DEEP_JUDGE = { id: "gpt-oss-120b", provider: "workers", model: "@cf/openai/gpt-oss-120b" };
export const DEEP_UNITS = 3; // الضغطة الواحدة أربعة نداءات، فتُحسب ثلاثة أسئلة من حصة اليوم
export const DEEP_DAILY = 25; // ضغطات في اليوم للموقع كله، ما لم يُضبط DEEP_DAILY

// نموذج واحد بعينه، بلا احتياطي (كما في مقارنة النماذج)
export function deepEnv(env, t) {
  if (t.provider === "workers") return { ...env, AI_PROVIDERS: "workers", CF_AI_MODEL: t.model, CF_AI_STRICT: "1" };
  return { ...env, WORKERS_CHAT: "0", AI_PROVIDERS: t.provider, GEMINI_MODEL: t.model, GEMINI_LITE_MODEL: t.model };
}
export const isMcq = (q) => (String(q || "").match(/(?:^|\s)\(?[A-Ea-e][).:]\s/g) || []).length >= 3;
// السطر الأخير «FINAL: B» الذي نطلبه من كل نموذج في سؤال الاختيار
export function finalLetter(text) {
  const m = String(text || "").match(/FINAL\s*[:：]\s*\(?([A-E])\b/gi);
  return m ? m[m.length - 1].replace(/.*([A-E]).*/i, "$1").toUpperCase() : null;
}
export const stripFinal = (t) => String(t || "").replace(/\n?[ \t*_]*FINAL\s*[:：]\s*\(?[A-E]\)?[ \t*_.]*\s*$/i, "").trim();

export function proposerPrompt(base, mcq) {
  return base + "\n\nThink the question through step by step before answering: the key findings or numbers, what they point to, and what else could explain them." +
    (mcq ? "\nEnd with one last line exactly like FINAL: B (the letter of the option you choose)." : "");
}
export function judgePrompt(base, mcq, answers) {
  return base + "\n\nThree tutors answered the student's question below. Write the single best answer for the student." +
    "\n- Check the tutors against each other and against your own knowledge: keep what is right, correct what is wrong, and add what all of them missed." +
    "\n- If they disagree on the conclusion, reason it out and choose; say in one line that the tutors disagreed and why your choice holds." +
    "\n- Never mention tutors, models or this process otherwise. Answer as the Medixa tutor, following the language and format rules above." +
    (mcq ? "\n- End with one last line exactly like FINAL: B (the letter of your final choice)." : "") +
    "\n\n" + answers.map((a, i) => "### Tutor " + (i + 1) + "\n" + a).join("\n\n");
}

// messages: رسائل السؤال العادي كما بناها المساعد (التعليمات والمصادر والذاكرة ثم السؤال)، فيبقى السياق نفسه.
// يرجع { answer, agree, of, letter, models }؛ يرمي خطأً فيه attempts إن لم يُجب أي نموذج
export async function runDeep({ env, messages, fetchImpl, streamChain, maxOut = 1800, judgeExtra = "" }) {
  const sys = messages[0] && messages[0].role === "system" ? messages[0].content : "";
  const rest = sys ? messages.slice(1) : messages;
  const question = String((rest.filter((m) => m.role === "user").slice(-1)[0] || {}).content || "");
  const mcq = isMcq(question), noop = () => {};
  const t0 = Date.now();
  const runs = await Promise.allSettled(DEEP_PROPOSERS.map(async (t) => {
    const s = Date.now();
    const r = await streamChain(deepEnv(env, t), [{ role: "system", content: proposerPrompt(sys, mcq) }, ...rest], maxOut, fetchImpl, noop, noop, { v12: true, v14: true });
    return { t, text: r.text, model: r.model || t.model, ms: Date.now() - s };
  }));
  const got = runs.filter((x) => x.status === "fulfilled" && x.value.text && x.value.text.trim()).map((x) => x.value);
  const models = runs.map((x, i) => ({ id: DEEP_PROPOSERS[i].id, ok: x.status === "fulfilled" && !!(x.value.text || "").trim(), ms: x.status === "fulfilled" ? x.value.ms : null, letter: x.status === "fulfilled" ? finalLetter(x.value.text) : null,
    // سبب فشل النموذج يُحفظ مع الجواب للتشخيص (في فحص 24 ديسمبر أجاب نموذج واحد من ثلاثة ولم يُعرف السبب)
    ...(x.status === "rejected" ? { why: String(((x.reason && x.reason.attempts) || []).map((a) => a.why).filter(Boolean).join(" | ") || (x.reason && x.reason.message) || x.reason || "").slice(0, 160) } : !(x.value.text || "").trim() ? { why: "empty" } : {}) }));
  if (!got.length) { const e = new Error("deep_no_answer"); e.attempts = runs.flatMap((x) => (x.reason && x.reason.attempts) || []); throw e; }
  let text = null, judge = null;
  if (got.length >= 2) {
    const msgs = [{ role: "system", content: judgePrompt(sys, mcq, got.map((g) => stripFinal(g.text).slice(0, 6000))) + judgeExtra }, ...rest];
    const judgeOut = Math.max(2400, maxOut);
    try { judge = await streamChain(deepEnv(env, DEEP_JUDGE), msgs, judgeOut, fetchImpl, noop, noop, { v12: true, v14: true }); }
    catch { try { judge = await streamChain(env, msgs, judgeOut, fetchImpl, noop, noop, { v12: true, v14: true }); } catch { judge = null; } }
    text = judge && judge.text && judge.text.trim() ? judge.text : null;
  }
  // جمع لم ينجح أو نموذج واحد أجاب: جواب الأكثرية (أو الوحيد) كما هو
  if (!text) {
    const votes = {}; for (const g of got) { const l = finalLetter(g.text); if (l) votes[l] = (votes[l] || 0) + 1; }
    const top = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0];
    text = (got.find((g) => top && finalLetter(g.text) === top) || got[0]).text;
  }
  const letter = mcq ? finalLetter(text) : null;
  const letters = models.map((m) => m.letter).filter(Boolean);
  return {
    answer: stripFinal(text), mcq, letter,
    agree: mcq && letter ? letters.filter((l) => l === letter).length : null,
    of: got.length, joined: !!(judge && judge.text), models, ms: Date.now() - t0
  };
}

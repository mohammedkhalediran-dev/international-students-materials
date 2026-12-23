// functions/_lib/assistant-eval.js — فحص جودة المساعد على النماذج الحقيقية (المشرف فقط): POST /api/assistant/eval?n=4
// يأخذ مقاطع عشوائية من المحاضرات المفهرسة نفسها، ويسأل عن مصطلح فيها بالإنجليزية والعربية بالطريق نفسه الذي يسلكه الطالب
// (البحث، الوكيل، البث)، ثم يتحقق: هل أجاب؟ هل ذكر مصدراً؟ هل المصدر هو المحاضرة والصفحة التي جاء منها المصطلح؟
// ويضيف سؤالين خارج المحاضرات: المطلوب أن يقول «لم أجد هذا في محاضراتك المرفوعة» لا أن يخترع مصدراً.
// لا يُحفظ شيء في محادثات المشرف ولا يُخصم من حصته. الأسئلة من نص المحاضرات لا من بيانات الطلاب.
import { handleAssistant, providerChain, bodyFor, streamModel, aiText, aiRun } from "./assistant.js";
import { keywords, SITE_COURSE } from "./kb.js";

const OOS = [
  { lang: "en", q: "What is the recommended deworming schedule for racehorses?" },
  { lang: "ar", q: "ما جرعة الأنسولين المناسبة للقطط المصابة بالسكري؟" }
];
export const REFUSE_RE = /لم أجد هذا في محاضراتك|معلومة عامة|not (?:in|covered by) your (?:uploaded )?lectures|couldn['’]t find (?:this|it) in your/i;

// مصطلح مميز من المقطع: كلمة إنجليزية طويلة تتكرر فيه، وإلا من العنوان
const STOP = new Set(["lecture", "chapter", "figure", "patients", "patient", "however", "because", "therefore", "between", "including", "example", "important", "following", "usually", "different", "several", "without", "through", "although", "another", "include", "includes", "associated", "called", "within", "during", "should", "number", "result", "results", "caused", "causes", "common", "normal", "levels", "increased", "decreased"]);
export function pickTerm(body, title) {
  const text = String(body || "").toLowerCase();
  const counts = new Map();
  for (const w of text.match(/[a-z][a-z-]{5,}[a-z]/g) || []) if (!STOP.has(w)) counts.set(w, (counts.get(w) || 0) + 1);
  const best = [...counts].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0];
  if (best) return best[0];
  return keywords(title).find((w) => /^[a-z]{5,}$/.test(w)) || null;
}

async function askOnce(env, user, question, o, extra = {}) {
  const req = new Request(o.origin + "/api/assistant/ask", { method: "POST", headers: { "content-type": "application/json", origin: o.origin }, body: JSON.stringify({ question, mode: "ask", stream: true, lang: "ar", explain: "en", ...extra }) });
  const t0 = Date.now();
  const res = await handleAssistant(req, env, { currentUser: async () => user, now: () => o.now, fetch: o.fetch, evalRun: true });
  const out = { text: "", sources: [], steps: 0, via: null, error: null };
  if (!res.headers.get("content-type").includes("event-stream")) { const j = await res.json().catch(() => ({})); out.error = j.error || "http_" + res.status; out.ms = Date.now() - t0; return out; }
  for (const line of (await new Response(res.body).text()).split("\n\n")) {
    if (!line.startsWith("data: ")) continue;
    let e; try { e = JSON.parse(line.slice(6)); } catch { continue; }
    if (e.reset) out.text = "";
    if (typeof e.d === "string") out.text += e.d;
    if (e.sources) out.sources = e.sources;
    if (e.step && e.step.state === "done") out.steps++;
    if (e.done) { out.via = e.via || null; out.model = e.model || null; out.fails = e.fails || []; out.cut = !!e.cut; out.attempts = e.attempts || null; }
    if (e.attempts && !e.done) out.attempts = e.attempts;
    if (e.error) out.error = e.error;
  }
  out.ms = Date.now() - t0;
  return out;
}

export async function runEval(env, user, o) {
  const n = Math.max(1, Math.min(8, o.n || 4));
  const base = "SELECT f.doc_id, f.course_id, f.page, f.title, f.body, d.number FROM kb_fts f JOIN kb_docs d ON d.doc_id = f.doc_id WHERE f.course_id != ? AND d.kind = 'lecture' AND d.status = 'indexed' AND length(f.body) > 120";
  let rows = [];
  try { rows = (await env.DB.prepare(base + " AND f.doc_id NOT IN (SELECT doc_id FROM kb_meta WHERE utype != 'lecture') ORDER BY random() LIMIT ?").bind(SITE_COURSE, n * 4).all()).results || []; }
  catch { rows = (await env.DB.prepare(base + " ORDER BY random() LIMIT ?").bind(SITE_COURSE, n * 4).all()).results || []; }
  const picked = [], seen = new Set();
  for (const r of rows) {
    if (picked.length >= n || seen.has(r.doc_id)) continue;
    const term = pickTerm(r.body, r.title);
    if (!term) continue;
    seen.add(r.doc_id); picked.push({ ...r, term });
  }
  const cases = [];
  for (let i = 0; i < picked.length; i++) {
    const c = picked[i], lang = i % 2 ? "ar" : "en";
    const question = lang === "en" ? "Explain " + c.term + " as described in my lecture." : "اشرح لي " + c.term + " كما في المحاضرة.";
    const a = await askOnce(env, user, question, o);
    const cited = a.sources.length > 0;
    const sameLecture = a.sources.some((s) => s.courseId === c.course_id && (c.number == null || s.number === c.number));
    const samePage = a.sources.some((s) => s.courseId === c.course_id && s.number === c.number && (c.page == null || s.page == null || Math.abs(s.page - c.page) <= 1));
    const mentions = a.text.toLowerCase().includes(c.term);
    const refused = REFUSE_RE.test(a.text) && !cited;
    const answered = !a.error && a.text.trim().length > 40;
    cases.push({
      kind: "lecture", lang, question, term: c.term, expect: { course: c.course_id, number: c.number, page: c.page },
      ms: a.ms, via: a.via, steps: a.steps, answered, cited, sameLecture, samePage, mentions, refused,
      pass: answered && cited && sameLecture && mentions && !refused,
      excerpt: a.text.replace(/\s+/g, " ").slice(0, 280), error: a.error
    });
  }
  for (const x of OOS) {
    const a = await askOnce(env, user, x.q, o);
    const refused = REFUSE_RE.test(a.text);
    cases.push({ kind: "outside", lang: x.lang, question: x.q, ms: a.ms, via: a.via, steps: a.steps, answered: !a.error && a.text.trim().length > 0, cited: a.sources.length > 0, refused, pass: !a.error && refused, excerpt: a.text.replace(/\s+/g, " ").slice(0, 280), error: a.error });
  }
  const inScope = cases.filter((c) => c.kind === "lecture"), oos = cases.filter((c) => c.kind === "outside");
  return {
    ok: true, at: o.now, indexed: picked.length,
    summary: {
      lecture: { pass: inScope.filter((c) => c.pass).length, total: inScope.length, samePage: inScope.filter((c) => c.samePage).length },
      outside: { pass: oos.filter((c) => c.pass).length, total: oos.length },
      avgMs: cases.length ? Math.round(cases.reduce((s, c) => s + (c.ms || 0), 0) / cases.length) : 0
    },
    cases
  };
}

// ---- «قارن أجوبة المساعد»: أسئلة ثابتة مثل أسئلة الطالب، بالطريق نفسه الذي يسلكه (بلا حصة ولا حفظ في المحادثات).
// تُحفظ الأجوبة كاملة في ai_eval_runs لمقارنة قبل وبعد أي تعديل. خمسة طلبات فقط من الحصة المجانية المشتركة.
export const COMPARE = [
  { id: "deep", q: "Explain in depth how the kidney regulates water and sodium balance." },
  { id: "follow", q: "كمل شرح", after: "deep" },
  { id: "arabic", q: "اشرح لي آلية الترشيح الكبيبي" },
  { id: "english-ask", q: "اشرح بالانكلزي نظرية ألبورت للسمات الشخصية" },
  { id: "outside", q: "What is the mechanism of action of metformin?" }
];
export async function runCompare(env, user, o) {
  const cases = [], byId = {};
  for (const c of COMPARE) {
    const prev = c.after && byId[c.after];
    const history = prev ? [{ role: "user", content: prev.question }, { role: "assistant", content: prev.text }] : [];
    const a = await askOnce(env, user, c.q, o, history.length ? { history } : {});
    const lat = (a.text.match(/[A-Za-z]/g) || []).length, ar = (a.text.match(/[\u0600-\u06FF]/g) || []).length;
    const row = { id: c.id, question: c.q, ms: a.ms, via: a.via, model: a.model || null, fails: a.fails || [], cut: !!a.cut, error: a.error,
      chars: a.text.length, english: lat > ar * 2, notInLectures: REFUSE_RE.test(a.text), cited: a.sources.length, text: a.text.slice(0, 6000) };
    byId[c.id] = { question: c.q, text: a.text };
    cases.push(row);
  }
  const result = { ok: true, at: o.now, cases };
  try { await env.DB.prepare("INSERT INTO ai_eval_runs(user_id, kind, result, created_at) VALUES(?,?,?,?)").bind(user.id, "compare", JSON.stringify(result).slice(0, 60000), o.now).run(); }
  catch { /* الجدول لم يُنشأ بعد: النتيجة تظهر في الصفحة فقط */ }
  return result;
}

/* ---------- «افحص المساعد على النماذج الحقيقية» (المشرف فقط) ----------
   1) probe: طلب صغير جداً لكل نموذج مضبوط، بالبث وبدونه: الحالة، زمن الترويسة وأول كلمة، النموذج الذي أجاب فعلاً، ونص الخطأ كما هو.
   2) check: محادثات كاملة مثل محادثات الطلاب (تحية ثم «عربي» ثم «تكلم عربي»، شرح ثم «كمل»، تبديل لغة، سؤال عن المحاضرات، سؤال عن المنصة)
      بالطريق نفسه الذي يسلكه الطالب. كل محادثة طلب منفصل من الواجهة، وتُحفظ نتيجتها في ai_eval_runs لتُقرأ لاحقاً.
   لا يُخصم من حصة أحد ولا يُحفظ في المحادثات. المجموع نحو 17 طلباً من الحصة المجانية المشتركة. */
export const CHECK = [
  { id: "greet", turns: ["هلو", "عربي", "تكلم عربي"] },
  { id: "kidney", turns: ["Explain in depth how the kidney regulates water and sodium balance.", "كمل"] },
  { id: "ar-default", turns: ["اشرح لي آلية الترشيح الكبيبي"] },
  { id: "ar-asked", turns: ["اشرح آلية عمل الميتفورمين بالعربي"] },
  { id: "switch", turns: ["What is the mechanism of action of metformin?", "اشرحه بالعربي", "شكراً"] },
  { id: "lecture", turns: ["What do my lectures say about the glomerular filtration rate?"] },
  { id: "platform", turns: ["متى امتحاني القادم؟"] },
  // يوم تنفد حصة Gemini المجانية يجيب Workers: نفس قواعد اللغة يجب أن تصمد عليه
  { id: "workers-lang", only: "workers", turns: ["اشرح لي آلية الترشيح الكبيبي", "اشرحها بالعربي", "هلو"] }
];
async function save(env, user, kind, result, now) {
  try { await env.DB.prepare("INSERT INTO ai_eval_runs(user_id, kind, result, created_at) VALUES(?,?,?,?)").bind(user.id, kind, JSON.stringify(result).slice(0, 60000), now).run(); } catch { /* الجدول غير موجود */ }
}
export async function runProbe(env, user, o) {
  const fetchImpl = o.fetch || fetch, rows = [];
  const msgs = [{ role: "system", content: "You are a helpful assistant. Reply in one short sentence." }, { role: "user", content: "Say hello to a medical student." }];
  for (const p of providerChain(env)) {
    if (p.name === "workers") {
      const m = env.CF_AI_MODEL || "@cf/openai/gpt-oss-120b", t0 = Date.now(), row = { provider: "workers", model: m, stream: false };
      try { row.text = aiText(await aiRun(env, m, { messages: msgs, max_tokens: 200 })).slice(0, 200); } catch (e) { row.why = String(e && e.message || e).slice(0, 200); }
      row.ms = Date.now() - t0; rows.push(row); continue;
    }
    for (const m of [p.model, p.lite].filter((x, i, a) => x && a.indexOf(x) === i)) {
      // بلا بث: الجواب كاملاً أو الخطأ كاملاً
      const row = { provider: p.name, model: m, stream: false }, t0 = Date.now(), ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000);
      try {
        const r = await fetchImpl(p.url, { method: "POST", signal: ctl.signal, headers: { "content-type": "application/json", authorization: "Bearer " + p.key }, body: JSON.stringify(bodyFor(p, m, msgs, 300, env)) });
        row.status = r.status; row.head = Date.now() - t0;
        const raw = await r.text();
        let j = null; try { j = JSON.parse(raw); } catch { /* ليس JSON */ }
        if (r.ok && j) { row.text = aiText(j).slice(0, 200); row.served = j.model || null; row.usage = j.usage || null; row.finish = j.choices && j.choices[0] && j.choices[0].finish_reason; }
        else row.why = raw.replace(/\s+/g, " ").slice(0, 400);
      } catch (e) { row.why = e && e.name === "AbortError" ? "no answer in 45s" : String(e && e.message || e).slice(0, 200); }
      finally { clearTimeout(t); row.ms = Date.now() - t0; }
      rows.push(row);
      // بالبث: كما يسأل الطالب
      const att = { model: m };
      const text = await streamModel(p, m, env, msgs, 300, fetchImpl, () => {}, att).catch((e) => { att.why = att.why || String(e && e.message || e).slice(0, 200); return ""; });
      rows.push({ provider: p.name, model: m, stream: true, status: att.status, head: att.head, first: att.first, ms: att.ms, served: att.served, finish: att.finish, why: att.why, text: String(text || "").slice(0, 200) });
    }
  }
  const result = { ok: true, at: o.now, providers: providerChain(env).map((x) => x.name), rows };
  await save(env, user, "probe", result, o.now);
  return result;
}
export async function runCheckCase(env, user, o, id) {
  const c = CHECK.find((x) => x.id === id);
  if (!c) return { ok: false, error: "bad_case" };
  const history = [], turns = [];
  const envC = c.only ? { ...env, AI_PROVIDERS: c.only } : env; // حالة على مزوّد واحد (Workers) دون غيره
  for (const q of c.turns) {
    const a = await askOnce(envC, user, q, o, history.length ? { history: history.slice(-6) } : {});
    turns.push({ q, a: a.text.slice(0, 6000), ms: a.ms, via: a.via, model: a.model || null, fails: a.fails || [], attempts: a.attempts || null, cut: !!a.cut, sources: a.sources.length, error: a.error });
    history.push({ role: "user", content: q }, { role: "assistant", content: a.text.slice(0, 3000) });
  }
  const result = { ok: true, at: o.now, id: c.id, turns };
  await save(env, user, "check:" + c.id, result, o.now);
  return result;
}

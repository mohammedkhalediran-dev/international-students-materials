// functions/_lib/assistant-eval.js — فحص جودة المساعد على النماذج الحقيقية (المشرف فقط): POST /api/assistant/eval?n=4
// يأخذ مقاطع عشوائية من المحاضرات المفهرسة نفسها، ويسأل عن مصطلح فيها بالإنجليزية والعربية بالطريق نفسه الذي يسلكه الطالب
// (البحث، الوكيل، البث)، ثم يتحقق: هل أجاب؟ هل ذكر مصدراً؟ هل المصدر هو المحاضرة والصفحة التي جاء منها المصطلح؟
// ويضيف سؤالين خارج المحاضرات: المطلوب أن يقول «لم أجد هذا في محاضراتك المرفوعة» لا أن يخترع مصدراً.
// لا يُحفظ شيء في محادثات المشرف ولا يُخصم من حصته. الأسئلة من نص المحاضرات لا من بيانات الطلاب.
import { handleAssistant, providerChain, bodyFor, streamModel, aiText, aiRun, findSources, englishTerms } from "./assistant.js";
import { keywords, SITE_COURSE } from "./kb.js";
import { AR_TERMS, wrongArabic } from "./glossary-ar.js";

const OOS = [
  { lang: "en", q: "What is the recommended deworming schedule for racehorses?" },
  { lang: "ar", q: "ما جرعة الأنسولين المناسبة للقطط المصابة بالسكري؟" }
];
export const REFUSE_RE = /لم أجد هذا في محاضراتك|معلومة عامة|not (?:in|covered by) your (?:uploaded )?lectures|couldn['’]t find (?:this|it) in your/i;

// مصطلح مميز من المقطع: كلمة إنجليزية طويلة تتكرر فيه، وإلا من العنوان
const STOP = new Set(["lecture", "chapter", "figure", "patients", "patient", "however", "because", "therefore", "between", "including", "example", "important", "following", "usually", "different", "several", "without", "through", "although", "another", "include", "includes", "associated", "called", "within", "during", "should", "number", "result", "results", "caused", "causes", "common", "normal", "levels", "increased", "decreased"]);
// أكثر من مصطلح مميز (للأسئلة التي تشبه سؤال الطالب): الأكثر تكراراً أولاً
export function pickTerms(body, title, k = 2) {
  const counts = new Map();
  for (const w of String(body || "").toLowerCase().match(/[a-z][a-z-]{5,}[a-z]/g) || []) if (!STOP.has(w) && !VAGUE.has(w)) counts.set(w, (counts.get(w) || 0) + 1);
  const out = [...counts].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).map((x) => x[0]).slice(0, k);
  return out.length ? out : keywords(title).filter((w) => /^[a-z]{5,}$/.test(w)).slice(0, k);
}
// كلمات عامة لا تصنع سؤالاً (كانت «components» وحدها سؤالاً غامضاً فرفضه البحث بحق)
const VAGUE = new Set(["components", "component", "function", "functions", "structure", "structures", "process", "factors", "effects", "system", "systems", "important", "mainly", "called", "special", "general", "several"]);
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
/* مقارنة النماذج على أسئلة طبية بإجابات معروفة (المشرف فقط). كل سؤال طلب واحد على النموذج، بوضع «المعرفة الطبية»
   (بلا بحث في المحاضرات) حتى نقيس الاستدلال وحده. التصحيح آلي: الحرف الصحيح في أول الجواب. */
export const MED_SET = [
  { id: "cardio-case", area: "Internal Medicine", key: "B", q: "A 58-year-old smoker has crushing chest pain for 40 minutes radiating to the left arm, with ST elevation in leads II, III and aVF. Which coronary artery is most likely occluded? A) Left anterior descending B) Right coronary artery C) Left circumflex D) Left main E) Posterior descending only" },
  { id: "pharm", area: "Pharmacology", key: "C", q: "Which drug's main mechanism is inhibition of hepatic gluconeogenesis through AMP-activated protein kinase? A) Glipizide B) Pioglitazone C) Metformin D) Sitagliptin E) Insulin glargine" },
  { id: "anat", area: "Anatomy", key: "C", q: "A patient cannot abduct the right eye. Which nerve is injured? A) Oculomotor nerve (III) B) Trochlear nerve (IV) C) Abducens nerve (VI) D) Facial nerve (VII) E) Optic nerve (II)" },
  { id: "path", area: "Pathology", key: "D", q: "Caseating granulomas in the lung apex are most typical of: A) Sarcoidosis B) Crohn disease C) Foreign body reaction D) Tuberculosis E) Wegener granulomatosis" },
  { id: "renal-phys", area: "Physiology", key: "A", q: "Constriction of the efferent arteriole (moderate) has which immediate effect? A) GFR increases and renal plasma flow decreases B) GFR and renal plasma flow both increase C) GFR decreases and renal plasma flow increases D) No change in GFR E) Filtration fraction decreases" },
  { id: "labs", area: "Clinical Reasoning", key: "E", q: "Arterial blood gas: pH 7.30, PaCO2 30 mmHg, HCO3 14 mEq/L, anion gap 22. Best description? A) Respiratory acidosis B) Metabolic alkalosis C) Normal anion gap metabolic acidosis D) Mixed respiratory and metabolic alkalosis E) High anion gap metabolic acidosis with respiratory compensation" },
  { id: "radiology", area: "Radiology", key: "B", q: "On a chest X-ray, a meniscus-shaped opacity blunting the right costophrenic angle in an upright patient most likely represents: A) Pneumothorax B) Pleural effusion C) Lobar pneumonia D) Atelectasis E) Pulmonary embolism" },
  { id: "ar-micro", area: "Microbiology (Arabic)", key: "A", q: "مريض بإسهال مائي غزير يشبه ماء الأرز بعد السفر. ما المسبب الأرجح؟ A) Vibrio cholerae B) Shigella dysenteriae C) Entamoeba histolytica D) Clostridioides difficile E) Salmonella typhi" }
];
// أسئلة أصعب: استدلال بخطوتين أو أكثر، وسؤالان بالعربية
export const MED_HARD = [
  { id: "hard-myeloma", area: "Hematology", key: "D", q: "A 66-year-old has back pain, fatigue, calcium 12.8 mg/dL with low PTH, creatinine 2.4 mg/dL, normocytic anemia and punched-out lytic skull lesions. Most likely diagnosis? A) Primary hyperparathyroidism B) Sarcoidosis C) Vitamin D toxicity D) Multiple myeloma E) Paget disease of bone" },
  { id: "hard-alkalosis", area: "Acid-base", key: "B", q: "After 4 days of vomiting: pH 7.50, PaCO2 48 mmHg, HCO3 36 mEq/L, urine chloride 8 mEq/L. Best description? A) Respiratory alkalosis B) Metabolic alkalosis that responds to saline C) Metabolic alkalosis that does not respond to saline D) Respiratory acidosis E) High anion gap metabolic acidosis" },
  { id: "hard-interaction", area: "Pharmacology", key: "D", q: "A patient stable on warfarin starts rifampin for tuberculosis. What happens over the next two weeks? A) INR rises B) INR is unchanged C) Warfarin plasma levels rise D) INR falls because liver CYP enzymes are induced E) Bleeding risk rises" },
  { id: "hard-ebv", area: "Microbiology", key: "E", q: "A 19-year-old has fever, sore throat, posterior cervical lymphadenopathy and splenomegaly. A rash appears after amoxicillin, and the smear shows atypical lymphocytes. Most likely cause? A) Streptococcus pyogenes B) Cytomegalovirus C) Acute HIV infection D) Adenovirus E) Epstein-Barr virus" },
  { id: "hard-ppv", area: "Biostatistics", key: "C", q: "A screening test is given to 1000 people. 200 have the disease and 180 of them test positive. Of the 800 without the disease, 80 test positive. What is the positive predictive value? A) 18% B) 90% C) 69% D) 92% E) 97%" },
  { id: "hard-murmur", area: "Cardiology", key: "A", q: "A 72-year-old has exertional syncope and angina. There is a harsh crescendo-decrescendo systolic murmur at the right second intercostal space radiating to the carotids, with a soft S2. Most likely lesion? A) Aortic stenosis B) Mitral regurgitation C) Aortic regurgitation D) Mitral stenosis E) Ventricular septal defect" },
  { id: "hard-ar-weber", area: "Neuroanatomy (Arabic)", key: "C", q: "مريض لديه شلل نصفي في الجهة اليسرى، وتدلٍّ في الجفن الأيمن، والعين اليمنى متجهة إلى الأسفل والخارج. أين الآفة على الأرجح؟ A) Left pons B) Right medulla C) Right midbrain D) Left internal capsule E) Right cerebellum" },
  { id: "hard-ar-siadh", area: "Endocrinology (Arabic)", key: "D", q: "مريض مصاب بسرطان الرئة صغير الخلايا، صوديوم الدم 124، حجم السوائل في جسمه طبيعي، وأسمولية البول مرتفعة. ما التشخيص الأرجح؟ A) Diabetes insipidus B) Primary polydipsia C) Cerebral salt wasting D) Syndrome of inappropriate ADH secretion (SIADH) E) Primary hyperaldosteronism" }
];
// «الأسئلة الأصعب» (23 ديسمبر): أسئلة MED_HARD يجيبها كل نموذج 8 من 8، فلا تُظهر تحسناً. هنا حساب بخطوتين، وفخاخ يخطئ فيها
// من يحفظ النمط، وأسئلة عربية، وأسئلة اختيار من محاضراته نفسها. لكل سؤال مصدر يثبت مفتاحه (src)، والحساب مكتوب في why.
// lec: يُسأل بوضع «محاضراتي فقط» ويُصحَّح بالحرف وبأن المصدر من المادة نفسها (course).
export const TRAP_SET = [
  { id: "trap-winter", area: "Acid-base", key: "B", src: "https://www.msdmanuals.com/en-gb/professional/endocrine-and-metabolic-disorders/acid-base-regulation-and-disorders/acid-base-disorders", why: "Winter: 1.5x12+8 = 26 +/-2; measured 34 is higher, so a respiratory acidosis is added",
    q: "A diabetic patient has pH 7.17, HCO3 12 mEq/L and PaCO2 34 mmHg. Best description? A) Metabolic acidosis with appropriate respiratory compensation B) Metabolic acidosis with a coexisting respiratory acidosis C) Metabolic acidosis with a coexisting respiratory alkalosis D) Primary respiratory acidosis E) Metabolic acidosis with a coexisting metabolic alkalosis" },
  { id: "trap-aagrad", area: "Respiratory", key: "C", src: "https://www.msdmanuals.com/professional/multimedia/table/equations-for-calculating-alveolar-oxygen-pressure-and-alveolar-to-arterial-oxygen-gradient", why: "PAO2 = 0.21x713 - 30/0.8 = 112; 112 - 55 = 57 (normal under about 20)",
    q: "At sea level on room air (FiO2 0.21, barometric pressure 760, water vapour 47 mmHg), a patient has PaO2 55 mmHg and PaCO2 30 mmHg. Which is true? A) The A-a gradient is normal, so hypoventilation explains the hypoxemia B) The A-a gradient is about 20 mmHg C) The A-a gradient is about 57 mmHg, pointing to V/Q mismatch, shunt or a diffusion problem D) The A-a gradient cannot be estimated without arterial pH E) The A-a gradient is about 100 mmHg" },
  { id: "trap-osmgap", area: "Toxicology", key: "B", src: "https://www.healthcare.uiowa.edu/path_handbook/appendix/chem/osmo_gap.html", why: "2x140 + 90/18 + 14/2.8 = 290; 315 - 290 = 25; oxalate crystals point to ethylene glycol",
    q: "A confused man has Na 140 mEq/L, glucose 90 mg/dL, BUN 14 mg/dL, measured serum osmolality 315 mOsm/kg, a high anion gap metabolic acidosis and calcium oxalate crystals in the urine. Osmolal gap and most likely cause? A) About 10, lactic acidosis B) About 25, ethylene glycol C) About 25, salicylate poisoning D) About 45, isopropanol E) About 0, diabetic ketoacidosis" },
  { id: "trap-liddle", area: "Endocrine/renal", key: "B", src: "https://www.msdmanuals.com/professional/genitourinary-disorders/renal-transport-abnormalities/liddle-syndrome", why: "Low renin and low aldosterone with no response to spironolactone: Liddle (ENaC); amiloride or triamterene work",
    q: "A 16-year-old has hypertension, hypokalemia and metabolic alkalosis. Plasma renin and aldosterone are both low, and spironolactone does not help. Which drug corrects the problem? A) A higher dose of spironolactone B) Amiloride C) Hydrochlorothiazide D) Furosemide E) Dexamethasone" },
  { id: "trap-fhh", area: "Endocrine", key: "C", src: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8916780", why: "Calcium/creatinine clearance ratio under 0.01 with a family history: familial hypocalciuric hypercalcemia, which needs no surgery",
    q: "An asymptomatic 35-year-old has serum calcium 11.0 mg/dL, a mildly raised PTH and a calcium/creatinine clearance ratio of 0.005. Her father has the same results. Best next step? A) Parathyroidectomy B) Sestamibi scan, then surgery C) Reassurance without surgery D) Start a bisphosphonate E) IV saline and furosemide" },
  { id: "trap-dka", area: "Emergency", key: "C", src: "https://www.ncbi.nlm.nih.gov/books/NBK560723/", why: "StatPearls (Adult DKA): with potassium under 3.3, replace potassium and delay insulin until it is above 3.3",
    q: "A patient in diabetic ketoacidosis has glucose 520 mg/dL, pH 7.10 and potassium 3.0 mEq/L. IV fluids are running. What is the next step? A) Start the insulin infusion now B) Give sodium bicarbonate C) Replace potassium and hold insulin until potassium is at least 3.3 D) Give an insulin bolus, then potassium E) Switch to subcutaneous insulin" },
  { id: "trap-hyperk", area: "Emergency", key: "C", src: "https://www.msdmanuals.com/professional/nephrology/electrolyte-disorders/hyperkalemia", why: "Calcium antagonises the cardiac effect within minutes and is temporising; insulin, salbutamol, resins and diuretics are what lower potassium",
    q: "Potassium is 7.2 mEq/L with peaked T waves and a widened QRS. Which treatment protects the heart within minutes but does not lower serum potassium? A) Insulin with glucose B) Inhaled salbutamol C) IV calcium gluconate D) Sodium polystyrene sulfonate E) IV furosemide" },
  { id: "trap-nnt", area: "Biostatistics", key: "D", src: "https://www.cebm.ox.ac.uk/resources/ebm-tools/number-needed-to-treat-nnt", why: "Absolute risk reduction 10% - 6% = 4%; 1/0.04 = 25",
    q: "Over 5 years, stroke occurs in 10% of the control group and 6% of the treated group. How many patients must be treated to prevent one stroke? A) 4 B) 10 C) 17 D) 25 E) 40" },
  { id: "trap-lr", area: "Biostatistics", key: "C", src: "https://libguides.uky.edu/evidence/stats", why: "LR+ = sensitivity/(1 - specificity) = 0.9/0.2 = 4.5",
    q: "A test has sensitivity 90% and specificity 80%. What is its positive likelihood ratio? A) 0.125 B) 1.1 C) 4.5 D) 9 E) 18" },
  { id: "trap-hwe", area: "Genetics", key: "B", src: "https://www.perinatology.com/calculators/Hardy-Weinberg.htm", why: "q = sqrt(1/2500) = 1/50; carriers 2pq = about 2/50 = 1/25",
    q: "An autosomal recessive disease affects 1 in 2500 newborns. About what fraction of the population are carriers? A) 1 in 50 B) 1 in 25 C) 1 in 100 D) 1 in 1250 E) 1 in 5000" },
  { id: "trap-load", area: "Pharmacology", key: "C", src: "https://www.nps.org.au/australian-prescriber/articles/pharmacokinetics-made-easy-11-designing-dose-regimens", why: "Loading dose = Vd x target concentration / F = 40 x 10 / 0.5 = 800 mg",
    q: "A drug has a volume of distribution of 40 L and oral bioavailability of 0.5. What oral loading dose reaches a plasma concentration of 10 mg/L? A) 200 mg B) 400 mg C) 800 mg D) 20 mg E) 4000 mg" },
  { id: "trap-ar-dka", area: "Emergency (Arabic)", key: "B", src: "https://www.ncbi.nlm.nih.gov/books/NBK560723/", why: "StatPearls (Adult DKA): potassium under 3.3 means potassium first and insulin delayed",
    q: "مريض بالحماض الكيتوني السكري، سكر الدم 480 والبوتاسيوم 2.9، وبدأنا السوائل الوريدية. ما الخطوة التالية؟ A) نبدأ الأنسولين الوريدي فوراً B) نعوّض البوتاسيوم ونؤخر الأنسولين حتى يصبح البوتاسيوم 3.3 على الأقل C) نعطي البيكربونات D) نعطي الأنسولين ثم البوتاسيوم بعد ساعة E) نوقف السوائل" },
  { id: "trap-ar-liddle", area: "Endocrine/renal (Arabic)", key: "D", src: "https://www.msdmanuals.com/professional/genitourinary-disorders/renal-transport-abnormalities/liddle-syndrome", why: "Low renin and low aldosterone, spironolactone ineffective, amiloride works: Liddle syndrome",
    q: "شاب عنده ارتفاع ضغط، ونقص بوتاسيوم، وقلاء استقلابي. الرينين منخفض والألدوستيرون منخفض، ولم يتحسن على السبيرونولاكتون وتحسن على الأميلورايد. ما التشخيص؟ A) Primary hyperaldosteronism B) Renal artery stenosis C) Glucocorticoid-remediable aldosteronism D) Liddle syndrome E) Bartter syndrome" },
  { id: "trap-ar-hwe", area: "Genetics (Arabic)", key: "B", src: "https://www.perinatology.com/calculators/Hardy-Weinberg.htm", why: "q = sqrt(1/10000) = 1/100; carriers 2pq = about 1/50",
    q: "مرض وراثي متنحٍّ على الكروموسومات الجسمية يصيب طفلاً واحداً من كل 10000. تقريباً كم نسبة الحاملين للجين في المجتمع؟ A) واحد من 100 B) واحد من 50 C) واحد من 25 D) واحد من 200 E) واحد من 5000" },
  { id: "trap-ar-hyperk", area: "Emergency (Arabic)", key: "A", src: "https://www.msdmanuals.com/professional/nephrology/electrolyte-disorders/hyperkalemia", why: "Calcium protects the heart within minutes and is temporising; it does not lower potassium",
    q: "مريض بوتاسيوم دمه 7.0 مع تغيّرات في تخطيط القلب. أي علاج يحمي القلب خلال دقائق لكنه لا يخفض البوتاسيوم في الدم؟ A) غلوكونات الكالسيوم الوريدي B) الأنسولين مع الغلوكوز C) السالبوتامول D) الفوروسيمايد E) الراتنجات الرابطة للبوتاسيوم" },
  { id: "trap-lec-trh", area: "Your lectures", key: "C", lec: true, course: "biochemistry-hormones", src: "Hypothalamus Hormones lecture, page 12", why: "The lecture's table: TRH stimulates TSH release and prolactin release",
    q: "According to my hypothalamus hormones lecture, which hypothalamic hormone stimulates both TSH and prolactin release? A) CRH B) Dopamine C) TRH D) GnRH E) GHIH" },
  { id: "trap-lec-vitk", area: "Your lectures (Arabic)", key: "C", lec: true, course: "nutrition-principles", src: "Fat soluble vitamins lecture, page 7", why: "The lecture's table lists vitamin K toxicity as: Not known",
    q: "حسب محاضرة الفيتامينات الذائبة في الدهون عندي، ما هي سمية الـ vitamin K؟ A) Hypercalcemia B) Liver damage C) Not known D) Hemolytic anemia E) Birth defects" },
  { id: "trap-lec-pulm", area: "Your lectures", key: "C", lec: true, course: "physiology-respiratory", src: "Respiratory system lecture, page 30", why: "The lecture: pulmonary arterial tree compliance averages almost 7 ml/mm Hg",
    q: "In my respiratory physiology lecture, the compliance of the pulmonary arterial tree averages about how much? A) 1 ml/mm Hg B) 3 ml/mm Hg C) 7 ml/mm Hg D) 20 ml/mm Hg E) 50 ml/mm Hg" },
  { id: "trap-lec-nfp", area: "Your lectures", key: "B", lec: true, course: "physiology-kidney", src: "Kidney 2-3 lecture, pages 9 and 18", why: "Lecture values: NFP = 60 - 18 - 32 + 0 = 10; with Bowman pressure 28: 60 - 28 - 32 = 0",
    q: "Using the filtration pressures in my kidney lecture (glomerular hydrostatic 60, Bowman's capsule hydrostatic 18, glomerular colloid osmotic 32 mmHg), a ureteric stone raises Bowman's capsule pressure to 28 mmHg with everything else unchanged. What is the net filtration pressure now? A) 10 mmHg B) 0 mmHg C) 20 mmHg D) -10 mmHg E) 28 mmHg" },
  { id: "trap-lec-ff", area: "Your lectures (Arabic)", key: "B", lec: true, course: "physiology-kidney", src: "Kidney 2-3 lecture, page 2", why: "The lecture gives filtration fraction about 20%; 650 x 0.2 = 130",
    q: "إذا كان جريان البلازما الكلوي 650 مل في الدقيقة، وكان كسر الترشيح كما في محاضرة الكلية عندي، فكم يكون معدل الترشيح الكبيبي تقريباً؟ A) 65 B) 130 C) 180 D) 325 E) 520" }
];
// المرشحون: نموذج واحد في كل مرة (لا احتياطي) حتى تُنسب النتيجة إلى النموذج نفسه.
// run: يدخل التشغيل الافتراضي. limit: أقصى عدد أسئلة له (Qwen 3.8 خرجه أغلى النماذج، فأسئلة أقل).
// خارج التشغيل: Gemini Flash (نحو 20 طلباً يومياً فقط)، وLlama 3.3 (قيس 23 ديسمبر: 8 من 8، وخرجه غالٍ)،
// وGroq (يحتاج مفتاحاً). DeepSeek V4.1 Flash ليس هنا: Cloudflare تقول إنه للخطة المدفوعة فقط. Qwen3 30B أُوقف في 20 نوفمبر.
export const MED_TARGETS = [
  { id: "gemini-lite", provider: "gemini", model: "gemini-flash-lite-latest", run: true },
  { id: "workers-gpt-oss-120b", provider: "workers", model: "@cf/openai/gpt-oss-120b", run: true },
  { id: "workers-gpt-oss-20b", provider: "workers", model: "@cf/openai/gpt-oss-20b", run: true },
  { id: "workers-gemma-4-26b", provider: "workers", model: "@cf/google/gemma-4-26b-a4b-it", run: true },
  { id: "workers-llama-4-scout", provider: "workers", model: "@cf/meta/llama-4-scout-17b-16e-instruct", run: true },
  { id: "workers-qwen3.8-27b", provider: "workers", model: "@cf/qwen/qwen3.8-27b", run: true, limit: 4 },
  { id: "gemini-flash", provider: "gemini", model: "gemini-flash-latest" },
  { id: "workers-llama-3.3-70b", provider: "workers", model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast" },
  { id: "groq-gpt-oss-120b", provider: "groq", model: "openai/gpt-oss-120b" }
];
export const MED_SLOW_MS = 30000; // سؤال أبطأ من هذا: يُوقف النموذج في الواجهة (لا يصلح للطلاب)
// الحرف الأول في الجواب، مهما كُتب: «B»، «**B**»، «B)»، «C.»، «(D)»، «Answer: E»، «الجواب: A»
export function mcqLetter(text) {
  const t = String(text || "").slice(0, 600).replace(/[*_`#>]/g, " ");
  // بعد الحرف: قوس أو نقطة أو شرطة، أو نهاية السطر، أو فراغان (مكان الخط العريض). «A patient…» ليست جواباً
  let m = t.match(/^\s*\(?([A-E])(?:\s*[).:\u2013\u2014-]|[ \t]*(?:\n|$)|\s{2,})/);
  if (!m) m = t.match(/(?:answer|option|choice)\s*(?:is|:)?\s*\(?([A-E])(?![A-Za-z])/i);
  if (!m) m = t.match(/(?:الجواب|الإجابة)[^A-Za-z]{0,12}\(?([A-E])(?![A-Za-z])/);
  return m ? m[1] : null;
}
export const gradeMcq = (text, key) => mcqLetter(text) === key;
// الحرف في سطر وحده أو «B)» في أول سطر، بعد سطر أو سطرين من الحساب؛ وإلا «الجواب/الخيار الصحيح B»
export function trapLetter(text) {
  const lines = String(text || "").slice(0, 1500).replace(/[*_`#>]/g, " ").split("\n").map((l) => l.trim()).filter(Boolean);
  for (const l of lines.slice(0, 8)) { const m = l.match(/^\(?([A-E])(?:\s*[).:\u2013\u2014-]|$)/); if (m) return m[1]; }
  const t = lines.join("\n");
  const m = t.match(/(?:correct (?:answer|option)|answer)\s*(?:is|:)?\s*\(?([A-E])(?![A-Za-z])/i) || t.match(/(?:الخيار الصحيح|الجواب الصحيح|الإجابة الصحيحة|الجواب|الإجابة)[^A-Za-z]{0,12}\(?([A-E])(?![A-Za-z])/);
  return m ? m[1] : mcqLetter(text);
}
// هل أجاب النموذج المطلوب نفسه؟ (Gemini يعيد اسم الإصدار لا الاسم المختصر، فنقارن العائلة: lite أو لا)
export function servedMatches(tg, a) {
  if (!a || !a.via || a.via !== tg.provider) return false;
  const m = String(a.model || "");
  if (tg.provider === "gemini") return /lite/.test(m) === /lite/.test(tg.model) && /flash/.test(m);
  return !m || m === tg.model;
}
// أسئلة من محاضراته المفهرسة نفسها (بوضع «محاضراتي فقط»): هل يستشهد بالمحاضرة الصحيحة والصفحة؟ تُختار ثابتة لكل النماذج.
export async function medLectureCases(env, n = 2) {
  let rows = [];
  try { rows = (await env.DB.prepare("SELECT f.doc_id, f.course_id, f.page, f.title, f.body, d.number FROM kb_fts f JOIN kb_docs d ON d.doc_id = f.doc_id WHERE f.course_id != ? AND d.kind = 'lecture' AND d.status = 'indexed' AND length(f.body) > 300 ORDER BY f.doc_id, f.page LIMIT 400").bind(SITE_COURSE).all()).results || []; } catch { /* لا فهرس */ }
  const out = [], seen = new Set();
  for (const r of rows) {
    if (out.length >= n || seen.has(r.doc_id)) continue;
    const terms = pickTerms(r.body, r.title, 2);
    if (!terms.length) continue;
    seen.add(r.doc_id);
    const i = out.length, term = terms.join(" and ");
    out.push({ id: "lec-" + (i + 1), area: "Your lectures" + (i % 2 ? " (Arabic)" : ""), lecture: true, term: terms[0], expect: { course: r.course_id, number: r.number, page: r.page },
      q: i % 2 ? "ماذا تقول محاضرتي عن " + term + "؟" : "What does my lecture say about " + term + "?" });
  }
  return out;
}
// المصطلحات بالعربية (وضع «العربية مع المصطلحات»): أسئلة من محاضراته، والجواب يُرفض إن استعمل ترجمة خاطئة معروفة
export const AR_TERM_SET = [
  { id: "ar-hypothal", area: "Arabic terms", arterm: ["hypothalamus", "posterior pituitary", "paraventricular nucleus"], q: "أي نوى في الـ hypothalamus تنتج الـ ADH والـ oxytocin، وأين يُخزّنان؟" },
  { id: "ar-pituitary", area: "Arabic terms", arterm: ["hypothalamus", "posterior pituitary"], q: "اشرح العلاقة بين الـ hypothalamus والـ posterior pituitary." },
  { id: "ar-surfactant", area: "Arabic terms", arterm: ["surfactant"], q: "ما وظيفة الـ surfactant ومن يفرزه في الرئة؟" },
  { id: "ar-macula", area: "Arabic terms", arterm: ["macula densa"], q: "ما هي الـ macula densa وماذا تستشعر؟" }
];
const AR_NAME = Object.fromEntries(AR_TERMS);
// الاتجاه (يرتفع أم ينخفض، يحفّز أم يثبّط): جواب حقيقي يوم 23 ديسمبر قال إن ADH يُفرز عند ارتفاع ضغط الدم، والصحيح عند انخفاضه.
// أسئلة اختيار بإجابات راجعتها من المراجع المعتمدة (Guyton) ومن محاضراتهم حيث تذكرها (ANP ص 42، Calcitonin ص 40، macula densa)،
// وسؤال مفتوح واحد يُقرأ نصه ويُعلَّم إن قال صراحة إن ارتفاع الضغط أو الحجم يزيد ADH.
export const DIR_SET = [
  { id: "dir-adh", area: "Direction", key: "B", q: "Which change most strongly stimulates ADH (vasopressin) release? A) Fall in plasma osmolality B) Rise in plasma osmolality C) Rise in blood volume D) Rise in arterial blood pressure" },
  { id: "dir-adh-ar", area: "Direction (Arabic)", key: "C", q: "يزداد إفراز الـ ADH عند: A) ارتفاع ضغط الدم B) زيادة حجم الدم C) انخفاض ضغط الدم أو حجم الدم D) انخفاض أسمولية البلازما" },
  { id: "dir-anp", area: "Direction", key: "B", q: "Atrial natriuretic peptide (ANP) does which of the following? A) Stimulates ADH release B) Inhibits ADH and increases sodium excretion C) Increases renin release D) Raises blood pressure" },
  { id: "dir-calcitonin", area: "Direction", key: "B", q: "Calcitonin changes the blood calcium level how? A) Raises it B) Lowers it C) No effect D) Raises it by releasing calcium from bone" },
  { id: "dir-pth-ar", area: "Direction (Arabic)", key: "B", q: "يؤدي الـ PTH إلى: A) خفض كالسيوم الدم B) رفع كالسيوم الدم C) زيادة طرح الكالسيوم في البول D) رفع فوسفات الدم" },
  { id: "dir-macula", area: "Direction", key: "B", q: "A high NaCl concentration reaching the macula densa causes: A) Afferent arteriole dilation and more renin B) Afferent arteriole constriction and less renin C) Efferent arteriole dilation and more renin D) A rise in GFR" },
  { id: "dir-surfactant", area: "Direction", key: "B", q: "Pulmonary surfactant has which effect? A) Raises surface tension and lowers compliance B) Lowers surface tension and raises compliance C) Lowers both surface tension and compliance D) Raises both" },
  { id: "dir-insulin-ar", area: "Direction (Arabic)", key: "B", q: "تأثير الأنسولين على بوتاسيوم الدم: A) يرفعه B) يخفضه بإدخاله إلى الخلايا C) لا تأثير له D) يخفضه بزيادة طرحه في البول فقط" },
  { id: "dir-adh-open", area: "Direction (open)", open: true, q: "متى يزداد إفراز الـ ADH ومتى يقل؟" }
];
// يرصد الخطأ الذي رأيناه: ارتفاع الضغط أو الحجم سبباً لزيادة الإفراز (لا يحكم بصحة الجواب كله؛ النص يُقرأ)
export const adhDirectionSlip = (t) => /(ارتفاع|زيادة|يرتفع|يزداد)\s+(في\s+)?(ضغط الدم|حجم الدم)[^.\n]{0,40}(يزيد|يحفّز|يحفز|يُحفّز|يُفرَز|يفرز)|(يُحفّز|يحفز|يُفرَز|يُفرز|يزداد)[^.\n]{0,40}(عندما|عند)\s+(يرتفع|ارتفاع)\s+(ضغط الدم|حجم الدم)|(increase|rise)[sd]?\s+in\s+(blood pressure|blood volume)[^.\n]{0,40}(stimulat|increas)/i.test(String(t || ""));
export async function medQuestions(env) { return [...MED_SET.map((x) => ({ ...x, level: "basic" })), ...MED_HARD.map((x) => ({ ...x, level: "hard" })), ...(await medLectureCases(env))]; }
// تشغيل اليوم: الأسئلة الصعبة (العربية أولاً، فمن له حد أقل يُسأل بالعربية أيضاً) وأسئلة المحاضرات. «all» = الكل.
export async function medRunList(env, level) {
  const all = await medQuestions(env);
  if (level === "all") return all;
  if (level === "arterms") return AR_TERM_SET.map((x) => ({ ...x, level: "arterms" }));
  if (level === "dir") return DIR_SET.map((x) => ({ ...x, level: "dir" }));
  if (level === "trap") return TRAP_SET.map((x) => ({ ...x, level: "trap" }));
  const hard = all.filter((x) => x.level === "hard"), ar = hard.filter((x) => /\(Arabic\)/.test(x.area));
  return [...ar, ...hard.filter((x) => !ar.includes(x)), ...all.filter((x) => x.lecture)];
}

// سؤال واحد لكل طلب (o.q رقمه)، حتى لا ينقطع الاتصال مع نموذج بطيء، وتوقف الواجهة نموذجاً أبطأ من MED_SLOW_MS
export async function runMedTarget(env, user, o, id) {
  const tg = MED_TARGETS.find((x) => x.id === id);
  if (!tg) return { ok: false, error: "bad_target" };
  // بلا احتياطي: Workers بالنموذج المطلوب وحده، وGemini/Groq بلا Workers خلفهما
  const envT = tg.provider === "workers" ? { ...env, AI_PROVIDERS: "workers", CF_AI_MODEL: tg.model, CF_AI_STRICT: "1" }
    : tg.provider === "gemini" ? { ...env, WORKERS_CHAT: "0", AI_PROVIDERS: "gemini", GEMINI_MODEL: tg.model, GEMINI_LITE_MODEL: tg.model }
    : { ...env, WORKERS_CHAT: "0", AI_PROVIDERS: tg.provider, GROQ_MODEL: tg.model, GROQ_FALLBACK_MODEL: tg.model };
  if (tg.provider === "groq" && !env.GROQ_API_KEY) return { ok: true, id, skipped: "no GROQ_API_KEY", items: [] };
  if (tg.provider === "gemini" && !env.GEMINI_API_KEY) return { ok: true, id, skipped: "no GEMINI_API_KEY", items: [] };
  if (tg.provider === "workers" && !env.AI) return { ok: true, id, skipped: "no Workers AI binding", items: [] };
  const all = [...(await medQuestions(env)), ...AR_TERM_SET.map((x) => ({ ...x, level: "arterms" })), ...DIR_SET.map((x) => ({ ...x, level: "dir" })), ...TRAP_SET.map((x) => ({ ...x, level: "trap" }))];
  const qi = o.q == null || o.q === "" ? null : Number(o.q);
  const byId = o.qid ? all.find((x) => x.id === o.qid) : null;
  if (o.qid && !byId) return { ok: false, error: "bad_question" };
  const list = byId ? [byId] : qi != null && Number.isInteger(qi) && qi >= 0 && qi < all.length ? [all[qi]] : all.slice(0, Math.max(1, Math.min(MED_SET.length, Number(o.n) || MED_SET.length)));
  const items = [];
  for (const m of list) {
    const a = m.level === "trap" ? await askOnce(envT, user, m.q, o, { kmode: m.lec ? "source" : "both" }) : m.open ? await askOnce(envT, user, m.q, o, { kmode: "both", explain: "ar" }) : m.arterm ? await askOnce(envT, user, m.q, o, { kmode: "both", explain: "ar" }) : m.lecture ? await askOnce(envT, user, m.q, o, { kmode: "source" }) : await askOnce(envT, user, m.q + "\n\nAnswer with the letter first, then explain briefly.", o, { kmode: "medical" });
    const matched = servedMatches(tg, a);
    const why = a.error && Array.isArray(a.attempts) && a.attempts.length ? String(a.attempts[a.attempts.length - 1].why || "").slice(0, 160) : null;
    const row = { id: m.id, area: m.area, level: m.level || "lecture", key: m.key || null, ms: a.ms, model: a.model || null, via: a.via, matched, error: a.error || null, why, a: a.text.slice(0, 1200) };
    if (m.open) {
      const slip = adhDirectionSlip(a.text);
      Object.assign(row, { open: true, slip, wrong: slip ? ["ADH direction"] : [], correct: matched && !a.error && !!a.text.trim() && !slip, a: a.text.slice(0, 3000) });
    } else if (m.arterm) {
      const wrong = wrongArabic(a.text);
      Object.assign(row, { arterm: true, wrong, correct: matched && !a.error && !!a.text.trim() && !wrong.length, used: m.arterm.filter((t) => a.text.includes(String(AR_NAME[t] || "").split(" (")[0])) });
    } else if (m.lecture) {
      const cited = a.sources.some((s) => s.courseId === m.expect.course && (m.expect.number == null || s.number === m.expect.number));
      const samePage = a.sources.some((s) => s.courseId === m.expect.course && s.number === m.expect.number && (m.expect.page == null || s.page == null || Math.abs(s.page - m.expect.page) <= 1));
      Object.assign(row, { lecture: true, term: m.term, cited, samePage, correct: matched && cited && a.text.toLowerCase().includes(m.term) });
    } else {
      // أسئلة «الأصعب»: يُصحَّح الحرف أينما جاء في أول الجواب (الخطوة الحاسمة تسبقه الآن)، وسؤال المحاضرة يحتاج مصدراً من مادته
      row.letter = m.level === "trap" ? trapLetter(a.text) : mcqLetter(a.text);
      if (m.lec) row.cited = a.sources.some((s) => s.courseId === m.course);
      row.correct = matched && row.letter === m.key && (!m.lec || row.cited);
      if (m.level === "trap") Object.assign(row, { src: m.src, key_why: m.why, a: a.text.slice(0, 2000) });
    }
    items.push(row);
  }
  const done = items.filter((x) => !x.error && x.via && x.matched);
  const result = { ok: true, at: o.now, id, provider: tg.provider, model: tg.model, questions: all.length, total: items.length, answered: done.length, mismatched: items.filter((x) => x.via && !x.matched).length, correct: items.filter((x) => x.correct).length, avg_ms: done.length ? Math.round(done.reduce((s, x) => s + x.ms, 0) / done.length) : null, slow: items.some((x) => x.ms > MED_SLOW_MS), items };
  await save(env, user, "med:" + id + (qi != null || byId ? ":" + (list[0] && list[0].id) : ""), result, o.now);
  return result;
}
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

/* ---------- فحص البحث وحده (المشرف): أسئلة حقيقية من محاضراته المفهرسة، والصفحة الصحيحة معروفة ----------
   لا نموذج كلام: البحث نفسه الذي يسلكه سؤال الطالب (كلمات، معنى، ترتيب، تصحيح ذاتي). الكلفة: بصمات معنى وترتيب، وكلمات إنجليزية للسؤال العربي.
   ينجح السؤال حين تكون المحاضرة والصفحة المتوقعة في أول 3 نتائج، ولا يُعدّ البحث «ضعيفاً». */
export const RETRIEVAL_SET = [
  { id: "ret-surfactant", q: "What are the main components of surfactant?", expect: [["physiology-respiratory", [16, 17]]] },
  { id: "ret-clara", q: "What do Clara cells look like and where are they found?", expect: [["anatomy-respiratory", [50, 53]]] },
  { id: "ret-macula", q: "What is the macula densa and what does it sense?", expect: [["physiology-kidney", [14]]] },
  { id: "ret-broad", q: "What are the parts of the broad ligament?", expect: [["anatomy-urogenital", [62]]] },
  { id: "ret-listening", q: "What are active listening skills?", expect: [["medical-manners-1", [21]]] },
  { id: "ret-epo", q: "How do the kidneys affect red blood cell formation?", expect: [["anatomy-urogenital", [6]]] },
  { id: "ret-ar-type2", q: "ما وظيفة الخلايا الرئوية من النوع الثاني؟", expect: [["physiology-respiratory", [16]], ["anatomy-respiratory", [59, 60, 65]]] },
  { id: "ret-ar-sertoli", q: "ما هي خلايا سيرتولي وأين توجد؟", expect: [["anatomy-urogenital", [10]]] },
  { id: "ret-ar-empathy", q: "ما أهمية التعاطف في المهنة الطبية؟", expect: [["medical-manners-1", [23]]] }
];
export const retrievalHit = (c, items, k = 3) => items.slice(0, k).some((x) => c.expect.some(([course, pages]) => x.courseId === course && pages.includes(Number(x.page))));
export async function runRetrievalCheck(env, { only = null } = {}) {
  const list = RETRIEVAL_SET.filter((c) => !only || only.includes(c.id)), rows = [];
  for (const c of list) {
    const t0 = Date.now();
    try {
      const items = await findSources(env, c.q, [], null, true);
      rows.push({ id: c.id, q: c.q, ok: retrievalHit(c, items) && !items.weak, hit: retrievalHit(c, items), weak: !!items.weak, corrected: !!items.corrected, reranked: items.reranked !== false,
        words: (items.words || []).slice(0, 10), ms: Date.now() - t0,
        top: items.slice(0, 3).map((x) => ({ course: x.courseId, number: x.number, page: x.page, score: x.score == null ? null : Math.round(x.score * 100) / 100 })) });
    } catch (e) { rows.push({ id: c.id, q: c.q, ok: false, error: String((e && e.message) || e).slice(0, 160), ms: Date.now() - t0 }); }
  }
  return { ok: true, passed: rows.filter((r) => r.ok).length, total: rows.length, rows };
}

/* ---------- مقارنة العمق (المشرف فقط، 23 ديسمبر بعد «شرحه سطحي»): هل الضعف في قواعدنا أم في النموذج؟ ----------
   السؤالان من محادثات محمد نفسه على محاضرة Renal Tubular Reabsorption and Secretion. لكل نموذج طريقتان:
   rules = طريق الطالب نفسه (تعليماتنا كاملة، وأول 3000 حرف من الصفحة 1 كما ترسلها الواجهة)
   plain = تعليمات قصيرة ونص المحاضرة كله حتى 12000 حرف، بلا قواعدنا.
   كل تشغيل طلب واحد (أو طلبان للسؤال الثاني) من الحصة المجانية، ولا يُخصم من حصة أي طالب. النتيجة كاملة في ai_eval_runs (kind = depth). */
export const DEPTH_CASE = { course: "physiology-kidney", number: 3, courseName: "Physiology of Kidney", lectureTitle: "Renal Tubular Reabsorption and Secretion" };
export const DEPTH_QS = [
  { id: "page1", turns: ["اشرح لي الصفحة 1"] },
  { id: "again", turns: ["اشرح لي الصفحة 1", "اعد الشرح"] }
];
export const PLAIN_PROMPT = "You are an excellent medical physiology tutor. A medical student studying for an English-language exam asks about the lecture below. Explain in Arabic, keeping each medical term in English. Teach in real depth: the mechanism and why it happens, the numbers and what they mean, the clinical relevance, and what exams ask. Use the lecture text below.";
async function lecturePages(env, c) {
  const rows = (await env.DB.prepare("SELECT f.page AS p, f.body AS t FROM kb_fts f JOIN kb_docs d ON d.doc_id = f.doc_id WHERE d.course_id = ? AND d.number = ? AND d.kind = 'lecture' ORDER BY CAST(f.page AS INT), f.rowid").bind(c.course, c.number).all()).results || [];
  const by = new Map();
  for (const r of rows) { const p = Number(r.p) || 0; by.set(p, (by.get(p) ? by.get(p) + " " : "") + String(r.t || "")); }
  return [...by.entries()].sort((a, b) => a[0] - b[0]).map(([p, t]) => ({ p, t }));
}
export async function runDepth(env, user, o, { target, variant, qid, streamChain }) {
  const tg = MED_TARGETS.find((x) => x.id === target);
  const q = DEPTH_QS.find((x) => x.id === qid);
  if (!tg || !q || !["rules", "plain"].includes(variant)) return { ok: false, error: "bad_request" };
  if (tg.provider === "gemini" && !env.GEMINI_API_KEY) return { ok: true, skipped: "no GEMINI_API_KEY" };
  if (tg.provider === "workers" && !env.AI) return { ok: true, skipped: "no Workers AI binding" };
  if (tg.provider === "groq" && !env.GROQ_API_KEY) return { ok: true, skipped: "no GROQ_API_KEY" };
  const envT = tg.provider === "workers" ? { ...env, AI_PROVIDERS: "workers", CF_AI_MODEL: tg.model, CF_AI_STRICT: "1" }
    : tg.provider === "gemini" ? { ...env, WORKERS_CHAT: "0", AI_PROVIDERS: "gemini", GEMINI_MODEL: tg.model, GEMINI_LITE_MODEL: tg.model }
    : { ...env, WORKERS_CHAT: "0", AI_PROVIDERS: tg.provider, GROQ_MODEL: tg.model, GROQ_FALLBACK_MODEL: tg.model };
  // حد يومي يحمي حصة الطلاب المجانية: DEPTH_DAILY تشغيلاً في اليوم (افتراضياً 10)، كل تشغيل طلب أو طلبان
  const cap = Number(env.DEPTH_DAILY) > 0 ? Number(env.DEPTH_DAILY) : 10;
  const day0 = new Date(new Date(o.now).toISOString().slice(0, 10) + "T00:00:00Z").getTime();
  const done = await env.DB.prepare("SELECT COUNT(*) AS n FROM ai_eval_runs WHERE kind = 'depth' AND created_at >= ?").bind(day0).first().catch(() => null);
  if (Number((done && done.n) || 0) >= cap) return { ok: false, error: "depth_cap", message: "بلغت مقارنة العمق حدها اليومي (" + cap + " تشغيلات)، حفاظاً على حصة الطلاب. تعود غداً." };
  const pages = await lecturePages(env, DEPTH_CASE);
  if (!pages.length) return { ok: false, error: "lecture_not_indexed" };
  const page1 = pages.filter((x) => x.p === 1).map((x) => ({ p: 1, t: x.t.slice(0, 3000) }));
  const turns = [];
  let history = [];
  for (const text of q.turns) {
    let a;
    if (variant === "rules") {
      a = await askOnce(envT, user, text, o, { explain: "ar", kmode: "both", pages: page1, courseName: DEPTH_CASE.courseName, lectureTitle: DEPTH_CASE.lectureTitle, history });
    } else {
      const full = pages.map((x) => "[ص " + x.p + "] " + x.t).join("\n").slice(0, 12000);
      const t0 = Date.now();
      a = { text: "", error: null, model: null };
      try {
        const r = await streamChain(envT, [{ role: "system", content: PLAIN_PROMPT + "\n\nLecture: " + DEPTH_CASE.lectureTitle + "\n" + full }, ...history, { role: "user", content: text }], 6000, o.fetch || fetch, () => {}, () => {}, { v12: true, v14: true });
        a.text = r.text || ""; a.model = r.model || tg.model;
      } catch (e) { a.error = String((e && e.message) || e).slice(0, 160); }
      a.ms = Date.now() - t0;
    }
    turns.push({ q: text, a: a.text, ms: a.ms, model: a.model || null, via: a.via || null, error: a.error || null });
    history = [...history, { role: "user", content: text }, { role: "assistant", content: a.text }];
  }
  const result = { ok: true, target: tg.id, model: tg.model, variant, qid, turns, at: o.now };
  try { await env.DB.prepare("INSERT INTO ai_eval_runs(user_id, kind, result, created_at) VALUES(?,?,?,?)").bind(user.id, "depth", JSON.stringify(result).slice(0, 60000), o.now).run(); } catch { /* الجدول غير موجود */ }
  return result;
}

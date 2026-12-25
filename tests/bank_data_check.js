// node tests/bank_data_check.js [مجلد البنك] [مجلد الملفات] — بنية بيانات بنك الأسئلة (site/data/bank)
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const fails = [];
function check(dir, base) {
  const ctx = { window: {} }; vm.createContext(ctx);
  const run = (f) => vm.runInContext(fs.readFileSync(f, "utf8"), ctx, { filename: f });
  run(path.join(dir, "index.js"));
  const courses = { }; vm.runInContext(fs.readFileSync(path.join(ROOT, "site/data/courses.js"), "utf8") + ";window.__ids = COURSES.map(function (c) { return c.id; });", ctx);
  const ids = new Set(ctx.window.__ids), seen = new Set();
  const arabic = (s) => typeof s === "string" && /[\u0600-\u06FF]/.test(s);
  const text = (s) => typeof s === "string" && s.trim() !== "";
  const file = (p) => text(p) && !p.includes("..") && fs.existsSync(path.join(base, p));
  const names = (o) => !!o && ["ar", "en", "fa"].every((k) => text(o[k]));
  for (const s of ctx.window.BANK_INDEX) {
    const bad = (m) => fails.push(`${s.id}: ${m}`);
    if (!/^[a-z0-9-]+$/.test(s.id || "")) bad("id");
    if (seen.has(s.id)) bad("duplicate set id"); seen.add(s.id);
    if (s.section !== "course" && s.section !== "ministry") bad("section");
    if (s.section === "course" && !ids.has(s.courseId)) bad("courseId");
    if (!names(s.title)) bad("title");
    if (s.section === "ministry" && !Number.isInteger(s.year)) bad("year");
    if (!file(s.pdf)) bad("pdf missing");
    const f = path.join(dir, s.id + ".js");
    if (!fs.existsSync(f)) { bad("data file missing"); continue; }
    run(f);
    const qs = (ctx.window.BANK || {})[s.id] || [];
    if (qs.length !== s.count || !s.count) bad(`count ${s.count} != ${qs.length}`);
    const qids = new Set();
    for (const q of qs) {
      const qb = (m) => bad(`${q.id}: ${m}`);
      if (!/^[A-Za-z0-9_-]+$/.test(q.id || "")) qb("question id");
      if (qids.has(q.id)) qb("duplicate question id"); qids.add(q.id);
      if (!text(q.en)) qb("en");
      if (!arabic(q.ar)) qb("ar");
      if (!arabic(q.why)) qb("why");
      const o = q.options || [];
      if (o.length < 2 || o.length > 5) qb("options count");
      if (!o.every((x) => text(x.en) && text(x.ar))) qb("option en/ar");
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= o.length) qb("answer");
      if (typeof q.verified !== "boolean") qb("verified");
      if (s.section === "ministry" && !names(q.subject)) qb("subject");
      if (q.note !== undefined && !arabic(q.note)) qb("note");
      if (q.passage !== undefined && !(text(q.passage.en) && arabic(q.passage.ar))) qb("passage");
      if (q.image !== undefined && !file(q.image)) qb("image missing");
    }
  }
}
if (process.argv[2]) check(path.resolve(process.argv[2]), path.resolve(process.argv[3] || process.argv[2]));
else {
  check(path.join(ROOT, "site/data/bank"), path.join(ROOT, "site"));
  check(path.join(ROOT, "tests/fixtures/bank"), path.join(ROOT, "tests/fixtures/bank"));
}
if (fails.length) { console.error("bank data FAILED:\n  " + fails.join("\n  ")); process.exit(1); }
console.log("PASS bank data");

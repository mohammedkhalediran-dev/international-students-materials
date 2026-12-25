// ربط أسئلة المحاضرة بصفحاتها: كل ربط يشير إلى سؤال وملف موجودين، والأسئلة تظهر في صفحاتها فقط.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert');
const site = path.join(__dirname, '..', 'site');
const window = {}; window.window = window;
const ctx = vm.createContext({ window, localStorage: { getItem: () => null }, location: { href: 'https://x.test/pdf-notes.html', search: '' }, document: { getElementById: () => null }, URL, URLSearchParams });
const run = (f) => { const code = fs.readFileSync(path.join(site, f), 'utf8'); ctx.STUDY = window.STUDY = window.STUDY || {}; vm.runInContext(code, ctx, { filename: f }); };
run('data/qlinks/index.js');
run('js/studio-questions.js');
const Q = window.MedixaQuestions;
let n = 0;
for (const entry of window.QLINKS_INDEX) {
  run('data/qlinks/' + entry.key + '.js');
  const links = window.QLINKS[entry.key];
  let exam = [];
  if ((links.past || []).length) {
    run('data/study/' + entry.key + '.js');
    exam = window.STUDY[entry.key].topics.find((t) => t.id === 'exam').quiz;
  }
  const fromBanks = [...(links.ministry || []), ...(links.course || [])];
  const all = [...(links.past || []), ...fromBanks];
  for (const b of new Set(fromBanks.map((m) => m.bank))) run('data/bank/' + b + '.js');
  assert.deepStrictEqual(Object.values(links.files).sort(), [...entry.files].sort(), 'files ' + entry.key);
  for (const f of entry.files) if (!f.startsWith('api/file/')) assert(fs.existsSync(path.join(site, 'files', f)), 'missing ' + f);
  for (const p of links.past || []) {
    assert(exam.some((q) => q.q === p.q), 'past question not found: ' + p.n);
    assert(p.ar && p.arOptions.length === 4, 'translation ' + p.n);
  }
  for (const m of fromBanks) assert(window.BANK[m.bank].some((q) => q.id === m.id), 'bank question ' + m.id);
  for (const x of all) for (const a of x.at) assert(links.files[a.file] && Number.isInteger(a.page) && a.page > 0, 'bad link');
  const file = entry.files[0];
  const url = file.startsWith('api/file/') ? file : 'files/' + file.split('/').map(encodeURIComponent).join('/');
  assert.strictEqual(Q.match(url).file, file, 'match reader url');
  assert.strictEqual(Q.match('files/other.pdf'), null);
  const map = Q.byPage(links, file, exam, window.BANK);
  const shown = Object.values(map).reduce((s, l) => s + l.length, 0);
  const want = all.reduce((s, x) => s + x.at.filter((a) => links.files[a.file] === file).length, 0);
  assert.strictEqual(shown, want, 'every link of the file is shown');
  n += shown;
}
console.log('PASS qlinks:', n, 'question-page links on the first file of each lecture');

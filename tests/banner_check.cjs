// بانر الرئيسية: الدماغ فوق كل البطاقات بلا عمق ثلاثي الأبعاد، والزر الرئيسي حسب تسجيل الدخول.
const assert = require('node:assert'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const root = path.join(__dirname, '..', 'site');
const css = fs.readFileSync(path.join(root, 'css/medical-banner.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const js = fs.readFileSync(path.join(root, 'js/medical-banner.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert(!/preserve-3d/.test(css), 'no preserve-3d: tilted cards must not cut through the brain');
const z = n => +css.match(new RegExp('\\.' + n + ' \\{[^}]*z-index: (\\d+)'))[1];
for (const c of ['mm-tag', 'mm-physio', 'mm-note', 'mm-clinical', 'mm-resume']) assert(z(c) < z('mm-brain'), c + ' sits behind the brain');

// تشغيل السكربت على عناصر وهمية
function run({ user, authed, lang }) {
  const made = {};
  const el = sel => made[sel] || (made[sel] = {
    sel, style: { setProperty(k, v) { this[k] = v; } }, attrs: {}, cls: new Set(), hidden: /resume$|ann$/.test(sel), textContent: '', clientWidth: 220, clientHeight: 196, isConnected: true,
    classList: { add: c => made[sel].cls.add(c), remove: c => made[sel].cls.delete(c), contains: c => made[sel].cls.has(c), toggle: (c, on) => on ? made[sel].cls.add(c) : made[sel].cls.delete(c) },
    setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k] || null; }, addEventListener() {}, removeEventListener() {}, appendChild() {},
    querySelector: s => el(s), querySelectorAll: s => [0, 1, 2, 3].map(i => el(s + i)), getBoundingClientRect: () => ({ top: 0, left: 0, width: 400, height: 196 })
  });
  const on = {}, store = authed ? { 'ms.authed': '1' } : {};
  let current = user;
  const ctx = { document: { hidden: false, querySelector: el, createElement: t => el('new-' + t), addEventListener: (k, f) => { on[k] = f; }, removeEventListener() {} },
    localStorage: { getItem: k => k in store ? store[k] : null, setItem() {} }, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    requestAnimationFrame: () => 1, cancelAnimationFrame() {}, addEventListener() {}, removeEventListener() {}, MSAuth: { user: () => current }, I18N: { lang, t: x => x } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(js, ctx);
  return { cta: el('.mm-cta'), text: el('.mm-cta-text'), brain: el('.mm-brain'), api: ctx.MedixaBanner, session(u) { current = u; if (!u) delete store['ms.authed']; on['ms:user']({ detail: u }); } };
}
let r = run({ user: null, lang: 'ar' });
assert(!('href' in r.cta.attrs), 'visitor keeps the link written in the page');
assert(/class="mm-cta" href="#semesters"><span class="mm-cta-text">استكشف الكورسات</.test(html));
r.session({ name: 'Sara' });
assert.strictEqual(r.cta.attrs.href, 'dafter.html'); assert.strictEqual(r.text.textContent, 'أكمل دراستك');
r = run({ user: null, authed: true, lang: 'en' });
assert.strictEqual(r.text.textContent, 'Continue studying', 'signed-in device shows it at once');
r.session(null);
assert.strictEqual(r.cta.attrs.href, '#semesters', 'ended session goes back to the visitor button');
assert.strictEqual(run({ user: { name: 'x' }, lang: 'fa' }).text.textContent, 'ادامهٔ مطالعه');
for (let t = 0; t <= 1.0001; t += .01) { r.api.seek(t); assert(!/NaN|undefined/.test(r.brain.style.transform) && r.brain.style.visibility === '', 'brain visible at ' + t.toFixed(2)); }
console.log('PASS banner: brain on top at every moment, main button follows sign-in');

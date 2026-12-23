// جولة المنصة (js/tour.js): كل نص بثلاث لغات، وكل رابط فيها صفحة موجودة، ولا تتزاحم مع نافذة الكورس وطلب الإشعارات.
const assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const site = path.join(__dirname, '..', 'site'), read = f => fs.readFileSync(path.join(site, f), 'utf8');
const js = read('js/tour.js'), html = read('index.html'), course = read('js/my-course.js');
const fn = n => js.slice(js.indexOf('  function ' + n + '('), js.indexOf('\n  }\n', js.indexOf('  function ' + n + '(')) + 5);
const load = lang => vm.runInNewContext('var MS = { lang: "' + lang + '" };' + ['L', 'steps', 'places'].map(fn).join('') +
  [...js.matchAll(/function (scene\w+)\(/g)].map(m => 'function ' + m[1] + '(){}').join('') + '({ steps: steps(), places: places() })');
const T = { ar: load('ar'), en: load('en'), fa: load('fa') };
assert.strictEqual(T.ar.steps.length, 8);
for (let i = 0; i < 8; i++) for (const k of ['title', 'text']) {
  const v = ['ar', 'en', 'fa'].map(l => T[l].steps[i][k]);
  assert(v.every(Boolean) && new Set(v).size === 3, 'step ' + i + ' ' + k + ' in three languages');
  assert(!/[\u0600-\u06ff]/.test(v[1]), 'no Arabic letters in English: ' + v[1]);
}
for (const p of T.ar.places) { const f = p[3].split('?')[0]; assert(fs.existsSync(path.join(site, f, f.endsWith('/') ? 'index.html' : '')), 'missing page ' + f); }
for (const m of js.matchAll(/"((?:assets|css)\/[\w/.-]+\.(?:webp|png|css))/g)) assert(fs.existsSync(path.join(site, m[1])), 'missing ' + m[1]);
const css = js.match(/CSS = "([^"]+)"/)[1];
assert(html.includes('rel="prefetch" href="' + css + '"') && read('sw.js').includes('"' + css + '"'), 'same tour.css version in the page, the script and the offline list');
assert(html.indexOf('js/tour.js') < html.indexOf('js/my-course.js'), 'tour.js loads first: my-course.js asks it before opening its own dialog');
assert(/MS\.tour && MS\.tour\.pending/.test(course) && /ms:tour-end/.test(course) && /ms:tour-end/.test(js), 'the course question waits for the tour');
assert(/tour-open/.test(course), 'no notification prompt over the tour');
assert(/index\.html#tour/.test(read('js/nav.js')) && /index\.html#tour/.test(read('js/workspace.js')), 'the tour can be found again from the menu and the help page');
console.log('PASS tour: ' + T.ar.steps.length + ' steps, ' + T.ar.places.length + ' links, three languages');

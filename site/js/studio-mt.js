/* js/studio-mt.js — مترجم على الجهاز (بلا إنترنت) في «اكتب وظلّل»: محرك Firefox (Bergamot) ونماذجه من الموقع نفسه
   (site/vendor/bergamot وsite/vendor/mt). يتحمّل وحده في الخلفية، ويبقى في حفظ المتصفح الدائم. النص لا يغادر الجهاز.
   MedixaMT: { supported, ready(to), download(to, onProgress), translate(text, to), has(to) } */
(function () {
  'use strict';
  const CACHE = 'medixa-static-1', ENGINE = [
    ['vendor/bergamot/translator.js', 40000], ['vendor/bergamot/worker/translator-worker.js', 17000],
    ['vendor/bergamot/worker/bergamot-translator-worker.js', 80000], ['vendor/bergamot/worker/bergamot-translator-worker.wasm', 5200000]];
  const files = (to, model, lex, voc) => ({ model: [`vendor/mt/en-${to}/model.en${to}.intgemm.alphas.bin.gz`, model], lex: [`vendor/mt/en-${to}/lex.50.50.en${to}.s2t.bin.gz`, lex], vocab: [`vendor/mt/en-${to}/vocab.en${to}.spm.gz`, voc] });
  const MODELS = { ar: files('ar', 22900000, 1640000, 420000), fa: files('fa', 13100000, 1730000, 420000) };
  const TERMS = ['vendor/mt/terms-ar.tsv.gz?v=tm202', 1800000];   /* قاموس المصطلحات الطبية (scripts/gen-medical-terms.py) */
  const supported = typeof WebAssembly === 'object' && typeof Worker === 'function' && typeof DecompressionStream === 'function' && 'caches' in window
    && WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));   /* SIMD */
  const abs = u => new URL(u, location.href).href;
  const list = to => ENGINE.concat(Object.values(MODELS[to]));
  const size = to => list(to).reduce((n, f) => n + f[1], 0);
  async function has(to) {
    if (!supported || !MODELS[to]) return false;
    try { const c = await caches.open(CACHE); for (const [u] of list(to)) if (!(await c.match(abs(u)))) return false; return true; } catch { return false; }
  }
  /* one download at a time per language; a finished file is kept, so a broken connection resumes at the next file */
  const jobs = {}, watchers = {};
  function download(to, onProgress) {
    if (!supported || !MODELS[to]) return Promise.reject(new Error('unsupported'));
    if (onProgress) (watchers[to] = watchers[to] || []).push(onProgress);
    if (!jobs[to]) jobs[to] = (async () => {
      const c = await caches.open(CACHE), total = size(to); let done = 0;
      const tell = n => { for (const f of watchers[to] || []) f(Math.min(99, Math.round(n / total * 100))); };
      for (const [u, s] of list(to)) {
        if (await c.match(abs(u))) { done += s; tell(done); continue; }
        const r = await fetch(abs(u)); if (r.status !== 200) throw new Error('http ' + r.status);
        const parts = []; let got = 0;
        if (r.body) for (const rd = r.body.getReader(); ;) { const x = await rd.read(); if (x.done) break; parts.push(x.value); got += x.value.length; tell(done + Math.min(got, s)); }
        else parts.push(await r.arrayBuffer());
        await c.put(abs(u), new Response(new Blob(parts), { headers: { 'content-type': u.endsWith('.wasm') ? 'application/wasm' : u.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' } }));
        done += s; tell(done);
      }
      if (to === 'ar' && !(await c.match(abs(TERMS[0])))) try { const r = await fetch(abs(TERMS[0])); if (r.status === 200) await c.put(abs(TERMS[0]), new Response(await r.blob())); } catch { /* الترجمة تعمل دونه */ }
      for (const f of watchers[to] || []) f(100);
    })().finally(() => { delete jobs[to]; delete watchers[to]; });
    return jobs[to];
  }
  /* the model files are stored compressed (Cloudflare's per-file limit) and opened here */
  async function bytes(u) {
    const c = await caches.open(CACHE), r = (await c.match(abs(u))) || (await fetch(abs(u)));
    if (!r.ok) throw new Error('missing ' + u);
    let b = await r.arrayBuffer(); const h = new Uint8Array(b, 0, 2);
    if (h[0] === 0x1f && h[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return b;
  }
  let engine = null, engineTo = '', idle = 0;
  function stop() { clearTimeout(idle); const e = engine; engine = null; engineTo = ''; if (e) e.then(t => t.delete()).catch(() => {}); }
  async function load(to) {
    if (engine && engineTo === to) return engine;
    stop(); engineTo = to;
    engine = (async () => {
      const lib = await import(abs('vendor/bergamot/translator.js'));
      class Local extends lib.TranslatorBacking {
        loadModelRegistery() { const f = MODELS[to]; return Promise.resolve([{ from: 'en', to, files: { model: { name: f.model[0] }, lex: { name: f.lex[0] }, vocab: { name: f.vocab[0] } } }]); }
        fetch(u) { return bytes(u); }
      }
      const opts = { pivotLanguage: null, downloadTimeout: 0 };
      return new lib.LatencyOptimisedTranslator(opts, new Local(opts));
    })();
    engine.catch(() => { engine = null; engineTo = ''; });
    return engine;
  }
  let chain = Promise.resolve();
  function translate(text, to) {
    const run = async () => {
      clearTimeout(idle);
      /* the PDF's line breaks are layout, not sentences; a bullet starts a sentence of its own */
      const parts = String(text).slice(0, 4000).split(/\n(?=• )/).map(x => [x.startsWith('• ') ? '• ' : '', x.replace(/^• /, '').replace(/(\p{L})-\s*\n\s*(?=\p{Ll})/gu, '$1').replace(/\s*\n\s*/g, ' ').trim()]).filter(x => x[1]);
      const t = await load(to);
      try {
        const out = [];
        for (const [mark, part] of parts) {
          const r = await Promise.race([t.translate({ from: 'en', to, text: part, html: false }), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 45000))]);
          out.push(mark + r.target.text.trim());
        }
        idle = setTimeout(stop, 180000);   /* frees the model's memory when not used */
        return out.join('\n').trim();
      } catch (e) { stop(); throw e; }
    };
    const p = chain.then(run); chain = p.catch(() => {}); return p;
  }
  /* Medical terms from the Unified Medical Dictionary: the engine gets many of them wrong, the dictionary does not. */
  let dict = null;
  function terms() {
    if (!dict) dict = bytes(TERMS[0]).then(b => {
      const m = new Map();
      for (const l of new TextDecoder().decode(b).split('\n')) { const f = l.split('\t'); if (f[1]) m.set(f[0], [f[1], f[2] === 'c']); }
      return m;
    }).catch(e => { dict = null; throw e; });
    return dict;
  }
  /* «islets» → «islet», «arteries» → «artery», «glomeruli» → «glomerulus», «vertebrae» → «vertebra» */
  const forms = p => { const out = [p], add = (re, to) => { if (re.test(p)) out.push(p.replace(re, to)); }; add(/s$/, ''); add(/es$/, ''); add(/ies$/, 'y'); add(/ae$/, 'a'); add(/i$/, 'us'); return out; };
  /* { exact: the Arabic when the whole selection is one term, list: [[english, arabic]] found inside a longer text } */
  async function lookup(text) {
    const m = await terms(), norm = String(text).toLowerCase().replace(/’/g, "'").replace(/(\p{L})-\s*\n\s*/gu, '$1').replace(/\s+/g, ' ').trim();
    const find = p => { for (const f of forms(p)) if (m.has(f)) return [f, ...m.get(f)]; return null; };
    const whole = find(norm.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '').replace(/^(?:the|a|an) /, ''));
    if (whole) return { exact: whole[1], list: [] };
    const list = [], seen = new Set();
    for (const part of norm.split(/[.,;:!?()[\]"]+/)) {
      const w = part.match(/[a-z0-9][a-z0-9'-]*/g) || [];
      for (let i = 0; i < w.length && list.length < 8;) {
        let n = Math.min(5, w.length - i), hit = null;
        for (; n > 0 && !hit; n--) {
          const p = w.slice(i, i + n).join(' ');
          if (/^(?:the|a|an|of|and|or|in|to|is|are) | (?:the|a|an|of|and|or|in|to|is|are)$/.test(p)) continue;
          const h = find(p); if (h && !(n === 1 && (h[2] || p.length < 4))) hit = h;
        }
        if (hit) { if (!seen.has(hit[0])) { seen.add(hit[0]); list.push([hit[0], hit[1]]); } i += n + 1; } else i++;
      }
    }
    return { exact: '', list };
  }
  window.MedixaMT = { supported, has, download, translate, lookup, stop, size };

  /* automatic download in the background, unless the student saves data or turned off «العمل بلا إنترنت» */
  async function auto() {
    try {
      if (!supported || !navigator.onLine || localStorage.getItem('ms.autoOffline') === '0') return;
      const n = navigator.connection || {}; if (n.saveData || /(^|-)2g$/.test(n.effectiveType || '')) return;
      const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null;
      if (est && est.quota && (est.usage + size('ar')) / est.quota > 0.75) return;
      await download('ar');
      if (localStorage.getItem('ms.lang') === 'fa') await download('fa');
    } catch { /* يُعاد في الزيارة التالية */ }
  }
  /* offline the engine files are served by the site's service worker; the reader does not register it anywhere else */
  if (supported && 'serviceWorker' in navigator && /^https?:/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
  setTimeout(auto, 7000);
})();

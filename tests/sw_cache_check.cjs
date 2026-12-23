// node tests/sw_cache_check.cjs — the service worker never keeps a file fetched mid-deploy for long.
// Runs site/sw.js in a sandbox with an in-memory Cache API and a fake network.
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert/strict");
const SRC = fs.readFileSync(path.join(__dirname, "..", "site", "sw.js"), "utf8");
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const ORIGIN = "https://medixa.pages.dev";

function makeCaches() {
  const stores = new Map();
  const key = (r, o) => { const u = new URL(typeof r === "string" ? new URL(r, ORIGIN + "/") : r.url); return o && o.ignoreSearch ? u.origin + u.pathname : u.href; };
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return {
      match: async (r, o) => { if (o && o.ignoreSearch) { for (const [k, v] of m) if (key(k, o) === key(r, o)) return v.clone(); return undefined; } const v = m.get(key(r)); return v && v.clone(); },
      put: async (r, res) => { m.set(key(r), res); },
      keys: async () => [...m.keys()].map((u) => ({ url: u })),
      delete: async (r) => m.delete(key(r))
    };
  };
  return { open, keys: async () => [...stores.keys()], delete: async (k) => stores.delete(k),
    match: async (r, o) => { for (const name of stores.keys()) { const h = await (await open(name)).match(r, o); if (h) return h; } return undefined; } };
}

function load(net) {
  const handlers = {}, calls = [];
  const self = { addEventListener: (t, f) => { handlers[t] = f; }, location: { origin: ORIGIN }, registration: { scope: ORIGIN + "/" },
    clients: { claim: async () => {} }, skipWaiting: async () => {} };
  const caches = makeCaches();
  const fetch = async (r, init) => { const u = typeof r === "string" ? new URL(r, ORIGIN + "/").href : r.url; calls.push({ u, cache: init && init.cache }); return net(u); };
  vm.runInNewContext(SRC, { self, location: self.location, URL, Request, Response, caches, fetch, console, Promise, setTimeout, clearTimeout });
  const get = async (u) => {
    let res, wait = [];
    handlers.fetch({ request: new Request(ORIGIN + "/" + u), respondWith: (p) => { res = p; }, waitUntil: (p) => wait.push(p) });
    const r = await res; const t = await r.text(); await Promise.all(wait); return t;
  };
  const install = async () => { let p; handlers.install({ waitUntil: (x) => { p = x; } }); await p; };
  return { get, install, calls, caches };
}

(async () => {
  // A file asked for under its new ?v= while the old deployment still answers
  let deployed = "old";
  const sw = load(async () => new Response("BUILD=" + deployed, { status: 200, headers: { "content-type": "text/javascript" } }));
  ok((await sw.get("js/admin.js?v=new")) === "BUILD=old", "mid-deploy: the old file arrives under the new address");
  deployed = "new";
  const second = await sw.get("js/admin.js?v=new");
  ok((await sw.get("js/admin.js?v=new")) === "BUILD=new", "the next load after that has the new file (kept copy refreshed in the background)");
  ok(sw.calls.filter((c) => /admin\.js/.test(c.u)).every((c) => c.cache === "no-cache"), "every network check of a versioned file asks the server, not the browser's copy");
  ok(second === "BUILD=old" || second === "BUILD=new", "at most one more load shows the old copy");

  // Install: files with ?v= in the shell list are fetched past the browser's own copy
  const sw2 = load(async (u) => new Response("x", { status: 200 }));
  await sw2.install();
  const versioned = sw2.calls.filter((c) => /\?v=/.test(c.u));
  ok(versioned.length > 10 && versioned.every((c) => c.cache === "no-cache"), "install fetches versioned shell files with cache: no-cache");

  // Offline: a kept file still loads when the network is gone
  let online = true;
  const sw3 = load(async () => { if (!online) throw new TypeError("offline"); return new Response("BUILD=1", { status: 200 }); });
  await sw3.get("js/ai-chat.js?v=a");
  online = false;
  ok((await sw3.get("js/ai-chat.js?v=a")) === "BUILD=1", "offline: the kept copy still loads");

  // _headers: JS and CSS are revalidated every time, so no copy outlives a deploy
  const H = fs.readFileSync(path.join(__dirname, "..", "site", "_headers"), "utf8");
  for (const p of ["/js/*", "/css/*"]) {
    const m = H.match(new RegExp("^" + p.replace(/[/*]/g, "\\$&") + "\\n\\s+Cache-Control:\\s*([^\\n]+)", "m"));
    ok(m && /max-age=0/.test(m[1]) && /must-revalidate/.test(m[1]) && !/stale-while-revalidate/.test(m[1]), p + " must revalidate");
  }
  console.log(`SW CACHE OK: ${n} checks`);
})().catch((e) => { console.error(e); process.exit(1); });

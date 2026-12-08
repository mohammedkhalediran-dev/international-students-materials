// node tests/sw_check.js — يشغّل site/sw.js في بيئة وهمية ويتحقق أن الردود الخاصة لا تُخزَّن وأن الخروج يمسح الملفات المخزنة.
const fs = require("fs"), vm = require("vm"), path = require("path");
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log("FAIL", m); } };
const src = fs.readFileSync(path.join(__dirname, "../site/sw.js"), "utf8");

function load() {
  const handlers = {}, store = {}, puts = [];
  const mkCache = (name) => ({
    addAll: async () => {},
    put: async (req, res) => { puts.push(new URL(req.url).pathname); (store[name] = store[name] || {})[req.url] = res; },
    keys: async () => Object.keys(store[name] || {}).map((u) => ({ url: u })),
    delete: async (req) => { const had = !!(store[name] || {})[req.url]; delete (store[name] || {})[req.url]; return had; }
  });
  const caches = {
    open: async (n) => mkCache(n),
    match: async (req) => { for (const n in store) if (store[n][req.url]) return store[n][req.url]; return undefined; },
    keys: async () => Object.keys(store),
    delete: async () => true
  };
  const mkRes = () => ({ status: 200, redirected: false, clone() { return mkRes(); } });
  const ctx = {
    self: { addEventListener: (t, f) => { handlers[t] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {} } },
    caches, location: { origin: "https://medixa.test" }, URL,
    fetch: async () => mkRes(), console
  };
  ctx.self.location = ctx.location;
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return { handlers, store, puts };
}
async function hit(env, p) {
  let responded = false;
  env.handlers.fetch({ request: { method: "GET", url: "https://medixa.test" + p }, respondWith: (pr) => { responded = true; env.last = pr; } });
  if (responded) await env.last;
  await new Promise((r) => setTimeout(r, 5));
  return responded;
}

(async () => {
  // ردود خاصة: لا يتدخل SW فيها ولا يخزّنها
  for (const p of ["/api/chat/messages?room=1", "/api/chat/rooms", "/api/assistant/ask", "/api/upload/admin", "/api/auth/me", "/api/sync", "/api/announcements"]) {
    const e = load();
    const responded = await hit(e, p);
    ok(!responded && !e.puts.includes(new URL("https://medixa.test" + p).pathname), "SW must not handle/cache " + p);
  }
  // ملفات الموقع العامة ما زالت تُخزَّن
  for (const p of ["/index.html", "/api/uploads.js"]) {
    const e = load();
    const responded = await hit(e, p);
    ok(responded && e.puts.length === 1, "SW still caches public " + p);
  }
  // الخروج يمسح PDF المخزنة
  const e = load();
  await hit(e, "/files/x/lecture.pdf");
  ok(Object.values(e.store).some((c) => Object.keys(c).some((u) => /\.pdf$/.test(u))), "pdf cached before logout");
  ok(typeof e.handlers.message === "function", "SW has a message handler for logout");
  if (e.handlers.message) {
    let waited;
    e.handlers.message({ data: { type: "ms-logout" }, waitUntil: (p) => { waited = p; } });
    if (waited) await waited;
    await new Promise((r) => setTimeout(r, 5));
    ok(!Object.values(e.store).some((c) => Object.keys(c).some((u) => /\.pdf$/.test(u))), "pdf cache cleared after logout");
  }
  console.log(fails ? fails + " failures" : "SW OK");
  process.exit(fails ? 1 : 0);
})();

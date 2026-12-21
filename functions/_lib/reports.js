// functions/_lib/reports.js — «الإبلاغ عن مشكلة»: الطالب (أو الزائر) يرسل بلاغاً يصل إلى لوحة الإدارة.
//   POST /api/reports {category, body, contact?, page?}     أي أحد (زائر أو حساب)؛ حد 5 بلاغات كل 10 دقائق
//   GET  /api/reports/mine                                   بلاغات الحساب الحالي مع ردّ المشرف
//   GET  /api/reports/admin?status=open|done|all             (مشرف) القائمة
//   POST /api/reports/admin/update {id, status?, note?}      (مشرف) إغلاق/إعادة فتح وردّ يراه الطالب
//   POST /api/reports/admin/delete {id}                      (مشرف) حذف
// عنوان IP لا يُخزَّن: بصمة SHA-256 فقط لحدّ الزوار. نص البلاغ يُعرض في الواجهة بـtextContent فقط.
import { currentUser } from "./auth.js";
import { audit } from "./admin.js";
import { notifyUser } from "./push.js";

const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
const fail = (error, status) => json({ ok: false, error }, status);
export const CATEGORIES = ["bug", "content", "account", "suggestion", "other"];
const STATUSES = ["open", "done"];
const LIMIT = 5, WINDOW = 10 * 60 * 1000;
const clean = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f‎‏‪-‮⁦-⁩]/g, "").trim().slice(0, n);
const line = (s, n) => clean(s, n * 2).replace(/\s+/g, " ").slice(0, n);
const idOf = (v) => (Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Number(v) : null);
const CAT_AR = { bug: "خلل تقني", content: "محتوى/ملفات", account: "الحساب", suggestion: "اقتراح", other: "أخرى" };

async function sha(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function readJson(req) {
  try { const b = await req.json(); return b && typeof b === "object" && !Array.isArray(b) ? b : null; } catch { return null; }
}
const row = (r, admin) => {
  const o = { id: r.id, category: r.category, body: r.body, status: r.status, created_at: r.created_at, handled_at: r.handled_at || null, admin_note: r.admin_note || "" };
  if (admin) Object.assign(o, { user_id: r.user_id || null, name: r.name || "", contact: r.contact || "", page: r.page || "", ua: r.ua || "", email: r.email || "" });
  return o;
};

export async function handleReports(req, env, opts = {}) {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");
  const m = /^\/api\/reports(?:\/(mine|admin|admin\/update|admin\/delete))?$/.exec(path);
  if (!m) return null;
  if (!env.DB) return fail("not_configured", 503);
  const op = m[1] || "create";
  const now = (opts.now || Date.now)();
  const me = await (opts.currentUser || currentUser)(req, env, now);
  const db = env.DB;
  if (req.method === "POST") {
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return fail("forbidden", 403);
  }

  try {
    if (op === "create") {
      if (req.method !== "POST") return fail("method_not_allowed", 405);
      const b = await readJson(req);
      if (!b) return fail("bad_request", 400);
      const category = CATEGORIES.includes(b.category) ? b.category : "other";
      const body = clean(b.body, 2001);
      if (body.length < 5) return fail("too_short", 400);
      if (body.length > 2000) return fail("too_long", 400);
      const contact = line(b.contact, 120);
      let page = line(b.page, 200);
      if (page && !page.startsWith("/")) { try { page = new URL(page).pathname.slice(0, 200); } catch { page = ""; } }
      const ua = line(req.headers.get("user-agent"), 200);
      const ip = opts.ip != null ? opts.ip : (req.headers.get("cf-connecting-ip") || "");
      const ipHash = ip ? (await sha("medixa-report:" + ip)).slice(0, 32) : null;
      const since = now - WINDOW;
      const cnt = me
        ? await db.prepare("SELECT COUNT(*) AS c FROM problem_reports WHERE user_id = ? AND created_at > ?").bind(me.id, since).first()
        : await db.prepare("SELECT COUNT(*) AS c FROM problem_reports WHERE user_id IS NULL AND ip_hash IS ? AND created_at > ?").bind(ipHash, since).first();
      if (cnt && cnt.c >= LIMIT) return fail("rate_limited", 429);
      const name = me ? line(me.name || "", 80) : null;
      const r = await db.prepare("INSERT INTO problem_reports (user_id, name, contact, category, body, page, ua, ip_hash, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)")
        .bind(me ? me.id : null, name, contact || null, category, body, page || null, ua || null, ipHash, now).run();
      const id = r.meta && r.meta.last_row_id;
      // إشعار للمشرفين (إن كانت الإشعارات مفعّلة؛ لا يؤخّر الرد)
      try {
        const admins = ((await db.prepare("SELECT id FROM users WHERE role = 'admin' AND active = 1").all()).results || []).slice(0, 10);
        if (admins.length) {
          const msg = { title: "بلاغ جديد · " + CAT_AR[category], body: body.slice(0, 120), url: "reports-admin.html", tag: "report" };
          const task = Promise.all(admins.map((a) => notifyUser(env, a.id, msg).catch(() => null))).catch(() => null);
          if (opts.waitUntil) opts.waitUntil(task);
        }
      } catch { /* بلا إشعار */ }
      return json({ ok: true, id });
    }

    if (op === "mine") {
      if (req.method !== "GET") return fail("method_not_allowed", 405);
      if (!me) return fail("unauthorized", 401);
      const rows = (await db.prepare("SELECT * FROM problem_reports WHERE user_id = ? ORDER BY id DESC LIMIT 30").bind(me.id).all()).results || [];
      return json({ ok: true, reports: rows.map((r) => row(r, false)) });
    }

    // المشرف فقط
    if (!me) return fail("unauthorized", 401);
    if (me.role !== "admin") return fail("forbidden", 403);

    if (op === "admin") {
      if (req.method !== "GET") return fail("method_not_allowed", 405);
      const st = url.searchParams.get("status") || "open";
      const where = STATUSES.includes(st) ? "WHERE r.status = ?" : "";
      const sql = `SELECT r.*, u.email AS email, COALESCE(u.name, r.name) AS name FROM problem_reports r LEFT JOIN users u ON u.id = r.user_id ${where} ORDER BY r.id DESC LIMIT 200`;
      const stmt = db.prepare(sql);
      const rows = ((where ? await stmt.bind(st).all() : await stmt.all()).results) || [];
      const counts = ((await db.prepare("SELECT status, COUNT(*) AS c FROM problem_reports GROUP BY status").all()).results) || [];
      const c = { open: 0, done: 0 };
      for (const x of counts) if (x.status in c) c[x.status] = x.c;
      return json({ ok: true, reports: rows.map((r) => row(r, true)), counts: c });
    }

    if (req.method !== "POST") return fail("method_not_allowed", 405);
    const b = await readJson(req);
    const id = b && idOf(b.id);
    if (!id) return fail("bad_request", 400);
    const cur = await db.prepare("SELECT id, user_id, name, status FROM problem_reports WHERE id = ?").bind(id).first();
    if (!cur) return fail("not_found", 404);
    const target = cur.user_id ? { id: cur.user_id, name: cur.name || "" } : null;

    if (op === "admin/update") {
      const status = b.status == null ? cur.status : b.status;
      if (!STATUSES.includes(status)) return fail("bad_status", 400);
      const hasNote = typeof b.note === "string";
      const note = hasNote ? clean(b.note, 1000) : null;
      if (hasNote) {
        await db.prepare("UPDATE problem_reports SET status = ?, admin_note = ?, handled_at = ? WHERE id = ?").bind(status, note || null, now, id).run();
      } else {
        await db.prepare("UPDATE problem_reports SET status = ?, handled_at = ? WHERE id = ?").bind(status, now, id).run();
      }
      await audit(env, me, target, "report_update", { report: id, status, note: hasNote }, "ok", now);
      // الطالب يُشعَر بالردّ أو بالإغلاق (أجهزته فقط)
      if (cur.user_id && (hasNote && note || status === "done" && cur.status !== "done")) {
        const task = notifyUser(env, cur.user_id, { title: "ردّ على بلاغك", body: (note || "تمت معالجة بلاغك. شكراً لك").slice(0, 120), url: "index.html#report", tag: "report-" + id }).catch(() => null);
        if (opts.waitUntil) opts.waitUntil(task);
      }
      return json({ ok: true });
    }

    if (op === "admin/delete") {
      await db.prepare("DELETE FROM problem_reports WHERE id = ?").bind(id).run();
      await audit(env, me, target, "report_delete", { report: id }, "ok", now);
      return json({ ok: true });
    }
    return fail("not_found", 404);
  } catch (e) {
    if (/no such table/i.test(String(e && e.message))) return fail("not_migrated", 503);
    console.error("reports", String(e && e.message).slice(0, 200));
    return fail("server", 500);
  }
}

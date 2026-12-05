// functions/_lib/anatomy.js — حفظ تقدّم «التدريب على التشريح» في حساب الطالب (بطلب محمد 2026-12-05).
// GET  /api/anatomy/progress → { snapshot|null, revision }   (401 للزائر)
// PUT  /api/anatomy/progress { snapshot, revision } → { revision } | 409 إن تغيّر من جهاز آخر
// منقول من خادم اللعبة الأصلي (dist/server/index.js) مع هوية حساب Medixa بدل حساب ChatGPT.
import { currentUser } from "./auth.js";

const PATH = "/api/anatomy/progress";
const MAX = 250000;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

export async function handleAnatomy(req, env) {
  const url = new URL(req.url);
  if (url.pathname !== PATH) return null;
  if (!env.DB) return json({ error: "unavailable" }, 503);
  let me = null;
  try { me = await currentUser(req, env, Date.now()); } catch { me = null; }
  if (!me) return json({ error: "Sign-in required" }, 401);
  try {
    if (req.method === "GET") {
      const row = await env.DB.prepare("SELECT snapshot, revision FROM anatomy_progress WHERE user_id = ?").bind(me.id).first();
      return json({ snapshot: row ? JSON.parse(row.snapshot) : null, revision: row ? row.revision : 0 });
    }
    if (req.method !== "PUT") return json({ error: "Method not allowed" }, 405);
    if (req.headers.get("origin") !== url.origin || !(req.headers.get("content-type") || "").startsWith("application/json")) return json({ error: "Invalid request" }, 403);
    const body = await req.text();
    if (body.length > MAX) return json({ error: "Progress exceeds storage limit" }, 413);
    let input;
    try { input = JSON.parse(body); } catch { return json({ error: "Invalid JSON" }, 400); }
    const s = input && input.snapshot;
    if (!s || !s.regions || typeof s.regions !== "object" || Array.isArray(s.regions) || !Number.isSafeInteger(input.revision) || input.revision < 0) return json({ error: "Invalid progress" }, 400);
    const snap = JSON.stringify(s), now = Date.now();
    const r = input.revision === 0
      ? await env.DB.prepare("INSERT OR IGNORE INTO anatomy_progress (user_id, snapshot, revision, updated_at) VALUES (?, ?, 1, ?)").bind(me.id, snap, now).run()
      : await env.DB.prepare("UPDATE anatomy_progress SET snapshot = ?, revision = revision + 1, updated_at = ? WHERE user_id = ? AND revision = ?").bind(snap, now, me.id, input.revision).run();
    return r.meta && r.meta.changes ? json({ revision: input.revision + 1 }) : json({ error: "Progress changed on another device" }, 409);
  } catch (e) {
    return json({ error: "Progress storage unavailable" }, 503);
  }
}

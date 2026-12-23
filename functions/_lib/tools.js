// functions/_lib/tools.js — أدوات تعليمية خارجية تُفتح من MEDIXA (بطلب محمد 2026-12-05).
// Speed Anatomy (التدريب على التشريح): ملفات اللعبة وقاعدة بياناتها في مشروع مستقل، وMEDIXA يعرف رابطها فقط.
//
// الإعداد المستقل (متغيرات بيئة Cloudflare لمشروع MEDIXA، لا شيء في الكود):
//   SPEED_ANATOMY_URL      رابط اللعبة (https فقط). بدونه: نسخة المنصة الخاصة anatomy/ (محمد صاحب اللعبة، 2026-12-05)
//   SPEED_ANATOMY_ENABLED  "0" يوقف البطاقة يدوياً (اختياري)
//
// GET /api/tools/config → { ok, speedAnatomy: { configured, available, status, url? } }
//   available = الرابط مضبوط + غير موقوف + الخادم فتحه بلا تسجيل دخول (200 مباشرة، لا تحويل ولا 401/403).
//   الطالب والزائر يرون url فقط إن كان available. المشرف يرى url وstatus دائماً ليجرّبه.
import { currentUser } from "./auth.js";
export const SPEED_ANATOMY_LOCAL = "anatomy/"; // نسخة المنصة الخاصة في site/anatomy/ (تُطوَّر من هذا المستودع)

const CHECK_TTL = 10 * 60 * 1000;
const cache = new Map(); // url → { at, status } لكل نسخة من العامل

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
export function cleanToolUrl(v) {
  try { const u = new URL(String(v || "").trim()); return u.protocol === "https:" ? u.href : null; } catch { return null; }
}
/* هل يفتح الرابط للطلاب بلا حساب؟ 2xx مباشرة = عام. تحويل (غالباً إلى صفحة دخول) أو 401/403 = خاص. */
export async function checkPublic(url, fetchImpl = fetch, now = Date.now()) {
  const hit = cache.get(url);
  if (hit && now - hit.at < CHECK_TTL) return hit.status;
  let status = "unreachable";
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetchImpl(url, { redirect: "manual", signal: ctl.signal, headers: { "user-agent": "MEDIXA link check" } });
    clearTimeout(t);
    if (r.status >= 200 && r.status < 300) status = "public";
    else if (r.status === 401 || r.status === 403 || (r.status >= 300 && r.status < 400) || r.type === "opaqueredirect") status = "private";
    else status = "error_" + r.status;
  } catch { status = "unreachable"; }
  cache.set(url, { at: now, status });
  return status;
}

export async function handleTools(req, env, opts = {}) {
  const p = new URL(req.url).pathname.replace(/\/+$/, "");
  if (p !== "/api/tools/config") return null;
  if (req.method !== "GET") return json({ ok: false, error: "not_found" }, 404);
  const ext = String(env.SPEED_ANATOMY_URL || "").trim();
  const url = ext ? cleanToolUrl(ext) : SPEED_ANATOMY_LOCAL;
  const off = String(env.SPEED_ANATOMY_ENABLED || "") === "0";
  let me = null;
  try { me = env.DB ? await currentUser(req, env, Date.now()) : null; } catch { me = null; }
  const admin = !!me && me.role === "admin";
  const status = !url ? "not_configured" : off ? "disabled" : !ext ? "public" : await checkPublic(url, opts.fetch || fetch);
  const available = status === "public";
  const sa = { configured: !!url, available, status };
  if (url && (available || admin)) sa.url = url;
  // تحويل ملفات Office عبر Google Drive (js/convert.js): مطفأ حتى يضبط صاحب الموقع DRIVE_CONVERT=1 ويفعّل Drive API
  const driveConvert = String(env.DRIVE_CONVERT || "") === "1" ? String(env.GOOGLE_CLIENT_ID || "") : "";
  return json({ ok: true, speedAnatomy: sa, driveConvert });
}

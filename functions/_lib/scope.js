// functions/_lib/scope.js — عزل الصلاحيات حسب الكورس (2026-12-07، بطلب محمد).
// المشرف (admin) يدير كل الكورسات. ممثل الكورس (rep) يدير كورساً واحداً فقط (rep_scopes)،
// وأي طلب لكورس آخر يُرفض في الخادم. ممثل بلا كورس مسجَّل لا يملك أي صلاحية إدارة.
export const SEMESTERS = [1, 2, 3];

/* كورس الممثل، أو null */
export function repScope(user) {
  const s = user && user.role === "rep" ? Number(user.scope) : NaN;
  return SEMESTERS.includes(s) ? s : null;
}
export const canManage = (user) => !!user && (user.role === "admin" || repScope(user) !== null);

/* الكورس الذي يديره هذا الطلب: المشرف يختار (أو الافتراضي)، والممثل كورسه فقط (طلب كورس آخر ← null = ممنوع). */
export function manageSemester(user, requested, fallback = 3) {
  if (!user) return null;
  const r = requested === undefined || requested === null || requested === "" ? null : Number(requested);
  if (user.role === "admin") return SEMESTERS.includes(r) ? r : fallback;
  const s = repScope(user);
  if (s === null) return null;
  return r === null || r === s ? s : null;
}
/* الكورسات التي يديرها: [1,2,3] للمشرف، [كورسه] للممثل، [] لغيرهما */
export const managedSemesters = (user) => (user && user.role === "admin" ? SEMESTERS.slice() : repScope(user) !== null ? [repScope(user)] : []);

/* كورس الممثل من قاعدة البيانات (قبل الترحيل: null) */
export async function scopeOf(env, userId) {
  try {
    const r = await env.DB.prepare("SELECT semester FROM rep_scopes WHERE user_id = ?").bind(userId).first();
    return r && SEMESTERS.includes(r.semester) ? r.semester : null;
  } catch { return null; }
}

/* الكورس المعروض للقراءة: المشرف يختار (?sem) أو الكورس الثالث؛ غيره كورسه (ms.sem) ثم كورس تمثيله */
export const DEFAULT_SEMESTER = 3;
export function viewSemester(user, ownSem, requested) {
  if (!user) return null;
  const r = requested === undefined || requested === null || requested === "" ? null : Number(requested);
  if (user.role === "admin") return SEMESTERS.includes(r) ? r : (SEMESTERS.includes(ownSem) ? ownSem : DEFAULT_SEMESTER);
  if (r !== null && r === repScope(user)) return r; // الممثل يعرض كورسه الذي يديره
  if (SEMESTERS.includes(ownSem)) return ownSem;
  return repScope(user);
}

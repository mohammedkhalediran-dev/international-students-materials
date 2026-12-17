// functions/_lib/custom-subjects.js — المواد المضافة من لوحة الإدارة (جدول custom_subjects).
// تُسجَّل في COURSE_SEMESTERS (الكائن نفسه) فيراها كل من يبحث عن كورس مادة: الرفع بالحساب، الإشعارات، المساعد.
// الذاكرة المؤقتة 30 ثانية داخل العامل؛ الجدول الغائب (قبل الترحيل) لا يكسر شيئاً.
import { COURSE_SEMESTERS } from "./course-semesters.js";

export const ICONS = ["lungs", "kidney", "flask", "hormone", "shield", "leaf", "book", "quill", "dumbbell", "heart", "droplet", "chat", "crescent"];
export const CATEGORY_IDS = ["basic", "general"];
const known = new Set();
let at = 0;

export async function listCustom(env) {
  try {
    const { results } = await env.DB.prepare("SELECT id, semester, name_ar, name_en, field, category, icon FROM custom_subjects ORDER BY created_at, id").all();
    return (results || []).map((r) => ({ id: r.id, semester: r.semester, nameAr: r.name_ar, name: r.name_en, field: r.field, category: r.category, icon: r.icon }));
  } catch { return []; }
}
export async function loadCustomSubjects(env, now = Date.now(), force = false) {
  if (!env || !env.DB) return;
  if (!force && now - at < 30000) return;
  at = now;
  const rows = await listCustom(env);
  for (const id of known) if (!rows.some((r) => r.id === id)) { delete COURSE_SEMESTERS[id]; known.delete(id); }
  for (const r of rows) { COURSE_SEMESTERS[r.id] = { semester: r.semester, name: r.nameAr, en: r.name || "", prof: [] }; known.add(r.id); }
}
export const resetCustomCache = () => { at = 0; };

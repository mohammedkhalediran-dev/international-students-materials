// functions/_lib/subjects.js — تعديل المواد وإخفاؤها (بطلب محمد 2026-12-09).
// المشرف لكل الكورسات، وممثل الكورس لمواد كورسه فقط (يُفرض هنا في الخادم). «الحذف» إخفاء قابل للاسترجاع:
// ملفات المادة المرفوعة تبقى محفوظة ولا تُمسّ، وتعود مع المادة عند الاسترجاع.
//   GET  /api/subjects.js        window.COURSE_EDITS = { id: {nameAr, name, field, hidden} } (عام: أسماء فقط)
//   POST /api/subjects/save      {id, nameAr?, name?, field?, hidden?}
//   POST /api/subjects/reset     {id}  يعيد المادة لما في courses.js
import { currentUser } from "./auth.js";
import { audit } from "./admin.js";
import { COURSE_SEMESTERS } from "./course-semesters.js";
import { manageSemester } from "./scope.js";

const JS = { "content-type": "application/javascript; charset=utf-8", "cache-control": "no-store" };
function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
const fail = (error, status) => json({ ok: false, error }, status);
const clip = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

export async function handleSubjects(req, env, opts = {}) {
  const p = new URL(req.url).pathname.replace(/\/+$/, "");
  if (p !== "/api/subjects.js" && !p.startsWith("/api/subjects/")) return null;

  if (p === "/api/subjects.js" && req.method === "GET") {
    let map = {};
    try {
      if (env.DB) {
        const { results } = await env.DB.prepare("SELECT course_id, name_ar, name_en, field, hidden FROM subject_edits").all();
        for (const r of results || []) map[r.course_id] = { nameAr: r.name_ar, name: r.name_en, field: r.field, hidden: !!r.hidden };
      }
    } catch { map = {}; } // قبل تطبيق الترحيل: لا تعديلات
    return new Response("window.COURSE_EDITS = " + JSON.stringify(map).replace(/</g, "\\u003c") + ";", { headers: JS });
  }

  if (req.method !== "POST") return fail("not_found", 404);
  if (!env.DB) return fail("not_configured", 503);
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin) return fail("forbidden", 403);
  const now = (opts.now || Date.now)();
  const me = await (opts.currentUser || currentUser)(req, env, now);
  if (!me) return fail("unauthorized", 401);
  let b = null;
  try { b = await req.json(); } catch { /* */ }
  const id = b && typeof b.id === "string" ? b.id : "";
  const base = Object.prototype.hasOwnProperty.call(COURSE_SEMESTERS, id) ? COURSE_SEMESTERS[id] : null;
  if (!base) return fail("unknown_course", 404);
  // الصلاحية: المشرف أو ممثل كورس هذه المادة (طلب كورس آخر ← ممنوع)
  if (manageSemester(me, base.semester) !== base.semester) return fail("forbidden_course", 403);

  try {
    if (p === "/api/subjects/reset") {
      await env.DB.prepare("DELETE FROM subject_edits WHERE course_id = ?").bind(id).run();
      await audit(env, me, null, "subject_reset", { id }, "ok", now);
      return json({ ok: true });
    }
    if (p === "/api/subjects/save") {
      const prev = (await env.DB.prepare("SELECT name_ar, name_en, field, hidden FROM subject_edits WHERE course_id = ?").bind(id).first().catch((e) => { throw e; })) || null;
      const nameAr = b.nameAr !== undefined ? clip(b.nameAr, 120) : prev ? prev.name_ar : "";
      const name = b.name !== undefined ? clip(b.name, 160) : prev ? prev.name_en : "";
      const field = b.field !== undefined ? clip(b.field, 60) : prev ? prev.field : "";
      const hidden = b.hidden !== undefined ? (b.hidden ? 1 : 0) : prev ? prev.hidden : 0;
      if (b.nameAr !== undefined && !nameAr) return fail("name_required", 400);
      await env.DB.prepare("INSERT INTO subject_edits (course_id, semester, name_ar, name_en, field, hidden, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(course_id) DO UPDATE SET name_ar = excluded.name_ar, name_en = excluded.name_en, field = excluded.field, hidden = excluded.hidden, updated_by = excluded.updated_by, updated_at = excluded.updated_at")
        .bind(id, base.semester, nameAr, name, field, hidden, me.id, now).run();
      await audit(env, me, null, hidden ? "subject_hide" : "subject_edit", { id, nameAr, name, field, hidden }, "ok", now);
      return json({ ok: true, edit: { nameAr, name, field, hidden: !!hidden } });
    }
  } catch { return fail("not_migrated", 503); }
  return fail("not_found", 404);
}

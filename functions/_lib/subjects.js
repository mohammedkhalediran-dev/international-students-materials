// functions/_lib/subjects.js — تعديل المواد وإخفاؤها (بطلب محمد 2026-12-09).
// المشرف لكل الكورسات، وممثل الكورس لمواد كورسه فقط (يُفرض هنا في الخادم). «الحذف» إخفاء قابل للاسترجاع:
// ملفات المادة المرفوعة تبقى محفوظة ولا تُمسّ، وتعود مع المادة عند الاسترجاع.
//   GET  /api/subjects.js        window.COURSE_EDITS = { id: {nameAr, name, field, hidden} } (عام: أسماء فقط)
//   POST /api/subjects/save      {id, nameAr?, name?, field?, hidden?}
//   POST /api/subjects/reset     {id}  يعيد المادة لما في courses.js
import { currentUser } from "./auth.js";
import { audit } from "./admin.js";
import { COURSE_SEMESTERS } from "./course-semesters.js";
import { purgeCourse } from "../../netlify/lib/core.mjs";
import { kvStore } from "./kvstore.js";
import { manageSemester, SEMESTERS } from "./scope.js";
import { listCustom, loadCustomSubjects, ICONS, CATEGORY_IDS } from "./custom-subjects.js";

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
        for (const r of results || []) map[r.course_id] = { nameAr: r.name_ar, name: r.name_en, field: r.field, hidden: !!r.hidden, deleted: r.hidden === 2 };
      }
    } catch { map = {}; } // قبل تطبيق الترحيل: لا تعديلات
    const custom = env.DB ? await listCustom(env) : [];
    const safe = (v) => JSON.stringify(v).replace(/</g, "\\u003c");
    return new Response("window.CUSTOM_COURSES = " + safe(custom) + ";\nwindow.COURSE_EDITS = " + safe(map) + ";", { headers: JS });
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
  await loadCustomSubjects(env, now, true);
  if (p === "/api/subjects/add") {
    const semester = Number(b && b.semester);
    if (!SEMESTERS.includes(semester)) return fail("bad_semester", 400);
    if (manageSemester(me, semester) !== semester) return fail("forbidden_course", 403);
    const nameAr = clip(b.nameAr, 120), name = clip(b.name, 160), field = clip(b.field, 60);
    if (!nameAr) return fail("name_required", 400);
    const category = CATEGORY_IDS.includes(b.category) ? b.category : "basic";
    const icon = ICONS.includes(b.icon) ? b.icon : "book";
    try {
      const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM custom_subjects").first();
      if (count && count.n >= 150) return fail("too_many", 429);
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
      let id = "c-" + (slug ? slug + "-" : "") + now.toString(36);
      let k = 0;
      while (Object.prototype.hasOwnProperty.call(COURSE_SEMESTERS, id)) id = "c-" + (slug ? slug + "-" : "") + now.toString(36) + "-" + (++k);
      await env.DB.prepare("INSERT INTO custom_subjects (id, semester, name_ar, name_en, field, category, icon, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(id, semester, nameAr, name, field, category, icon, me.id, now).run();
      await audit(env, me, null, "subject_add", { id, semester, nameAr, name }, "ok", now);
      await loadCustomSubjects(env, now, true);
      return json({ ok: true, course: { id, semester, nameAr, name, field, category, icon } }, 201);
    } catch { return fail("not_migrated", 503); }
  }
  const id = b && typeof b.id === "string" ? b.id : "";
  const base = Object.prototype.hasOwnProperty.call(COURSE_SEMESTERS, id) ? COURSE_SEMESTERS[id] : null;
  if (!base) return fail("unknown_course", 404);
  // الصلاحية: المشرف أو ممثل كورس هذه المادة (طلب كورس آخر ← ممنوع)
  if (manageSemester(me, base.semester) !== base.semester) return fail("forbidden_course", 403);

  try {
    if (p === "/api/subjects/delete") {
      // حذف نهائي: لا استرجاع من الواجهة. ملفات المادة المرفوعة وروابطها تُحذف أيضاً.
      if (!b || b.confirm !== true) return fail("confirm_required", 400);
      const store = opts.store || (env.LECTURES ? kvStore(env.LECTURES) : null);
      const custom = !!(await env.DB.prepare("SELECT 1 AS x FROM custom_subjects WHERE id = ?").bind(id).first());
      const removed = store ? await purgeCourse({ store }, id) : 0;
      if (custom) {
        await env.DB.prepare("DELETE FROM custom_subjects WHERE id = ?").bind(id).run();
        await env.DB.prepare("DELETE FROM subject_edits WHERE course_id = ?").bind(id).run();
      } else { // مادة من courses.js: لا تُحذف من الملف نفسه، فتُعلَّم محذوفة نهائياً (تختفي من كل الصفحات)
        await env.DB.prepare("INSERT INTO subject_edits (course_id, semester, name_ar, name_en, field, hidden, updated_by, updated_at) VALUES (?, ?, '', '', '', 2, ?, ?) ON CONFLICT(course_id) DO UPDATE SET hidden = 2, updated_by = excluded.updated_by, updated_at = excluded.updated_at")
          .bind(id, base.semester, me.id, now).run();
      }
      await audit(env, me, null, "subject_delete", { id, name: base.name, files: removed, custom }, "ok", now);
      await loadCustomSubjects(env, now, true);
      return json({ ok: true, removed, custom });
    }
    if (p === "/api/subjects/reset") {
      const cur = await env.DB.prepare("SELECT hidden FROM subject_edits WHERE course_id = ?").bind(id).first();
      if (cur && cur.hidden === 2) return fail("deleted", 410);
      await env.DB.prepare("DELETE FROM subject_edits WHERE course_id = ?").bind(id).run();
      await audit(env, me, null, "subject_reset", { id }, "ok", now);
      return json({ ok: true });
    }
    if (p === "/api/subjects/save") {
      const prev = (await env.DB.prepare("SELECT name_ar, name_en, field, hidden FROM subject_edits WHERE course_id = ?").bind(id).first().catch((e) => { throw e; })) || null;
      if (prev && prev.hidden === 2) return fail("deleted", 410);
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

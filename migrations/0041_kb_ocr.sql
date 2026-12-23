-- قراءة الملفات المصوّرة بيد المشرف: نص الملف بعد قراءته ينتظر هنا حتى يراجعه المشرف فيحفظه في الفهرس أو يستبعده.
-- لا يرى الطلاب شيئاً من هذا الجدول. إعادة التطبيق آمنة.
CREATE TABLE IF NOT EXISTS kb_ocr (
  doc_id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  model TEXT NOT NULL DEFAULT '',
  bytes INTEGER NOT NULL DEFAULT 0,
  ms INTEGER NOT NULL DEFAULT 0,
  tokens_in INTEGER NOT NULL DEFAULT 0,
  tokens_out INTEGER NOT NULL DEFAULT 0,
  finish TEXT,
  created_at INTEGER NOT NULL DEFAULT 0
);

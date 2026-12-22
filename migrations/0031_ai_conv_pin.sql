-- تثبيت محادثة المساعد في أعلى القائمة (2026-12-22). الخطأ "duplicate column" عند الإعادة يتجاهله migrate.js.
ALTER TABLE ai_conversations ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;

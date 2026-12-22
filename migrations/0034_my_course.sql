-- ملفات الطالب ودفاتره داخل المواد (بطلب محمد 2026-12-22). course فارغ = بلا مادة.
-- gone = 1 دفتر حذفه صاحبه: يبقى رقمه فقط حتى لا يعيده جهاز آخر ما زال يحفظه.
ALTER TABLE my_files ADD COLUMN course TEXT NOT NULL DEFAULT '';
ALTER TABLE my_notebooks ADD COLUMN course TEXT NOT NULL DEFAULT '';
ALTER TABLE my_notebooks ADD COLUMN gone INTEGER NOT NULL DEFAULT 0;

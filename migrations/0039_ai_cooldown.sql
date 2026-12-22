-- نموذج تعطّل (حصة اليوم انتهت، لا يجيب، اسم غير موجود): يُتخطّى لمدة محددة في كل الطلبات، لا في نسخة الخادم وحدها.
-- بلا بيانات طلاب: اسم المزوّد والنموذج وسبب التخطي فقط.
CREATE TABLE IF NOT EXISTS ai_cooldown (
  k TEXT PRIMARY KEY,
  until INTEGER NOT NULL,
  why TEXT
);

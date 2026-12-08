-- عدّاد محاولات رمز الرفع لكل عنوان جهاز (مجزّأ). يُزاد بجملة واحدة ذرّية قبل مقارنة الرمز،
-- فلا تتجاوز الطلبات المتوازية حد المحاولات (بخلاف KV الذي لا يدعم الكتابة الشرطية).
CREATE TABLE IF NOT EXISTS upload_attempts (
  k TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  first INTEGER NOT NULL
);

-- نتائج «قارن أجوبة المساعد» (المشرف فقط): الأسئلة الثابتة وأجوبة النماذج الحقيقية، لمقارنة قبل وبعد. لا بيانات طلاب فيها.
CREATE TABLE IF NOT EXISTS ai_eval_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  result TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

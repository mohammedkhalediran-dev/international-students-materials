-- بلاغات المشاكل من الطلاب (والزوار) إلى لوحة الإدارة.
CREATE TABLE IF NOT EXISTS problem_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  name TEXT,
  contact TEXT,
  category TEXT NOT NULL DEFAULT 'other',
  body TEXT NOT NULL,
  page TEXT,
  ua TEXT,
  ip_hash TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at INTEGER NOT NULL,
  handled_at INTEGER,
  admin_note TEXT
);
CREATE INDEX IF NOT EXISTS idx_reports_status ON problem_reports(status, id);
CREATE INDEX IF NOT EXISTS idx_reports_user ON problem_reports(user_id, id);
CREATE INDEX IF NOT EXISTS idx_reports_ip ON problem_reports(ip_hash, created_at);

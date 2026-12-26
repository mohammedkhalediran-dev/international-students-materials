-- مدة التبليغ (بطلب محمد 2026-12-26): التبليغ بلا صف هنا = دائم (كما كان). مع صف = ينتهي عند expires_at ثم يذهب للأرشيف.
-- التبليغ المنتهي يبقى ظاهراً للطالب حتى يشاهده (announcement_seen). إعادة التطبيق آمنة.
CREATE TABLE IF NOT EXISTS announcement_expiry (
  announcement_id INTEGER PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS announcement_seen (
  announcement_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  seen_at INTEGER NOT NULL,
  PRIMARY KEY (announcement_id, user_id)
);

#!/usr/bin/env bash
# تحديث «مختبر التشريح» من إصدار جديد لـSpeed Anatomy في فرع مراجعة مستقل.
#   tools/anatomy-lab/update.sh --url https://speedanatomy.app            (الموقع المنشور)
#   tools/anatomy-lab/update.sh --dist ~/Speed-Anatomy/dist [--dist ...]  (ملفات الإصدار المبني)
#   أضف --push لرفع فرع المراجعة إلى GitHub. لا يرفع أبداً إلى cloudflare-upload ولا main ولا production.
# الخطوات: فرع anatomy-import/<التاريخ> ← import.py ← الفحوص (الخادم + المتصفح مع حجب speedanatomy.app واستعادة تقدّم من الإصدار السابق) ← commit.
set -euo pipefail
cd "$(dirname "$0")/../.."
PUSH=0; ARGS=()
for a in "$@"; do if [ "$a" = "--push" ]; then PUSH=1; else ARGS+=("$a"); fi; done
[ ${#ARGS[@]} -gt 0 ] || { sed -n 2,6p "$0"; exit 2; }
if [ -n "$(git status --porcelain)" ]; then echo "✗ يوجد تعديلات غير محفوظة؛ احفظها أو تجاهلها أولاً"; exit 1; fi
BASE=$(git branch --show-current)
BR="anatomy-import/$(date +%Y%m%d-%H%M)"
git checkout -q -b "$BR"
echo "• فرع المراجعة: $BR (من $BASE)"
OLD=$(python3 -c "import json;print(json.load(open('site/anatomy/game/manifest.json'))['game_version'])" 2>/dev/null || echo none)
python3 -I tools/anatomy-lab/import.py "${ARGS[@]}"
NEW=$(python3 -c "import json;print(json.load(open('site/anatomy/game/manifest.json'))['game_version'])")
echo "• الفحوص"
node --no-warnings tests/anatomy_api_check.mjs
node --no-warnings tests/tools_api_check.mjs
python3 -I tests/anatomy_lab_check.py
git add -A site/anatomy/game
if git diff --cached --quiet; then
  echo "• لا جديد في هذا الإصدار ($NEW). حذف الفرع."; git checkout -q "$BASE"; git branch -q -D "$BR"; exit 0
fi
git commit -q -m "مختبر التشريح: استيراد Speed Anatomy $OLD → $NEW (فحوص المتصفح والتقدّم ناجحة)"
echo "✓ جاهز للمراجعة: $BR"
git --no-pager diff --stat HEAD~1 | tail -3
if [ "$PUSH" = 1 ]; then git push -u origin "$BR"; fi
echo "النشر بعد المراجعة فقط: ادمج $BR في فرع العمل ثم ارفعه كالمعتاد."

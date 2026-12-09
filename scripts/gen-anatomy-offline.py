#!/usr/bin/env python3
"""يولّد site/anatomy/offline-files.json: قائمة الصور (مصغّرات، شرائح الدماغ، brain2d) لتحميلها في الخلفية بعد فتح مختبر التشريح.
شغّله بعد كل استيراد (tools/anatomy-lab/update.sh) أو أي تغيير في الصور."""
import json, os
root = os.path.join(os.path.dirname(__file__), "..", "site", "anatomy", "game")
out = []
for d in ("thumbs", "brain2d", os.path.join("data", "brainsec")):
    p = os.path.join(root, d)
    if os.path.isdir(p):
        out += [d.replace(os.sep, "/") + "/" + f for f in sorted(os.listdir(p)) if f.endswith((".webp", ".png", ".jpg"))]
json.dump(out, open(os.path.join(root, "..", "offline-files.json"), "w"), ensure_ascii=False)
print(len(out), "files")

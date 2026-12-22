#!/usr/bin/env python3
"""يولّد قائمة SHELL في site/sw.js من وسوم صفحات الطلاب (سكربتات وأنماط وخطوط وصور محلية).
الاستعمال: python3 scripts/gen-sw-shell.py   (بعد أي تغيير في وسوم <script>/<link>/<img> أو أرقام ?v=)"""
import re, pathlib, sys
site = pathlib.Path(__file__).resolve().parent.parent / "site"
PAGES = ["index.html", "course.html", "semester.html", "study.html", "workspace.html", "chat.html", "dm.html", "exams.html",
         "timetable.html", "profile.html", "grades.html", "login.html", "privacy.html", "terms.html", "pdf-notes.html", "dafter.html", "assistant.html"]
refs = set(PAGES)
for p in PAGES:
    h = (site / p).read_text(encoding="utf-8")
    for m in re.finditer(r'''(?:src|href)=["']([^"'#]+)["']''', h):
        u = m.group(1)
        if re.match(r"^(https?:|//|data:|mailto:|tel:|api/|/api/)", u): continue
        u = u[2:] if u.startswith("./") else u
        if u.endswith(".html") or u.startswith("#") or u == "": continue
        if not (site / u.split("?")[0]).exists(): continue
        base = u.split("?")[0]
        if base.startswith(("vendor/", "assets/login/", "data/study/")): continue  # تُحمَّل عند الحاجة وتبقى في الحفظ الدائم
        if base.startswith("assets/") and (site / base).stat().st_size > 120_000: continue  # صور كبيرة: عند أول ظهور
        refs.add(u)
refs.add("fonts/ibm-plex-sans-arabic-400-arabic.woff2")
body = ",\n".join('  "%s"' % u for u in sorted(refs))
sw = site / "sw.js"
s = sw.read_text(encoding="utf-8")
new = re.sub(r"var SHELL = \[.*?\n\];", lambda m: "var SHELL = [\n" + body + "\n];", s, count=1, flags=re.S)
if new == s: print("SHELL unchanged"); sys.exit(0)
sw.write_text(new, encoding="utf-8"); print("SHELL:", len(refs), "entries")

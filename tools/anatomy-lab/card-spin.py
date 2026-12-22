#!/usr/bin/env python3
"""يولّد site/assets/lab/<نموذج>.webp: شبكة إطارات دوران كاملة من نماذج مختبر التشريح لبطاقة الرئيسية.
التشغيل: python3 -I tools/anatomy-lab/card-spin.py [عدد الإطارات] [الجودة]"""
import base64, io, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
N = int(sys.argv[1]) if len(sys.argv) > 1 else 48
Q = int(sys.argv[2]) if len(sys.argv) > 2 else 24
W, H, COLS = 184, 144, 8
def make(name):
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/opt/pw-browsers/chromium", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"])
        g = b.new_page(); g.goto("file://" + ROOT + "/tools/anatomy-lab/card-spin.html")
        g.add_script_tag(path=ROOT + "/site/anatomy/game/data/" + name + ".js")
        size = g.evaluate("([n,w,h])=>setup(n,w,h)", [name, W * 2, H * 2])
        sheet = Image.new("RGBA", (W * COLS, H * -(-N // COLS)))
        for i in range(N):
            im = Image.open(io.BytesIO(base64.b64decode(g.evaluate("f=>frame(f)", i / N).split(",")[1]))).convert("RGBA").resize((W, H), Image.LANCZOS)
            sheet.paste(im, (i % COLS * W, i // COLS * H))
        b.close()
    out = ROOT + "/site/assets/lab/" + name + ".webp"; os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet.save(out, quality=Q, alpha_quality=30, method=6)
    if name == "brain": sheet.crop((0, 0, W, H)).save(ROOT + "/site/assets/lab/still.webp", quality=70, method=6)
    return name, size, os.path.getsize(out)
if __name__ == "__main__":
    with ProcessPoolExecutor(3) as ex:
        for r in ex.map(make, ["brain", "skull", "heart"]): print(*r)

#!/usr/bin/env python3
"""استيراد إصدار من Speed Anatomy إلى «مختبر التشريح» داخل MEDIXA.

ما يكتبه: site/anatomy/game/ فقط (ملفات اللعبة المستوردة + manifest.json + markup.html + الصور).
ما لا يلمسه أبداً (طبقة MEDIXA): site/anatomy/index.html (الاسم والتنقل وزر الرجوع)، progress.js (الدخول وحفظ التقدّم)، anatomy.css.

المصدر (واحد منهما):
  --dist PATH   مجلد الإصدار المبني (dist أو dist/client) كما في ملف المشروع المضغوط؛ يُكرَّر إن كانت النماذج في ملف منفصل.
  --url  URL    الموقع المنشور (مثل https://speedanatomy.app).
  (مستودع المصدر الأصلي web/game-src غير متاح لنا؛ إن توفر لاحقاً يُبنى ثم يُستورد ناتجه بـ --dist.)
الصور المصغّرة وشرائح الدماغ: من المصدر، ثم من --assets-url (الافتراضي https://speedanatomy.app)، ثم من النسخة المحلية السابقة.

الاستعمال (يُفضَّل عبر tools/anatomy-lab/update.sh الذي ينشئ فرع مراجعة ويشغّل الفحوص):
  python3 -I tools/anatomy-lab/import.py --dist ~/Speed-Anatomy/dist
  python3 -I tools/anatomy-lab/import.py --url https://speedanatomy.app
"""
import argparse, hashlib, concurrent.futures as cf, datetime, functools, http.server, json, os, re, shutil, subprocess, sys, tempfile, threading

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GAME = os.path.join(ROOT, "site", "anatomy", "game")
HERE = os.path.dirname(os.path.abspath(__file__))
CHROMIUM = os.environ.get("CHROMIUM_PATH", "/opt/pw-browsers/chromium")


def die(msg):
    print("✗ " + msg, file=sys.stderr)
    sys.exit(1)


class Source:
    """يقرأ ملفاً من الإصدار بمسار الموقع (مثل /game/game.js)."""

    def __init__(self, dist=None, url=None):
        self.url = url.rstrip("/") if url else None
        self.dist = []
        for d in dist or []:
            for c in (d, os.path.join(d, "client"), os.path.join(d, "dist", "client"), os.path.join(d, "Speed-Anatomy", "dist", "client")):
                if os.path.isdir(os.path.join(c, "game")) or os.path.isfile(os.path.join(c, "play", "index.html")):
                    self.dist.append(c)
                    break
            else:
                die("لم أجد مجلد game أو play/index.html داخل " + d)
        if dist and not any(os.path.isfile(os.path.join(c, "play", "index.html")) for c in self.dist):
            die("لا يوجد play/index.html في أي مجلد --dist")
        self.label = ("dist:" + ",".join(os.path.basename(os.path.dirname(os.path.dirname(c))) or c for c in self.dist)) if self.dist else ("url:" + self.url)

    def get(self, path):
        path = path.split("#")[0]
        if self.dist:
            for c in self.dist:
                p = os.path.join(c, path.split("?")[0].lstrip("/"))
                if os.path.isfile(p):
                    with open(p, "rb") as f:
                        return f.read()
            return None
        return http_get(self.url + path)


def http_get(url):
    r = subprocess.run(["curl", "-s", "-f", "-L", "--max-time", "60", url], capture_output=True)
    return r.stdout if r.returncode == 0 else None


def extract(page_js):
    """من سكربت صفحة /play: العلامات (DOM)، ترتيب السكربتات، وبصمات الإصدارات."""
    node = r"""
const s = require('fs').readFileSync(0, 'utf8');
const k = s.indexOf("__html:'"); if (k < 0) { console.log('{}'); process.exit(0); }
let i = k + 8, j = i; while (true) { if (s[j] === '\\') { j += 2; continue; } if (s[j] === "'") break; j++; }
const dom = eval("'" + s.slice(i, j) + "'");
const w = s.match(/W=(\[[^\]]*\])/);
const r = s.match(/JSON\.parse\('(\{"[^']*?\})'\)/);
console.log(JSON.stringify({ dom, scripts: w ? JSON.parse(w[1]) : null, versions: r ? JSON.parse(r[1]) : null }));
"""
    out = subprocess.run(["node", "-e", node], input=page_js, capture_output=True)
    if out.returncode != 0:
        die("تعذّر تحليل سكربت الصفحة: " + out.stderr.decode()[:300])
    return json.loads(out.stdout or b"{}")


def serve(root):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    h = functools.partial(Quiet, directory=root)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def enumerate_assets(stage, info):
    """يشغّل اللعبة في متصفح بلا شبكة خارجية ليعرف أسماء كل الصور المصغّرة وشرائح الدماغ."""
    from playwright.sync_api import sync_playwright
    tmp = tempfile.mkdtemp(prefix="anlab-enum-")
    os.makedirs(os.path.join(tmp, "anatomy"))
    os.symlink(stage, os.path.join(tmp, "anatomy", "game"))
    src = open(os.path.join(stage, "game.js"), encoding="utf-8").read()
    end = src.rstrip().rfind("})();")
    if end < 0:
        raise RuntimeError("بنية game.js تغيّرت (لا يوجد غلاف })();)")
    hook = 'window.__SA={R:(typeof REGIONS!=="undefined"?REGIONS:null),B:(typeof BRAINSEC!=="undefined"?BRAINSEC:null),C:(typeof B2D_CARD!=="undefined"?B2D_CARD:null)};\n'
    open(os.path.join(tmp, "anatomy", "enum-game.js"), "w", encoding="utf-8").write(src[:end] + hook + src[end:])
    scripts = ["game/" + s.split("?")[0] if s != "game.js" else "enum-game.js" for s in info["scripts"]]
    page = "<!doctype html><meta charset=utf-8><link rel=stylesheet href='game/game.css'><body>" + info["dom"] + "".join(
        "<script src='%s'></script>" % s for s in scripts) + "</body>"
    open(os.path.join(tmp, "anatomy", "enum.html"), "w", encoding="utf-8").write(page)
    srv = serve(tmp)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(executable_path=CHROMIUM, args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader"])
            pg = b.new_page()
            pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
            pg.goto("http://127.0.0.1:%d/anatomy/enum.html" % srv.server_port)
            pg.wait_for_function("window.__SA && window.__SA.R", timeout=60000)
            res = pg.evaluate("""() => {
              const th = new Set(), opt = new Set(), bs = [], b2 = new Set();
              for (const g of Object.keys(__SA.R)) {
                const r = __SA.R[g];
                (r.levels || []).forEach((_, i) => { th.add(g + "-" + i + ".webp"); th.add(g + "-" + i + "l.webp"); });
                if (r.dataFile) (r.levels || []).slice(0, 4).forEach((_, i) => { opt.add(r.dataFile + "-" + i + ".webp"); opt.add(r.dataFile + "-" + i + "l.webp"); });
              }
              if (__SA.B) ["x", "y", "z"].forEach(a => (__SA.B.pos[a] || []).forEach((_, i) => bs.push(a + "_" + i + ".webp")));
              if (__SA.C) Object.values(__SA.C).forEach(m => Object.values(m).forEach(f => b2.add(f + ".webp")));
              return { thumbs: [...th], optional: [...opt].filter(f => !th.has(f)), brainsec: bs, brain2d: [...b2] };
            }""")
            b.close()
    finally:
        srv.shutdown()
        shutil.rmtree(tmp, ignore_errors=True)
    return res


def main():
    ap = argparse.ArgumentParser()
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--dist", action="append", help="يمكن تكراره: مجلد الكود ومجلد النماذج")
    g.add_argument("--url")
    ap.add_argument("--assets-url", default="https://speedanatomy.app")
    args = ap.parse_args()
    src = Source(dist=args.dist, url=args.url)
    raw = open(os.path.join(HERE, "patches.json"), "rb").read()
    patches = json.loads(raw)
    mtag = "m" + hashlib.sha256(raw).hexdigest()[:6]  # يتغيّر مع تعديلات MEDIXA فلا تبقى نسخة قديمة في ذاكرة المتصفح

    # 1) صفحة /play وسكربتها
    html = src.get("/play/index.html") if src.dist else src.get("/play/")
    if not html:
        die("تعذّر جلب صفحة /play من " + src.label)
    html = html.decode("utf-8", "replace")
    m = re.search(r'src="([^"]*play/page-[^"]+\.js)[^"]*"', html.replace("%28", "(").replace("%29", ")"))
    if not m:
        die("لم أجد سكربت صفحة اللعبة في /play")
    page_js = src.get(m.group(1))
    if not page_js:
        die("تعذّر جلب " + m.group(1))
    info = extract(page_js)
    if not info.get("dom") or not info.get("scripts") or not info.get("versions"):
        die("بنية صفحة اللعبة تغيّرت (العلامات/السكربتات/البصمات غير موجودة) — راجع import.py")
    css = re.search(r'href="/game/(game\.css[^"]*)"', html)
    info["css"] = css.group(1).replace("&amp;", "&") if css else "game.css"

    # 2) ملفات اللعبة إلى مجلد مؤقت
    stage = tempfile.mkdtemp(prefix="anlab-stage-")
    os.makedirs(os.path.join(stage, "data"))
    files = sorted(set(info["versions"]) | {s.split("?")[0] for s in info["scripts"]} | {"game.css"})
    missing_core = []
    for f in files:
        data = src.get("/game/" + f + ("?v=" + info["versions"][f] if f in info["versions"] else ""))
        if data is None:
            missing_core.append(f)
            continue
        os.makedirs(os.path.dirname(os.path.join(stage, f)), exist_ok=True)
        open(os.path.join(stage, f), "wb").write(data)
    if missing_core:
        die("ملفات أساسية لم تُجلب: " + ", ".join(missing_core))

    # 3) تعديلات MEDIXA
    applied = []
    for p in patches["patches"]:
        fp = os.path.join(stage, p["file"])
        s = open(fp, encoding="utf-8").read()
        n = s.count(p["find"])
        if n == 0 and p.get("required"):
            die("التعديل المطلوب لم يجد نصه في %s: %s (%s)" % (p["file"], p["find"], p["why"]))
        open(fp, "w", encoding="utf-8").write(s.replace(p["find"], p["replace"]))
        applied.append({"find": p["find"], "count": n})
    for root, _, names in os.walk(stage):
        for nm in names:
            if nm.endswith((".js", ".css")) and not root.endswith("data"):
                s = open(os.path.join(root, nm), encoding="utf-8", errors="replace").read()
                for bad in patches["forbidden"]:
                    if bad in s:
                        die("بقي نص ممنوع «%s» في %s — أضف له تعديلاً في patches.json" % (bad, nm))

    # 4) الصور المصغّرة وشرائح الدماغ
    try:
        lists = enumerate_assets(stage, info)
    except Exception as e:  # noqa: BLE001
        die("تعذّر تعداد الصور بتشغيل اللعبة: %s" % e)
    jobs = [("thumbs/" + n, "/game/thumbs/" + n) for n in lists["thumbs"]] + \
           [("data/brainsec/" + n, "/game/data/brainsec/" + n) for n in lists["brainsec"]] + \
           [("brain2d/" + n, "/game/brain2d/" + n) for n in lists.get("brain2d", [])]
    optional = set("thumbs/" + n for n in lists.get("optional", []))  # أسماء محتملة (صور «المكافأة» في الإصدارات الأحدث): غيابها ليس نقصاً
    jobs += [("thumbs/" + n, "/game/thumbs/" + n) for n in lists.get("optional", [])]

    def fetch_asset(job):
        rel, web = job
        data = src.get(web)
        how = "source"
        if data is None and args.assets_url:
            data, how = http_get(args.assets_url.rstrip("/") + web), "assets-url"
        if data is None and os.path.isfile(os.path.join(GAME, rel)):
            data, how = open(os.path.join(GAME, rel), "rb").read(), "previous"
        if data is None or data[:4] != b"RIFF":
            return rel, None
        out = os.path.join(stage, rel)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        open(out, "wb").write(data)
        return rel, how

    got, missing = {}, []
    with cf.ThreadPoolExecutor(8) as ex:
        for rel, how in ex.map(fetch_asset, jobs):
            if how:
                got[how] = got.get(how, 0) + 1
            elif rel not in optional:
                missing.append(rel)

    # 5) العلامات والبيان
    open(os.path.join(stage, "markup.html"), "w", encoding="utf-8").write(info["dom"])
    manifest = {
        "_note": "مولَّد بواسطة tools/anatomy-lab/import.py — لا تعدّله يدوياً.",
        "source": src.label,
        "imported_at": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "game_version": info["versions"].get("game.js"),
        "css": "game.css?v=%s-%s" % (info["versions"].get("game.css", ""), mtag),
        "scripts": ["%s?v=%s-%s" % (s.split("?")[0], info["versions"].get(s.split("?")[0], ""), mtag) for s in info["scripts"]],
        "versions": info["versions"],
        "patches": applied,
        "assets": {"thumbs": len(lists["thumbs"]) + sum(1 for r in optional if os.path.isfile(os.path.join(stage, r))), "brainsec": len(lists["brainsec"]), "brain2d": len(lists.get("brain2d", [])), "from": got, "missing": missing,
                   "excluded": patches.get("_excluded_assets")},
    }
    json.dump(manifest, open(os.path.join(stage, "manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    # 6) الاستبدال
    if os.path.isdir(GAME):
        shutil.rmtree(GAME)
    shutil.move(stage, GAME)
    os.chmod(GAME, 0o755)
    for root, dirs, names in os.walk(GAME):
        for d in dirs:
            os.chmod(os.path.join(root, d), 0o755)
        for nm in names:
            os.chmod(os.path.join(root, nm), 0o644)
    print("✓ استيراد %s — game.js %s" % (src.label, manifest["game_version"]))
    print("  الصور: %d مصغّرة، %d شريحة دماغ، %d صورة دماغ ثنائية؛ المصدر: %s" % (len(lists["thumbs"]), len(lists["brainsec"]), len(lists.get("brain2d", [])), got))
    if missing:
        print("  ! تعذّر جلب %d ملف: %s" % (len(missing), ", ".join(missing[:20])))
    print("  التالي: python3 -I tests/anatomy_lab_check.py")


if __name__ == "__main__":
    main()

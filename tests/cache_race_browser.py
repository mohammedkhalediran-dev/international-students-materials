"""Deploy race: a page asks for js/x.js?v=NEW while the old deployment still answers, so the
old file arrives under the new address. With the _headers rule for /js/* the next load must get
the new file, not the stuck copy. Run: python3 tests/cache_race_browser.py [path/to/_headers]
Needs Playwright with Chromium (CHROMIUM env var for a custom binary)."""
import os, sys, threading, http.server, fnmatch
from playwright.sync_api import sync_playwright

HEADERS = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "site", "_headers")

def rules(path):
    out, cur = [], None
    for line in open(path, encoding="utf-8"):
        if not line.strip() or line.lstrip().startswith("#"): continue
        if not line[0].isspace(): cur = [line.strip(), {}]; out.append(cur)
        elif cur and ":" in line:
            k, v = line.strip().split(":", 1); cur[1][k.strip()] = v.strip()
    return out

RULES = rules(HEADERS)
STATE = {"deployed": "old"}  # what the server answers for js/x.js, whatever the ?v=
FILES = {
    "/page.html": lambda: '<!doctype html><script src="js/x.js?v=new"></script>',
    "/js/x.js": lambda: 'window.BUILD = "%s";' % STATE["deployed"],
}

class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        path = self.path.split("?")[0]  # like Pages: the query does not pick the file
        if path not in FILES: self.send_error(404); return
        body = FILES[path]().encode()
        etag = '"%s"' % STATE["deployed"] if path.endswith(".js") else '"page"'
        if self.headers.get("If-None-Match") == etag:
            self.send_response(304); self.send_header("ETag", etag); self.end_headers(); return
        self.send_response(200)
        self.send_header("content-type", "text/html" if path.endswith(".html") else "text/javascript")
        self.send_header("ETag", etag)
        for pat, hs in RULES:
            if fnmatch.fnmatch(path, pat):
                for k, v in hs.items(): self.send_header(k, v)
        self.end_headers(); self.wfile.write(body)

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = "http://127.0.0.1:%d" % srv.server_address[1]

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROMIUM") or None, args=["--no-sandbox", "--disable-gpu"])
    ctx = b.new_context(service_workers="block")  # a first visit, before any service worker
    pg = ctx.new_page()
    pg.goto(base + "/page.html"); first = pg.evaluate("window.BUILD")
    STATE["deployed"] = "new"  # the new deployment is now everywhere
    pg.goto(base + "/page.html"); second = pg.evaluate("window.BUILD")
    b.close()
srv.shutdown()
print("first load:", first, "| next load:", second)
assert first == "old", "the race was not reproduced"
assert second == "new", "the old file stayed under the new ?v= address"
print("CACHE RACE OK")

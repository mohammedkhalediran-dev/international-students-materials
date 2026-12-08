// node tests/sw_version_check.js — يربط ?v= في الصفحات بـ V في sw.js ويتحقق من تسجيل خدمة العمل في صفحات الغلاف.
// القاعدة (CLAUDE.md): عند تغيير CSS/JS يُغيَّر ?v= في الصفحات وV في sw.js.
// يُقاس التغيير مقابل نقطة التفرّع (git merge-base BASE_REF HEAD)، لا مقابل آخر BASE_REF، كي لا يُحاسَب الفرع على ما تغيّر في main بعده.
// BASE_REF (الأصل origin/main) مطلوب: إن لم يوجد يفشل الفحص. لتخطّيه عمداً (نسخة بلا تاريخ git مثلاً): SW_VERSION_CHECK_SKIP=1
const fs = require("fs"), path = require("path"), cp = require("child_process");
const root = path.join(__dirname, "..");
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log("FAIL", m); } };

const pages = fs.readdirSync(path.join(root, "site")).filter((f) => f.endsWith(".html"));
const REF = /(?:src|href)="((?:css|js|data)\/[^"?]+\.(?:css|js))(\?v=[^"]*)?"/g;
const refs = {}; // ملف -> { قيمة ?v= : [صفحات] }
function scan(read) {
  const out = {};
  for (const pg of pages) {
    const html = read(pg); if (html == null) continue;
    let m; REF.lastIndex = 0;
    while ((m = REF.exec(html))) { const v = m[2] || "(none)"; ((out[m[1]] = out[m[1]] || {})[v] = out[m[1]][v] || []).push(pg); }
  }
  return out;
}
const cur = scan((pg) => fs.readFileSync(path.join(root, "site", pg), "utf8"));
for (const f in cur) {
  const vals = Object.keys(cur[f]);
  ok(!vals.includes("(none)"), f + " is referenced without ?v= in " + (cur[f]["(none)"] || []).join(","));
  ok(vals.length === 1, f + " has different ?v= values across pages: " + vals.map((v) => v + " [" + cur[f][v].join(",") + "]").join(" vs "));
}

// تسجيل خدمة العمل في كل صفحة يحفظها sw.js في SHELL
const sw = fs.readFileSync(path.join(root, "site/sw.js"), "utf8");
const shell = JSON.parse(/var SHELL = (\[.*?\]);/.exec(sw)[1]).filter((f) => f.endsWith(".html"));
ok(shell.length > 0, "SHELL lists html pages");
for (const pg of shell) ok(/navigator\.serviceWorker\.register\(/.test(fs.readFileSync(path.join(root, "site", pg), "utf8")), pg + " must register sw.js");

// تغيير ملف CSS/JS يوجب تغيير ?v= في الصفحات وV في sw.js
const BASE = process.env.BASE_REF || "origin/main";
const git = (a) => cp.execFileSync("git", a, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
let base = null;
try { git(["rev-parse", "--verify", BASE]); base = git(["merge-base", BASE, "HEAD"]).trim(); } catch { /* لا مرجع */ }
if (!base) {
  if (process.env.SW_VERSION_CHECK_SKIP === "1") console.log("skip: no " + BASE + " (version-bump check not run; SW_VERSION_CHECK_SKIP=1)");
  else ok(false, "no base ref " + BASE + " (or no merge-base with HEAD): fetch it (git fetch origin main), set BASE_REF, or set SW_VERSION_CHECK_SKIP=1 to skip on purpose");
} else {
  // نقطة التفرّع مقابل شجرة العمل: يشمل التغييرات غير المحفوظة أيضاً
  const changed = git(["diff", "--name-only", base, "--", "site"]).split("\n").filter(Boolean);
  const baseRefs = scan((pg) => { try { return git(["show", base + ":site/" + pg]); } catch { return null; } });
  const bumped = [];
  for (const f in cur) {
    if (!changed.includes("site/" + f) || !baseRefs[f]) continue;
    bumped.push(f);
    ok(Object.keys(baseRefs[f])[0] !== Object.keys(cur[f])[0], f + " changed but its ?v= was not bumped");
  }
  if (bumped.length) {
    const V = (s) => (/var V = "([^"]+)"/.exec(s) || [])[1];
    ok(V(git(["show", base + ":site/sw.js"])) !== V(sw), "CSS/JS changed (" + bumped.join(", ") + ") but V in sw.js was not bumped");
  }
}
console.log(fails ? fails + " failures" : "SW VERSION OK");
process.exit(fails ? 1 : 0);

// node tests/page_ids_check.cjs — كل عنصر يستعمله سكربت الصفحة عبر $("id") موجود في HTML أو يُنشئه السكربت نفسه.
// السبب: في 2026-12-21 أسقط دمجٌ أزرار الإيموجي من chat.html وdm.html فتوقفت الدردشة كلها.
const fs = require("node:fs"), assert = require("node:assert/strict");
let n = 0;
for (const page of ["chat", "dm"]) {
  const html = fs.readFileSync(`site/${page}.html`, "utf8"), js = fs.readFileSync(`site/js/${page}.js`, "utf8");
  const ids = new Set([...js.matchAll(/\$\("([\w-]+)"\)/g)].map((m) => m[1]));
  for (const id of ids) {
    const ok = html.includes(`id="${id}"`) || js.includes(`.id = "${id}"`);
    assert.ok(ok, `${page}.js يستعمل #${id} وهو غير موجود في ${page}.html`); n++;
  }
}
console.log("PAGE IDS OK: " + n);

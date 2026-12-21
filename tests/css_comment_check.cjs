// node tests/css_comment_check.cjs — يمنع تعليقاً ينغلق مبكراً في ملفات CSS (مثل «--dm-*/» داخل تعليق) فيبتلع القاعدة التالية بصمت.
// بعد حذف التعليقات: لا حرف عربي ولا فارسي خارج القيم النصية، ولا قوسَي فتح وإغلاق غير متوازنين.
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "..", "site", "css");
let bad = 0, files = 0;
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".css"))) {
  files++;
  const src = fs.readFileSync(path.join(dir, f), "utf8");
  const noComments = src.replace(/\/\*[\s\S]*?\*\//g, "");
  const noStrings = noComments.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""');
  const m = /[\u0600-\u06ff]/.exec(noStrings);
  if (m) { const line = noStrings.slice(0, m.index).split("\n").length; console.error(`FAIL ${f}: نص عربي خارج تعليق قرب السطر ${line} (تعليق انغلق مبكراً؟)`); bad++; }
  let depth = 0; for (const ch of noStrings) { if (ch === "{") depth++; else if (ch === "}") depth--; if (depth < 0) break; }
  if (depth !== 0) { console.error(`FAIL ${f}: أقواس غير متوازنة (${depth})`); bad++; }
}
if (bad) process.exit(1);
console.log(`PASS css_comment_check (${files} ملفاً)`);

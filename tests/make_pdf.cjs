// tests/make_pdf.cjs <path> <pages> [extra bytes] — ملف PDF حقيقي للفحوص (بحجم اختياري)
const fs = require("fs"), path = require("path"), PDFLib = require(path.join(__dirname, "../site/vendor/pdf-lib.min.js"));
(async () => {
  const [out, pages, extra] = process.argv.slice(2);
  const d = await PDFLib.PDFDocument.create(), font = await d.embedFont(PDFLib.StandardFonts.Helvetica);
  for (let i = 1; i <= Number(pages); i++) d.addPage([595, 842]).drawText("Innate immunity page " + i, { x: 50, y: 780, size: 24, font });
  if (extra) await d.attach(require("crypto").randomBytes(Number(extra)), "pad.bin");
  fs.writeFileSync(out, await d.save({ useObjectStreams: false }));
})();

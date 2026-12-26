// يستبدل منتقي الملفات والرفع فقط؛ باقي المسار هو الكود الحقيقي
(function () {
  var pick = 0;
  MsgX.pickFiles = function (accept, multiple, cb) {
    var kind = pick++ % 2;
    if (kind === 0) fetch("demo-clip.mp4").then(function (r) { return r.blob(); }).then(function (b) { cb([new File([b], "clip.mp4", { type: "video/mp4" })]); });
    else cb([new File(["%PDF-1.4 demo"], "ملخص فسلجة الكلية - المحاضرة الثالثة.pdf", { type: "application/pdf" })]);
  };
  MsgX.uploadBig = function (p, progress) {
    progress("جارٍ الرفع… 60%");
    return new Promise(function (ok) { setTimeout(function () { progress(""); var id = p.url; parent.S.media[id] = MsgX.bigLine(p, id); ok(id); }, 600); });
  };
})();

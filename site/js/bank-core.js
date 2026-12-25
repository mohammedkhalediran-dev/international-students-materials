/* منطق بنك الأسئلة بلا واجهة (يفحصه tests/bank_core_check.cjs) */
(function (root) {
  "use strict";
  function obj(v) { return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }
  // answers = {معرّف السؤال: رقم الخيار}. «wrong» لا تشمل المتروك بلا جواب
  function grade(questions, answers) {
    var r = { correct: 0, total: questions.length, blank: 0, wrong: [] };
    questions.forEach(function (q) {
      var a = answers[q.id];
      if (a === undefined) r.blank++; else if (a === q.answer) r.correct++; else r.wrong.push(q.id);
    });
    return r;
  }
  // استئناف اختبار محفوظ: لا يبقى إلا ما يطابق الأسئلة الحالية (قد يُصحَّح الملف بعد الحفظ)
  function restore(saved, questions) {
    var s = obj(saved), a = obj(s.answers), f = obj(s.flags), out = { answers: {}, flags: {}, index: 0 };
    questions.forEach(function (q) {
      var v = a[q.id];
      if (Number.isInteger(v) && v >= 0 && v < q.options.length) out.answers[q.id] = v;
      if (f[q.id] === true) out.flags[q.id] = true;
    });
    if (Number.isInteger(s.index)) out.index = Math.max(0, Math.min(s.index, questions.length - 1));
    return out;
  }
  function best(history, setId) {
    var top = null;
    (Array.isArray(history) ? history : []).forEach(function (h) {
      if (!h || h.set !== setId || !(h.total > 0)) return;
      if (!top || h.correct / h.total > top.correct / top.total) top = { correct: h.correct, total: h.total };
    });
    return top;
  }
  function subjects(questions) {
    var list = [], by = {};
    questions.forEach(function (q) {
      if (!q.subject) return;
      var k = q.subject.en;
      if (!by[k]) list.push(by[k] = { subject: q.subject, questions: [] });
      by[k].questions.push(q);
    });
    return list;
  }
  // بحث متسامح: بلا تشكيل، وتتساوى صور الألف والياء والكاف
  function fold(v) {
    return String(v == null ? "" : v).toLowerCase().replace(/[\u064B-\u065F\u0670]/g, "").replace(/[أإآ]/g, "ا").replace(/[ىی]/g, "ي").replace(/ک/g, "ك").replace(/ة/g, "ه").replace(/\u200c/g, " ");
  }
  function match(text, query) {
    var hay = fold(text);
    return fold(query).split(/\s+/).every(function (word) { return !word || hay.indexOf(word) >= 0; });
  }
  var api = { match: match, grade: grade, restore: restore, best: best, subjects: subjects };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.BankCore = api;
})(typeof window !== "undefined" ? window : this);

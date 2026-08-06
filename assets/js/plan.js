/* ============================================================
   plan.js — 試験日から逆算した週次学習プランを生成 (window.Plan)
   ============================================================ */
(function () {
  "use strict";

  function daysUntil(examStr) {
    var today = new Date(Store.todayStr() + "T00:00:00");
    var exam = new Date(examStr + "T00:00:00");
    return Math.round((exam - today) / 86400000);
  }

  function fmt(d) { return (d.getMonth() + 1) + "/" + d.getDate(); }

  // lessons: lessons.json の lessons 配列 / fields: fields 配列
  function generate(examStr, lessons, fields) {
    var days = daysUntil(examStr);
    if (days == null || isNaN(days)) return { error: "試験日を正しく入力してください。" };
    if (days < 0) return { error: "試験日が過去になっています。日付を確認してください。" };

    var fieldName = {};
    (fields || []).forEach(function (f) { fieldName[f.id] = f.name; });

    var weeksLeft = Math.max(1, Math.ceil(days / 7));
    var reviewWeeks = Math.min(2, Math.max(0, Math.floor(weeksLeft * 0.25)));
    var studyWeeks = Math.max(1, weeksLeft - reviewWeeks);
    var perWeek = Math.ceil(lessons.length / studyWeeks);

    var plan = [];
    var start = new Date(Store.todayStr() + "T00:00:00");
    var wIndex = 0;

    for (var i = 0; i < studyWeeks; i++) {
      var chunk = lessons.slice(i * perWeek, (i + 1) * perWeek);
      if (!chunk.length) break;
      var focus = {};
      chunk.forEach(function (l) { focus[l.field] = (focus[l.field] || 0) + 1; });
      var focusLabel = Object.keys(focus).map(function (fid) {
        return (fieldName[fid] || fid) + " " + focus[fid] + "レッスン";
      }).join(" / ");
      plan.push(weekBlock(wIndex++, start, "学習", focusLabel, chunk.length + "レッスンを読む + 章末クイズ"));
    }
    for (var r = 0; r < reviewWeeks; r++) {
      plan.push(weekBlock(wIndex++, start, "復習", "総復習 + 弱点補強", "間違えた問題の復習・一問一答の周回"));
    }
    // 最終週は必ず模試
    if (plan.length) {
      var last = plan[plan.length - 1];
      last.type = "仕上げ";
      last.focus = "模擬試験 + 苦手分野の最終確認";
      last.todo = "学科・実技の模試を時間を計って解く";
    }

    return {
      days: days, weeks: plan.length,
      perWeek: perWeek, examDate: examStr,
      lessonsPerDay: Math.max(1, Math.round(perWeek / 7 * 10) / 10),
      plan: plan
    };
  }

  function weekBlock(idx, start, type, focus, todo) {
    var s = new Date(start); s.setDate(s.getDate() + idx * 7);
    var e = new Date(s); e.setDate(e.getDate() + 6);
    return { week: idx + 1, range: fmt(s) + "〜" + fmt(e), type: type, focus: focus, todo: todo };
  }

  window.Plan = { generate: generate, daysUntil: daysUntil };
})();

/* ============================================================
   store.js — localStorage 統一ラッパ (window.Store)
   すべての永続データはこのモジュール経由で読み書きする。
   単一キー "fp2nav:v1" に JSON で集約。
   ============================================================ */
(function () {
  "use strict";

  var KEY = "fp2nav:v1";
  var SCHEMA = 1;

  function todayStr(d) {
    d = d || new Date();
    // JSTの日付文字列(YYYY-MM-DD)。端末TZに依存させず日付境界を安定させる。
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function defaults() {
    return {
      schemaVersion: SCHEMA,
      settings: { theme: "auto", consentShown: false, createdAt: todayStr() },
      progress: {},
      streak: { lastVisit: null, count: 0, best: 0 },
      quizStats: {},   // fieldId -> { answered, correct }
      srs: {},         // qid -> { box, due, wrongCount, lastResult }
      badges: {},      // badgeId -> ISO日付 or 取得時のtoday文字列
      exam: { date: null, weeklyPlan: [] }
    };
  }

  var cache = null;

  function load() {
    if (cache) return cache;
    var raw;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) { cache = defaults(); return cache; }
    try {
      var data = JSON.parse(raw);
      cache = migrate(data);
    } catch (e) {
      cache = defaults();
    }
    return cache;
  }

  function migrate(data) {
    var d = defaults();
    // 浅いマージ(将来スキーマ変更時はここでバージョン別処理)
    data = data || {};
    for (var k in d) {
      if (!(k in data) || data[k] == null) data[k] = d[k];
    }
    data.schemaVersion = SCHEMA;
    return data;
  }

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(load())); } catch (e) { /* 容量超過等は無視 */ }
    // 同一ページ内リスナへ通知
    document.dispatchEvent(new CustomEvent("store:change"));
  }

  /* ---------- 設定 ---------- */
  function getSettings() { return load().settings; }
  function setSetting(k, v) { load().settings[k] = v; persist(); }

  /* ---------- 進捗 ---------- */
  function setLessonDone(lessonId, done) {
    var p = load().progress;
    if (done) p[lessonId] = { done: true, ts: new Date().toISOString() };
    else delete p[lessonId];
    persist();
  }
  function isLessonDone(lessonId) {
    var e = load().progress[lessonId];
    return !!(e && e.done);
  }
  function doneCount() { return Object.keys(load().progress).length; }
  function doneCountByField(fieldId) {
    var p = load().progress, n = 0;
    for (var id in p) { if (id.indexOf(fieldId + "/") === 0 && p[id].done) n++; }
    return n;
  }

  /* ---------- ストリーク(連続学習日数) ---------- */
  function daysBetween(a, b) {
    var ms = (new Date(b + "T00:00:00")) - (new Date(a + "T00:00:00"));
    return Math.round(ms / 86400000);
  }
  function touchStreak() {
    var s = load().streak;
    var today = todayStr();
    if (s.lastVisit === today) return s;           // 本日は計上済み
    if (s.lastVisit == null) { s.count = 1; }
    else {
      var gap = daysBetween(s.lastVisit, today);
      if (gap === 1) s.count += 1;                 // 連続
      else if (gap > 1) s.count = 1;               // 途切れ→リセット(優しくやり直し)
      // gap<=0(時計巻き戻し等)は据え置き
    }
    if (s.count > s.best) s.best = s.count;
    s.lastVisit = today;
    persist();
    return s;
  }
  function getStreak() { return load().streak; }

  /* ---------- クイズ統計 ---------- */
  function recordQuiz(fieldId, isCorrect) {
    var qs = load().quizStats;
    if (!qs[fieldId]) qs[fieldId] = { answered: 0, correct: 0 };
    qs[fieldId].answered += 1;
    if (isCorrect) qs[fieldId].correct += 1;
    persist();
  }
  function getQuizStats() { return load().quizStats; }
  function totalCorrect() {
    var qs = load().quizStats, n = 0;
    for (var f in qs) n += qs[f].correct;
    return n;
  }

  /* ---------- SRS(間隔反復) ---------- */
  var BOX_DAYS = [0, 1, 3, 7, 999]; // box index -> 次回までの日数(4=定着)
  function srsReview(qid, isCorrect) {
    var srs = load().srs;
    var e = srs[qid] || { box: 0, due: todayStr(), wrongCount: 0, lastResult: null };
    if (isCorrect) e.box = Math.min(e.box + 1, 4);
    else { e.box = Math.max(e.box - 1, 1); e.wrongCount += 1; }
    e.lastResult = isCorrect ? "correct" : "wrong";
    var add = BOX_DAYS[e.box];
    var due = new Date(); due.setDate(due.getDate() + add);
    e.due = e.box >= 4 ? null : todayStr(due); // 定着したら出題終了
    if (e.box >= 4) delete srs[qid]; else srs[qid] = e;
    persist();
  }
  function srsDue() {
    var srs = load().srs, today = todayStr(), out = [];
    for (var qid in srs) { if (srs[qid].due && srs[qid].due <= today) out.push(qid); }
    return out;
  }
  function srsCount() { return Object.keys(load().srs).length; }

  /* ---------- バッジ ---------- */
  function awardBadge(id) {
    var b = load().badges;
    if (b[id]) return false;      // 既取得
    b[id] = todayStr();
    persist();
    return true;                  // 新規取得
  }
  function hasBadge(id) { return !!load().badges[id]; }
  function getBadges() { return load().badges; }

  /* ---------- 試験・プラン ---------- */
  function setExam(dateStr) { load().exam.date = dateStr; persist(); }
  function setPlan(plan) { load().exam.weeklyPlan = plan; persist(); }
  function getExam() { return load().exam; }

  /* ---------- データ管理 ---------- */
  function exportJSON() { return JSON.stringify(load(), null, 2); }
  function importJSON(str) {
    var data = JSON.parse(str);
    cache = migrate(data);
    persist();
  }
  function reset() { cache = defaults(); persist(); }

  window.Store = {
    todayStr: todayStr, KEY: KEY,
    getSettings: getSettings, setSetting: setSetting,
    setLessonDone: setLessonDone, isLessonDone: isLessonDone,
    doneCount: doneCount, doneCountByField: doneCountByField,
    touchStreak: touchStreak, getStreak: getStreak,
    recordQuiz: recordQuiz, getQuizStats: getQuizStats, totalCorrect: totalCorrect,
    srsReview: srsReview, srsDue: srsDue, srsCount: srsCount,
    awardBadge: awardBadge, hasBadge: hasBadge, getBadges: getBadges,
    setExam: setExam, setPlan: setPlan, getExam: getExam,
    exportJSON: exportJSON, importJSON: importJSON, reset: reset
  };
})();

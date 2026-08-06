/* ============================================================
   badges.js — 実績バッジのカタログと判定 (window.Badges)
   Store の状態を見て条件を満たしたバッジを付与する。
   ============================================================ */
(function () {
  "use strict";

  // lessons.json のレッスン総数はロード後に注入する(Progress側から setTotals)
  var totals = { all: 69, byField: {} };

  var CATALOG = [
    { id: "first-lesson", icon: "👣", name: "はじめの一歩", desc: "最初のレッスンを完了", check: function () { return S().doneCount() >= 1; } },
    { id: "streak-7",     icon: "🔥", name: "7日連続",     desc: "7日つづけて学習", check: function () { return S().getStreak().best >= 7; } },
    { id: "streak-30",    icon: "⚡", name: "30日連続",    desc: "30日つづけて学習", check: function () { return S().getStreak().best >= 30; } },
    { id: "correct-100",  icon: "💯", name: "100問正解",   desc: "クイズで累計100問正解", check: function () { return S().totalCorrect() >= 100; } },
    { id: "correct-500",  icon: "🎯", name: "500問正解",   desc: "クイズで累計500問正解", check: function () { return S().totalCorrect() >= 500; } },
    { id: "field-01-clear", icon: "🗺️", name: "ライフ制覇",   desc: "①ライフの全レッスン完了", check: function () { return fieldClear("01-life"); } },
    { id: "field-02-clear", icon: "🛡️", name: "リスク制覇",   desc: "②リスク管理の全レッスン完了", check: function () { return fieldClear("02-risk"); } },
    { id: "field-03-clear", icon: "📈", name: "金融制覇",     desc: "③金融資産運用の全レッスン完了", check: function () { return fieldClear("03-finance"); } },
    { id: "field-04-clear", icon: "🧾", name: "タックス制覇", desc: "④タックスの全レッスン完了", check: function () { return fieldClear("04-tax"); } },
    { id: "field-05-clear", icon: "🏠", name: "不動産制覇",   desc: "⑤不動産の全レッスン完了", check: function () { return fieldClear("05-realestate"); } },
    { id: "field-06-clear", icon: "👪", name: "相続制覇",     desc: "⑥相続の全レッスン完了", check: function () { return fieldClear("06-inheritance"); } },
    { id: "mogi-60",      icon: "🎓", name: "模試6割突破",   desc: "模擬試験で6割以上を獲得", check: function () { return !!S().hasBadge("mogi-60"); } },
    { id: "all-clear",    icon: "👑", name: "全分野コンプ",   desc: "全レッスンを完了", check: function () { return totals.all > 0 && S().doneCount() >= totals.all; } }
  ];

  function S() { return window.Store; }
  function fieldClear(fid) {
    var need = totals.byField[fid] || 0;
    return need > 0 && S().doneCountByField(fid) >= need;
  }

  function setTotals(t) { totals = t; }

  // 条件を満たすバッジを付与。新規取得したものを配列で返す。
  function checkAll() {
    if (!S()) return [];
    var newly = [];
    CATALOG.forEach(function (b) {
      // mogi-60 は模試側で直接 awardBadge する特殊バッジなのでここでは付与しない
      if (b.id === "mogi-60") return;
      if (!S().hasBadge(b.id) && b.check()) {
        if (S().awardBadge(b.id)) newly.push(b);
      }
    });
    return newly;
  }

  function catalog() { return CATALOG; }
  function byId(id) { return CATALOG.filter(function (b) { return b.id === id; })[0]; }

  window.Badges = { setTotals: setTotals, checkAll: checkAll, catalog: catalog, byId: byId };
})();

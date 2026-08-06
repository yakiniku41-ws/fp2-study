/* ============================================================
   theme.js — ダークモード切替(自動 + 手動トグルを記憶)
   ============================================================ */
(function () {
  "use strict";
  function apply(mode) {
    var root = document.documentElement;
    if (mode === "light" || mode === "dark") root.setAttribute("data-theme", mode);
    else root.removeAttribute("data-theme"); // auto = OS設定に従う
  }
  function current() {
    return (window.Store ? Store.getSettings().theme : null) || "auto";
  }
  function cycle() {
    // auto → light → dark → auto
    var next = { auto: "light", light: "dark", dark: "auto" }[current()] || "auto";
    if (window.Store) Store.setSetting("theme", next);
    apply(next);
    updateBtn();
    return next;
  }
  function icon(mode) { return mode === "dark" ? "🌙" : mode === "light" ? "☀️" : "🌗"; }
  function label(mode) { return mode === "dark" ? "ダーク" : mode === "light" ? "ライト" : "自動"; }
  function updateBtn() {
    var btn = document.getElementById("theme-toggle");
    if (!btn) return;
    var m = current();
    btn.textContent = icon(m);
    btn.setAttribute("aria-label", "テーマ切替(現在: " + label(m) + ")");
    btn.title = "テーマ: " + label(m);
  }
  // 初期適用は描画前に行いたいので即実行
  apply(current());
  document.addEventListener("DOMContentLoaded", updateBtn);

  window.Theme = { apply: apply, cycle: cycle, current: current, updateBtn: updateBtn };
})();

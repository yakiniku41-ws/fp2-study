/* ============================================================
   tooltip.js — 専門用語ツールチップ
   <button class="term" data-term="per">PER</button> のように書くと、
   glossary.json の定義をホバー/フォーカス/タップで表示する。
   ============================================================ */
(function () {
  "use strict";

  var root = document.documentElement.getAttribute("data-root") || "";
  var dict = null;
  var pop = null;
  var current = null;

  function ensurePop() {
    if (pop) return pop;
    pop = document.createElement("div");
    pop.className = "tooltip-pop";
    pop.setAttribute("role", "tooltip");
    pop.hidden = true;
    document.body.appendChild(pop);
    return pop;
  }

  function show(el) {
    if (!dict) return;
    var t = dict[el.getAttribute("data-term")];
    if (!t) return;
    var p = ensurePop();
    p.innerHTML =
      '<span class="t-name">' + t.name +
      (t.yomi ? ' <span class="t-yomi">(' + t.yomi + ")</span>" : "") +
      "</span>" + t.def;
    p.hidden = false;
    var r = el.getBoundingClientRect();
    // 既定は要素の下。画面外なら上に反転。
    p.style.left = Math.max(8, Math.min(window.innerWidth - p.offsetWidth - 8, r.left + window.scrollX)) + "px";
    var below = r.bottom + window.scrollY + 8;
    var above = r.top + window.scrollY - p.offsetHeight - 8;
    p.style.top = (r.bottom + p.offsetHeight + 8 > window.innerHeight ? Math.max(8, above) : below) + "px";
    current = el;
  }

  function hide() { if (pop) pop.hidden = true; current = null; }

  function bind(el) {
    if (el.__ttBound) return; el.__ttBound = true;
    if (el.tagName !== "BUTTON") el.setAttribute("tabindex", "0");
    el.setAttribute("aria-label", "用語の意味を表示: " + el.textContent);
    el.addEventListener("mouseenter", function () { show(el); });
    el.addEventListener("mouseleave", hide);
    el.addEventListener("focus", function () { show(el); });
    el.addEventListener("blur", hide);
    el.addEventListener("click", function (e) {
      e.preventDefault();
      if (current === el) hide(); else show(el);
    });
  }

  function scan() {
    document.querySelectorAll(".term[data-term]").forEach(bind);
  }

  function init() {
    fetch(root + "assets/data/glossary.json")
      .then(function (r) { return r.json(); })
      .then(function (data) {
        dict = {};
        (data.terms || []).forEach(function (t) { dict[t.id] = t; });
        scan();
      })
      .catch(function () { /* 用語辞書が読めなくても本文は成立させる */ });
    // スクロール/リサイズで位置ずれするので閉じる
    window.addEventListener("scroll", hide, { passive: true });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
  }

  document.addEventListener("DOMContentLoaded", init);
  window.Tooltip = { rescan: scan };
})();

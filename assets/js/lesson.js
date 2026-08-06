/* ============================================================
   lesson.js — レッスンページ共通の挙動 (window.Lesson)
   ・分野内の進捗バー / 前後レッスンのナビ
   ・理解度チェック(3問)の採点と成績記録(quizStats→弱点レーダー)
   ・「完了」ボタンと進捗保存・バッジ判定
   使い方: 各レッスンHTMLで
     <script>window.LESSON = { id:"01-life/l01", checks:[ {q,opts,a,exp}, ... ] };</script>
   を定義し、その後 lesson.js を読み込む。
   ============================================================ */
(function () {
  "use strict";
  var root = document.documentElement.getAttribute("data-root") || "";

  function h(html) { var d = document.createElement("div"); d.innerHTML = html; return d.firstElementChild; }

  function buildMeta(cfg) {
    var slot = document.getElementById("lesson-progress");
    if (!slot) return;
    var field = cfg.id.split("/")[0];
    var list = Progress.lessonsOf(field);
    var idx = list.findIndex(function (l) { return l.id === cfg.id; });
    var f = Progress.fieldById(field);
    var pr = Progress.fieldProgress(field);
    slot.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
        '<span class="chip chip--field" style="background:var(' + f.color + ')">' + f.icon + " " + f.short + "</span>" +
        '<span class="tiny muted">レッスン ' + (idx + 1) + " / " + list.length + "</span>" +
        '<div class="progress progress--field" style="flex:1 1 120px;height:8px;--v:' + pr.pct + ';--field-color:var(' + f.color + ')"><span></span></div>' +
        '<span class="tiny muted">分野 ' + pr.pct + "%</span>" +
      "</div>";
    cfg._field = field; cfg._list = list; cfg._idx = idx;
  }

  function buildNav(cfg) {
    var list = cfg._list, idx = cfg._idx;
    var prev = idx > 0 ? list[idx - 1] : null;
    var next = idx < list.length - 1 ? list[idx + 1] : null;
    function link(l, dir) {
      if (!l) return '<span></span>';
      var arrow = dir === "prev" ? "← " : "";
      var arrow2 = dir === "next" ? " →" : "";
      return '<a class="btn btn--ghost btn--sm" href="' + root + "lessons/" + l.id + '.html">' + arrow + l.title + arrow2 + "</a>";
    }
    return '<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
      link(prev, "prev") +
      '<a class="btn btn--ghost btn--sm" href="' + root + "lessons/" + cfg._field + '/index.html">分野トップ</a>' +
      link(next, "next") + "</div>";
  }

  function buildChecks(cfg) {
    var wrap = document.getElementById("checks");
    if (!wrap || !cfg.checks) return;
    var answered = 0, correct = 0, total = cfg.checks.length;
    var keys = ["ア", "イ", "ウ", "エ", "オ"];
    cfg.checks.forEach(function (c, i) {
      var card = h('<div class="card stack" style="margin-top:16px"></div>');
      card.appendChild(h('<div class="quiz-q">Q' + (i + 1) + ". " + c.q + "</div>"));
      var ul = h('<ul class="quiz-opts"></ul>');
      c.opts.forEach(function (opt, oi) {
        var li = h('<li></li>');
        var btn = h('<button class="quiz-opt" type="button"><span class="key">' + keys[oi] + "</span><span>" + opt + "</span></button>");
        btn.addEventListener("click", function () {
          if (card.__done) return; card.__done = true;
          var isC = oi === c.a;
          Array.prototype.forEach.call(ul.querySelectorAll(".quiz-opt"), function (b, bi) {
            b.setAttribute("disabled", "");
            if (bi === c.a) b.classList.add("correct");
          });
          if (!isC) btn.classList.add("wrong");
          var exp = h('<div class="quiz-explain">' + (isC ? "⭕ 正解！ " : "❌ 不正解。正解は「" + keys[c.a] + "」 ") + (c.exp || "") + "</div>");
          card.appendChild(exp);
          Store.recordQuiz(cfg._field, isC);
          answered++; if (isC) correct++;
          if (answered === total) {
            var msg = h('<p class="tiny muted" style="margin:8px 0 0">理解度チェック結果: ' + correct + " / " + total + " 正解</p>");
            wrap.appendChild(msg);
            if (window.Badges) { var nb = Badges.checkAll(); if (nb.length && window.App) App.announceBadges(nb); }
          }
        });
        li.appendChild(btn); ul.appendChild(li);
      });
      card.appendChild(ul);
      wrap.appendChild(card);
    });
  }

  function buildComplete(cfg) {
    var slot = document.getElementById("complete");
    if (!slot) return;
    function render() {
      var done = Store.isLessonDone(cfg.id);
      slot.innerHTML =
        '<button class="btn ' + (done ? "btn--ghost" : "btn--primary") + ' btn--block" id="btn-complete">' +
        (done ? "✓ 完了済み（取り消す）" : "このレッスンを完了にする") + "</button>" +
        (cfg._nextLink ? "" : "");
      document.getElementById("btn-complete").addEventListener("click", function () {
        var now = !Store.isLessonDone(cfg.id);
        Store.setLessonDone(cfg.id, now);
        if (now) {
          buildMeta(cfg);
          var nb = window.Badges ? Badges.checkAll() : [];
          if (window.App) {
            App.toast("🎉 完了！ おつかれさま");
            if (nb.length) App.announceBadges(nb);
          }
          // 次レッスンへの導線
          var next = cfg._list[cfg._idx + 1];
          if (next) {
            var go = h('<a class="btn btn--accent btn--block" style="margin-top:10px" href="' + root + "lessons/" + next.id + '.html">次のレッスンへ進む →</a>');
            slot.appendChild(go);
          }
        }
        render();
      });
    }
    render();
  }

  function init() {
    var cfg = window.LESSON;
    if (!cfg) return;
    Progress.load().then(function () {
      buildMeta(cfg);
      var navHtml = buildNav(cfg);
      var top = document.getElementById("lesson-nav-top");
      var bottom = document.getElementById("lesson-nav-bottom");
      if (top) top.innerHTML = navHtml;
      if (bottom) bottom.innerHTML = navHtml;
      buildChecks(cfg);
      buildComplete(cfg);
    });
  }

  document.addEventListener("DOMContentLoaded", init);
  window.Lesson = { init: init };
})();

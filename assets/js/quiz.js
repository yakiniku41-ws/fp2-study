/* ============================================================
   quiz.js — 4択クイズ描画エンジン (window.Quiz)
   ・1問ずつ表示 → 回答 → 解説 → 次へ
   ・Store.recordQuiz / Store.srsReview / Badges.checkAll と連携
   ============================================================ */
(function () {
  "use strict";
  var KEYS = ["ア", "イ", "ウ", "エ", "オ"];

  function h(html) { var d = document.createElement("div"); d.innerHTML = html; return d.firstElementChild; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* run(container, questions, opts)
     questions: [{id, field, q, opts:[...], a:index, exp}]
     opts: {
       onAnswer(q, isCorrect), onFinish(score, total, wrongList),
       recordStats: true(既定) -> Store.recordQuiz(field, correct)
       recordSrs: false(既定) -> Store.srsReview(id, correct)
       shuffleQuestions: false
     } */
  function run(container, questions, opts) {
    opts = opts || {};
    if (typeof container === "string") container = document.querySelector(container);
    if (!container) return;
    var qs = opts.shuffleQuestions ? shuffle(questions) : questions.slice();
    var idx = 0, score = 0, wrong = [];

    function renderProgress() {
      return '<div class="tiny muted" style="margin-bottom:8px">問題 ' + (idx + 1) + " / " + qs.length +
        (score > 0 || idx > 0 ? "　現在 " + score + "問正解" : "") + "</div>";
    }

    function renderQuestion() {
      var q = qs[idx];
      container.innerHTML = "";
      var wrap = h('<div class="stack"></div>');
      wrap.appendChild(h(renderProgress()));
      var card = h('<div class="card"></div>');
      card.appendChild(h('<div class="quiz-q">' + q.q + "</div>"));
      var ul = h('<ul class="quiz-opts"></ul>');
      q.opts.forEach(function (opt, oi) {
        var li = h("<li></li>");
        var btn = h('<button class="quiz-opt" type="button"><span class="key">' + KEYS[oi] + "</span><span>" + opt + "</span></button>");
        btn.addEventListener("click", function () { answer(q, oi, card, ul); });
        li.appendChild(btn);
        ul.appendChild(li);
      });
      card.appendChild(ul);
      wrap.appendChild(card);
      container.appendChild(wrap);
    }

    function answer(q, oi, card, ul) {
      if (card.__answered) return; card.__answered = true;
      var isCorrect = oi === q.a;
      Array.prototype.forEach.call(ul.querySelectorAll(".quiz-opt"), function (b, bi) {
        b.setAttribute("disabled", "");
        if (bi === q.a) b.classList.add("correct");
      });
      if (!isCorrect) { ul.querySelectorAll(".quiz-opt")[oi].classList.add("wrong"); wrong.push(q); }
      else score++;

      if (opts.recordStats !== false && window.Store && q.field) Store.recordQuiz(q.field, isCorrect);
      if (opts.recordSrs && window.Store && q.id) Store.srsReview(q.id, isCorrect);
      if (opts.onAnswer) opts.onAnswer(q, isCorrect);

      var exp = h('<div class="quiz-explain">' + (isCorrect ? "⭕ 正解！ " : "❌ 不正解。正解は「" + KEYS[q.a] + "」 ") + (q.exp || "") + "</div>");
      card.appendChild(exp);

      var nextLabel = idx < qs.length - 1 ? "次の問題へ →" : "結果を見る →";
      var nextBtn = h('<button class="btn btn--primary btn--block" style="margin-top:14px">' + nextLabel + "</button>");
      nextBtn.addEventListener("click", function () {
        idx++;
        if (idx < qs.length) renderQuestion();
        else finish();
      });
      card.appendChild(nextBtn);
    }

    function finish() {
      var nb = window.Badges ? Badges.checkAll() : [];
      container.innerHTML = "";
      var pct = Math.round(score / qs.length * 100);
      var pass = pct >= 60;
      container.appendChild(h(
        '<div class="card stack center">' +
          '<div style="font-size:2.4rem">' + (pass ? "🎉" : "📘") + "</div>" +
          '<h2 style="margin:0">結果：' + score + " / " + qs.length + "問正解（" + pct + "%）</h2>" +
          '<p class="muted" style="margin:0">' + (pass ? "6割ラインを突破しています。この調子！" : "6割まであと少し。復習してもう一度挑戦しましょう。") + "</p>" +
        "</div>"
      ));
      if (opts.onFinish) opts.onFinish(score, qs.length, wrong);
      if (nb.length && window.App) App.announceBadges(nb);
    }

    renderQuestion();
  }

  window.Quiz = { run: run, shuffle: shuffle };
})();

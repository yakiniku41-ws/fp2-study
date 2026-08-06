/* ============================================================
   main.js — 全ページ共通の初期化
   ・連続学習日数の更新  ・初回プライバシー告知  ・バッジ通知トースト
   ============================================================ */
(function () {
  "use strict";

  function toast(msg) {
    var t = document.createElement("div");
    t.textContent = msg;
    t.style.cssText =
      "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:500;" +
      "background:var(--c-ink);color:var(--c-bg);padding:12px 18px;border-radius:999px;" +
      "box-shadow:var(--shadow-lg);font-weight:700;font-size:.9rem;max-width:90vw;";
    document.body.appendChild(t);
    setTimeout(function () { t.style.transition = "opacity .4s"; t.style.opacity = "0"; }, 2600);
    setTimeout(function () { t.remove(); }, 3100);
  }

  function announceBadges(list) {
    list.forEach(function (b, i) {
      setTimeout(function () { toast("🏅 バッジ獲得: " + b.name); }, i * 900);
    });
  }

  function consent() {
    if (!window.Store) return;
    if (Store.getSettings().consentShown) return;
    var back = document.createElement("div");
    back.className = "modal-backdrop";
    back.innerHTML =
      '<div class="modal stack" role="dialog" aria-modal="true" aria-labelledby="cs-t">' +
        '<h2 id="cs-t" style="margin:0">ようこそ！📘</h2>' +
        "<p>このサイトの学習データ（レッスンの進捗・連続学習日数・クイズの成績・獲得バッジ）は、" +
        "<strong>あなたのこの端末のブラウザ内（localStorage）にのみ保存</strong>されます。" +
        "サーバーには送信されず、他の人からは見えません。</p>" +
        '<p class="tiny muted">別の端末やブラウザでは進捗は共有されません。学習記録ページからデータの書き出し・読み込み・リセットができます。</p>' +
        '<button class="btn btn--primary btn--block" id="cs-ok">はじめる</button>' +
      "</div>";
    document.body.appendChild(back);
    var ok = back.querySelector("#cs-ok");
    ok.focus();
    ok.addEventListener("click", function () {
      Store.setSetting("consentShown", true);
      back.remove();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!window.Store) return;
    Store.touchStreak();
    // レッスンデータのロード後にバッジ判定
    if (window.Progress) {
      Progress.load().then(function () {
        var newly = window.Badges ? Badges.checkAll() : [];
        if (newly.length) announceBadges(newly);
      });
    }
    consent();
  });

  window.App = { toast: toast, announceBadges: announceBadges };
})();

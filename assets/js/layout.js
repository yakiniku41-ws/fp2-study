/* ============================================================
   layout.js — 共通ヘッダー / グローバルナビ / フッターを注入
   各ページは <html data-root="../" data-page="home"> を指定する。
   data-root … サイトルートへ到達する相対プレフィックス("" / "../" / "../../")
   data-page … 現在ページ識別子(ナビの現在地表示に使用)
   ============================================================ */
(function () {
  "use strict";

  var root = document.documentElement.getAttribute("data-root") || "";
  var page = document.documentElement.getAttribute("data-page") || "";
  function url(p) { return root + p; }

  var NAV = [
    { key: "home",     label: "ホーム",   href: "index.html" },
    { key: "learn",    label: "学習",     href: "index.html#roadmap" },
    { key: "quiz",     label: "一問一答", href: "quiz/index.html" },
    { key: "jitsugi",  label: "実技演習", href: "jitsugi/index.html" },
    { key: "tools",    label: "計算ツール", href: "tools/index.html" },
    { key: "glossary", label: "用語集",   href: "glossary/index.html" },
    { key: "record",   label: "学習記録", href: "record/index.html" }
  ];

  function buildHeader() {
    var header = document.getElementById("site-header");
    if (!header) return;
    header.className = "site-header";

    var navItems = NAV.map(function (n) {
      var cur = (n.key === page) ? ' aria-current="page"' : "";
      return '<li><a href="' + url(n.href) + '"' + cur + '>' + n.label + "</a></li>";
    }).join("");

    header.innerHTML =
      '<a class="brand" href="' + url("index.html") + '">' +
        '<span class="logo" aria-hidden="true">FP</span>' +
        '<span>FP2級 合格ナビ</span>' +
      "</a>" +
      '<button class="header-btn nav-toggle" id="nav-toggle" aria-expanded="false" aria-controls="site-nav" aria-label="メニューを開く">☰</button>' +
      '<nav class="site-nav" id="site-nav" aria-label="サイト内ナビ"><ul>' + navItems + "</ul></nav>" +
      '<button class="header-btn" id="theme-toggle" type="button" aria-label="テーマ切替">🌗</button>';

    var toggle = document.getElementById("nav-toggle");
    var nav = document.getElementById("site-nav");
    toggle.addEventListener("click", function () {
      var open = nav.getAttribute("data-open") === "true";
      nav.setAttribute("data-open", String(!open));
      toggle.setAttribute("aria-expanded", String(!open));
      toggle.textContent = open ? "☰" : "✕";
    });
    // ナビ内リンク押下でドロワーを閉じる
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.setAttribute("data-open", "false");
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "☰";
      }
    });

    var tt = document.getElementById("theme-toggle");
    if (tt && window.Theme) { tt.addEventListener("click", Theme.cycle); Theme.updateBtn(); }
  }

  function buildFooter() {
    var footer = document.getElementById("site-footer");
    if (!footer) return;
    footer.className = "site-footer";
    footer.innerHTML =
      '<div class="wrap">' +
        '<p style="margin:0"><strong>FP2級 合格ナビ</strong> — 物語と図解でやさしく学ぶ、ファイナンシャル・プランナー2級の学習サイト。</p>' +
        '<p class="foot-note">🔒 学習データ(進捗・連続日数・成績)は、この端末のブラウザ内(localStorage)にのみ保存されます。サーバーには送信されません。</p>' +
        '<p class="foot-note">⚖️ 本サイトは <strong>2025年4月1日時点の法令</strong> に基づいて作成しています。税率・控除額などは改正される場合があります。実際の受験時は最新の法令基準日をご確認ください。</p>' +
        '<p class="foot-note">学習教材であり、投資・税務・法務に関する個別の助言ではありません。</p>' +
      "</div>";
  }

  function buildFavicon() {
    if (document.querySelector('link[rel="icon"]')) return;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
      '<text x="50" y="72" font-size="70" text-anchor="middle">📘</text></svg>';
    var link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/svg+xml";
    link.href = "data:image/svg+xml," + encodeURIComponent(svg);
    document.head.appendChild(link);
  }

  document.addEventListener("DOMContentLoaded", function () {
    buildHeader();
    buildFooter();
  });
  buildFavicon();

  window.Layout = { url: url, root: root };
})();

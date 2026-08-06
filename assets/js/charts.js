/* ============================================================
   charts.js — インラインSVGの描画ヘルパ (window.Charts)
   外部ライブラリ非依存。レーダー / ドーナツ / 折れ線 / 棒。
   すべて currentColor と CSS変数で配色し、ダークモード対応。
   ============================================================ */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  function el(name, attrs) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function svg(w, h, opts) {
    opts = opts || {};
    var s = el("svg", { viewBox: "0 0 " + w + " " + h, width: "100%", role: "img" });
    if (opts.label) s.setAttribute("aria-label", opts.label);
    return s;
  }

  /* ---------- レーダーチャート(弱点分析) ----------
     data: [{label, value(0..1), color?}]  */
  function radar(data, opts) {
    opts = opts || {};
    var size = opts.size || 320, cx = size / 2, cy = size / 2;
    var r = size / 2 - 46;
    var n = data.length, rings = opts.rings || 4;
    var s = svg(size, size, { label: opts.label || "分野別の正答率レーダーチャート" });

    function pt(i, radius) {
      var ang = -Math.PI / 2 + (i / n) * Math.PI * 2;
      return [cx + radius * Math.cos(ang), cy + radius * Math.sin(ang)];
    }
    // 同心の目盛りリング
    for (var g = 1; g <= rings; g++) {
      var rr = r * g / rings, d = "";
      for (var i = 0; i < n; i++) { var p = pt(i, rr); d += (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1); }
      d += "Z";
      s.appendChild(el("path", { d: d, fill: "none", stroke: "var(--c-line)", "stroke-width": "1" }));
    }
    // 軸とラベル
    data.forEach(function (item, i) {
      var pOut = pt(i, r);
      s.appendChild(el("line", { x1: cx, y1: cy, x2: pOut[0], y2: pOut[1], stroke: "var(--c-line)", "stroke-width": "1" }));
      var pL = pt(i, r + 22);
      var t = el("text", {
        x: pL[0].toFixed(1), y: pL[1].toFixed(1),
        "text-anchor": Math.abs(pL[0] - cx) < 6 ? "middle" : (pL[0] < cx ? "end" : "start"),
        "dominant-baseline": "middle", "font-size": "11", fill: "var(--c-ink-soft)"
      });
      t.textContent = item.label;
      s.appendChild(t);
    });
    // データ多角形
    var dd = "";
    data.forEach(function (item, i) {
      var v = Math.max(0, Math.min(1, item.value || 0));
      var p = pt(i, r * v);
      dd += (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1);
    });
    dd += "Z";
    s.appendChild(el("path", { d: dd, fill: "color-mix(in srgb, var(--c-brand) 28%, transparent)", stroke: "var(--c-brand)", "stroke-width": "2", "stroke-linejoin": "round" }));
    data.forEach(function (item, i) {
      var v = Math.max(0, Math.min(1, item.value || 0));
      var p = pt(i, r * v);
      s.appendChild(el("circle", { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: "3.5", fill: "var(--c-brand)" }));
    });
    return s;
  }

  /* ---------- ドーナツ(全体進捗率) ---------- */
  function donut(value, opts) {
    opts = opts || {};
    var size = opts.size || 160, sw = opts.stroke || 16;
    var r = (size - sw) / 2, c = 2 * Math.PI * r, cx = size / 2;
    var v = Math.max(0, Math.min(1, value));
    var s = svg(size, size, { label: opts.label || ("進捗 " + Math.round(v * 100) + "%") });
    s.appendChild(el("circle", { cx: cx, cy: cx, r: r, fill: "none", stroke: "var(--c-bg-tint)", "stroke-width": sw }));
    var arc = el("circle", {
      cx: cx, cy: cx, r: r, fill: "none", stroke: "var(--c-brand)", "stroke-width": sw,
      "stroke-linecap": "round", "stroke-dasharray": c.toFixed(2),
      "stroke-dashoffset": (c * (1 - v)).toFixed(2), transform: "rotate(-90 " + cx + " " + cx + ")"
    });
    s.appendChild(arc);
    var t = el("text", { x: cx, y: cx, "text-anchor": "middle", "dominant-baseline": "central", "font-size": size * 0.24, "font-weight": "800", fill: "var(--c-ink)" });
    t.textContent = Math.round(v * 100) + "%";
    s.appendChild(t);
    return s;
  }

  /* ---------- 折れ線(複利など) ----------
     series: [y0, y1, ...]  */
  function line(series, opts) {
    opts = opts || {};
    var w = opts.width || 480, h = opts.height || 220, pad = 32;
    var s = svg(w, h, { label: opts.label || "折れ線グラフ" });
    var max = Math.max.apply(null, series), min = Math.min(0, Math.min.apply(null, series));
    var xw = w - pad * 2, yh = h - pad * 2;
    function X(i) { return pad + xw * i / (series.length - 1); }
    function Y(v) { return pad + yh * (1 - (v - min) / (max - min || 1)); }
    // 軸
    s.appendChild(el("line", { x1: pad, y1: h - pad, x2: w - pad, y2: h - pad, stroke: "var(--c-line)" }));
    s.appendChild(el("line", { x1: pad, y1: pad, x2: pad, y2: h - pad, stroke: "var(--c-line)" }));
    var d = "";
    series.forEach(function (v, i) { d += (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1); });
    s.appendChild(el("path", { d: d, fill: "none", stroke: "var(--c-brand)", "stroke-width": "2.5", "stroke-linejoin": "round" }));
    return s;
  }

  function render(container, node) {
    if (typeof container === "string") container = document.querySelector(container);
    if (!container) return;
    container.innerHTML = "";
    container.appendChild(node);
  }

  window.Charts = { radar: radar, donut: donut, line: line, render: render };
})();

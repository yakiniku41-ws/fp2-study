/* ============================================================
   progress.js — レッスンデータの読み込みと進捗計算・すごろく描画
   (window.Progress)
   ============================================================ */
(function () {
  "use strict";

  var root = document.documentElement.getAttribute("data-root") || "";
  var DATA = null;      // {meta, fields, lessons}
  var loadingPromise = null;

  function load() {
    if (DATA) return Promise.resolve(DATA);
    if (loadingPromise) return loadingPromise;
    loadingPromise = fetch(root + "assets/data/lessons.json")
      .then(function (r) { return r.json(); })
      .then(function (d) {
        DATA = d;
        // バッジ判定用にレッスン総数を渡す
        if (window.Badges) {
          var byField = {};
          d.fields.forEach(function (f) { byField[f.id] = 0; });
          d.lessons.forEach(function (l) { byField[l.field] = (byField[l.field] || 0) + 1; });
          Badges.setTotals({ all: d.lessons.length, byField: byField });
        }
        return d;
      });
    return loadingPromise;
  }

  function fieldById(fid) { return (DATA.fields || []).filter(function (f) { return f.id === fid; })[0]; }
  function lessonsOf(fid) { return (DATA.lessons || []).filter(function (l) { return l.field === fid; }); }

  function overall() {
    var total = DATA ? DATA.lessons.length : 0;
    var done = Store.doneCount();
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : 0 };
  }
  function fieldProgress(fid) {
    var total = lessonsOf(fid).length;
    var done = Store.doneCountByField(fid);
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : 0 };
  }

  // 次に学ぶべきレッスン(未完了の先頭)
  function nextLesson() {
    if (!DATA) return null;
    for (var i = 0; i < DATA.lessons.length; i++) {
      if (!Store.isLessonDone(DATA.lessons[i].id)) return DATA.lessons[i];
    }
    return null; // 全完了
  }

  // すごろく(分野マップ)を描画
  function renderRoadmap(container) {
    if (typeof container === "string") container = document.querySelector(container);
    if (!container || !DATA) return;
    var ol = document.createElement("ol");
    ol.className = "sugoroku";
    DATA.fields.forEach(function (f) {
      var pr = fieldProgress(f.id);
      var done = pr.total > 0 && pr.done >= pr.total;
      var li = document.createElement("li");
      li.className = "station";
      li.style.setProperty("--field-color", "var(" + f.color + ")");
      li.innerHTML =
        '<a class="coin" href="' + root + "lessons/" + f.id + '/index.html" data-done="' + done + '"' +
        ' aria-label="' + f.name + ' へ" style="text-decoration:none">' + f.icon + "</a>" +
        '<div class="body">' +
          '<h3>' + f.n + ". " + f.name + "</h3>" +
          '<p class="tiny muted" style="margin:0 0 6px">' + f.desc + "</p>" +
          '<div class="meta">' +
            '<div class="progress progress--field" style="--v:' + pr.pct + ';--field-color:var(' + f.color + ')"><span></span></div>' +
            '<span class="tiny muted">' + pr.done + "/" + pr.total + "</span>" +
          "</div>" +
        "</div>";
      ol.appendChild(li);
    });
    container.innerHTML = "";
    container.appendChild(ol);
  }

  window.Progress = {
    load: load, data: function () { return DATA; },
    fieldById: fieldById, lessonsOf: lessonsOf,
    overall: overall, fieldProgress: fieldProgress,
    nextLesson: nextLesson, renderRoadmap: renderRoadmap
  };
})();

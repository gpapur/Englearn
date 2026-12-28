(function () {
  "use strict";

  var Dom = window.EngLearnDom;
  var App = window.EngLearnApp;
  var Storage = window.EngLearnStorage;

  function statusPill(unit, state) {
    if (Storage.isUnitComplete(unit, state)) {
      return Dom.el("span", { className: "pill pill-ok", text: "Tamamlandı" });
    }
    if (Storage.unitLearnedCount(unit, state) > 0 || state.exerciseScores[unit.id]) {
      return Dom.el("span", { className: "pill pill-progress", text: "Devam ediyor" });
    }
    return Dom.el("span", { className: "pill", text: "Başlanmadı" });
  }

  function render() {
    var state = Storage.read();
    var list = Dom.qs("#unite-listesi");
    App.setActiveNav("lessons");
    Dom.clear(list);

    App.units().forEach(function (unit) {
      var learned = Storage.unitLearnedCount(unit, state);
      var score = state.exerciseScores[unit.id];
      var ratio = Math.round(Storage.unitProgressRatio(unit, state) * 10) * 10;
      var barFill = Dom.el("span", { className: "pct-" + ratio });
      var card = Dom.el("article", { className: "unit-card" }, [
        Dom.el("h2", { text: unit.order + ". " + unit.titleTr }),
        Dom.el("p", { className: "muted", text: unit.titleEn }),
        Dom.el("p", { text: unit.summary }),
        Dom.el("div", { className: "unit-meta" }, [
          Dom.el("span", { className: "pill", text: unit.words.length + " kelime" }),
          Dom.el("span", { className: "pill", text: unit.exercises.length + " alıştırma" }),
          Dom.el("span", { className: "pill", text: learned + " öğrenildi" }),
          score
            ? Dom.el("span", { className: "pill", text: "Skor: " + score.score + "/" + score.total })
            : Dom.el("span", { className: "pill", text: "Alıştırma çözülmedi" }),
          statusPill(unit, state)
        ]),
        Dom.el("div", { className: "progress-bar", "aria-hidden": "true" }, [barFill]),
        Dom.el("div", { className: "btn-row" }, [
          Dom.el("a", {
            className: "btn btn-primary",
            href: "flashcards.html?unit=" + encodeURIComponent(unit.id),
            text: "Kartlara geç"
          }),
          Dom.el("a", {
            className: "btn btn-secondary",
            href: "exercises.html?unit=" + encodeURIComponent(unit.id),
            text: "Alıştırmalar"
          })
        ])
      ]);
      list.appendChild(card);
    });
  }

  document.addEventListener("DOMContentLoaded", render);
})();

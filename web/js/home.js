(function () {
  "use strict";

  var Dom = window.EngLearnDom;
  var App = window.EngLearnApp;
  var Storage = window.EngLearnStorage;

  function statCard(label, value) {
    return Dom.el("article", { className: "stat-card" }, [
      Dom.el("span", { className: "label", text: label }),
      Dom.el("span", { className: "value", text: value })
    ]);
  }

  function render() {
    var state = Storage.read();
    var units = App.units();
    var next = Storage.nextUnit(units, state);
    var learned = Storage.learnedCount(state);
    var completed = App.completedUnitCount(state);
    var box = Dom.qs("#ozet-istatistik");
    var start = Dom.qs("#hizli-basla");

    App.setActiveNav("home");
    Dom.clear(box);
    box.appendChild(statCard("Tamamlanan ünite", completed + " / " + units.length));
    box.appendChild(statCard("Öğrenilen kelime", learned + " / " + App.totalWords()));
    box.appendChild(statCard("Sıradaki ünite", next ? next.titleTr : "—"));
    box.appendChild(statCard("Genel ilerleme", App.percent(completed, units.length) + "%"));

    if (next && start) {
      start.href = "flashcards.html?unit=" + encodeURIComponent(next.id);
      start.textContent = "Sıradaki ünite: " + next.titleTr;
    }
  }

  document.addEventListener("DOMContentLoaded", render);
})();

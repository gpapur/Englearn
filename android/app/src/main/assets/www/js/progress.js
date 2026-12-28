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
    var stats = Dom.qs("#ilerleme-istatistik");
    var unitsBox = Dom.qs("#ilerleme-uniteler");
    var wordsBox = Dom.qs("#ogrenilen-kelimeler");
    var learnedWords = [];

    App.setActiveNav("progress");
    Dom.clear(stats);
    Dom.clear(unitsBox);
    Dom.clear(wordsBox);

    stats.appendChild(statCard("Tamamlanan ünite", String(App.completedUnitCount(state))));
    stats.appendChild(statCard("Öğrenilen kelime", String(Storage.learnedCount(state))));
    stats.appendChild(statCard("Tekrar listesi", String(Object.keys(state.reviewWords).length)));
    stats.appendChild(statCard("Çözülen alıştırma", String(Object.keys(state.exerciseScores).length)));

    App.units().forEach(function (unit) {
      var score = state.exerciseScores[unit.id];
      var learned = Storage.unitLearnedCount(unit, state);
      var row = Dom.el("div", { className: "word-status" }, [
        Dom.el("div", {}, [
          Dom.el("strong", { text: unit.titleTr }),
          Dom.el("div", {
            className: "muted",
            text:
              learned +
              "/" +
              unit.words.length +
              " kelime · " +
              (score ? "Skor " + score.score + "/" + score.total : "Alıştırma çözülmedi")
          })
        ]),
        Dom.el("span", {
          className: Storage.isUnitComplete(unit, state)
            ? "pill pill-ok"
            : Storage.unitLearnedCount(unit, state) > 0 || state.exerciseScores[unit.id]
              ? "pill pill-progress"
              : "pill",
          text: Storage.isUnitComplete(unit, state)
            ? "Tamamlandı"
            : Storage.unitLearnedCount(unit, state) > 0 || state.exerciseScores[unit.id]
              ? "Devam ediyor"
              : "Başlanmadı"
        })
      ]);
      unitsBox.appendChild(row);

      unit.words.forEach(function (word) {
        if (state.learnedWords[word.id]) {
          learnedWords.push(word);
        }
      });
    });

    if (!learnedWords.length) {
      wordsBox.appendChild(Dom.el("p", { className: "muted", text: "Henüz öğrenildi olarak işaretlenen kelime yok." }));
    } else {
      learnedWords.forEach(function (word) {
        wordsBox.appendChild(
          Dom.el("div", { className: "word-status" }, [
            Dom.el("span", { text: word.en }),
            Dom.el("span", { className: "muted", text: word.tr })
          ])
        );
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    render();
    Dom.qs("#ilerlemeyi-sifirla").addEventListener("click", function () {
      var note = Dom.qs("#sifirlama-notu");
      if (window.confirm("Tüm ilerleme silinsin mi? Bu işlem geri alınamaz.")) {
        Storage.reset();
        render();
        note.textContent = "İlerleme sıfırlandı.";
      }
    });
  });
})();

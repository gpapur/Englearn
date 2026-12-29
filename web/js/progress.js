(function () {
  "use strict";

  var Dom = window.EngLearnDom;
  var App = window.EngLearnApp;
  var Storage = window.EngLearnStorage;

  function statCard(label, value) {
    return Dom.el("article", { className: "stat-card" }, [
      Dom.el("span", { className: "label", text: label }),
      Dom.el("span", { className: "value", text: value, dir: "ltr" })
    ]);
  }

  function t(key) { return window.EngLearnI18n.t(key); }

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

    stats.appendChild(statCard(t("completedUnits"), String(App.completedUnitCount(state))));
    stats.appendChild(statCard(t("learnedWords"), String(Storage.learnedCount(state))));
    stats.appendChild(statCard(t("reviewList"), String(Storage.countForTarget(state.reviewWords))));
    stats.appendChild(statCard(t("solvedQuiz"), String(Storage.countForTarget(state.exerciseScores))));

    App.units().forEach(function (unit) {
      var score = state.exerciseScores[unit.progressId];
      var learned = Storage.unitLearnedCount(unit, state);
      var row = Dom.el("div", { className: "word-status" }, [
        Dom.el("div", {}, [
          Dom.el("strong", { text: unit.title }),
          Dom.el("div", {
            className: "muted",
            text:
              learned +
              "/" +
              unit.words.length +
              " " + t("words") + " · " +
              (score ? t("score") + " " + score.score + "/" + score.total : t("quizNone"))
          })
        ]),
        Dom.el("span", {
          className: Storage.isUnitComplete(unit, state)
            ? "pill pill-ok"
            : Storage.unitLearnedCount(unit, state) > 0 || state.exerciseScores[unit.progressId]
              ? "pill pill-progress"
              : "pill",
          text: Storage.isUnitComplete(unit, state)
            ? t("done")
            : Storage.unitLearnedCount(unit, state) > 0 || state.exerciseScores[unit.progressId]
              ? t("inProgress")
              : t("notStarted")
        })
      ]);
      unitsBox.appendChild(row);

      unit.words.forEach(function (word) {
        if (state.learnedWords[word.progressId]) {
          learnedWords.push(word);
        }
      });
    });

    if (!learnedWords.length) {
      wordsBox.appendChild(Dom.el("p", { className: "muted", text: t("noLearned") }));
    } else {
      learnedWords.forEach(function (word) {
        wordsBox.appendChild(
          Dom.el("div", { className: "word-status" }, [
          Dom.el("span", { text: word.target }),
          Dom.el("span", { className: "muted", text: word.source })
          ])
        );
      });
    }
  }

  window.EngLearnBoot.ready(function () {
    render();
    Dom.qs("#ilerlemeyi-sifirla").addEventListener("click", function () {
      var note = Dom.qs("#sifirlama-notu");
      if (window.confirm(t("resetConfirm"))) {
        Storage.resetTarget();
        render();
        note.textContent = t("resetDone");
      }
    });
  });
})();

(function () {
  "use strict";

  var Dom = window.EngLearnDom;
  var App = window.EngLearnApp;
  var Storage = window.EngLearnStorage;
  var Speech = window.EngLearnSpeech;
  var I18n = window.EngLearnI18n;

  function t(key) { return I18n.t(key); }

  function statusPill(unit, state) {
    if (Storage.isUnitComplete(unit, state)) {
      return Dom.el("span", { className: "pill pill-ok", text: t("done") });
    }
    if (Storage.unitLearnedCount(unit, state) > 0 || state.exerciseScores[unit.progressId]) {
      return Dom.el("span", { className: "pill pill-progress", text: t("inProgress") });
    }
    return Dom.el("span", { className: "pill", text: t("notStarted") });
  }

  function speakButton(text) {
    var btn = Dom.el("button", { className: "btn btn-secondary speak-mini", type: "button", text: t("listen") });
    btn.addEventListener("click", function () {
      if (Speech && Speech.hasEngine()) Speech.speak(text);
    });
    return btn;
  }

  function targetText(text, className) {
    var node = Dom.el("p", { className: className || "", text: text });
    I18n.markTarget(node, I18n.target());
    return node;
  }

  function renderList() {
    var state = Storage.read();
    var list = Dom.qs("#unite-listesi");
    var detail = Dom.qs("#unite-detay");
    App.setActiveNav("lessons");
    detail.classList.add("hidden");
    list.classList.remove("hidden");
    Dom.qs("#unite-baslik").classList.remove("hidden");
    Dom.clear(list);

    App.units().forEach(function (unit) {
      var learned = Storage.unitLearnedCount(unit, state);
      var score = state.exerciseScores[unit.progressId];
      var ratio = Math.round(Storage.unitProgressRatio(unit, state) * 10) * 10;
      var barFill = Dom.el("span", { className: "pct-" + ratio });
      var card = Dom.el("article", { className: "unit-card" }, [
        Dom.el("h2", { text: unit.order + ". " + unit.title }),
        Dom.el("p", { className: "muted", text: unit.titleTarget + " · " + unit.level }),
        Dom.el("p", { text: unit.summary }),
        Dom.el("div", { className: "unit-meta" }, [
          Dom.el("span", { className: "pill", text: unit.words.length + " " + t("words") }),
          Dom.el("span", { className: "pill", text: unit.sentences.length + " " + t("sentences") }),
          Dom.el("span", { className: "pill", text: unit.exercises.length + " " + t("exercises") }),
          Dom.el("span", { className: "pill", text: learned + " " + t("learned") }),
          score
            ? Dom.el("span", { className: "pill", text: t("score") + ": " + score.score + "/" + score.total })
            : Dom.el("span", { className: "pill", text: t("quizNone") }),
          statusPill(unit, state)
        ]),
        Dom.el("div", { className: "progress-bar", "aria-hidden": "true" }, [barFill]),
        Dom.el("div", { className: "btn-row" }, [
          Dom.el("a", { className: "btn btn-primary", href: "lessons.html?unit=" + encodeURIComponent(unit.id), text: t("openUnit") }),
          Dom.el("a", { className: "btn btn-secondary", href: "flashcards.html?unit=" + encodeURIComponent(unit.id), text: t("goCards") }),
          Dom.el("a", { className: "btn btn-ghost", href: "exercises.html?unit=" + encodeURIComponent(unit.id), text: t("goQuiz") })
        ])
      ]);
      I18n.markTarget(card.querySelector(".muted"), I18n.target());
      list.appendChild(card);
    });
  }

  function renderDetail(unit) {
    var list = Dom.qs("#unite-listesi");
    var detail = Dom.qs("#unite-detay");
    var state = Storage.read();
    App.setActiveNav("lessons");
    list.classList.add("hidden");
    detail.classList.remove("hidden");
    Dom.qs("#unite-baslik").classList.add("hidden");
    Dom.clear(detail);

    detail.appendChild(Dom.el("p", {}, [Dom.el("a", { href: "lessons.html", text: "← " + t("allUnits") })]));
    detail.appendChild(Dom.el("h1", { className: "page-title", text: unit.order + ". " + unit.title }));
    detail.appendChild(targetText(unit.titleTarget + " · " + unit.level, "muted"));
    detail.appendChild(Dom.el("p", { text: unit.summary }));
    detail.appendChild(Dom.el("div", { className: "btn-row" }, [
      Dom.el("a", { className: "btn btn-primary", href: "flashcards.html?unit=" + encodeURIComponent(unit.id), text: t("goCards") }),
      Dom.el("a", { className: "btn btn-secondary", href: "exercises.html?unit=" + encodeURIComponent(unit.id), text: t("goQuiz") })
    ]));

    detail.appendChild(Dom.el("h2", { className: "section-title", text: t("wordsTitle") }));
    unit.words.forEach(function (word) {
      var learned = state.learnedWords[word.progressId];
      var heading = Dom.el("h3", { text: word.target });
      I18n.markTarget(heading, I18n.target());
      var card = Dom.el("article", { className: "card word-detail" }, [
        heading,
        word.reading ? Dom.el("p", { className: "phonetic", text: t("reading") + ": " + word.reading }) : null,
        word.vocalized ? targetText(word.vocalized, "phonetic") : null,
        Dom.el("p", { text: word.source }),
        targetText(word.example1Target, "example"),
        Dom.el("p", { className: "example", text: word.example1Source }),
        targetText(word.example2Target, "example"),
        Dom.el("p", { className: "example", text: word.example2Source }),
        speakButton(word.target),
        window.EngLearnShare ? window.EngLearnShare.button({
          targetText: word.target,
          reading: word.reading || "",
          sourceText: word.source,
          exampleTarget: word.example1Target,
          exampleSource: word.example1Source,
          unitTitle: unit.title,
          slug: word.target
        }) : null,
        learned ? Dom.el("span", { className: "pill pill-ok", text: t("learnedBtn") }) : null
      ]);
      detail.appendChild(card);
    });

    detail.appendChild(Dom.el("h2", { className: "section-title", text: t("sentencesTitle") }));
    unit.sentences.forEach(function (sentence) {
      var row = Dom.el("article", { className: "card sentence-card" }, [
        targetText(sentence.target, "sentence-en"),
        sentence.reading ? Dom.el("p", { className: "phonetic", text: sentence.reading }) : null,
        Dom.el("p", { text: sentence.source }),
        sentence.note ? Dom.el("p", { className: "muted", text: sentence.note }) : null,
        speakButton(sentence.target),
        window.EngLearnShare ? window.EngLearnShare.button({
          targetText: sentence.target,
          reading: sentence.reading || "",
          sourceText: sentence.source,
          note: sentence.note || "",
          unitTitle: unit.title,
          slug: sentence.id
        }) : null
      ]);
      detail.appendChild(row);
    });
  }

  window.EngLearnBoot.ready(function () {
    var requested = App.queryParam("unit");
    var unit = requested ? App.getUnitById(requested) : null;
    if (unit) renderDetail(unit);
    else renderList();
  });
})();

(function () {
  "use strict";

  var Dom = window.EngLearnDom;
  var App = window.EngLearnApp;
  var Storage = window.EngLearnStorage;
  var Speech = window.EngLearnSpeech;

  function statusPill(unit, state) {
    if (Storage.isUnitComplete(unit, state)) {
      return Dom.el("span", { className: "pill pill-ok", text: "Tamamlandı" });
    }
    if (Storage.unitLearnedCount(unit, state) > 0 || state.exerciseScores[unit.id]) {
      return Dom.el("span", { className: "pill pill-progress", text: "Devam ediyor" });
    }
    return Dom.el("span", { className: "pill", text: "Başlanmadı" });
  }

  function speakButton(text) {
    var btn = Dom.el("button", {
      className: "btn btn-secondary speak-mini",
      type: "button",
      text: "Dinle"
    });
    btn.addEventListener("click", function () {
      if (Speech && Speech.hasEngine()) {
        Speech.speak(text);
      }
    });
    return btn;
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
      var score = state.exerciseScores[unit.id];
      var ratio = Math.round(Storage.unitProgressRatio(unit, state) * 10) * 10;
      var barFill = Dom.el("span", { className: "pct-" + ratio });
      var sentenceCount = unit.sentences ? unit.sentences.length : 0;
      var card = Dom.el("article", { className: "unit-card" }, [
        Dom.el("h2", { text: unit.order + ". " + unit.titleTr }),
        Dom.el("p", { className: "muted", text: unit.titleEn + " · " + unit.level }),
        Dom.el("p", { text: unit.summary }),
        Dom.el("div", { className: "unit-meta" }, [
          Dom.el("span", { className: "pill", text: unit.words.length + " kelime" }),
          Dom.el("span", { className: "pill", text: sentenceCount + " kalıp cümle" }),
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
            href: "lessons.html?unit=" + encodeURIComponent(unit.id),
            text: "Üniteyi aç"
          }),
          Dom.el("a", {
            className: "btn btn-secondary",
            href: "flashcards.html?unit=" + encodeURIComponent(unit.id),
            text: "Kartlara geç"
          }),
          Dom.el("a", {
            className: "btn btn-ghost",
            href: "exercises.html?unit=" + encodeURIComponent(unit.id),
            text: "Alıştırmalar"
          })
        ])
      ]);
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

    detail.appendChild(Dom.el("p", {}, [
      Dom.el("a", { href: "lessons.html", text: "← Tüm üniteler" })
    ]));
    detail.appendChild(Dom.el("h1", { className: "page-title", text: unit.order + ". " + unit.titleTr }));
    detail.appendChild(Dom.el("p", { className: "muted", text: unit.titleEn + " · " + unit.level }));
    detail.appendChild(Dom.el("p", { text: unit.summary }));
    detail.appendChild(Dom.el("div", { className: "btn-row" }, [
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
    ]));

    detail.appendChild(Dom.el("h2", { className: "section-title", text: "Kelimeler" }));
    unit.words.forEach(function (word) {
      var learned = state.learnedWords[word.id];
      var card = Dom.el("article", { className: "card word-detail" }, [
        Dom.el("h3", { text: word.en }),
        Dom.el("p", { className: "phonetic", text: "Okunuş: " + word.phonetic }),
        Dom.el("p", { text: word.tr }),
        Dom.el("p", { className: "example", text: word.exampleEn }),
        Dom.el("p", { className: "example", text: word.exampleTr }),
        Dom.el("p", { className: "example", text: word.example2En }),
        Dom.el("p", { className: "example", text: word.example2Tr }),
        speakButton(word.en),
        learned ? Dom.el("span", { className: "pill pill-ok", text: "Öğrenildi" }) : null
      ]);
      detail.appendChild(card);
    });

    detail.appendChild(Dom.el("h2", { className: "section-title", text: "Kalıp Cümleler" }));
    (unit.sentences || []).forEach(function (sentence) {
      var row = Dom.el("article", { className: "card sentence-card" }, [
        Dom.el("p", { className: "sentence-en", text: sentence.en }),
        Dom.el("p", { text: sentence.tr }),
        sentence.note ? Dom.el("p", { className: "muted", text: sentence.note }) : null,
        speakButton(sentence.en)
      ]);
      detail.appendChild(row);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var requested = App.queryParam("unit");
    if (requested) {
      renderDetail(App.getUnitById(requested));
    } else {
      renderList();
    }
  });
})();

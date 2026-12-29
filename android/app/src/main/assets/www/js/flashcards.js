(function () {
  "use strict";

  var Dom = window.EngLearnDom;
  var App = window.EngLearnApp;
  var Storage = window.EngLearnStorage;
  var Speech = window.EngLearnSpeech;

  var unit = null;
  var index = 0;
  var flipped = false;

  function t(key) { return window.EngLearnI18n.t(key); }

  function fillUnitSelect() {
    var select = Dom.qs("#unite-sec");
    Dom.clear(select);
    App.units().forEach(function (item) {
      select.appendChild(Dom.el("option", { value: item.id, text: item.order + ". " + item.title }));
    });
  }

  function currentWord() {
    return unit.words[index];
  }

  function renderSpeechPanel(word) {
    var panel = Dom.qs("#ses-panel");
    var fallback = Dom.qs("#ses-yedek");
    var speakBtn;
    Dom.clear(panel);
    Dom.clear(fallback);

    if (Speech && Speech.hasEngine() && Speech.hasTargetVoice && Speech.hasTargetVoice()) {
      fallback.classList.add("hidden");
      speakBtn = Dom.el("button", { className: "btn btn-primary", type: "button", id: "telaffuz-cal" }, [
        Dom.el("img", { className: "icon-inline", src: "assets/icons/speaker-light.svg", alt: "" }),
        t("listenWord")
      ]);
      speakBtn.addEventListener("click", function () {
        Speech.speak(word.target);
      });
      panel.appendChild(Dom.el("p", { text: t("speechOk") }));
      panel.appendChild(speakBtn);
    } else {
      fallback.classList.remove("hidden");
      if (Speech && Speech.hasEngine()) {
        speakBtn = Dom.el("button", { className: "btn btn-secondary", type: "button", id: "telaffuz-cal" }, [
          Dom.el("img", { className: "icon-inline", src: "assets/icons/speaker.svg", alt: "" }),
          t("tryWord")
        ]);
        speakBtn.addEventListener("click", function () {
          Speech.speak(word.target, function (ok) {
            if (!ok) {
              fallback.classList.remove("hidden");
            }
          });
        });
        panel.appendChild(Dom.el("p", { text: t("speechTry") }));
        panel.appendChild(speakBtn);
      } else {
        panel.appendChild(Dom.el("p", { text: t("speechNone") }));
      }
      fallback.appendChild(Dom.el("strong", { text: t("speechFallback") }));
      fallback.appendChild(Dom.el("p", { className: "phonetic", text: word.reading || word.target }));
      fallback.appendChild(Dom.el("p", { text: t("speechRepeat") + ": " + word.target }));
    }
  }

  function renderCard() {
    var word = currentWord();
    var state = Storage.read();
    var front = Dom.qs("#kart-on");
    var back = Dom.qs("#kart-arka");
    var card = Dom.qs("#kart");
    var status = Dom.qs("#kart-durum");
    var counter = Dom.qs("#kart-sayac");
    var quizLink = Dom.qs("#alistirmaya-git");

    flipped = false;
    card.classList.remove("is-flipped");

    Dom.clear(front);
    var targetWord = Dom.el("p", { className: "word-en", text: word.target });
    var showReading = word.reading && (window.EngLearnI18n.target() !== "en" || window.EngLearnI18n.source() === "tr");
    window.EngLearnI18n.markTarget(targetWord, window.EngLearnI18n.target());
    front.appendChild(Dom.el("p", { className: "muted", text: unit.title }));
    front.appendChild(targetWord);
    if (showReading) {
      front.appendChild(Dom.el("p", { className: "phonetic", text: t("reading") + ": " + word.reading }));
    }
    front.appendChild(Dom.el("p", { className: "muted", text: t("flipHint") }));

    Dom.clear(back);
    back.appendChild(Dom.el("p", { className: "muted", text: t("sourceMeaning") }));
    back.appendChild(Dom.el("p", { className: "word-en", text: word.source }));
    var ex1 = Dom.el("p", { className: "example", text: word.example1Target });
    window.EngLearnI18n.markTarget(ex1, window.EngLearnI18n.target());
    back.appendChild(ex1);
    back.appendChild(Dom.el("p", { className: "example", text: word.example1Source }));
    var ex2 = Dom.el("p", { className: "example", text: word.example2Target });
    window.EngLearnI18n.markTarget(ex2, window.EngLearnI18n.target());
    back.appendChild(ex2);
    back.appendChild(Dom.el("p", { className: "example", text: word.example2Source }));

    counter.textContent = t("cardOf") + " " + (index + 1) + " / " + unit.words.length;
    counter.dir = "ltr";
    quizLink.href = "exercises.html?unit=" + encodeURIComponent(unit.id);

    if (state.learnedWords[word.progressId]) {
      status.textContent = t("statusLearned");
    } else if (state.reviewWords[word.progressId]) {
      status.textContent = t("statusReview");
    } else {
      status.textContent = t("statusNone");
    }

    renderSpeechPanel(word);
    var shareBox = Dom.qs("#paylas-alani");
    if (shareBox && window.EngLearnShare) {
      Dom.clear(shareBox);
      try {
        shareBox.appendChild(window.EngLearnShare.button({
          targetText: word.target,
          reading: word.reading || "",
          sourceText: word.source,
          exampleTarget: word.example1Target,
          exampleSource: word.example1Source,
          unitTitle: unit.title,
          slug: word.target
        }));
      } catch (err) {
        /* Paylaşım düğmesi oluşmasa da kart çalışmaya devam eder. */
        Dom.clear(shareBox);
      }
    }
  }

  function flipCard() {
    var card = Dom.qs("#kart");
    flipped = !flipped;
    card.classList.toggle("is-flipped", flipped);
  }

  function go(delta) {
    index = (index + delta + unit.words.length) % unit.words.length;
    renderCard();
  }

  function loadUnit(unitId) {
    unit = App.getUnitById(unitId);
    if (!unit || !unit.words || !unit.words.length) {
      throw new Error("ünite bulunamadı");
    }
    index = 0;
    Storage.setLastUnit(unit.id);
    Dom.qs("#unite-sec").value = unit.id;
    renderCard();
  }

  window.EngLearnBoot.ready(function () {
    var requested = App.queryParam("unit") || Storage.read().lastUnitId || "u1";
    App.setActiveNav("cards");
    fillUnitSelect();
    loadUnit(requested);

    Dom.qs("#kart").addEventListener("click", flipCard);
    Dom.qs("#kart").addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        flipCard();
      }
    });
    Dom.qs("#onceki-kart").addEventListener("click", function () {
      go(-1);
    });
    Dom.qs("#sonraki-kart").addEventListener("click", function () {
      go(1);
    });
    Dom.qs("#ogrendim").addEventListener("click", function () {
      Storage.markLearned(currentWord().id);
      go(1);
    });
    Dom.qs("#tekrar-et").addEventListener("click", function () {
      Storage.markReview(currentWord().id);
      go(1);
    });
    Dom.qs("#unite-sec").addEventListener("change", function (event) {
      loadUnit(event.target.value);
    });
    Dom.qs("#hiz-sec").addEventListener("change", function (event) {
      if (Speech) Speech.setRate(event.target.value);
    });
    if (window.speechSynthesis && typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", function () {
        if (unit) {
          renderSpeechPanel(currentWord());
        }
      });
    }
  });
})();

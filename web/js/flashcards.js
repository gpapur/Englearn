(function () {
  "use strict";

  var Dom = window.EngLearnDom;
  var App = window.EngLearnApp;
  var Storage = window.EngLearnStorage;
  var Speech = window.EngLearnSpeech;

  var unit = null;
  var index = 0;
  var flipped = false;

  function fillUnitSelect() {
    var select = Dom.qs("#unite-sec");
    Dom.clear(select);
    App.units().forEach(function (item) {
      select.appendChild(Dom.el("option", { value: item.id, text: item.order + ". " + item.titleTr }));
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

    if (Speech.hasEngine() && Speech.hasVoices()) {
      fallback.classList.add("hidden");
      speakBtn = Dom.el("button", { className: "btn btn-primary", type: "button", id: "telaffuz-cal" }, [
        Dom.el("img", { className: "icon-inline", src: "assets/icons/speaker-light.svg", alt: "" }),
        "Telaffuzu dinle"
      ]);
      speakBtn.addEventListener("click", function () {
        Speech.speak(word.en);
      });
      panel.appendChild(Dom.el("p", { text: "Cihazınızdaki İngilizce ses motoru ile telaffuz çalınır. İnternet gerekmez." }));
      panel.appendChild(speakBtn);
    } else {
      fallback.classList.remove("hidden");
      if (Speech.hasEngine()) {
        speakBtn = Dom.el("button", { className: "btn btn-secondary", type: "button", id: "telaffuz-cal" }, [
          Dom.el("img", { className: "icon-inline", src: "assets/icons/speaker.svg", alt: "" }),
          "Telaffuzu dene"
        ]);
        speakBtn.addEventListener("click", function () {
          Speech.speak(word.en, function (ok) {
            if (!ok) {
              fallback.classList.remove("hidden");
            }
          });
        });
        panel.appendChild(Dom.el("p", { text: "Ses motoru yanıt vermedi veya yüklü ses bulunamadı. Okunuş ipucunu kullanın." }));
        panel.appendChild(speakBtn);
      } else {
        panel.appendChild(Dom.el("p", { text: "Bu cihazda konuşma motoru bulunamadı. Okunuş ipucunu kullanın." }));
      }
      fallback.appendChild(Dom.el("strong", { text: "Görsel / fonetik yedek" }));
      fallback.appendChild(Dom.el("p", { className: "phonetic", text: word.phonetic }));
      fallback.appendChild(Dom.el("p", { text: "Kelimeyi yüksek sesle, heceleri yavaşça okuyarak tekrar edin: " + word.en }));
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
    front.appendChild(Dom.el("p", { className: "muted", text: unit.titleTr }));
    front.appendChild(Dom.el("p", { className: "word-en", text: word.en }));
    front.appendChild(Dom.el("p", { className: "phonetic", text: "Okunuş: " + word.phonetic }));
    front.appendChild(Dom.el("p", { className: "muted", text: "Anlamı görmek için kartı çevirin" }));

    Dom.clear(back);
    back.appendChild(Dom.el("p", { className: "muted", text: "Türkçe anlam" }));
    back.appendChild(Dom.el("p", { className: "word-en", text: word.tr }));
    back.appendChild(Dom.el("p", { className: "example", text: word.exampleEn }));
    back.appendChild(Dom.el("p", { className: "example", text: word.exampleTr }));
    if (word.example2En) {
      back.appendChild(Dom.el("p", { className: "example", text: word.example2En }));
      back.appendChild(Dom.el("p", { className: "example", text: word.example2Tr }));
    }

    counter.textContent = "Kart " + (index + 1) + " / " + unit.words.length;
    quizLink.href = "exercises.html?unit=" + encodeURIComponent(unit.id);

    if (state.learnedWords[word.id]) {
      status.textContent = "Bu kelime öğrenildi olarak işaretli.";
    } else if (state.reviewWords[word.id]) {
      status.textContent = "Bu kelime tekrar listesinde.";
    } else {
      status.textContent = "Henüz işaretlenmedi.";
    }

    renderSpeechPanel(word);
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
    index = 0;
    Storage.setLastUnit(unit.id);
    Dom.qs("#unite-sec").value = unit.id;
    renderCard();
  }

  document.addEventListener("DOMContentLoaded", function () {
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
      Speech.setRate(event.target.value);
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

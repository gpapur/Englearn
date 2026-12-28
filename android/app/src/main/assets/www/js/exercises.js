(function () {
  "use strict";

  var Dom = window.EngLearnDom;
  var App = window.EngLearnApp;
  var Storage = window.EngLearnStorage;

  var unit = null;
  var index = 0;
  var score = 0;
  var locked = false;

  function normalize(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  }

  function fillUnitSelect() {
    var select = Dom.qs("#unite-sec");
    Dom.clear(select);
    App.units().forEach(function (item) {
      select.appendChild(Dom.el("option", { value: item.id, text: item.order + ". " + item.titleTr }));
    });
  }

  function renderScoreHint() {
    var saved = Storage.read().exerciseScores[unit.id];
    var box = Dom.qs("#skor-ozet");
    if (saved) {
      box.textContent = "Kayıtlı skor: " + saved.score + " / " + saved.total;
    } else {
      box.textContent = "Bu ünite için henüz skor kaydı yok.";
    }
  }

  function finish() {
    var card = Dom.qs("#soru-karti");
    Storage.saveExerciseScore(unit.id, score, unit.exercises.length);
    Dom.clear(card);
    card.appendChild(Dom.el("h2", { text: "Alıştırma tamamlandı" }));
    card.appendChild(Dom.el("p", { text: "Puanınız: " + score + " / " + unit.exercises.length }));
    card.appendChild(Dom.el("p", { className: "muted", text: "Skor bu cihazda kaydedildi." }));
    card.appendChild(
      Dom.el("div", { className: "btn-row" }, [
        Dom.el("button", { className: "btn btn-primary", type: "button", id: "yeniden-basla", text: "Yeniden çöz" }),
        Dom.el("a", { className: "btn btn-secondary", href: "progress.html", text: "İlerlemeyi gör" })
      ])
    );
    Dom.qs("#yeniden-basla").addEventListener("click", function () {
      startUnit(unit.id);
    });
    renderScoreHint();
  }

  function showFeedback(ok, expected) {
    var card = Dom.qs("#soru-karti");
    var box = Dom.el("div", {
      className: ok ? "feedback feedback-ok" : "feedback feedback-bad",
      text: ok ? "Doğru!" : "Yanlış. Doğru yanıt: " + expected
    });
    var next = Dom.el("button", {
      className: "btn btn-primary",
      type: "button",
      text: index + 1 >= unit.exercises.length ? "Sonucu gör" : "Sonraki soru"
    });
    card.appendChild(box);
    card.appendChild(next);
    next.addEventListener("click", function () {
      index += 1;
      locked = false;
      if (index >= unit.exercises.length) {
        finish();
      } else {
        renderQuestion();
      }
    });
  }

  function renderQuestion() {
    var card = Dom.qs("#soru-karti");
    var exercise = unit.exercises[index];
    var input;
    var submit;
    Dom.clear(card);
    card.appendChild(Dom.el("p", { className: "muted", text: "Soru " + (index + 1) + " / " + unit.exercises.length }));
    card.appendChild(Dom.el("h2", { text: exercise.prompt }));

    if (exercise.type === "choice") {
      var list = Dom.el("div", { className: "choice-list" });
      exercise.options.forEach(function (option) {
        var btn = Dom.el("button", { className: "choice", type: "button", text: option });
        btn.addEventListener("click", function () {
          var ok;
          if (locked) {
            return;
          }
          locked = true;
          ok = option === exercise.answer;
          if (ok) {
            score += 1;
            btn.classList.add("is-correct");
          } else {
            btn.classList.add("is-wrong");
            Dom.qsa(".choice", list).forEach(function (choiceBtn) {
              if (choiceBtn.textContent === exercise.answer) {
                choiceBtn.classList.add("is-correct");
              }
            });
          }
          showFeedback(ok, exercise.answer);
        });
        list.appendChild(btn);
      });
      card.appendChild(list);
    } else {
      if (exercise.hint) {
        card.appendChild(Dom.el("p", { className: "muted", text: "İpucu: " + exercise.hint }));
      }
      input = Dom.el("input", {
        type: "text",
        id: "bosluk-yanit",
        autocomplete: "off",
        "aria-label": "Boşluk yanıtı"
      });
      submit = Dom.el("button", { className: "btn btn-primary", type: "button", text: "Kontrol et" });
      submit.addEventListener("click", function () {
        var ok;
        if (locked) {
          return;
        }
        locked = true;
        ok = normalize(input.value) === normalize(exercise.answer);
        if (ok) {
          score += 1;
        }
        input.disabled = true;
        submit.disabled = true;
        showFeedback(ok, exercise.answer);
      });
      card.appendChild(input);
      card.appendChild(Dom.el("div", { className: "btn-row" }, [submit]));
    }
  }

  function startUnit(unitId) {
    unit = App.getUnitById(unitId);
    index = 0;
    score = 0;
    locked = false;
    Storage.setLastUnit(unit.id);
    Dom.qs("#unite-sec").value = unit.id;
    renderScoreHint();
    renderQuestion();
  }

  document.addEventListener("DOMContentLoaded", function () {
    var requested = App.queryParam("unit") || Storage.read().lastUnitId || "u1";
    App.setActiveNav("quiz");
    fillUnitSelect();
    startUnit(requested);
    Dom.qs("#unite-sec").addEventListener("change", function (event) {
      startUnit(event.target.value);
    });
  });
})();

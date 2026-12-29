(function () {
  "use strict";

  var Dom = window.EngLearnDom;
  var App = window.EngLearnApp;
  var Storage = window.EngLearnStorage;

  var unit = null;
  var index = 0;
  var score = 0;
  var locked = false;
  var orderPicked = [];
  var orderBank = [];

  function t(key) {
    return window.EngLearnI18n ? window.EngLearnI18n.t(key) : key;
  }

  function normalize(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/[.?!,;:"¿¡。？！，、]/g, "")
      .replace(/\s+/g, " ");
  }

  function sameTokens(picked, expected) {
    var a = (picked || []).map(normalize).filter(Boolean);
    var b = (expected || []).map(normalize).filter(Boolean);
    return a.length === b.length && a.every(function (token, i) { return token === b[i]; });
  }

  function fillUnitSelect() {
    var select = Dom.qs("#unite-sec");
    Dom.clear(select);
    App.units().forEach(function (item) {
      select.appendChild(Dom.el("option", {
        value: item.id,
        text: item.order + ". " + item.title + " (" + item.level + ")"
      }));
    });
  }

  function renderScoreHint() {
    var box = Dom.qs("#skor-ozet");
    var unitKey = unit.progressId || unit.id;
    var saved = Storage.read().exerciseScores[unitKey];
    if (saved) {
      box.textContent = t("savedScore") + ": " + saved.score + " / " + saved.total;
    } else {
      box.textContent = t("noScore");
    }
  }

  function finish() {
    var card = Dom.qs("#soru-karti");
    Storage.saveExerciseScore(unit.id, score, unit.exercises.length);
    Dom.clear(card);
    card.appendChild(Dom.el("h2", { text: t("quizDone") }));
    card.appendChild(Dom.el("p", { text: t("yourScore") + ": " + score + " / " + unit.exercises.length }));
    card.appendChild(Dom.el("p", { className: "muted", text: t("scoreSaved") }));
    card.appendChild(
      Dom.el("div", { className: "btn-row" }, [
        Dom.el("button", { className: "btn btn-primary", type: "button", id: "yeniden-basla", text: t("retry") }),
        Dom.el("a", { className: "btn btn-secondary", href: "progress.html", text: t("seeProgress") })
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
      text: ok ? t("correct") : t("wrong") + " " + expected
    });
    var next = Dom.el("button", {
      className: "btn btn-primary",
      type: "button",
      text: index + 1 >= unit.exercises.length ? t("seeResult") : t("nextQ")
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

  function renderOrder(card, exercise) {
    var built = Dom.el("div", {
      className: "order-built",
      id: "sira-cumle",
      tabindex: "0",
      "aria-label": "Kurulan cümle"
    });
    var bank = Dom.el("div", { className: "order-bank", id: "sira-kelimeler" });
    var undo = Dom.el("button", { className: "btn btn-ghost", type: "button", text: t("undo") });
    var clear = Dom.el("button", { className: "btn btn-ghost", type: "button", text: t("clear") });
    var check = Dom.el("button", { className: "btn btn-primary", type: "button", text: t("check") });
    if (window.EngLearnI18n) {
      window.EngLearnI18n.markTarget(built, window.EngLearnI18n.target());
      window.EngLearnI18n.markTarget(bank, window.EngLearnI18n.target());
    }

    orderPicked = [];
    orderBank = exercise.words.map(function (word, i) {
      return { word: word, key: String(i), used: false };
    });

    function paint() {
      Dom.clear(built);
      Dom.clear(bank);
      if (!orderPicked.length) {
        built.appendChild(Dom.el("span", { className: "muted", text: t("orderEmpty") }));
      }
      orderPicked.forEach(function (item) {
        built.appendChild(Dom.el("span", { className: "order-chip is-picked", text: item.word }));
      });
      orderBank.forEach(function (item) {
        var btn = Dom.el("button", {
          className: "order-chip",
          type: "button",
          text: item.word
        });
        btn.disabled = item.used || locked;
        btn.addEventListener("click", function () {
          if (locked || item.used) {
            return;
          }
          item.used = true;
          orderPicked.push(item);
          paint();
        });
        bank.appendChild(btn);
      });
    }

    undo.addEventListener("click", function () {
      var last;
      if (locked || !orderPicked.length) {
        return;
      }
      last = orderPicked.pop();
      last.used = false;
      paint();
    });
    clear.addEventListener("click", function () {
      if (locked) {
        return;
      }
      orderPicked = [];
      orderBank.forEach(function (item) {
        item.used = false;
      });
      paint();
    });
    check.addEventListener("click", function () {
      var sentence;
      var ok;
      if (locked) {
        return;
      }
      locked = true;
      sentence = orderPicked.map(function (item) { return item.word; });
      ok = exercise.answerTokens
        ? sameTokens(sentence, exercise.answerTokens)
        : normalize(sentence.join(" ")) === normalize(exercise.answer);
      if (ok) {
        score += 1;
      }
      undo.disabled = true;
      clear.disabled = true;
      check.disabled = true;
      paint();
      showFeedback(ok, exercise.answer);
    });
    built.addEventListener("keydown", function (event) {
      if (event.key === "Backspace") {
        event.preventDefault();
        undo.click();
      } else if (event.key === "Enter") {
        event.preventDefault();
        check.click();
      }
    });

    card.appendChild(Dom.el("p", { className: "muted", text: t("orderHelp") }));
    card.appendChild(built);
    card.appendChild(bank);
    card.appendChild(Dom.el("div", { className: "btn-row" }, [undo, clear, check]));
    paint();
  }

  function renderQuestion() {
    var card = Dom.qs("#soru-karti");
    var exercise = unit.exercises[index];
    var input;
    var submit;
    Dom.clear(card);
    var promptNode = Dom.el("h2", { text: exercise.prompt });
    card.appendChild(Dom.el("p", { className: "muted", text: t("question") + " " + (index + 1) + " / " + unit.exercises.length }));
    if (exercise.promptLang && window.EngLearnI18n) {
      window.EngLearnI18n.markTarget(promptNode, exercise.promptLang);
    }
    card.appendChild(promptNode);

    if (exercise.type === "choice") {
      var list = Dom.el("div", { className: "choice-list" });
      exercise.options.forEach(function (option) {
        var btn = Dom.el("button", { className: "choice", type: "button", text: option });
        if (exercise.answerLang && window.EngLearnI18n) {
          window.EngLearnI18n.markTarget(btn, exercise.answerLang);
        }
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
    } else if (exercise.type === "order") {
      renderOrder(card, exercise);
    } else {
      if (exercise.hint) {
        card.appendChild(Dom.el("p", { className: "muted", text: t("hint") + ": " + exercise.hint }));
      }
      input = Dom.el("input", {
        type: "text",
        id: "bosluk-yanit",
        autocomplete: "off",
        "aria-label": "Boşluk yanıtı"
      });
      submit = Dom.el("button", { className: "btn btn-primary", type: "button", text: t("check") });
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
      input.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          submit.click();
        }
      });
      card.appendChild(input);
      card.appendChild(Dom.el("div", { className: "btn-row" }, [submit]));
    }
  }

  function startUnit(unitId) {
    unit = App.getUnitById(unitId);
    if (!unit || !unit.exercises || !unit.exercises.length) {
      throw new Error("ünite bulunamadı");
    }
    index = 0;
    score = 0;
    locked = false;
    Storage.setLastUnit(unit.id);
    Dom.qs("#unite-sec").value = unit.id;
    renderScoreHint();
    renderQuestion();
  }

  window.EngLearnBoot.ready(function () {
    var requested = App.queryParam("unit") || Storage.read().lastUnitId || "u1";
    App.setActiveNav("quiz");
    fillUnitSelect();
    startUnit(requested);
    Dom.qs("#unite-sec").addEventListener("change", function (event) {
      startUnit(event.target.value);
    });
  });
})();

(function () {
  "use strict";

  var Dom = window.EngLearnDom;
  var App = window.EngLearnApp;
  var Storage = window.EngLearnStorage;
  var I18n = window.EngLearnI18n;

  function t(key) { return I18n.t(key); }

  function statCard(label, value) {
    return Dom.el("article", { className: "stat-card" }, [
      Dom.el("span", { className: "label", text: label }),
      Dom.el("span", { className: "value", text: value, dir: "ltr" })
    ]);
  }

  function renderPicker() {
    var box = Dom.qs("#dil-secici");
    var pair = I18n.pair();
    var source;
    var target;
    var swap;
    if (!box) return;
    Dom.clear(box);
    source = Dom.el("select", { id: "kaynak-dil", "aria-label": t("sourceLang") });
    target = Dom.el("select", { id: "hedef-dil", "aria-label": t("targetLang") });
    I18n.langs.forEach(function (code) {
      source.appendChild(Dom.el("option", { value: code, text: I18n.langName(code) + " (" + code.toUpperCase() + ")" }));
      target.appendChild(Dom.el("option", { value: code, text: I18n.langName(code) + " (" + code.toUpperCase() + ")" }));
    });
    source.value = pair.source;
    target.value = pair.target;
    swap = Dom.el("button", { className: "btn btn-secondary", type: "button", text: t("swapLangs") });
    function apply() {
      var nextSource = source.value;
      var nextTarget = target.value;
      if (nextSource === nextTarget) {
        nextTarget = I18n.langs.filter(function (code) { return code !== nextSource; })[0];
      }
      I18n.writePair(nextSource, nextTarget);
      window.location.reload();
    }
    source.addEventListener("change", apply);
    target.addEventListener("change", apply);
    swap.addEventListener("click", function () {
      I18n.writePair(pair.target, pair.source);
      window.location.reload();
    });
    box.appendChild(Dom.el("label", { text: t("sourceLang") }));
    box.appendChild(source);
    box.appendChild(Dom.el("span", { className: "pair-arrow", text: "→" }));
    box.appendChild(Dom.el("label", { text: t("targetLang") }));
    box.appendChild(target);
    box.appendChild(swap);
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
    renderPicker();
    Dom.clear(box);
    box.appendChild(statCard(t("completedUnits"), completed + " / " + units.length));
    box.appendChild(statCard(t("learnedWords"), learned + " / " + App.totalWords()));
    box.appendChild(statCard(t("nextUnit"), next ? next.title : "—"));
    box.appendChild(statCard(t("overall"), App.percent(completed, units.length) + "%"));

    if (next && start) {
      start.href = "flashcards.html?unit=" + encodeURIComponent(next.id);
      start.textContent = t("nextUnit") + ": " + next.title;
    }
  }

  window.EngLearnBoot.ready(render);
})();

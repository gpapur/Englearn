/* Ortak sayfa yardımcıları. */
(function (global) {
  "use strict";

  var Dom = global.EngLearnDom;

  function units() {
    return global.ENGLEARN_UNITS || [];
  }

  function getUnitById(id) {
    var list = units();
    var i;
    for (i = 0; i < list.length; i += 1) {
      if (list[i].id === id) {
        return list[i];
      }
    }
    return list[0] || null;
  }

  function queryParam(name) {
    var params = new URLSearchParams(global.location.search);
    return params.get(name);
  }

  function setActiveNav(page) {
    Dom.qsa(".nav-link").forEach(function (link) {
      if (link.dataset.page === page) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      } else {
        link.classList.remove("is-active");
        link.removeAttribute("aria-current");
      }
    });
  }

  function totalWords() {
    return units().reduce(function (sum, unit) {
      return sum + unit.words.length;
    }, 0);
  }

  function completedUnitCount(state) {
    return units().filter(function (unit) {
      return global.EngLearnStorage.isUnitComplete(unit, state);
    }).length;
  }

  function percent(part, whole) {
    if (!whole) {
      return 0;
    }
    return Math.round((part / whole) * 100);
  }

  global.EngLearnApp = {
    units: units,
    getUnitById: getUnitById,
    queryParam: queryParam,
    setActiveNav: setActiveNav,
    totalWords: totalWords,
    completedUnitCount: completedUnitCount,
    percent: percent
  };
})(window);

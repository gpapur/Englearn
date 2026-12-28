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
    percent: percent,
    renderAccountSlot: renderAccountSlot
  };

  function renderAccountSlot(user) {
    var slot = Dom.qs("#hesap-alani");
    if (!slot) {
      return;
    }
    Dom.clear(slot);
    var onAccountPage = /(^|\/)account\.html$/.test(global.location.pathname);
    if (user && user.display_name) {
      var name = Dom.el("a", {
        className: "account-name",
        href: "account.html",
        text: String(user.display_name),
        title: "Hesabım"
      });
      var out = Dom.el("button", {
        type: "button",
        className: "account-logout",
        text: "Çıkış"
      });
      out.addEventListener("click", function () {
        out.disabled = true;
        global.EngLearnStorage.logout().then(function () {
          if (onAccountPage) {
            global.location.reload();
            return;
          }
          renderAccountSlot(null);
        });
      });
      slot.appendChild(name);
      slot.appendChild(out);
    } else if (!onAccountPage) {
      slot.appendChild(Dom.el("a", {
        className: "account-link",
        href: "account.html",
        text: "Giriş / Kayıt"
      }));
    }
  }

  function initAccountSlot() {
    if (!Dom.qs("#hesap-alani") || !global.EngLearnStorage) {
      return;
    }
    renderAccountSlot(null);
    global.EngLearnStorage.getCurrentUser().then(function (user) {
      renderAccountSlot(user);
    }).catch(function () {
      renderAccountSlot(null);
    });
  }

  if (global.document) {
    if (global.document.readyState === "loading") {
      global.document.addEventListener("DOMContentLoaded", initAccountSlot);
    } else {
      initAccountSlot();
    }
  }
})(window);

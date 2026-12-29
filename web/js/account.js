/* Hesap sayfası: giriş, kayıt, eşitleme ve çıkış. */
(function (global) {
  "use strict";

  var Dom = global.EngLearnDom;
  var Storage = global.EngLearnStorage;

  var loggedOut = Dom.qs("#oturum-yok");
  var loggedIn = Dom.qs("#oturum-var");
  var statusBox = Dom.qs("#hesap-durum");
  var tabLogin = Dom.qs("#sekme-giris");
  var tabRegister = Dom.qs("#sekme-kayit");
  var formLogin = Dom.qs("#form-giris");
  var formRegister = Dom.qs("#form-kayit");

  function showStatus(message, kind) {
    if (!statusBox) {
      return;
    }
    statusBox.textContent = message || "";
    statusBox.hidden = !message;
    statusBox.classList.remove("is-error", "is-ok");
    if (kind === "error") {
      statusBox.classList.add("is-error");
    } else if (kind === "ok") {
      statusBox.classList.add("is-ok");
    }
  }

  function selectTab(which) {
    var loginActive = which === "login";
    tabLogin.classList.toggle("is-active", loginActive);
    tabRegister.classList.toggle("is-active", !loginActive);
    tabLogin.setAttribute("aria-selected", loginActive ? "true" : "false");
    tabRegister.setAttribute("aria-selected", loginActive ? "false" : "true");
    formLogin.hidden = !loginActive;
    formRegister.hidden = loginActive;
    showStatus("");
  }

  function t(key) {
    return global.EngLearnI18n ? global.EngLearnI18n.t(key) : key;
  }

  function formatSync(iso) {
    if (!iso) {
      return t("neverSync");
    }
    var date = new Date(iso);
    if (isNaN(date.getTime())) {
      return t("neverSync");
    }
    try {
      return date.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" }) + " (TSİ)";
    } catch (err) {
      return date.toLocaleString("tr-TR");
    }
  }

  function renderUser(user) {
    if (user) {
      loggedOut.hidden = true;
      loggedIn.hidden = false;
      Dom.qs("#hesap-ad").textContent = user.display_name || "—";
      Dom.qs("#hesap-eposta").textContent = user.email || "—";
      Dom.qs("#hesap-esitleme").textContent = formatSync(Storage.getLastSync());
    } else {
      loggedIn.hidden = true;
      loggedOut.hidden = false;
    }
    if (global.EngLearnApp && global.EngLearnApp.renderAccountSlot) {
      global.EngLearnApp.renderAccountSlot(user);
    }
  }

  function setBusy(form, busy) {
    var button = form.querySelector("button[type=submit]");
    if (button) {
      button.disabled = busy;
    }
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  tabLogin.addEventListener("click", function () { selectTab("login"); });
  tabRegister.addEventListener("click", function () { selectTab("register"); });

  formLogin.addEventListener("submit", function (event) {
    event.preventDefault();
    var email = Dom.qs("#giris-eposta").value.trim();
    var password = Dom.qs("#giris-sifre").value;
    if (!email || !password) {
      showStatus(t("needEmailPass"), "error");
      return;
    }
    setBusy(formLogin, true);
    showStatus(t("loggingIn"));
    Storage.login(email, password).then(function (result) {
      setBusy(formLogin, false);
      if (!result.ok) {
        showStatus(result.error || t("loginFail"), "error");
        return;
      }
      Dom.qs("#giris-sifre").value = "";
      renderUser(result.user);
      showStatus(t("loginOk"), "ok");
    });
  });

  formRegister.addEventListener("submit", function (event) {
    event.preventDefault();
    var name = Dom.qs("#kayit-ad").value.trim();
    var email = Dom.qs("#kayit-eposta").value.trim();
    var password = Dom.qs("#kayit-sifre").value;
    if (!name) {
      showStatus(t("needName"), "error");
      return;
    }
    if (!validEmail(email)) {
      showStatus(t("badEmail"), "error");
      return;
    }
    var problem = Storage.passwordProblem(password);
    if (problem) {
      showStatus(problem, "error");
      return;
    }
    setBusy(formRegister, true);
    showStatus(t("registering"));
    Storage.register(email, password, name).then(function (result) {
      setBusy(formRegister, false);
      if (!result.ok) {
        showStatus(result.error || t("registerFail"), "error");
        return;
      }
      Dom.qs("#kayit-sifre").value = "";
      renderUser(result.user);
      showStatus(t("registerOk"), "ok");
    });
  });

  Dom.qs("#simdi-esitle").addEventListener("click", function () {
    var button = Dom.qs("#simdi-esitle");
    button.disabled = true;
    showStatus(t("syncing"));
    Storage.syncProgress().then(function () {
      return Storage.getCurrentUser();
    }).then(function (user) {
      button.disabled = false;
      if (!user) {
        renderUser(null);
        showStatus(t("sessionEnded"), "error");
        return;
      }
      renderUser(user);
      if (!navigator.onLine) {
        showStatus(t("offline"), "error");
        return;
      }
      showStatus(t("syncOk"), "ok");
    }).catch(function () {
      button.disabled = false;
      showStatus(t("syncFail"), "error");
    });
  });

  Dom.qs("#cikis-yap").addEventListener("click", function () {
    Storage.logout().then(function () {
      renderUser(null);
      selectTab("login");
      showStatus(t("loggedOut"), "ok");
    });
  });

  if (global.location.hash === "#kayit") {
    selectTab("register");
  }

  function startAccount() {
    Storage.getCurrentUser().then(function (user) {
      renderUser(user);
    });
  }

  if (global.EngLearnBoot) {
    global.EngLearnBoot.ready(startAccount, true);
  } else {
    startAccount();
  }
})(window);

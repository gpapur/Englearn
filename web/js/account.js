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

  function formatSync(iso) {
    if (!iso) {
      return "Henüz eşitlenmedi";
    }
    var date = new Date(iso);
    if (isNaN(date.getTime())) {
      return "Henüz eşitlenmedi";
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
      showStatus("E-posta ve şifre gerekli.", "error");
      return;
    }
    setBusy(formLogin, true);
    showStatus("Giriş yapılıyor…");
    Storage.login(email, password).then(function (result) {
      setBusy(formLogin, false);
      if (!result.ok) {
        showStatus(result.error || "Giriş başarısız.", "error");
        return;
      }
      Dom.qs("#giris-sifre").value = "";
      renderUser(result.user);
      showStatus("Giriş başarılı. İlerlemeniz eşitlendi.", "ok");
    });
  });

  formRegister.addEventListener("submit", function (event) {
    event.preventDefault();
    var name = Dom.qs("#kayit-ad").value.trim();
    var email = Dom.qs("#kayit-eposta").value.trim();
    var password = Dom.qs("#kayit-sifre").value;
    if (!name) {
      showStatus("Görünen ad gerekli.", "error");
      return;
    }
    if (!validEmail(email)) {
      showStatus("Geçerli bir e-posta adresi girin.", "error");
      return;
    }
    var problem = Storage.passwordProblem(password);
    if (problem) {
      showStatus(problem, "error");
      return;
    }
    setBusy(formRegister, true);
    showStatus("Kayıt yapılıyor…");
    Storage.register(email, password, name).then(function (result) {
      setBusy(formRegister, false);
      if (!result.ok) {
        showStatus(result.error || "Kayıt başarısız.", "error");
        return;
      }
      Dom.qs("#kayit-sifre").value = "";
      renderUser(result.user);
      showStatus("Kayıt tamamlandı. Hoş geldiniz!", "ok");
    });
  });

  Dom.qs("#simdi-esitle").addEventListener("click", function () {
    var button = Dom.qs("#simdi-esitle");
    button.disabled = true;
    showStatus("Eşitleniyor…");
    Storage.syncProgress().then(function () {
      return Storage.getCurrentUser();
    }).then(function (user) {
      button.disabled = false;
      if (!user) {
        renderUser(null);
        showStatus("Oturum sona ermiş. Lütfen tekrar giriş yapın.", "error");
        return;
      }
      renderUser(user);
      if (!navigator.onLine) {
        showStatus("Çevrimdışısınız. İlerlemeniz bu cihazda saklanıyor.", "error");
        return;
      }
      showStatus("Eşitleme tamamlandı.", "ok");
    }).catch(function () {
      button.disabled = false;
      showStatus("Eşitleme yapılamadı. Bağlantınızı kontrol edin.", "error");
    });
  });

  Dom.qs("#cikis-yap").addEventListener("click", function () {
    Storage.logout().then(function () {
      renderUser(null);
      selectTab("login");
      showStatus("Çıkış yapıldı. İlerlemeniz bu cihazda kalmaya devam eder.", "ok");
    });
  });

  if (global.location.hash === "#kayit") {
    selectTab("register");
  }

  Storage.getCurrentUser().then(function (user) {
    renderUser(user);
  });
})(window);

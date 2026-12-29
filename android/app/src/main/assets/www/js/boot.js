/* Sayfa betikleri içerik hazır olunca başlar. Hata olursa kullanıcıya yeniden yükleme seçeneği gösterilir. */
(function (global) {
  "use strict";

  var DEFAULT_VERSION = "20261229b";
  var WATCHDOG_MS = 45000;
  var OPTIONAL = /\/js\/(share|speech|i18n-extra)\.js|\/data\//;

  var MESSAGES = {
    tr: ["İçerik yüklenemedi", "Bu sayfayı şu anda gösteremiyoruz. Bağlantınızı kontrol edip yeniden deneyin. İlerlemeniz silinmedi.", "Yeniden yükle"],
    en: ["Content could not be loaded", "We can't show this page right now. Check your connection and try again. Your progress is safe.", "Reload"],
    de: ["Inhalt konnte nicht geladen werden", "Diese Seite kann gerade nicht angezeigt werden. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut. Ihr Fortschritt bleibt erhalten.", "Neu laden"],
    ar: ["تعذّر تحميل المحتوى", "لا يمكننا عرض هذه الصفحة الآن. تحقّق من اتصالك وحاول مرة أخرى. تقدّمك محفوظ.", "إعادة التحميل"],
    zh: ["内容加载失败", "暂时无法显示此页面。请检查网络连接后重试。你的学习进度没有丢失。", "重新加载"],
    es: ["No se pudo cargar el contenido", "Ahora mismo no podemos mostrar esta página. Revisa tu conexión e inténtalo de nuevo. Tu progreso está a salvo.", "Recargar"]
  };

  var queue = [];
  var state = "waiting"; // waiting | ready | failed
  var broken = false;
  var watchdog = null;

  var current = document.currentScript;
  var match = current && /[?&]v=([^&#]+)/.exec(current.getAttribute("src") || "");
  var version = match ? match[1] : DEFAULT_VERSION;

  function asset(path, fresh) {
    return path + "?v=" + version + (fresh ? "&r=" + Date.now() : "");
  }

  function onAccountPage() {
    return /(^|\/)account\.html$/.test(global.location.pathname);
  }

  function sourceLang() {
    var code = "tr";
    try {
      if (global.EngLearnI18n) {
        code = global.EngLearnI18n.source();
      } else {
        code = (JSON.parse(global.localStorage.getItem("englearn.pair.v1") || "{}") || {}).source;
      }
    } catch (err) {
      code = "tr";
    }
    return Object.prototype.hasOwnProperty.call(MESSAGES, code) ? code : "tr";
  }

  function node(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function hardReload(button) {
    var urls = [];
    var done = false;
    button.disabled = true;
    function go() {
      var params;
      if (done) return;
      done = true;
      params = new URLSearchParams(global.location.search);
      params.set("r", String(Date.now()));
      global.location.replace(global.location.pathname + "?" + params.toString() + global.location.hash);
    }
    Array.prototype.forEach.call(document.querySelectorAll("script[src], link[rel=stylesheet][href]"), function (el) {
      urls.push(el.src || el.href);
    });
    if (typeof global.fetch !== "function" || !urls.length) {
      go();
      return;
    }
    global.setTimeout(go, 4000);
    Promise.all(urls.map(function (url) {
      return global.fetch(url, { cache: "reload", credentials: "same-origin" }).catch(function () {});
    })).then(go, go);
  }

  function showError() {
    var main = document.getElementById("icerik") || document.body;
    var lang = sourceLang();
    var text = MESSAGES[lang];
    var box = node("section", "card load-error");
    var button = node("button", "btn btn-primary", text[2]);
    var row = node("div", "btn-row");
    if (document.getElementById("englearn-hata")) return;
    box.id = "englearn-hata";
    box.setAttribute("role", "alert");
    box.lang = lang;
    box.dir = lang === "ar" ? "rtl" : "ltr";
    button.type = "button";
    button.id = "yeniden-yukle";
    button.addEventListener("click", function () { hardReload(button); });
    row.appendChild(button);
    box.appendChild(node("h2", "section-title", text[0]));
    box.appendChild(node("p", "", text[1]));
    box.appendChild(row);
    if (onAccountPage() && !broken) {
      main.appendChild(box);
      return;
    }
    Array.prototype.forEach.call(main.children, function (child) {
      if (main.id === "icerik") child.hidden = true;
    });
    main.insertBefore(box, main.firstChild);
  }

  function run(fn) {
    try {
      fn();
    } catch (err) {
      fail(err);
    }
  }

  function flush(onlyOptional) {
    var list = queue;
    queue = [];
    list.forEach(function (item) {
      if (!onlyOptional || item.always) run(item.fn);
    });
  }

  function stopWatchdog() {
    if (watchdog) global.clearTimeout(watchdog);
    watchdog = null;
  }

  function fail(err) {
    stopWatchdog();
    if (global.console && console.error) {
      console.error("English Learn: sayfa başlatılamadı:", err && err.message ? err.message : String(err));
    }
    state = "failed";
    showError();
    if (!broken) flush(true);
    queue = [];
  }

  function ready(fn, always) {
    if (state === "ready") {
      run(fn);
    } else if (state === "failed") {
      if (always && !broken) run(fn);
    } else {
      queue.push({ fn: fn, always: Boolean(always) });
    }
  }

  function start() {
    if (state !== "waiting") return;
    if (broken) {
      fail("gerekli betik yüklenemedi");
      return;
    }
    stopWatchdog();
    state = "ready";
    global.ENGLEARN_READY = true;
    flush(false);
  }

  global.addEventListener("error", function (event) {
    var target = event.target;
    if (state !== "waiting") return;
    if (target && target.tagName === "SCRIPT") {
      if (!OPTIONAL.test(target.src || "")) broken = true;
    } else if (event.filename && /\/(js|data)\//.test(event.filename) && !OPTIONAL.test(event.filename)) {
      broken = true;
    }
  }, true);

  document.addEventListener("DOMContentLoaded", function () {
    if (broken || !global.EngLearnContent) {
      broken = true;
      fail("gerekli betik yüklenemedi");
      return;
    }
    if (state === "waiting") {
      watchdog = global.setTimeout(function () { fail("zaman aşımı"); }, WATCHDOG_MS);
    }
  });

  global.EngLearnBoot = {
    version: version,
    asset: asset,
    ready: ready,
    start: start,
    fail: fail
  };
})(window);

/* Paylaşım kartı: canvas ile PNG üretir, harici kütüphane kullanmaz. */
(function (global) {
  "use strict";

  var Dom = global.EngLearnDom;
  var I18n = global.EngLearnI18n;
  var SITE = "https://gurcanhoca.com/6dil/";
  var THEMES = {
    teal: {
      grad: ["#0b7a70", "#14b8a6", "#d9f6ef"],
      card: "#ffffff",
      ink: "#12343a",
      muted: "#3f6b70",
      accent: "#0f766e",
      pill: "#0f766e",
      pillText: "#ffffff",
      soft: "#d8f3ee",
      blob: "rgba(255,255,255,0.22)"
    },
    night: {
      grad: ["#071428", "#16325c", "#2a4d86"],
      card: "#10243f",
      ink: "#f4f7fb",
      muted: "#c5d4ea",
      accent: "#8fd4ff",
      pill: "#8fd4ff",
      pillText: "#071428",
      soft: "#1b3b66",
      blob: "rgba(143,212,255,0.16)"
    },
    warm: {
      grad: ["#ff7a3d", "#ff4f8b", "#ffd2a8"],
      card: "#fff8f3",
      ink: "#3d1d24",
      muted: "#8a4b55",
      accent: "#d6336c",
      pill: "#d6336c",
      pillText: "#ffffff",
      soft: "#ffe1ea",
      blob: "rgba(255,255,255,0.28)"
    }
  };

  var logoImage = null;

  var state = {
    open: false,
    payload: null,
    size: "square",
    theme: "teal",
    blob: null,
    rendering: null,
    lastFocus: null
  };

  function t(key) {
    return I18n ? I18n.t(key) : key;
  }

  function fontStack(lang) {
    if (lang === "ar") return '"Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif';
    if (lang === "zh") return '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", "WenQuanYi Micro Hei", sans-serif';
    return '"Segoe UI", Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif';
  }

  function safeName(text) {
    var cleaned = String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40);
    return cleaned || "kart";
  }

  function fileName() {
    var target = I18n ? I18n.target() : "en";
    var slug = safeName(state.payload && (state.payload.slug || state.payload.targetText));
    return "6dil-" + target + "-" + slug + ".png";
  }

  function shareText() {
    var payload = state.payload || {};
    var langName = I18n ? I18n.langName(I18n.target()) : "";
    return t("shareText")
      .replace("{word}", payload.targetText || "")
      .replace("{meaning}", payload.sourceText || "")
      .replace("{lang}", langName);
  }

  function wrapText(ctx, text, maxWidth, lang) {
    var raw = String(text || "");
    var lines = [];
    var current = "";
    var parts;
    var i;
    var next;
    if (!raw) return [""];
    if (lang === "zh") {
      parts = Array.from(raw);
    } else {
      parts = raw.split(/(\s+)/);
    }
    for (i = 0; i < parts.length; i += 1) {
      next = current + parts[i];
      if (current && ctx.measureText(next).width > maxWidth && !/^[，。！？、,.!?;:]$/.test(parts[i])) {
        lines.push(current.replace(/\s+$/, ""));
        current = parts[i].replace(/^\s+/, "");
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
    return lines.length ? lines : [""];
  }

  function drawLines(ctx, lines, x, y, lineHeight, alignRight) {
    var i;
    ctx.textAlign = alignRight ? "right" : "left";
    for (i = 0; i < lines.length; i += 1) {
      ctx.fillText(lines[i], x, y + i * lineHeight);
    }
    return lines.length * lineHeight;
  }

  function shortTail(lines, lang) {
    if (lang !== "zh" || lines.length < 2) return false;
    return Array.from(lines[lines.length - 1]).length <= 2;
  }

  function fitBlock(ctx, text, lang, maxWidth, startSize, minSize, maxLines, weight) {
    var size = startSize;
    var lines;
    ctx.font = (weight || "700") + " " + size + "px " + fontStack(lang);
    lines = wrapText(ctx, text, maxWidth, lang);
    while ((lines.length > maxLines || shortTail(lines, lang) || lines.some(function (line) { return ctx.measureText(line).width > maxWidth; })) && size > minSize) {
      size -= 2;
      ctx.font = (weight || "700") + " " + size + "px " + fontStack(lang);
      lines = wrapText(ctx, text, maxWidth, lang);
    }
    return { size: size, lines: lines, lineHeight: Math.round(size * 1.25) };
  }

  function drawCentered(ctx, lines, cx, y, lineHeight) {
    var i;
    ctx.textAlign = "center";
    for (i = 0; i < lines.length; i += 1) {
      ctx.fillText(lines[i], cx, y + i * lineHeight);
    }
    return lines.length * lineHeight;
  }

  function pill(ctx, text, cx, y, theme) {
    var width;
    ctx.font = "700 30px " + fontStack("en");
    width = Math.min(ctx.measureText(text).width + 48, 760);
    ctx.fillStyle = theme.pill;
    roundRect(ctx, cx - width / 2, y, width, 56, 28);
    ctx.fill();
    ctx.fillStyle = theme.pillText;
    ctx.textAlign = "center";
    ctx.direction = "ltr";
    ctx.fillText(text, cx, y + 38);
    return 56;
  }

  function drawCard(canvas) {
    var payload = state.payload;
    var story = state.size === "story";
    var width = 1080;
    var height = story ? 1920 : 1080;
    var theme = THEMES[state.theme] || THEMES.teal;
    var ctx = canvas.getContext("2d");
    var safeTop = story ? 250 : 48;
    var safeBottom = story ? 250 : 48;
    var cardX = 48;
    var cardY = safeTop;
    var cardW = width - 96;
    var cardH = height - safeTop - safeBottom;
    var pad = 64;
    var contentW = cardW - pad * 2;
    var cx = width / 2;
    var targetLang = I18n.target();
    var sourceLang = I18n.source();
    var pair = sourceLang.toUpperCase() + " → " + targetLang.toUpperCase();
    var sentenceCard = !payload.exampleTarget;
    var mainStart = sentenceCard ? (story ? 148 : 108) : (story ? 200 : 168);
    var mainMin = sentenceCard ? 36 : 42;
    var gradient;
    var headerBottom;
    var footerTop;
    var main;
    var reading = null;
    var meaning;
    var example = null;
    var exampleSrc = null;
    var note = null;
    var contentH = 0;
    var y;
    var boxH;

    canvas.width = width;
    canvas.height = height;
    gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, theme.grad[0]);
    gradient.addColorStop(0.55, theme.grad[1]);
    gradient.addColorStop(1, theme.grad[2]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = theme.blob;
    ctx.beginPath();
    ctx.arc(120, story ? 420 : 180, 160, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(980, height - (story ? 420 : 160), 190, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(860, story ? 520 : 240, 70, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme.card;
    roundRect(ctx, cardX, cardY, cardW, cardH, 40);
    ctx.fill();

    ctx.direction = "ltr";
    pill(ctx, pair, cx, cardY + 36, theme);
    ctx.fillStyle = theme.muted;
    ctx.font = "600 28px " + fontStack(sourceLang);
    ctx.textAlign = "center";
    ctx.fillText(payload.unitTitle || "", cx, cardY + 132);
    headerBottom = cardY + 168;

    footerTop = cardY + cardH - 92;
    if (logoImage) {
      ctx.drawImage(logoImage, cardX + 48, footerTop + 18, 52, 52);
    }
    ctx.fillStyle = theme.ink;
    ctx.font = "700 28px " + fontStack("en");
    ctx.textAlign = "left";
    ctx.fillText("6 Dil", cardX + 112, footerTop + 52);
    ctx.fillStyle = theme.muted;
    ctx.font = "700 28px " + fontStack("en");
    ctx.textAlign = "right";
    ctx.fillText("gurcanhoca.com/6dil", cardX + cardW - 48, footerTop + 52);

    ctx.direction = targetLang === "ar" ? "rtl" : "ltr";
    main = fitBlock(ctx, payload.targetText, targetLang, contentW, mainStart, mainMin, sentenceCard ? (story ? 5 : 4) : (story ? 3 : 2), "700");
    contentH += main.lines.length * main.lineHeight;

    if (payload.reading) {
      reading = fitBlock(ctx, payload.reading, "en", contentW - 40, story ? 40 : 34, 22, 2, "700");
      contentH += 28 + 56;
    }

    meaning = fitBlock(ctx, payload.sourceText, sourceLang, contentW, story ? 56 : 48, 28, 3, "700");
    contentH += 28 + meaning.lines.length * meaning.lineHeight;

    if (payload.exampleTarget) {
      example = fitBlock(ctx, payload.exampleTarget, targetLang, contentW - 56, story ? 36 : 32, 22, story ? 4 : 3, "600");
      exampleSrc = payload.exampleSource
        ? fitBlock(ctx, payload.exampleSource, sourceLang, contentW - 56, story ? 32 : 28, 20, 3, "500")
        : null;
      boxH = 36 + example.lines.length * example.lineHeight + (exampleSrc ? 12 + exampleSrc.lines.length * exampleSrc.lineHeight : 0);
      contentH += 32 + boxH;
    } else if (payload.note) {
      note = fitBlock(ctx, payload.note, sourceLang, contentW - 56, 28, 20, 3, "500");
      boxH = 32 + note.lines.length * note.lineHeight;
      contentH += 28 + boxH;
    }

    y = headerBottom + Math.max(28, ((footerTop - 24) - headerBottom - contentH) / 2);

    ctx.fillStyle = theme.ink;
    ctx.direction = targetLang === "ar" ? "rtl" : "ltr";
    ctx.font = "700 " + main.size + "px " + fontStack(targetLang);
    y += drawCentered(ctx, main.lines, cx, y + main.size * 0.8, main.lineHeight);

    if (reading) {
      y += 28;
      ctx.font = "700 " + reading.size + "px " + fontStack("en");
      var readingW = Math.min(Math.max.apply(null, reading.lines.map(function (line) { return ctx.measureText(line).width; })) + 48, contentW);
      ctx.fillStyle = theme.soft;
      roundRect(ctx, cx - readingW / 2, y, readingW, 56, 28);
      ctx.fill();
      ctx.fillStyle = theme.accent;
      ctx.direction = "ltr";
      drawCentered(ctx, reading.lines, cx, y + 38, reading.lineHeight);
      y += 56;
    }

    y += 28;
    ctx.direction = sourceLang === "ar" ? "rtl" : "ltr";
    ctx.fillStyle = theme.accent;
    ctx.font = "700 " + meaning.size + "px " + fontStack(sourceLang);
    y += drawCentered(ctx, meaning.lines, cx, y + meaning.size * 0.8, meaning.lineHeight);

    if (example) {
      y += 32;
      boxH = 36 + example.lines.length * example.lineHeight + (exampleSrc ? 12 + exampleSrc.lines.length * exampleSrc.lineHeight : 0);
      ctx.fillStyle = theme.soft;
      roundRect(ctx, cardX + 40, y, cardW - 80, boxH, 24);
      ctx.fill();
      ctx.direction = targetLang === "ar" ? "rtl" : "ltr";
      ctx.fillStyle = theme.ink;
      ctx.font = "600 " + example.size + "px " + fontStack(targetLang);
      drawCentered(ctx, example.lines, cx, y + 28 + example.size * 0.7, example.lineHeight);
      if (exampleSrc) {
        ctx.direction = sourceLang === "ar" ? "rtl" : "ltr";
        ctx.fillStyle = theme.muted;
        ctx.font = "500 " + exampleSrc.size + "px " + fontStack(sourceLang);
        drawCentered(ctx, exampleSrc.lines, cx, y + 28 + example.lines.length * example.lineHeight + 12 + exampleSrc.size * 0.7, exampleSrc.lineHeight);
      }
    } else if (note) {
      y += 28;
      boxH = 32 + note.lines.length * note.lineHeight;
      ctx.fillStyle = theme.soft;
      roundRect(ctx, cardX + 40, y, cardW - 80, boxH, 24);
      ctx.fill();
      ctx.direction = sourceLang === "ar" ? "rtl" : "ltr";
      ctx.fillStyle = theme.muted;
      ctx.font = "500 " + note.size + "px " + fontStack(sourceLang);
      drawCentered(ctx, note.lines, cx, y + 22 + note.size * 0.7, note.lineHeight);
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function canvasBlob(canvas) {
    return new Promise(function (resolve, reject) {
      if (!canvas.toBlob) {
        reject(new Error("toBlob"));
        return;
      }
      canvas.toBlob(function (blob) {
        if (blob) resolve(blob);
        else reject(new Error("blob"));
      }, "image/png");
    });
  }

  function fontsReady() {
    if (document.fonts && document.fonts.ready) {
      return document.fonts.ready;
    }
    return Promise.resolve();
  }

  function loadLogo() {
    if (logoImage && logoImage.complete && logoImage.naturalWidth) {
      return Promise.resolve(logoImage);
    }
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        logoImage = img;
        resolve(img);
      };
      img.onerror = function () { resolve(null); };
      img.src = "favicon.svg";
    });
  }

  function renderPreview() {
    var canvas = Dom.qs("#paylas-onizleme");
    var status = Dom.qs("#paylas-durum");
    if (!canvas || !state.payload) return Promise.resolve();
    state.blob = null;
    state.rendering = Promise.all([fontsReady(), loadLogo()]).then(function () {
      drawCard(canvas);
      return canvasBlob(canvas);
    }).then(function (blob) {
      state.blob = blob;
      if (status) status.textContent = "";
      return blob;
    }).catch(function () {
      if (status) status.textContent = t("shareFailed");
    });
    return state.rendering;
  }

  function downloadBlob(blob) {
    var url = URL.createObjectURL(blob);
    var link = Dom.el("a", { href: url, download: fileName() });
    document.body.appendChild(link);
    link.click();
    link.remove();
    global.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var result = String(reader.result || "");
        var comma = result.indexOf(",");
        resolve(comma >= 0 ? result.slice(comma + 1) : result);
      };
      reader.onerror = function () { reject(new Error("read")); };
      reader.readAsDataURL(blob);
    });
  }

  function androidBridge() {
    return global.EngLearnAndroid && typeof global.EngLearnAndroid.sharePng === "function" ? global.EngLearnAndroid : null;
  }

  function canNativeShare() {
    if (androidBridge()) return true;
    if (!navigator.share || !navigator.canShare || !state.blob) return false;
    try {
      var file = new File([state.blob], fileName(), { type: "image/png" });
      return navigator.canShare({ files: [file] });
    } catch (err) {
      return false;
    }
  }

  function setStatus(message) {
    var status = Dom.qs("#paylas-durum");
    if (status) status.textContent = message || "";
  }

  function openExternal(url) {
    var bridge = androidBridge();
    if (bridge && typeof bridge.openExternal === "function") {
      bridge.openExternal(url);
      return;
    }
    global.open(url, "_blank", "noopener,noreferrer");
  }

  function intentUrl(kind) {
    var text = shareText();
    if (kind === "x") {
      return "https://x.com/intent/post?text=" + encodeURIComponent(text) + "&url=" + encodeURIComponent(SITE);
    }
    if (kind === "facebook") {
      return "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(SITE);
    }
    return "https://www.threads.net/intent/post?text=" + encodeURIComponent(text + " " + SITE);
  }

  function refreshActions() {
    var device = Dom.qs("#paylas-cihaz");
    if (device) device.hidden = !canNativeShare();
  }

  function ensureModal() {
    var existing = Dom.qs("#paylas-pencere");
    if (existing) return existing;
    var overlay = Dom.el("div", { className: "share-overlay", id: "paylas-pencere", hidden: true });
    var dialog = Dom.el("div", {
      className: "share-dialog",
      role: "dialog",
      "aria-modal": "true",
      "aria-labelledby": "paylas-baslik"
    });
    var close = Dom.el("button", { className: "btn btn-ghost", type: "button", id: "paylas-kapat", text: t("shareClose") });
    var canvas = Dom.el("canvas", { id: "paylas-onizleme", className: "share-preview" });
    dialog.appendChild(Dom.el("div", { className: "share-head" }, [
      Dom.el("h2", { id: "paylas-baslik", text: t("shareTitle") }),
      close
    ]));
    dialog.appendChild(canvas);
    dialog.appendChild(Dom.el("div", { className: "share-controls", id: "paylas-kontroller" }));
    dialog.appendChild(Dom.el("div", { className: "share-actions", id: "paylas-eylemler" }));
    dialog.appendChild(Dom.el("p", { className: "muted", id: "paylas-durum", role: "status" }));
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    close.addEventListener("click", closeModal);
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) closeModal();
    });
    document.addEventListener("keydown", onKey);
    return overlay;
  }

  function choiceButton(label, active, onClick) {
    var btn = Dom.el("button", {
      className: "btn " + (active ? "btn-primary" : "btn-secondary"),
      type: "button",
      text: label
    });
    btn.addEventListener("click", onClick);
    return btn;
  }

  function actionButton(label, className, onClick) {
    var btn = Dom.el("button", { className: "btn " + className, type: "button", text: label });
    btn.addEventListener("click", onClick);
    return btn;
  }

  function fillControls() {
    var box = Dom.qs("#paylas-kontroller");
    var actions = Dom.qs("#paylas-eylemler");
    Dom.clear(box);
    Dom.clear(actions);
    box.appendChild(choiceButton(t("shareSquare"), state.size === "square", function () {
      state.size = "square";
      fillControls();
      renderPreview().then(refreshActions);
    }));
    box.appendChild(choiceButton(t("shareStory"), state.size === "story", function () {
      state.size = "story";
      fillControls();
      renderPreview().then(refreshActions);
    }));
    box.appendChild(choiceButton(t("themeTeal"), state.theme === "teal", function () {
      state.theme = "teal";
      fillControls();
      renderPreview();
    }));
    box.appendChild(choiceButton(t("themeNight"), state.theme === "night", function () {
      state.theme = "night";
      fillControls();
      renderPreview();
    }));
    box.appendChild(choiceButton(t("themeWarm"), state.theme === "warm", function () {
      state.theme = "warm";
      fillControls();
      renderPreview();
    }));

    var device = actionButton(t("shareDevice"), "btn-primary", function () {
      nativeShare();
    });
    device.id = "paylas-cihaz";
    actions.appendChild(device);
    actions.appendChild(actionButton(t("shareDownload"), "btn-secondary", function () {
      var pending = state.rendering || renderPreview();
      pending.then(function () {
        if (state.blob) downloadBlob(state.blob);
      });
    }));
    actions.appendChild(intentButton("X", "x"));
    actions.appendChild(intentButton("Facebook", "facebook"));
    actions.appendChild(intentButton("Threads", "threads"));
    actions.appendChild(actionButton(t("shareInstagram"), "btn-secondary", function () {
      instagramShare();
    }));
    if (navigator.clipboard && navigator.clipboard.write && global.ClipboardItem) {
      actions.appendChild(actionButton(t("shareCopyImage"), "btn-ghost", function () {
        copyImage();
      }));
    }
    actions.appendChild(actionButton(t("shareCopyText"), "btn-ghost", function () {
      copyText();
    }));
    actions.appendChild(Dom.el("p", { className: "hint", text: t("shareDownloadFirst") }));
  }

  function intentButton(label, kind) {
    var btn = Dom.el("button", { className: "btn btn-ghost", type: "button", text: label });
    btn.addEventListener("click", function () {
      openExternal(intentUrl(kind));
    });
    return btn;
  }

  function nativeShare() {
    var bridge = androidBridge();
    if (!state.blob) return;
    if (bridge) {
      blobToBase64(state.blob).then(function (base64) {
        bridge.sharePng(base64, fileName(), "6 Dil", shareText());
      }).catch(function () { setStatus(t("shareFailed")); });
      return;
    }
    var file = new File([state.blob], fileName(), { type: "image/png" });
    navigator.share({ files: [file], title: "6 Dil", text: shareText() }).then(function () {
      setStatus(t("shareShared"));
    }).catch(function () {});
  }

  function instagramShare() {
    if (canNativeShare()) {
      nativeShare();
    } else if (state.blob) {
      downloadBlob(state.blob);
    }
    setStatus(t("shareInstagramHelp"));
  }

  function copyImage() {
    if (!state.blob || !navigator.clipboard || !navigator.clipboard.write) {
      setStatus(t("shareCopyFail"));
      return;
    }
    navigator.clipboard.write([new ClipboardItem({ "image/png": state.blob })]).then(function () {
      setStatus(t("shareCopied"));
    }).catch(function () {
      setStatus(t("shareCopyFail"));
    });
  }

  function copyText() {
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      setStatus(t("shareCopyFail"));
      return;
    }
    navigator.clipboard.writeText(shareText() + " " + SITE).then(function () {
      setStatus(t("shareCopied"));
    }).catch(function () {
      setStatus(t("shareCopyFail"));
    });
  }

  function focusables() {
    var dialog = Dom.qs("#paylas-pencere .share-dialog");
    if (!dialog) return [];
    return Array.prototype.slice.call(dialog.querySelectorAll("button, a, [tabindex]:not([tabindex='-1'])")).filter(function (node) {
      return !node.hidden && node.offsetParent !== null;
    });
  }

  function onKey(event) {
    var items;
    var first;
    var last;
    if (!state.open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }
    if (event.key !== "Tab") return;
    items = focusables();
    if (!items.length) return;
    first = items[0];
    last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function open(payload) {
    var overlay = ensureModal();
    state.payload = payload;
    state.size = "square";
    state.theme = "teal";
    state.blob = null;
    state.open = true;
    state.lastFocus = document.activeElement;
    Dom.qs("#paylas-baslik").textContent = t("shareTitle");
    Dom.qs("#paylas-kapat").textContent = t("shareClose");
    fillControls();
    overlay.hidden = false;
    renderPreview().then(function () {
      refreshActions();
      var close = Dom.qs("#paylas-kapat");
      if (close) close.focus();
    });
  }

  function closeModal() {
    var overlay = Dom.qs("#paylas-pencere");
    state.open = false;
    if (overlay) overlay.hidden = true;
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
  }

  function button(payload) {
    var btn = Dom.el("button", { className: "btn btn-secondary share-btn", type: "button" }, [
      Dom.el("img", { className: "icon-inline", src: "assets/icons/share.svg", alt: "" }),
      t("share")
    ]);
    btn.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      open(payload);
    });
    return btn;
  }

  global.EngLearnShare = {
    open: open,
    button: button,
    intentUrl: intentUrl,
    fileName: fileName
  };
})(window);

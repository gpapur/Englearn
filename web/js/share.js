/* Paylaşım kartı: canvas ile PNG üretir, harici kütüphane kullanmaz. */
(function (global) {
  "use strict";

  var Dom = global.EngLearnDom;
  var I18n = global.EngLearnI18n;
  var SITE = "https://gurcanhoca.com/englearn/";
  var THEMES = {
    teal: { bg: "#f4efe6", ink: "#1c2b33", muted: "#5b6b73", accent: "#0f6b63", card: "#fffdf8", line: "#d9d0c1" },
    night: { bg: "#14242c", ink: "#f4efe6", muted: "#c5d0d4", accent: "#7dcdc4", card: "#1c333c", line: "#2d4a54" },
    warm: { bg: "#f7ead4", ink: "#3a2a1c", muted: "#7a624c", accent: "#a35b1a", card: "#fff8ee", line: "#e4d0b4" }
  };

  var state = {
    open: false,
    payload: null,
    size: "square",
    theme: "teal",
    blob: null,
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
    return "englearn-" + target + "-" + slug + ".png";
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
      if (current && ctx.measureText(next).width > maxWidth) {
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

  function fitBlock(ctx, text, lang, maxWidth, startSize, minSize, maxLines, weight) {
    var size = startSize;
    var lines;
    ctx.font = (weight || "700") + " " + size + "px " + fontStack(lang);
    lines = wrapText(ctx, text, maxWidth, lang);
    while ((lines.length > maxLines || lines.some(function (line) { return ctx.measureText(line).width > maxWidth; })) && size > minSize) {
      size -= 2;
      ctx.font = (weight || "700") + " " + size + "px " + fontStack(lang);
      lines = wrapText(ctx, text, maxWidth, lang);
    }
    return { size: size, lines: lines, lineHeight: Math.round(size * 1.25) };
  }

  function drawCard(canvas) {
    var payload = state.payload;
    var story = state.size === "story";
    var width = 1080;
    var height = story ? 1920 : 1080;
    var theme = THEMES[state.theme] || THEMES.teal;
    var ctx = canvas.getContext("2d");
    var pad = story ? 88 : 72;
    var contentW = width - pad * 2;
    var targetLang = I18n.target();
    var sourceLang = I18n.source();
    var rtl = targetLang === "ar";
    var y;
    var block;
    var pair = sourceLang.toUpperCase() + " → " + targetLang.toUpperCase();

    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = theme.card;
    roundRect(ctx, 36, 36, width - 72, height - 72, 36);
    ctx.fill();

    ctx.fillStyle = theme.accent;
    ctx.fillRect(36, 36, width - 72, 12);

    y = story ? 180 : 132;
    ctx.fillStyle = theme.accent;
    ctx.font = "700 32px " + fontStack("en");
    ctx.direction = "ltr";
    ctx.textAlign = "left";
    ctx.fillText(pair, pad, y);
    ctx.fillStyle = theme.muted;
    ctx.font = "500 28px " + fontStack(sourceLang);
    ctx.textAlign = "right";
    ctx.fillText(payload.unitTitle || "", width - pad, y);

    y += story ? 150 : 108;
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.fillStyle = theme.ink;
    block = fitBlock(ctx, payload.targetText, targetLang, contentW, story ? 84 : 72, 36, story ? 6 : 4, "700");
    ctx.font = "700 " + block.size + "px " + fontStack(targetLang);
    y += drawLines(ctx, block.lines, rtl ? width - pad : pad, y, block.lineHeight, rtl);

    if (payload.reading) {
      y += 18;
      ctx.direction = "ltr";
      ctx.fillStyle = theme.accent;
      block = fitBlock(ctx, payload.reading, "en", contentW, 34, 22, 3, "600");
      ctx.font = "600 " + block.size + "px " + fontStack("en");
      y += drawLines(ctx, block.lines, pad, y, block.lineHeight, false);
    }

    y += story ? 48 : 32;
    ctx.direction = sourceLang === "ar" ? "rtl" : "ltr";
    ctx.fillStyle = theme.ink;
    block = fitBlock(ctx, payload.sourceText, sourceLang, contentW, story ? 48 : 40, 26, 4, "600");
    ctx.font = "600 " + block.size + "px " + fontStack(sourceLang);
    y += drawLines(ctx, block.lines, sourceLang === "ar" ? width - pad : pad, y, block.lineHeight, sourceLang === "ar");

    if (payload.exampleTarget) {
      y += story ? 56 : 36;
      ctx.strokeStyle = theme.line;
      ctx.beginPath();
      ctx.moveTo(pad, y);
      ctx.lineTo(width - pad, y);
      ctx.stroke();
      y += 48;
      ctx.direction = rtl ? "rtl" : "ltr";
      ctx.fillStyle = theme.ink;
      block = fitBlock(ctx, payload.exampleTarget, targetLang, contentW, 32, 22, story ? 5 : 3, "500");
      ctx.font = "500 " + block.size + "px " + fontStack(targetLang);
      y += drawLines(ctx, block.lines, rtl ? width - pad : pad, y, block.lineHeight, rtl);
      if (payload.exampleSource) {
        y += 12;
        ctx.direction = sourceLang === "ar" ? "rtl" : "ltr";
        ctx.fillStyle = theme.muted;
        block = fitBlock(ctx, payload.exampleSource, sourceLang, contentW, 28, 20, story ? 4 : 3, "500");
        ctx.font = "500 " + block.size + "px " + fontStack(sourceLang);
        y += drawLines(ctx, block.lines, sourceLang === "ar" ? width - pad : pad, y, block.lineHeight, sourceLang === "ar");
      }
    }

    ctx.direction = "ltr";
    ctx.textAlign = "left";
    ctx.fillStyle = theme.muted;
    ctx.font = "600 26px " + fontStack("en");
    ctx.fillText("English Learn · gurcanhoca.com/englearn", pad, height - 78);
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

  function renderPreview() {
    var canvas = Dom.qs("#paylas-onizleme");
    var status = Dom.qs("#paylas-durum");
    if (!canvas || !state.payload) return Promise.resolve();
    return fontsReady().then(function () {
      drawCard(canvas);
      return canvasBlob(canvas);
    }).then(function (blob) {
      state.blob = blob;
      if (status) status.textContent = "";
    }).catch(function () {
      if (status) status.textContent = t("shareFailed");
    });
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
      if (state.blob) downloadBlob(state.blob);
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
        bridge.sharePng(base64, fileName(), "English Learn", shareText());
      }).catch(function () { setStatus(t("shareFailed")); });
      return;
    }
    var file = new File([state.blob], fileName(), { type: "image/png" });
    navigator.share({ files: [file], title: "English Learn", text: shareText() }).then(function () {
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

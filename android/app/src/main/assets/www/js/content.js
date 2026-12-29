/* Seçili dil çifti için ünite görünümünü ve alıştırmaları üretir. */
(function (global) {
  "use strict";

  function hashSeed(text) {
    var h = 2166136261;
    var i;
    for (i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rng(seed) {
    var state = seed || 1;
    return function () {
      state |= 0;
      state = (state + 0x6D2B79F5) | 0;
      var t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(list, rand) {
    var arr = list.slice();
    var i;
    for (i = arr.length - 1; i > 0; i -= 1) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function progressUnitId(unitId, target) {
    return target === "en" ? unitId : target + "-" + unitId;
  }

  function progressWordId(wordId, target) {
    return target === "en" ? wordId : target + "-" + wordId;
  }

  function pack(code) {
    return (global.ENGLEARN_LANG && global.ENGLEARN_LANG[code]) || null;
  }

  function pickDistractors(words, currentId, field, rand) {
    var pool = words.filter(function (word) { return word.id !== currentId; }).map(function (word) { return word[field]; });
    return shuffle(pool, rand).slice(0, 3);
  }

  function blankSurface(sentence, wordText) {
    var raw = String(wordText || "").replace(/^(der|die|das|el|la|los|las)\s+/i, "");
    if (sentence.indexOf(raw) !== -1) return raw;
    if (sentence.indexOf(wordText) !== -1) return wordText;
    return raw || wordText;
  }

  function buildExercises(unit, source, target) {
    var rand = rng(hashSeed(unit.id + "|" + source + "|" + target));
    var words = unit.words;
    var sentences = unit.sentences;
    var items = [];
    var i;
    var word;
    var sentence;
    var options;
    var surface;

    for (i = 0; i < 5; i += 1) {
      word = words[i];
      options = shuffle([word.source].concat(pickDistractors(words, word.id, "source", rand)), rand);
      items.push({
        id: unit.id + "-c" + (i + 1),
        type: "choice",
        prompt: word.target,
        promptLang: target,
        options: options,
        answer: word.source
      });
    }
    for (i = 5; i < 8; i += 1) {
      word = words[i];
      options = shuffle([word.target].concat(pickDistractors(words, word.id, "target", rand)), rand);
      items.push({
        id: unit.id + "-c" + (i + 1),
        type: "choice",
        prompt: word.source,
        promptLang: source,
        options: options,
        answer: word.target,
        answerLang: target
      });
    }
    for (i = 0; i < 3; i += 1) {
      word = words[8 + i];
      sentence = word.example1Target;
      surface = blankSurface(sentence, word.target);
      if (target === "zh" || target === "ar") {
        options = shuffle([surface].concat(pickDistractors(words, word.id, "target", rand).map(function (text) {
          return blankSurface(text, text);
        })), rand);
        items.push({
          id: unit.id + "-b" + (i + 1),
          type: "choice",
          prompt: sentence.replace(surface, "____") + " — " + word.example1Source,
          promptLang: target,
          options: options,
          answer: surface,
          answerLang: target
        });
      } else {
        items.push({
          id: unit.id + "-b" + (i + 1),
          type: "blank",
          prompt: sentence.replace(surface, "____"),
          promptLang: target,
          hint: word.example1Source,
          answer: surface
        });
      }
    }
    for (i = 0; i < 4; i += 1) {
      sentence = sentences[i];
      items.push({
        id: unit.id + "-o" + (i + 1),
        type: "order",
        prompt: sentence.source,
        promptLang: source,
        words: shuffle(sentence.tokensTarget, rand),
        answer: sentence.tokensTarget.join(target === "zh" ? "" : " "),
        answerTokens: sentence.tokensTarget.slice(),
        answerLang: target
      });
    }
    return items;
  }

  var LOAD_TIMEOUT_MS = 15000;

  function isSkeleton(list) {
    return Array.isArray(list) && list.length > 0 && list.every(function (unit) {
      return unit && unit.id && Array.isArray(unit.wordIds) && Array.isArray(unit.sentenceIds);
    });
  }

  function idNumber(id) {
    var m = /(\d+)$/.exec(id);
    return m ? Number(m[1]) : 0;
  }

  function byNumber(a, b) {
    return idNumber(a) - idNumber(b);
  }

  /* İskelet eski biçimdeyse veya yoksa dil paketinden yeniden kurulur. */
  function deriveSkeleton(source) {
    var legacy = {};
    var wordIds = Object.keys(source.words || {});
    var sentenceIds = Object.keys(source.sentences || {});
    if (Array.isArray(global.ENGLEARN_UNITS)) {
      global.ENGLEARN_UNITS.forEach(function (unit) {
        if (unit && unit.id) legacy[unit.id] = unit;
      });
    }
    return Object.keys(source.units || {}).sort(byNumber).map(function (id) {
      var n = idNumber(id);
      var old = legacy[id] || {};
      var inUnit = function (key) { return key.indexOf(id + "-") === 0; };
      return {
        id: id,
        level: old.level || (n >= 9 ? "A2" : "A1"),
        order: old.order || n,
        wordIds: wordIds.filter(inUnit).sort(byNumber),
        sentenceIds: sentenceIds.filter(inUnit).sort(byNumber)
      };
    });
  }

  function validPack(p) {
    return Boolean(p && p.units && p.words && p.sentences);
  }

  function build() {
    var i18n = global.EngLearnI18n;
    var source = i18n.source();
    var target = i18n.target();
    var sourcePack = pack(source);
    var targetPack = pack(target);
    var skeleton;
    var views = [];
    if (!validPack(sourcePack) || !validPack(targetPack)) {
      global.ENGLEARN_UNITS = [];
      return [];
    }
    skeleton = isSkeleton(global.ENGLEARN_SKELETON) ? global.ENGLEARN_SKELETON : deriveSkeleton(sourcePack);
    skeleton.forEach(function (unit) {
      var srcUnit = sourcePack.units[unit.id];
      var tgtUnit = targetPack.units[unit.id];
      var words;
      var sentences;
      var view;
      if (!srcUnit || !tgtUnit) return;
      words = unit.wordIds.filter(function (id) {
        return sourcePack.words[id] && targetPack.words[id];
      }).map(function (id) {
        var src = sourcePack.words[id];
        var tgt = targetPack.words[id];
        return {
          id: id,
          progressId: progressWordId(id, target),
          source: src.text,
          target: tgt.text,
          reading: tgt.reading || "",
          vocalized: tgt.vocalized || "",
          example1Source: src.example1,
          example1Target: tgt.example1,
          example2Source: src.example2,
          example2Target: tgt.example2
        };
      });
      sentences = unit.sentenceIds.filter(function (id) {
        return sourcePack.sentences[id] && targetPack.sentences[id];
      }).map(function (id) {
        var src = sourcePack.sentences[id];
        var tgt = targetPack.sentences[id];
        return {
          id: id,
          source: src.text,
          target: tgt.text,
          reading: tgt.reading || "",
          note: src.note || "",
          tokensTarget: tgt.tokens && tgt.tokens.length ? tgt.tokens.slice() : String(tgt.text).trim().split(/\s+/)
        };
      });
      /* Alıştırma üretimi en az 11 kelime ve 4 cümle ister. */
      if (words.length < 11 || sentences.length < 4) return;
      view = {
        id: unit.id,
        progressId: progressUnitId(unit.id, target),
        level: unit.level,
        order: unit.order,
        title: srcUnit.title,
        titleTarget: tgtUnit.title,
        summary: srcUnit.summary,
        words: words,
        sentences: sentences
      };
      view.exercises = buildExercises(view, source, target);
      views.push(view);
    });
    global.ENGLEARN_UNITS = views;
    return views;
  }

  function assetUrl(path, fresh) {
    if (global.EngLearnBoot && global.EngLearnBoot.asset) {
      return global.EngLearnBoot.asset(path, fresh);
    }
    return path + "?v=20261229b" + (fresh ? "&r=" + Date.now() : "");
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      var timer = global.setTimeout(function () { reject(new Error("zaman aşımı: " + src)); }, LOAD_TIMEOUT_MS);
      script.src = src;
      script.onload = function () { global.clearTimeout(timer); resolve(); };
      script.onerror = function () { global.clearTimeout(timer); reject(new Error("yüklenemedi: " + src)); };
      document.head.appendChild(script);
    });
  }

  function loadPack(code) {
    var path = "data/lang/" + code + ".js";
    function check() {
      if (!validPack(pack(code))) throw new Error("geçersiz dil paketi: " + code);
    }
    if (validPack(pack(code))) return Promise.resolve();
    return loadScript(assetUrl(path)).then(check).catch(function () {
      return loadScript(assetUrl(path, true)).then(check);
    });
  }

  function ensureSkeleton() {
    if (isSkeleton(global.ENGLEARN_SKELETON)) return Promise.resolve();
    /* Eski önbellek kopyası gelmiş olabilir: bir kez taze kopya iste. */
    return loadScript(assetUrl("data/units.js", true)).catch(function () {});
  }

  function start() {
    return Promise.resolve().then(function () {
      var i18n = global.EngLearnI18n;
      var pair;
      var jobs;
      if (!i18n) throw new Error("i18n yok");
      pair = i18n.pair();
      i18n.applyDocument();
      jobs = [ensureSkeleton(), loadPack(pair.source)];
      if (pair.target !== pair.source) {
        jobs.push(loadPack(pair.target));
      }
      return Promise.all(jobs);
    }).then(function () {
      if (!build().length) throw new Error("içerik boş");
      if (global.EngLearnBoot && global.EngLearnBoot.start) {
        global.EngLearnBoot.start();
      } else {
        global.ENGLEARN_READY = true;
        document.dispatchEvent(new Event("englearn:ready"));
      }
    });
  }

  global.EngLearnContent = {
    build: build,
    start: start,
    progressUnitId: progressUnitId,
    progressWordId: progressWordId,
    hashSeed: hashSeed
  };

  function boot() {
    start().catch(function (err) {
      if (global.EngLearnBoot && global.EngLearnBoot.fail) {
        global.EngLearnBoot.fail(err);
      } else if (global.console) {
        console.error(err);
      }
    });
  }

  if (global.document) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot);
    } else {
      boot();
    }
  }
})(window);

if (typeof module !== "undefined" && module.exports) {
  module.exports = {};
}

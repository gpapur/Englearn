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

  function build() {
    var i18n = global.EngLearnI18n;
    var source = i18n.source();
    var target = i18n.target();
    var sourcePack = pack(source);
    var targetPack = pack(target);
    var skeleton = global.ENGLEARN_SKELETON || global.ENGLEARN_UNITS || [];
    if (!sourcePack || !targetPack) {
      global.ENGLEARN_UNITS = [];
      return [];
    }
    global.ENGLEARN_UNITS = skeleton.map(function (unit) {
      var words = unit.wordIds.map(function (id) {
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
      var sentences = unit.sentenceIds.map(function (id) {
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
      var view = {
        id: unit.id,
        progressId: progressUnitId(unit.id, target),
        level: unit.level,
        order: unit.order,
        title: sourcePack.units[unit.id].title,
        titleTarget: targetPack.units[unit.id].title,
        summary: sourcePack.units[unit.id].summary,
        words: words,
        sentences: sentences
      };
      view.exercises = buildExercises(view, source, target);
      return view;
    });
    return global.ENGLEARN_UNITS;
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = src;
      script.onload = function () { resolve(); };
      script.onerror = function () { reject(new Error(src)); };
      document.head.appendChild(script);
    });
  }

  function start() {
    var i18n = global.EngLearnI18n;
    var pair = i18n.pair();
    var jobs = [loadScript("data/lang/" + pair.source + ".js")];
    if (pair.target !== pair.source) {
      jobs.push(loadScript("data/lang/" + pair.target + ".js"));
    }
    return Promise.all(jobs).then(function () {
      i18n.applyDocument();
      build();
      global.ENGLEARN_READY = true;
      document.dispatchEvent(new Event("englearn:ready"));
    });
  }

  global.EngLearnContent = {
    build: build,
    start: start,
    progressUnitId: progressUnitId,
    progressWordId: progressWordId,
    hashSeed: hashSeed
  };

  if (global.document) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () { start().catch(function () {}); });
    } else {
      start().catch(function () {});
    }
  }
})(window);

if (typeof module !== "undefined" && module.exports) {
  module.exports = {};
}

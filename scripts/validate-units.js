#!/usr/bin/env node
/* English Learn ünite verisini doğrular. */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const file = path.join(__dirname, "..", "web", "data", "units.js");
const context = { window: {} };
vm.createContext(context);
vm.runInContext(fs.readFileSync(file, "utf8"), context);

const units = context.window.ENGLEARN_UNITS;
const errors = [];
const ids = new Set();

function fail(message) {
  errors.push(message);
}

function tokens(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[.?!,;:"]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .sort();
}

function remember(id, kind) {
  if (!id || typeof id !== "string") {
    fail(kind + " kimliği eksik");
    return;
  }
  if (ids.has(id)) {
    fail("Tekrarlanan kimlik: " + id);
  }
  ids.add(id);
}

if (!Array.isArray(units) || units.length !== 10) {
  fail("10 ünite bekleniyor, bulunan: " + (units && units.length));
}

(units || []).forEach(function (unit, unitIndex) {
  const prefix = unit && unit.id ? unit.id : "unit-" + unitIndex;
  remember(unit.id, "ünite");
  ["level", "order", "titleTr", "titleEn", "summary"].forEach(function (key) {
    if (!unit[key] && unit[key] !== 0) {
      fail(prefix + " alanı eksik: " + key);
    }
  });
  if (!Array.isArray(unit.words) || unit.words.length !== 24) {
    fail(prefix + " 24 kelime içermeli");
  }
  if (!Array.isArray(unit.sentences) || unit.sentences.length !== 15) {
    fail(prefix + " 15 kalıp cümle içermeli");
  }
  if (!Array.isArray(unit.exercises) || unit.exercises.length !== 15) {
    fail(prefix + " 15 alıştırma içermeli");
  }

  (unit.words || []).forEach(function (word) {
    remember(word.id, "kelime");
    ["en", "phonetic", "tr", "exampleEn", "exampleTr", "example2En", "example2Tr"].forEach(function (key) {
      if (!word[key] || typeof word[key] !== "string") {
        fail(word.id + " alanı eksik: " + key);
      }
    });
  });

  (unit.sentences || []).forEach(function (sentence) {
    remember(sentence.id, "cümle");
    if (!sentence.en || !sentence.tr) {
      fail(sentence.id + " en/tr eksik");
    }
  });

  let orderCount = 0;
  (unit.exercises || []).forEach(function (exercise) {
    remember(exercise.id, "alıştırma");
    if (["choice", "blank", "order"].indexOf(exercise.type) === -1) {
      fail(exercise.id + " geçersiz tip: " + exercise.type);
    }
    if (!exercise.prompt) {
      fail(exercise.id + " prompt eksik");
    }
    if (exercise.type === "choice") {
      if (!Array.isArray(exercise.options) || exercise.options.indexOf(exercise.answer) === -1) {
        fail(exercise.id + " choice answer options içinde değil");
      }
    }
    if (exercise.type === "blank" && !exercise.answer) {
      fail(exercise.id + " blank answer eksik");
    }
    if (exercise.type === "order") {
      orderCount += 1;
      if (!Array.isArray(exercise.words) || !exercise.answer) {
        fail(exercise.id + " order words/answer eksik");
      } else if (tokens(exercise.words.join(" ")).join(" ") !== tokens(exercise.answer).join(" ")) {
        fail(exercise.id + " order words ile answer aynı kelime kümesi değil");
      }
    }
  });
  if (orderCount < 4) {
    fail(prefix + " en az 4 order alıştırması içermeli");
  }
});

if (errors.length) {
  errors.forEach(function (message) {
    console.error(message);
  });
  process.exit(1);
}

const wordCount = units.reduce(function (sum, unit) { return sum + unit.words.length; }, 0);
const sentenceCount = units.reduce(function (sum, unit) { return sum + unit.sentences.length; }, 0);
const exerciseCount = units.reduce(function (sum, unit) { return sum + unit.exercises.length; }, 0);
console.log("OK units=" + units.length + " words=" + wordCount + " sentences=" + sentenceCount + " exercises=" + exerciseCount);

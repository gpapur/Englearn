#!/usr/bin/env node
/* Çok dilli ünite verisini ve 30 dil çifti için alıştırma üretimini doğrular. */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..", "web");
const langs = ["tr", "en", "de", "ar", "zh", "es"];
const errors = [];

function fail(message) { errors.push(message); }

function load(file, context) {
  vm.runInContext(fs.readFileSync(file, "utf8"), context);
}

const context = {
  window: {},
  localStorage: {
    store: {},
    getItem(key) { return this.store[key] || null; },
    setItem(key, value) { this.store[key] = String(value); }
  }
};
context.window.localStorage = context.localStorage;
context.localStorage = context.localStorage;
vm.createContext(context);

load(path.join(root, "data", "units.js"), context);
langs.forEach((code) => load(path.join(root, "data", "lang", code + ".js"), context));
load(path.join(root, "js", "i18n.js"), context);
load(path.join(root, "js", "content.js"), context);

const skeleton = context.window.ENGLEARN_SKELETON;
const packs = context.window.ENGLEARN_LANG;
const ids = new Set();

if (!Array.isArray(skeleton) || skeleton.length !== 10) fail("10 ünite iskeleti yok");

skeleton.forEach((unit) => {
  if (ids.has(unit.id)) fail("tekrar ünite " + unit.id);
  ids.add(unit.id);
  if (unit.wordIds.length !== 24) fail(unit.id + " 24 kelime değil");
  if (unit.sentenceIds.length !== 15) fail(unit.id + " 15 cümle değil");
  unit.wordIds.concat(unit.sentenceIds).forEach((id) => {
    if (ids.has(id)) fail("tekrar kimlik " + id);
    ids.add(id);
  });
});

langs.forEach((code) => {
  const pack = packs[code];
  if (!pack) {
    fail(code + " paketi yok");
    return;
  }
  skeleton.forEach((unit) => {
    if (!pack.units[unit.id] || !pack.units[unit.id].title || !pack.units[unit.id].summary) {
      fail(code + " ünite metni eksik " + unit.id);
    }
    unit.wordIds.forEach((id) => {
      const word = pack.words[id];
      if (!word || !word.text || !word.example1 || !word.example2) fail(code + " kelime eksik " + id);
      if (code === "zh" && !word.reading) fail("zh pinyin eksik " + id);
      if (code === "ar" && !word.reading) fail("ar okunuş eksik " + id);
      if (code === "en" && !word.reading) fail("en okunuş eksik " + id);
    });
    unit.sentenceIds.forEach((id) => {
      const sentence = pack.sentences[id];
      if (!sentence || !sentence.text || !Array.isArray(sentence.tokens) || !sentence.tokens.length) {
        fail(code + " cümle eksik " + id);
      }
      if (code === "zh" && !sentence.reading) fail("zh cümle pinyin eksik " + id);
      if (code === "ar" && !sentence.reading) fail("ar cümle okunuş eksik " + id);
    });
  });
});

langs.forEach((source) => {
  langs.forEach((target) => {
    if (source === target) return;
    context.window.EngLearnI18n.writePair(source, target);
    const units = context.window.EngLearnContent.build();
    if (units.length !== 10) fail(source + "->" + target + " ünite sayısı");
    units.forEach((unit) => {
      if (!unit.exercises || unit.exercises.length !== 15) {
        fail(source + "->" + target + " " + unit.id + " 15 alıştırma değil");
        return;
      }
      const orders = unit.exercises.filter((item) => item.type === "order");
      if (orders.length < 4) fail(source + "->" + target + " " + unit.id + " order az");
      unit.exercises.forEach((exercise) => {
        if (exercise.type === "choice" && exercise.options.indexOf(exercise.answer) === -1) {
          fail(exercise.id + " choice cevabı seçeneklerde yok " + source + "->" + target);
        }
        if (exercise.type === "order") {
          const a = exercise.words.slice().map(String).sort().join("|");
          const b = exercise.answerTokens.slice().map(String).sort().join("|");
          if (a !== b) fail(exercise.id + " order kelime kümesi uyuşmuyor " + source + "->" + target);
        }
      });
    });
  });
});

if (errors.length) {
  errors.slice(0, 40).forEach((message) => console.error(message));
  console.error("toplam hata", errors.length);
  process.exit(1);
}

console.log("OK langs=6 units=10 words=240 sentences=150 pairs=30");

#!/usr/bin/env node
/* de/es/ar/zh dil paketlerini üretir. Kaynak: /tmp/units-source.js */
"use strict";

const fs = require("fs");
const vm = require("vm");

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync("/tmp/units-source.js", "utf8"), ctx);
const units = ctx.window.ENGLEARN_UNITS;

function loadPack(name) {
  return require("./" + name);
}

const packs = {
  de: loadPack("pack-de.js"),
  es: loadPack("pack-es.js"),
  ar: loadPack("pack-ar.js"),
  zh: loadPack("pack-zh.js")
};
packs.de.sentences = loadPack("sentences-de.js");
packs.es.sentences = loadPack("sentences-es.js");
packs.ar.sentences = loadPack("sentences-ar.js");
packs.zh.sentences = loadPack("sentences-zh.js");

function writeLang(code, pack) {
  const body = "window.ENGLEARN_LANG = window.ENGLEARN_LANG || {};\nwindow.ENGLEARN_LANG." + code + " = " + JSON.stringify(pack, null, 2) + ";\n";
  fs.writeFileSync("/workspace/web/data/lang/" + code + ".js", body);
}

Object.keys(packs).forEach((code) => {
  const src = packs[code];
  const out = { units: {}, words: {}, sentences: {} };
  units.forEach((unit) => {
    if (!src.units[unit.id]) throw new Error(code + " missing unit " + unit.id);
    out.units[unit.id] = src.units[unit.id];
    unit.words.forEach((word) => {
      const row = src.words[word.id];
      if (!row) throw new Error(code + " missing word " + word.id);
      out.words[word.id] = row;
    });
    unit.sentences.forEach((sentence) => {
      const row = src.sentences[sentence.id];
      if (!row) throw new Error(code + " missing sentence " + sentence.id);
      out.sentences[sentence.id] = row;
    });
  });
  writeLang(code, out);
  console.log(code, Object.keys(out.words).length, Object.keys(out.sentences).length);
});

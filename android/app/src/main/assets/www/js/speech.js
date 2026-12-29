/* Web Speech API telaffuz. Dış ses CDN'i veya API anahtarı yok. */
(function (global) {
  "use strict";

  var synth = global.speechSynthesis || null;
  var currentRate = 1;

  function hasEngine() {
    return Boolean(synth && typeof global.SpeechSynthesisUtterance === "function");
  }

  function hasVoices() {
    if (!hasEngine()) {
      return false;
    }
    return (synth.getVoices() || []).length > 0;
  }

  function targetSpeechLang() {
    if (global.EngLearnI18n) {
      return global.EngLearnI18n.speechLang(global.EngLearnI18n.target());
    }
    return "en-US";
  }

  function pickEnglishVoice() {
    var voices;
    var i;
    var voice;
    var wanted = targetSpeechLang().toLowerCase();
    var prefix = wanted.split("-")[0];
    if (!hasEngine()) {
      return null;
    }
    voices = synth.getVoices() || [];
    for (i = 0; i < voices.length; i += 1) {
      voice = voices[i];
      if (voice.lang && voice.lang.toLowerCase() === wanted) {
        return voice;
      }
    }
    for (i = 0; i < voices.length; i += 1) {
      voice = voices[i];
      if (voice.lang && voice.lang.toLowerCase().indexOf(prefix) === 0) {
        return voice;
      }
    }
    return null;
  }

  function hasTargetVoice() {
    return Boolean(pickEnglishVoice());
  }

  function setRate(mode) {
    currentRate = mode === "slow" ? 0.7 : 1;
    return currentRate;
  }

  function getRate() {
    return currentRate;
  }

  function stop() {
    if (hasEngine()) {
      synth.cancel();
    }
  }

  function speak(text, onEnd) {
    var utterance;
    var voice;
    if (!hasEngine() || !text) {
      if (typeof onEnd === "function") {
        onEnd(false);
      }
      return false;
    }
    stop();
    utterance = new global.SpeechSynthesisUtterance(String(text));
    utterance.lang = targetSpeechLang();
    utterance.rate = currentRate;
    utterance.pitch = 1;
    voice = pickEnglishVoice();
    if (voice) {
      utterance.voice = voice;
    }
    utterance.onend = function () {
      if (typeof onEnd === "function") {
        onEnd(true);
      }
    };
    utterance.onerror = function () {
      if (typeof onEnd === "function") {
        onEnd(false);
      }
    };
    synth.speak(utterance);
    return true;
  }

  if (hasEngine() && typeof synth.addEventListener === "function") {
    synth.addEventListener("voiceschanged", function () {
      pickEnglishVoice();
    });
  }

  global.EngLearnSpeech = {
    hasEngine: hasEngine,
    hasVoices: hasVoices,
    hasTargetVoice: hasTargetVoice,
    setRate: setRate,
    getRate: getRate,
    speak: speak,
    stop: stop
  };
})(window);

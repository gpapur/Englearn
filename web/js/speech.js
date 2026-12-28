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

  function pickEnglishVoice() {
    var voices;
    var i;
    var voice;
    if (!hasEngine()) {
      return null;
    }
    voices = synth.getVoices() || [];
    for (i = 0; i < voices.length; i += 1) {
      voice = voices[i];
      if (voice.lang && voice.lang.toLowerCase().indexOf("en") === 0) {
        return voice;
      }
    }
    return voices[0] || null;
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
    utterance.lang = "en-US";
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
    setRate: setRate,
    getRate: getRate,
    speak: speak,
    stop: stop
  };
})(window);

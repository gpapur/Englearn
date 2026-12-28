/* İlerleme kalıcılığı — yalnızca localStorage. */
(function (global) {
  "use strict";

  var KEY = "englearn.progress.v1";

  function emptyState() {
    return {
      learnedWords: {},
      reviewWords: {},
      exerciseScores: {},
      lastUnitId: "u1"
    };
  }

  function read() {
    var raw;
    var parsed;
    try {
      raw = global.localStorage.getItem(KEY);
      if (!raw) {
        return emptyState();
      }
      parsed = JSON.parse(raw);
      return {
        learnedWords: parsed.learnedWords && typeof parsed.learnedWords === "object" ? parsed.learnedWords : {},
        reviewWords: parsed.reviewWords && typeof parsed.reviewWords === "object" ? parsed.reviewWords : {},
        exerciseScores: parsed.exerciseScores && typeof parsed.exerciseScores === "object" ? parsed.exerciseScores : {},
        lastUnitId: typeof parsed.lastUnitId === "string" ? parsed.lastUnitId : "u1"
      };
    } catch (err) {
      return emptyState();
    }
  }

  function write(state) {
    global.localStorage.setItem(KEY, JSON.stringify(state));
  }

  function markLearned(wordId) {
    var state = read();
    state.learnedWords[wordId] = true;
    delete state.reviewWords[wordId];
    write(state);
    return state;
  }

  function markReview(wordId) {
    var state = read();
    state.reviewWords[wordId] = true;
    delete state.learnedWords[wordId];
    write(state);
    return state;
  }

  function saveExerciseScore(unitId, score, total) {
    var state = read();
    state.exerciseScores[unitId] = {
      score: score,
      total: total,
      completedAt: new Date().toISOString()
    };
    state.lastUnitId = unitId;
    write(state);
    return state;
  }

  function setLastUnit(unitId) {
    var state = read();
    state.lastUnitId = unitId;
    write(state);
    return state;
  }

  function reset() {
    write(emptyState());
    return emptyState();
  }

  function learnedCount(state) {
    return Object.keys(state.learnedWords).length;
  }

  function unitLearnedCount(unit, state) {
    var count = 0;
    unit.words.forEach(function (word) {
      if (state.learnedWords[word.id]) {
        count += 1;
      }
    });
    return count;
  }

  function isUnitComplete(unit, state) {
    var learned = unitLearnedCount(unit, state) === unit.words.length;
    var score = state.exerciseScores[unit.id];
    return Boolean(learned && score && score.total > 0);
  }

  function unitProgressRatio(unit, state) {
    var wordPart = unit.words.length ? unitLearnedCount(unit, state) / unit.words.length : 0;
    var quizPart = state.exerciseScores[unit.id] ? 1 : 0;
    return (wordPart + quizPart) / 2;
  }

  function nextUnit(units, state) {
    var i;
    for (i = 0; i < units.length; i += 1) {
      if (!isUnitComplete(units[i], state)) {
        return units[i];
      }
    }
    return units[units.length - 1] || null;
  }

  global.EngLearnStorage = {
    read: read,
    markLearned: markLearned,
    markReview: markReview,
    saveExerciseScore: saveExerciseScore,
    setLastUnit: setLastUnit,
    reset: reset,
    learnedCount: learnedCount,
    unitLearnedCount: unitLearnedCount,
    isUnitComplete: isUnitComplete,
    unitProgressRatio: unitProgressRatio,
    nextUnit: nextUnit
  };
})(window);

/* İlerleme kalıcılığı — localStorage + isteğe bağlı çevrimiçi eşitleme. */
(function (global) {
  "use strict";

  var KEY = "englearn.progress.v1";
  var USER_KEY = "englearn.user.v1";
  var API = "api/";

  function emptyState() {
    return {
      learnedWords: {},
      reviewWords: {},
      exerciseScores: {},
      lastUnitId: "u1"
    };
  }

  var memoryState = null;

  function isMap(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }

  function validId(id) {
    return /^[a-zA-Z0-9_-]{1,40}$/.test(id) && id !== "__proto__" && id !== "constructor";
  }

  function cleanFlags(value) {
    var out = {};
    if (Array.isArray(value)) {
      value.forEach(function (id) {
        if (typeof id === "string" && validId(id)) out[id] = true;
      });
    } else if (isMap(value)) {
      Object.keys(value).forEach(function (id) {
        if (value[id] && validId(id)) out[id] = value[id];
      });
    }
    return out;
  }

  function cleanScores(value) {
    var out = {};
    if (!isMap(value)) return out;
    Object.keys(value).forEach(function (id) {
      var entry = value[id];
      var score;
      var total;
      var clean;
      if (!validId(id) || !isMap(entry)) return;
      score = Number(entry.score);
      total = Number(entry.total);
      if (entry.score === undefined || entry.score === null || !isFinite(score)) return;
      clean = {};
      Object.keys(entry).forEach(function (key) { clean[key] = entry[key]; });
      clean.score = score;
      clean.total = isFinite(total) && total > 0 ? total : 0;
      out[id] = clean;
    });
    return out;
  }

  /* "de-u3" gibi önekli kimlikleri "u3"e çevirir; geçersizse "u1" döner. */
  function cleanUnitId(id) {
    var match = typeof id === "string" ? /^(?:(?:tr|en|de|ar|zh|es)-)?(u\d{1,3})$/.exec(id) : null;
    return match ? match[1] : "u1";
  }

  function read() {
    var raw;
    var parsed;
    try {
      raw = memoryState !== null ? memoryState : global.localStorage.getItem(KEY);
      if (!raw) {
        return emptyState();
      }
      parsed = JSON.parse(raw);
      if (!isMap(parsed)) {
        return emptyState();
      }
      return {
        learnedWords: cleanFlags(parsed.learnedWords),
        reviewWords: cleanFlags(parsed.reviewWords),
        exerciseScores: cleanScores(parsed.exerciseScores),
        lastUnitId: cleanUnitId(parsed.lastUnitId)
      };
    } catch (err) {
      return emptyState();
    }
  }

  function write(state) {
    var raw = JSON.stringify(state);
    try {
      global.localStorage.setItem(KEY, raw);
      memoryState = null;
    } catch (err) {
      /* Depolama kapalı veya doluysa ilerleme bu sayfa açıkken bellekte tutulur. */
      memoryState = raw;
    }
  }

  function cachedUser() {
    try {
      var raw = global.localStorage.getItem(USER_KEY);
      if (!raw) {
        return null;
      }
      var parsed = JSON.parse(raw);
      return isMap(parsed) && (parsed.id || parsed.email || parsed.display_name) ? parsed : null;
    } catch (err) {
      return null;
    }
  }

  function setCachedUser(user) {
    try {
      if (!user) {
        global.localStorage.removeItem(USER_KEY);
      } else {
        global.localStorage.setItem(USER_KEY, JSON.stringify(user));
      }
    } catch (err) {
      /* localStorage kapalıysa eşitleme atlanır */
    }
  }

  function online() {
    return global.navigator && global.navigator.onLine !== false && typeof global.fetch === "function";
  }

  var USER_SYNC_KEY = "englearn.lastSync.v1";
  var csrfToken = null;
  var csrfPromise = null;

  function parseResponse(res) {
    return res.json().then(function (data) {
      return { status: res.status, data: data };
    }).catch(function () {
      return { status: res.status, data: null };
    });
  }

  function fetchCsrf(force) {
    if (csrfToken && !force) {
      return Promise.resolve(csrfToken);
    }
    if (csrfPromise && !force) {
      return csrfPromise;
    }
    csrfPromise = global.fetch(API + "csrf.php", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store"
    }).then(parseResponse).then(function (res) {
      csrfPromise = null;
      if (res.data && res.data.ok && typeof res.data.csrf_token === "string") {
        csrfToken = res.data.csrf_token;
        return csrfToken;
      }
      throw new Error("csrf");
    }).catch(function (err) {
      csrfPromise = null;
      throw err;
    });
    return csrfPromise;
  }

  function send(path, opts) {
    return global.fetch(API + path, opts).then(parseResponse);
  }

  function request(path, options) {
    var base = options || {};
    var method = String(base.method || "GET").toUpperCase();
    var opts = {
      method: method,
      credentials: "same-origin",
      headers: {}
    };
    if (base.body !== undefined) {
      opts.body = base.body;
      opts.headers["Content-Type"] = "application/json";
    }
    if (method !== "POST") {
      return send(path, opts);
    }
    return fetchCsrf(false).then(function (token) {
      opts.headers["X-CSRF-Token"] = token;
      return send(path, opts);
    }).then(function (res) {
      if (res.status !== 403) {
        return res;
      }
      // Token süresi dolmuş olabilir: bir kez yenileyip tekrar dene
      return fetchCsrf(true).then(function (token) {
        opts.headers["X-CSRF-Token"] = token;
        return send(path, opts);
      });
    });
  }

  function markSynced() {
    try {
      global.localStorage.setItem(USER_SYNC_KEY, new Date().toISOString());
    } catch (err) {
      /* yoksay */
    }
  }

  function getLastSync() {
    try {
      return global.localStorage.getItem(USER_SYNC_KEY);
    } catch (err) {
      return null;
    }
  }

  function passwordProblem(password) {
    var value = String(password || "");
    var hasLetter;
    try {
      hasLetter = /\p{L}/u.test(value);
    } catch (err) {
      hasLetter = /[A-Za-z]/.test(value);
    }
    if (value.length < 8) {
      return global.EngLearnI18n ? global.EngLearnI18n.t("passLen") : "Şifre en az 8 karakter olmalı.";
    }
    if (!hasLetter || !/[0-9]/.test(value)) {
      return global.EngLearnI18n ? global.EngLearnI18n.t("passMix") : "Şifre en az bir harf ve bir rakam içermeli.";
    }
    return null;
  }

  function currentTarget() {
    return global.EngLearnI18n ? global.EngLearnI18n.target() : "en";
  }

  function progressWordId(wordId) {
    var target = currentTarget();
    var id = String(wordId || "");
    if (target === "en" || /^(tr|de|ar|zh|es)-/.test(id)) {
      return id;
    }
    return target + "-" + id;
  }

  function progressUnitId(unitId) {
    var target = currentTarget();
    var id = String(unitId || "u1");
    if (target === "en" || /^(tr|de|ar|zh|es)-/.test(id)) {
      return id;
    }
    return target + "-" + id;
  }

  function unitOfWord(wordId) {
    var match = /^(?:(tr|en|de|ar|zh|es)-)?(u\d+)/.exec(String(wordId));
    if (!match) {
      return "u1";
    }
    return match[1] ? match[1] + "-" + match[2] : match[2];
  }

  function scoreValue(entry) {
    if (!entry || typeof entry !== "object") {
      return 0;
    }
    var score = Number(entry.score);
    return isFinite(score) ? score : 0;
  }

  function stateToUnits(state) {
    var units = {};
    function ensure(unitId) {
      if (!units[unitId]) {
        units[unitId] = {
          learnedWords: {},
          reviewWords: {},
          exerciseScore: null
        };
      }
      return units[unitId];
    }
    Object.keys(state.learnedWords).forEach(function (wordId) {
      if (state.learnedWords[wordId]) {
        ensure(unitOfWord(wordId)).learnedWords[wordId] = true;
      }
    });
    Object.keys(state.reviewWords).forEach(function (wordId) {
      if (state.reviewWords[wordId]) {
        ensure(unitOfWord(wordId)).reviewWords[wordId] = true;
      }
    });
    Object.keys(state.exerciseScores).forEach(function (unitId) {
      ensure(unitId).exerciseScore = state.exerciseScores[unitId];
    });
    var payload = Object.keys(units).map(function (unitId) {
      var item = units[unitId];
      return {
        unit_id: unitId,
        learned_words: {
          learnedWords: item.learnedWords,
          reviewWords: item.reviewWords,
          exerciseScore: item.exerciseScore,
          lastUnitId: state.lastUnitId
        },
        best_score: scoreValue(item.exerciseScore)
      };
    });
    payload.push({
      unit_id: "_meta",
      learned_words: { lastUnitId: state.lastUnitId },
      best_score: 0
    });
    return payload;
  }

  function unitsToState(units) {
    var state = emptyState();
    if (!Array.isArray(units)) {
      return state;
    }
    units.forEach(function (row) {
      var data = row && row.learned_words && typeof row.learned_words === "object" ? row.learned_words : {};
      if (row && row.unit_id === "_meta") {
        if (typeof data.lastUnitId === "string") {
          state.lastUnitId = data.lastUnitId;
        }
        return;
      }
      var learned = data.learnedWords && typeof data.learnedWords === "object" ? data.learnedWords : {};
      var review = data.reviewWords && typeof data.reviewWords === "object" ? data.reviewWords : {};
      Object.keys(learned).forEach(function (wordId) {
        if (learned[wordId]) {
          state.learnedWords[wordId] = true;
        }
      });
      Object.keys(review).forEach(function (wordId) {
        if (review[wordId]) {
          state.reviewWords[wordId] = true;
        }
      });
      if (data.exerciseScore && typeof data.exerciseScore === "object" && row.unit_id) {
        state.exerciseScores[row.unit_id] = data.exerciseScore;
      } else if (row && row.unit_id && Number(row.best_score) > 0 && !state.exerciseScores[row.unit_id]) {
        state.exerciseScores[row.unit_id] = { score: Number(row.best_score), total: 0 };
      }
      if (typeof data.lastUnitId === "string") {
        state.lastUnitId = data.lastUnitId;
      }
    });
    return state;
  }

  function mergeStates(local, remote) {
    var merged = emptyState();
    var wordId;
    Object.keys(local.learnedWords).forEach(function (id) {
      if (local.learnedWords[id]) {
        merged.learnedWords[id] = true;
      }
    });
    Object.keys(remote.learnedWords).forEach(function (id) {
      if (remote.learnedWords[id]) {
        merged.learnedWords[id] = true;
      }
    });
    Object.keys(local.reviewWords).forEach(function (id) {
      if (local.reviewWords[id]) {
        merged.reviewWords[id] = true;
      }
    });
    Object.keys(remote.reviewWords).forEach(function (id) {
      if (remote.reviewWords[id]) {
        merged.reviewWords[id] = true;
      }
    });
    Object.keys(merged.reviewWords).forEach(function (id) {
      if (!merged.learnedWords[id]) {
        return;
      }
      if (local.reviewWords[id]) {
        delete merged.learnedWords[id];
      } else if (local.learnedWords[id]) {
        delete merged.reviewWords[id];
      } else if (remote.reviewWords[id] && !remote.learnedWords[id]) {
        delete merged.learnedWords[id];
      } else {
        delete merged.reviewWords[id];
      }
    });
    var unitIds = {};
    Object.keys(local.exerciseScores).forEach(function (id) { unitIds[id] = true; });
    Object.keys(remote.exerciseScores).forEach(function (id) { unitIds[id] = true; });
    Object.keys(unitIds).forEach(function (id) {
      var a = local.exerciseScores[id];
      var b = remote.exerciseScores[id];
      if (!a) {
        merged.exerciseScores[id] = b;
      } else if (!b) {
        merged.exerciseScores[id] = a;
      } else if (scoreValue(b) > scoreValue(a)) {
        merged.exerciseScores[id] = b;
      } else {
        merged.exerciseScores[id] = a;
      }
    });
    merged.lastUnitId = cleanUnitId(local.lastUnitId || remote.lastUnitId);
    return merged;
  }

  var pushTimer = null;

  function schedulePush() {
    if (!cachedUser() || !online()) {
      return;
    }
    if (pushTimer) {
      global.clearTimeout(pushTimer);
    }
    pushTimer = global.setTimeout(function () {
      pushTimer = null;
      pushProgress().catch(function () {});
    }, 400);
  }

  function markLearned(wordId) {
    var state = read();
    wordId = progressWordId(wordId);
    state.learnedWords[wordId] = true;
    delete state.reviewWords[wordId];
    write(state);
    schedulePush();
    return state;
  }

  function markReview(wordId) {
    var state = read();
    wordId = progressWordId(wordId);
    state.reviewWords[wordId] = true;
    delete state.learnedWords[wordId];
    write(state);
    schedulePush();
    return state;
  }

  function saveExerciseScore(unitId, score, total) {
    var state = read();
    unitId = progressUnitId(unitId);
    state.exerciseScores[unitId] = {
      score: score,
      total: total,
      completedAt: new Date().toISOString()
    };
    state.lastUnitId = cleanUnitId(unitId);
    write(state);
    if (cachedUser() && online()) {
      recordAttempt(unitId, score, total).catch(function () {});
    } else {
      schedulePush();
    }
    return state;
  }

  function setLastUnit(unitId) {
    var state = read();
    state.lastUnitId = unitId;
    write(state);
    schedulePush();
    return state;
  }

  function resetTarget() {
    var state = read();
    var target = currentTarget();
    Object.keys(state.learnedWords).forEach(function (id) {
      if (target === "en" ? /^u\d+-w\d+$/.test(id) : id.indexOf(target + "-") === 0) {
        delete state.learnedWords[id];
      }
    });
    Object.keys(state.reviewWords).forEach(function (id) {
      if (target === "en" ? /^u\d+-w\d+$/.test(id) : id.indexOf(target + "-") === 0) {
        delete state.reviewWords[id];
      }
    });
    Object.keys(state.exerciseScores).forEach(function (id) {
      if (target === "en" ? /^u\d+$/.test(id) : id.indexOf(target + "-") === 0) {
        delete state.exerciseScores[id];
      }
    });
    write(state);
    schedulePush();
    return state;
  }

  function reset() {
    write(emptyState());
    if (cachedUser() && online()) {
      request("progress.php", {
        method: "POST",
        body: JSON.stringify({ replace: true, units: [] })
      }).catch(function () {});
    }
    return emptyState();
  }

  function learnedCount(state) {
    var target = currentTarget();
    return Object.keys(state.learnedWords).filter(function (id) {
      if (!state.learnedWords[id]) {
        return false;
      }
      if (target === "en") {
        return /^u\d+-w\d+$/.test(id);
      }
      return id.indexOf(target + "-") === 0;
    }).length;
  }

  function countForTarget(map) {
    var target = currentTarget();
    return Object.keys(map).filter(function (id) {
      if (!map[id]) {
        return false;
      }
      return target === "en" ? /^u\d+(-w\d+)?$/.test(id) : id.indexOf(target + "-") === 0;
    }).length;
  }

  function unitLearnedCount(unit, state) {
    var count = 0;
    unit.words.forEach(function (word) {
      if (state.learnedWords[word.progressId || progressWordId(word.id)]) {
        count += 1;
      }
    });
    return count;
  }

  function isUnitComplete(unit, state) {
    var learned = unitLearnedCount(unit, state) === unit.words.length;
    var score = state.exerciseScores[unit.progressId || progressUnitId(unit.id)];
    return Boolean(learned && score && score.total > 0);
  }

  function unitProgressRatio(unit, state) {
    var wordPart = unit.words.length ? unitLearnedCount(unit, state) / unit.words.length : 0;
    var quizPart = state.exerciseScores[unit.progressId || progressUnitId(unit.id)] ? 1 : 0;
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

  function getCurrentUser() {
    if (!online()) {
      return Promise.resolve(cachedUser());
    }
    return request("me.php", { method: "GET" }).then(function (res) {
      var user = res.data && res.data.user ? res.data.user : null;
      setCachedUser(user);
      return user;
    }).catch(function () {
      return cachedUser();
    });
  }

  function register(email, password, displayName) {
    var problem = passwordProblem(password);
    if (problem) {
      return Promise.resolve({ ok: false, error: problem, status: 400 });
    }
    return request("register.php", {
      method: "POST",
      body: JSON.stringify({
        email: email,
        password: password,
        display_name: displayName
      })
    }).then(function (res) {
      if (!res.data || !res.data.ok) {
        return { ok: false, error: res.data && res.data.error ? res.data.error : "Kayıt başarısız.", status: res.status };
      }
      setCachedUser(res.data.user);
      return syncProgress().then(function () {
        return { ok: true, user: res.data.user };
      });
    }).catch(function () {
      return { ok: false, error: "Bağlantı yok.", offline: true };
    });
  }

  function login(email, password) {
    return request("login.php", {
      method: "POST",
      body: JSON.stringify({ email: email, password: password })
    }).then(function (res) {
      if (!res.data || !res.data.ok) {
        return { ok: false, error: res.data && res.data.error ? res.data.error : "Giriş başarısız.", status: res.status };
      }
      setCachedUser(res.data.user);
      return syncProgress().then(function (state) {
        return { ok: true, user: res.data.user, state: state };
      });
    }).catch(function () {
      return { ok: false, error: "Bağlantı yok.", offline: true };
    });
  }

  function logout() {
    var done = function () {
      setCachedUser(null);
      return { ok: true };
    };
    if (!online()) {
      return Promise.resolve(done());
    }
    return request("logout.php", { method: "POST", body: "{}" }).then(done).catch(done);
  }

  function pushProgress(attempt) {
    if (!cachedUser() || !online()) {
      return Promise.resolve({ ok: false, skipped: true, state: read() });
    }
    var body = { units: stateToUnits(read()) };
    if (attempt) {
      body.attempt = attempt;
    }
    return request("progress.php", {
      method: "POST",
      body: JSON.stringify(body)
    }).then(function (res) {
      if (res.status === 401) {
        setCachedUser(null);
        return { ok: false, skipped: true, state: read() };
      }
      var ok = Boolean(res.data && res.data.ok);
      if (ok) {
        markSynced();
      }
      return { ok: ok, state: read(), progress: res.data && res.data.progress };
    }).catch(function () {
      return { ok: false, offline: true, state: read() };
    });
  }

  function recordAttempt(unitId, score, total) {
    return pushProgress({
      unit_id: unitId,
      score: score,
      total_questions: total
    });
  }

  function syncProgress() {
    if (!online()) {
      return Promise.resolve(read());
    }
    return getCurrentUser().then(function (user) {
      if (!user) {
        return read();
      }
      return request("progress.php", { method: "GET" }).then(function (res) {
        if (!res.data || !res.data.ok || !res.data.progress) {
          return read();
        }
        var remote = unitsToState(res.data.progress.units || []);
        var merged = mergeStates(read(), remote);
        write(merged);
        return pushProgress().then(function () {
          return merged;
        });
      });
    }).catch(function () {
      return read();
    });
  }

  global.EngLearnStorage = {
    read: read,
    markLearned: markLearned,
    markReview: markReview,
    saveExerciseScore: saveExerciseScore,
    setLastUnit: setLastUnit,
    reset: reset,
    resetTarget: resetTarget,
    learnedCount: learnedCount,
    countForTarget: countForTarget,
    unitLearnedCount: unitLearnedCount,
    isUnitComplete: isUnitComplete,
    unitProgressRatio: unitProgressRatio,
    nextUnit: nextUnit,
    getCurrentUser: getCurrentUser,
    register: register,
    login: login,
    logout: logout,
    syncProgress: syncProgress,
    pushProgress: pushProgress,
    recordAttempt: recordAttempt,
    getLastSync: getLastSync,
    passwordProblem: passwordProblem
  };

  if (global.document) {
    var startSync = function () {
      if (cachedUser()) {
        syncProgress().catch(function () {});
      }
    };
    if (global.document.readyState === "loading") {
      global.document.addEventListener("DOMContentLoaded", startSync);
    } else {
      startSync();
    }
  }
})(window);

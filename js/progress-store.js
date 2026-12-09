(function () {
  "use strict";

  var STORAGE_KEY = "learnchess-progress-v1";
  var ROADMAP_STORAGE_KEY = "learnchess-roadmap-progress-v1";

  function emptyState() {
    return {
      version: 1,
      lessons: {},
      puzzles: []
    };
  }

  function cloneState(state) {
    var lessonsCopy = {};
    Object.keys(state.lessons).forEach(function (key) {
      lessonsCopy[key] = state.lessons[key].slice();
    });
    return {
      version: 1,
      lessons: lessonsCopy,
      puzzles: state.puzzles.slice()
    };
  }

  function sanitizeId(value) {
    if (typeof value !== "string") {
      return "";
    }
    return value.trim();
  }

  function uniqueStrings(list) {
    if (!Array.isArray(list)) {
      return [];
    }
    var seen = {};
    var out = [];
    list.forEach(function (item) {
      var id = sanitizeId(item);
      if (id && !seen[id]) {
        seen[id] = true;
        out.push(id);
      }
    });
    return out;
  }

  function normalizeState(raw) {
    var clean = emptyState();
    if (!raw || typeof raw !== "object") {
      return clean;
    }

    if (raw.lessons && typeof raw.lessons === "object" && !Array.isArray(raw.lessons)) {
      Object.keys(raw.lessons).forEach(function (lessonKey) {
        var key = sanitizeId(lessonKey);
        if (key) {
          clean.lessons[key] = uniqueStrings(raw.lessons[lessonKey]);
        }
      });
    }

    clean.puzzles = uniqueStrings(raw.puzzles);
    return clean;
  }

  function computeProgress(completedList, totalOrIds) {
    var completedIds = uniqueStrings(completedList);
    var total = 0;
    var matchedCount = 0;

    if (Array.isArray(totalOrIds)) {
      var validIds = uniqueStrings(totalOrIds);
      var completedMap = {};
      completedIds.forEach(function (id) {
        completedMap[id] = true;
      });
      total = validIds.length;
      validIds.forEach(function (id) {
        if (completedMap[id]) {
          matchedCount++;
        }
      });
    } else if (typeof totalOrIds === "number" && totalOrIds > 0) {
      total = Math.floor(totalOrIds);
      matchedCount = Math.min(completedIds.length, total);
    }

    var percentage = total > 0 ? Math.round((matchedCount / total) * 100) : 0;

    return {
      completed: matchedCount,
      total: total,
      percentage: percentage,
      ids: completedIds
    };
  }

  function createStore(customStorage) {
    var memoryState = emptyState();
    var storageAvailable = true;

    function resolveStorage() {
      if (typeof customStorage !== "undefined") {
        return customStorage;
      }
      try {
        return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
      } catch (err) {
        return null;
      }
    }

    function readState() {
      var storage = resolveStorage();
      if (!storage || typeof storage.getItem !== "function") {
        storageAvailable = false;
        return cloneState(memoryState);
      }

      try {
        var raw = storage.getItem(STORAGE_KEY);
        storageAvailable = true;
        if (!raw) {
          return cloneState(memoryState);
        }
        var parsed = normalizeState(JSON.parse(raw));
        memoryState = cloneState(parsed);
        return cloneState(parsed);
      } catch (err) {
        storageAvailable = false;
        return cloneState(memoryState);
      }
    }

    function writeState(nextState) {
      var clean = normalizeState(nextState);
      memoryState = cloneState(clean);

      var storage = resolveStorage();
      if (!storage || typeof storage.setItem !== "function") {
        storageAvailable = false;
        return false;
      }

      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(clean));
        storageAvailable = true;
        return true;
      } catch (err) {
        storageAvailable = false;
        return false;
      }
    }

    function markChallengeComplete(lessonKey, challengeId) {
      var key = sanitizeId(lessonKey);
      var id = sanitizeId(challengeId);
      if (!key || !id) {
        return false;
      }

      var state = readState();
      var list = state.lessons[key] || [];
      if (list.indexOf(id) === -1) {
        list.push(id);
        state.lessons[key] = list;
        writeState(state);
      }
      return true;
    }

    function isChallengeComplete(lessonKey, challengeId) {
      var key = sanitizeId(lessonKey);
      var id = sanitizeId(challengeId);
      if (!key || !id) {
        return false;
      }
      var state = readState();
      var list = state.lessons[key] || [];
      return list.indexOf(id) !== -1;
    }

    function getCompletedChallenges(lessonKey) {
      var key = sanitizeId(lessonKey);
      if (!key) {
        return [];
      }
      var state = readState();
      return (state.lessons[key] || []).slice();
    }

    function getLessonProgress(lessonKey, totalOrIds) {
      return computeProgress(getCompletedChallenges(lessonKey), totalOrIds);
    }

    function markPuzzleComplete(puzzleId) {
      var id = sanitizeId(puzzleId);
      if (!id) {
        return false;
      }
      var state = readState();
      if (state.puzzles.indexOf(id) === -1) {
        state.puzzles.push(id);
        writeState(state);
      }
      return true;
    }

    function isPuzzleComplete(puzzleId) {
      var id = sanitizeId(puzzleId);
      if (!id) {
        return false;
      }
      var state = readState();
      return state.puzzles.indexOf(id) !== -1;
    }

    function getCompletedPuzzles() {
      return readState().puzzles.slice();
    }

    function getPuzzleProgress(totalOrIds) {
      return computeProgress(getCompletedPuzzles(), totalOrIds);
    }

    function resetLesson(lessonKey) {
      var key = sanitizeId(lessonKey);
      if (!key) {
        return false;
      }
      var state = readState();
      delete state.lessons[key];
      writeState(state);
      return true;
    }

    function resetPuzzles() {
      var state = readState();
      state.puzzles = [];
      writeState(state);
      return true;
    }

    function resetProgress() {
      memoryState = emptyState();
      var storage = resolveStorage();
      if (!storage) {
        storageAvailable = false;
        return false;
      }
      try {
        if (typeof storage.removeItem === "function") {
          storage.removeItem(STORAGE_KEY);
        } else if (typeof storage.setItem === "function") {
          storage.setItem(STORAGE_KEY, JSON.stringify(emptyState()));
        }
        storageAvailable = true;
        return true;
      } catch (err) {
        storageAvailable = false;
        return false;
      }
    }

    return {
      STORAGE_KEY: STORAGE_KEY,
      ROADMAP_STORAGE_KEY: ROADMAP_STORAGE_KEY,
      markChallengeComplete: markChallengeComplete,
      isChallengeComplete: isChallengeComplete,
      getCompletedChallenges: getCompletedChallenges,
      getLessonProgress: getLessonProgress,
      markPuzzleComplete: markPuzzleComplete,
      isPuzzleComplete: isPuzzleComplete,
      getCompletedPuzzles: getCompletedPuzzles,
      getPuzzleProgress: getPuzzleProgress,
      resetLesson: resetLesson,
      resetPuzzles: resetPuzzles,
      resetProgress: resetProgress,
      getState: readState,
      isStorageAvailable: function () {
        readState();
        return storageAvailable;
      }
    };
  }

  var defaultStore = createStore();

  window.LearnChess = window.LearnChess || {};
  window.LearnChess.ProgressStore = {
    STORAGE_KEY: STORAGE_KEY,
    ROADMAP_STORAGE_KEY: ROADMAP_STORAGE_KEY,
    create: createStore,
    markChallengeComplete: defaultStore.markChallengeComplete,
    isChallengeComplete: defaultStore.isChallengeComplete,
    getCompletedChallenges: defaultStore.getCompletedChallenges,
    getLessonProgress: defaultStore.getLessonProgress,
    markPuzzleComplete: defaultStore.markPuzzleComplete,
    isPuzzleComplete: defaultStore.isPuzzleComplete,
    getCompletedPuzzles: defaultStore.getCompletedPuzzles,
    getPuzzleProgress: defaultStore.getPuzzleProgress,
    resetLesson: defaultStore.resetLesson,
    resetPuzzles: defaultStore.resetPuzzles,
    resetProgress: defaultStore.resetProgress,
    getState: defaultStore.getState,
    isStorageAvailable: defaultStore.isStorageAvailable
  };
})();

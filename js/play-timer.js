(function () {
  "use strict";

  var PRESETS = {
    untimed: { id: "untimed", label: "Untimed", baseMinutes: 0, incrementSec: 0, untimed: true },
    "3+0": { id: "3+0", label: "3 + 0 (Blitz)", baseMinutes: 3, incrementSec: 0, untimed: false },
    "5+3": { id: "5+3", label: "5 + 3 (Blitz)", baseMinutes: 5, incrementSec: 3, untimed: false },
    "10+0": { id: "10+0", label: "10 + 0 (Rapid)", baseMinutes: 10, incrementSec: 0, untimed: false },
    "15+10": { id: "15+10", label: "15 + 10 (Classical)", baseMinutes: 15, incrementSec: 10, untimed: false }
  };

  var CUSTOM_LIMITS = {
    minMinutes: 1,
    maxMinutes: 60,
    minIncrement: 0,
    maxIncrement: 30
  };

  function defaultNow() {
    if (typeof performance !== "undefined" && typeof performance.now === "function") {
      return performance.now();
    }
    return Date.now();
  }

  function validateCustomControl(minutes, increment) {
    var mins = Number(minutes);
    var inc = Number(increment);

    if (!Number.isFinite(mins) || Math.floor(mins) !== mins) {
      return { valid: false, error: "Minutes must be a whole number from 1 to 60." };
    }
    if (mins < CUSTOM_LIMITS.minMinutes || mins > CUSTOM_LIMITS.maxMinutes) {
      return { valid: false, error: "Minutes must be between 1 and 60." };
    }
    if (!Number.isFinite(inc) || Math.floor(inc) !== inc) {
      return { valid: false, error: "Increment must be a whole number from 0 to 30 seconds." };
    }
    if (inc < CUSTOM_LIMITS.minIncrement || inc > CUSTOM_LIMITS.maxIncrement) {
      return { valid: false, error: "Increment must be between 0 and 30 seconds." };
    }

    return {
      valid: true,
      error: "",
      baseMinutes: mins,
      incrementSec: inc
    };
  }

  function parseTimeControl(spec) {
    if (!spec || spec === "untimed") {
      var u = PRESETS.untimed;
      return {
        id: u.id,
        label: u.label,
        baseMinutes: 0,
        incrementSec: 0,
        baseMs: 0,
        incMs: 0,
        untimed: true
      };
    }

    if (typeof spec === "string" && PRESETS[spec]) {
      var p = PRESETS[spec];
      return {
        id: p.id,
        label: p.label,
        baseMinutes: p.baseMinutes,
        incrementSec: p.incrementSec,
        baseMs: p.baseMinutes * 60 * 1000,
        incMs: p.incrementSec * 1000,
        untimed: p.untimed
      };
    }

    if (typeof spec === "object") {
      if (spec.id && spec.id !== "custom" && PRESETS[spec.id]) {
        return parseTimeControl(spec.id);
      }
      if (spec.id === "untimed" || spec.untimed === true) {
        return parseTimeControl("untimed");
      }
      var check = validateCustomControl(spec.baseMinutes, spec.incrementSec || 0);
      if (check.valid) {
        return {
          id: "custom",
          label: check.baseMinutes + " + " + check.incrementSec + " (Custom)",
          baseMinutes: check.baseMinutes,
          incrementSec: check.incrementSec,
          baseMs: check.baseMinutes * 60 * 1000,
          incMs: check.incrementSec * 1000,
          untimed: false
        };
      }
    }

    return parseTimeControl("untimed");
  }

  function formatClock(ms, options) {
    var clamped = Math.max(0, Number(ms) || 0);
    var showTenths = Boolean(options && options.tenths);

    if (clamped === 0) {
      return "00:00";
    }

    if (showTenths && clamped < 20000) {
      var tenthsTotal = Math.floor(clamped / 100);
      var secs = Math.floor(tenthsTotal / 10);
      var tenth = tenthsTotal % 10;
      var secStr = secs < 10 ? "0" + secs : String(secs);
      return "00:" + secStr + "." + tenth;
    }

    var totalSeconds = Math.ceil(clamped / 1000);
    var mins = Math.floor(totalSeconds / 60);
    var remSecs = totalSeconds % 60;
    var minStr = mins < 10 ? "0" + mins : String(mins);
    var remStr = remSecs < 10 ? "0" + remSecs : String(remSecs);
    return minStr + ":" + remStr;
  }

  function create(options) {
    options = options || {};

    var nowFn = typeof options.now === "function" ? options.now : defaultNow;
    var onTick = typeof options.onTick === "function" ? options.onTick : null;
    var onTimeout = typeof options.onTimeout === "function" ? options.onTimeout : null;
    var tickMs = typeof options.tickMs === "number" && options.tickMs >= 25 ? options.tickMs : 100;
    var doc = options.document !== undefined ? options.document : (typeof document !== "undefined" ? document : null);

    var config = parseTimeControl(options.preset || "untimed");
    var whiteMs = config.baseMs;
    var blackMs = config.baseMs;
    var status = config.untimed ? "untimed" : "idle";
    var started = false;
    var paused = false;
    var activeSide = null;
    var lastSyncAt = null;
    var timedOutSide = null;
    var timeoutFired = false;
    var intervalId = null;

    function clearTicker() {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    }

    function snapshot() {
      return {
        presetId: config.id,
        label: config.label,
        baseMinutes: config.baseMinutes,
        incrementSec: config.incrementSec,
        baseMs: config.baseMs,
        incMs: config.incMs,
        untimed: config.untimed,
        status: status,
        started: started,
        paused: paused,
        activeSide: activeSide,
        whiteMs: Math.max(0, whiteMs),
        blackMs: Math.max(0, blackMs),
        whiteFormatted: config.untimed ? "--:--" : formatClock(whiteMs, { tenths: true }),
        blackFormatted: config.untimed ? "--:--" : formatClock(blackMs, { tenths: true }),
        timedOutSide: timedOutSide
      };
    }

    function emitTick() {
      if (onTick) {
        onTick(snapshot());
      }
    }

    function triggerTimeout(loserSide) {
      if (timeoutFired) {
        return;
      }
      timeoutFired = true;
      timedOutSide = loserSide;
      if (loserSide === "w") {
        whiteMs = 0;
      } else if (loserSide === "b") {
        blackMs = 0;
      }
      status = "ended";
      paused = false;
      activeSide = null;
      lastSyncAt = null;
      clearTicker();
      emitTick();

      if (onTimeout) {
        var winner = loserSide === "w" ? "b" : "w";
        onTimeout({
          winner: winner,
          loser: loserSide,
          state: snapshot()
        });
      }
    }

    function sync(nowOverride) {
      if (config.untimed || status !== "running" || !activeSide || lastSyncAt === null) {
        return snapshot();
      }

      var currentNow = typeof nowOverride === "number" ? nowOverride : nowFn();
      var elapsed = Math.max(0, currentNow - lastSyncAt);
      lastSyncAt = currentNow;

      if (activeSide === "w") {
        whiteMs = Math.max(0, whiteMs - elapsed);
        if (whiteMs <= 0) {
          triggerTimeout("w");
          return snapshot();
        }
      } else if (activeSide === "b") {
        blackMs = Math.max(0, blackMs - elapsed);
        if (blackMs <= 0) {
          triggerTimeout("b");
          return snapshot();
        }
      }

      emitTick();
      return snapshot();
    }

    function startTicker() {
      clearTicker();
      if (config.untimed || status !== "running") {
        return;
      }
      intervalId = setInterval(function () {
        sync();
      }, tickMs);
    }

    function startGame() {
      if (config.untimed) {
        started = true;
        status = "untimed";
        activeSide = null;
        lastSyncAt = null;
        emitTick();
        return snapshot();
      }

      if (started || status === "ended") {
        return snapshot();
      }

      started = true;
      paused = false;
      timedOutSide = null;
      timeoutFired = false;
      status = "running";
      activeSide = "w";
      lastSyncAt = nowFn();
      startTicker();
      emitTick();
      return snapshot();
    }

    function commitTurn(sideMoved) {
      if (config.untimed || !started || status !== "running" || !activeSide) {
        return null;
      }

      var mover = sideMoved === "w" || sideMoved === "b" ? sideMoved : activeSide;
      if (mover !== activeSide) {
        return null;
      }

      sync();
      if (status !== "running") {
        return snapshot();
      }

      if (mover === "w") {
        whiteMs = Math.max(0, whiteMs) + config.incMs;
        activeSide = "b";
      } else {
        blackMs = Math.max(0, blackMs) + config.incMs;
        activeSide = "w";
      }

      lastSyncAt = nowFn();
      emitTick();
      return snapshot();
    }

    function pause() {
      if (config.untimed || status !== "running") {
        return snapshot();
      }
      sync();
      if (status !== "running") {
        return snapshot();
      }
      clearTicker();
      status = "paused";
      paused = true;
      lastSyncAt = null;
      emitTick();
      return snapshot();
    }

    function resume() {
      if (config.untimed || status !== "paused" || timedOutSide) {
        return snapshot();
      }
      status = "running";
      paused = false;
      lastSyncAt = nowFn();
      startTicker();
      emitTick();
      return snapshot();
    }

    function stop() {
      if (status === "running") {
        sync();
      }
      clearTicker();
      if (!config.untimed) {
        status = "ended";
      }
      paused = false;
      activeSide = null;
      lastSyncAt = null;
      emitTick();
      return snapshot();
    }

    function reset(newPreset) {
      clearTicker();
      if (typeof newPreset !== "undefined") {
        config = parseTimeControl(newPreset);
      }
      whiteMs = config.baseMs;
      blackMs = config.baseMs;
      started = false;
      paused = false;
      activeSide = null;
      lastSyncAt = null;
      timedOutSide = null;
      timeoutFired = false;
      status = config.untimed ? "untimed" : "idle";
      emitTick();
      return snapshot();
    }

    function onVisibilityChange() {
      if (config.untimed || status !== "running") {
        return;
      }
      sync();
    }

    if (doc && typeof doc.addEventListener === "function") {
      doc.addEventListener("visibilitychange", onVisibilityChange);
    }

    function destroy() {
      clearTicker();
      if (doc && typeof doc.removeEventListener === "function") {
        doc.removeEventListener("visibilitychange", onVisibilityChange);
      }
    }

    return {
      startGame: startGame,
      commitTurn: commitTurn,
      pause: pause,
      resume: resume,
      stop: stop,
      reset: reset,
      sync: sync,
      getState: snapshot,
      destroy: destroy
    };
  }

  window.LearnChess = window.LearnChess || {};
  window.LearnChess.PlayTimer = {
    PRESETS: PRESETS,
    CUSTOM_LIMITS: CUSTOM_LIMITS,
    validateCustomControl: validateCustomControl,
    parseTimeControl: parseTimeControl,
    formatClock: formatClock,
    create: create
  };
})();

(function () {
  "use strict";

  var DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];

  function normalizeDifficulty(value) {
    if (typeof value !== "string") {
      return "Beginner";
    }
    var lower = value.trim().toLowerCase();
    for (var i = 0; i < DIFFICULTIES.length; i++) {
      if (DIFFICULTIES[i].toLowerCase() === lower) {
        return DIFFICULTIES[i];
      }
    }
    return "Beginner";
  }

  function normalizeMoveSpec(spec) {
    if (!spec) {
      return null;
    }
    if (typeof spec === "string") {
      return { san: spec.trim() };
    }
    if (typeof spec === "object") {
      var out = {};
      if (typeof spec.from === "string") out.from = spec.from;
      if (typeof spec.to === "string") out.to = spec.to;
      if (typeof spec.promotion === "string") out.promotion = spec.promotion;
      if (typeof spec.san === "string") out.san = spec.san;
      if (out.from || out.to || out.san) {
        return out;
      }
    }
    return null;
  }

  function getExpectedMoveList(challenge) {
    var list = [];
    if (Array.isArray(challenge.expectedMoves) && challenge.expectedMoves.length) {
      challenge.expectedMoves.forEach(function (item) {
        var norm = normalizeMoveSpec(item);
        if (norm) list.push(norm);
      });
    } else if (challenge.expectedMove) {
      var single = normalizeMoveSpec(challenge.expectedMove);
      if (single) list.push(single);
    } else if (typeof challenge.from === "string" && typeof challenge.to === "string") {
      list.push(normalizeMoveSpec({
        from: challenge.from,
        to: challenge.to,
        promotion: challenge.promotion
      }));
    }
    return list;
  }

  function matchesExpectedMove(move, spec) {
    if (!move || !spec) {
      return false;
    }
    if (spec.san && move.san !== spec.san) {
      return false;
    }
    if (spec.from && move.from !== spec.from) {
      return false;
    }
    if (spec.to && move.to !== spec.to) {
      return false;
    }
    if (spec.promotion && move.promotion !== spec.promotion) {
      return false;
    }
    return true;
  }

  function turnLabel(fen) {
    if (typeof fen !== "string") {
      return "White";
    }
    var parts = fen.trim().split(/\s+/);
    return parts[1] === "b" ? "Black" : "White";
  }

  function normalizeChallenge(raw, index) {
    var item = raw && typeof raw === "object" ? raw : {};
    var expectedList = getExpectedMoveList(item);
    var side = typeof item.side === "string" && item.side.trim()
      ? item.side.trim()
      : turnLabel(item.fen);

    return {
      id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : "challenge-" + (index + 1),
      piece: typeof item.piece === "string" ? item.piece : "",
      title: typeof item.title === "string" ? item.title : "",
      difficulty: normalizeDifficulty(item.difficulty),
      fen: typeof item.fen === "string" ? item.fen.trim() : "",
      side: side,
      expectedMoves: expectedList,
      requireCapture: Boolean(item.requireCapture),
      requireCheck: Boolean(item.requireCheck),
      requireCheckmate: Boolean(item.requireCheckmate),
      forbidCheck: Boolean(item.forbidCheck),
      targetSquare: typeof item.targetSquare === "string" ? item.targetSquare.trim() : "",
      instruction: typeof item.instruction === "string" ? item.instruction : "",
      hint: typeof item.hint === "string" ? item.hint : "",
      success: typeof item.success === "string"
        ? item.success
        : (typeof item.explanation === "string" ? item.explanation : "Correct!"),
      explanation: typeof item.explanation === "string"
        ? item.explanation
        : (typeof item.success === "string" ? item.success : ""),
      errorHint: typeof item.errorHint === "string" ? item.errorHint : ""
    };
  }

  function checkPredicates(challenge, move, game) {
    if (challenge.targetSquare && move.to !== challenge.targetSquare) {
      return { ok: false, reason: "targetSquare", message: "Move a piece to " + challenge.targetSquare + "." };
    }

    if (challenge.requireCapture && !move.captured) {
      return { ok: false, reason: "requireCapture", message: "This challenge requires capturing an opponent's piece." };
    }

    if (challenge.requireCheckmate && (!game || !game.in_checkmate())) {
      return { ok: false, reason: "requireCheckmate", message: "That move does not deliver checkmate." };
    }

    if (challenge.requireCheck && (!game || !game.in_check())) {
      return { ok: false, reason: "requireCheck", message: "That move must put the opponent's King in check." };
    }

    if (challenge.forbidCheck && game && game.in_check()) {
      return { ok: false, reason: "forbidCheck", message: "Avoid giving check in this task." };
    }

    return { ok: true, reason: "", message: "" };
  }

  function validateMove(rawChallenge, move, game) {
    var challenge = rawChallenge && rawChallenge.expectedMoves
      ? rawChallenge
      : normalizeChallenge(rawChallenge, 0);

    if (!move || !game) {
      return { valid: false, reason: "invalid_input", message: "Invalid move." };
    }

    if (challenge.expectedMoves.length) {
      var matched = challenge.expectedMoves.some(function (spec) {
        return matchesExpectedMove(move, spec);
      });

      if (!matched) {
        return {
          valid: false,
          reason: "wrong_move",
          message: challenge.errorHint || "Not quite. Try again."
        };
      }
    }

    var pred = checkPredicates(challenge, move, game);
    if (!pred.ok) {
      return {
        valid: false,
        reason: pred.reason,
        message: challenge.errorHint || pred.message
      };
    }

    return {
      valid: true,
      reason: "solved",
      message: challenge.success,
      explanation: challenge.explanation,
      san: move.san
    };
  }

  function validatePosition(rawChallenge) {
    if (typeof window.Chess !== "function") {
      return { valid: false, error: "Chess engine is unavailable." };
    }

    var challenge = normalizeChallenge(rawChallenge, 0);
    var checker = new window.Chess();
    var fenResult = checker.validate_fen(challenge.fen);
    if (!fenResult.valid || !checker.load(challenge.fen)) {
      return { valid: false, error: fenResult.error || "Invalid FEN position." };
    }

    if (challenge.expectedMoves.length) {
      for (var i = 0; i < challenge.expectedMoves.length; i++) {
        var spec = challenge.expectedMoves[i];
        var testGame = new window.Chess(challenge.fen);
        var moveArg = spec.san
          ? spec.san
          : { from: spec.from, to: spec.to, promotion: spec.promotion || "q" };
        var move = testGame.move(moveArg);
        if (!move || !matchesExpectedMove(move, spec)) {
          return { valid: false, error: "Expected move is illegal in the challenge position." };
        }
        var pred = checkPredicates(challenge, move, testGame);
        if (!pred.ok) {
          return { valid: false, error: "Expected move fails goal predicate: " + pred.reason };
        }
      }
    }

    return { valid: true, error: "" };
  }

  function create(options) {
    options = options || {};

    var rawList = Array.isArray(options.challenges) ? options.challenges : [];
    var challenges = rawList.map(normalizeChallenge);
    var rollbackOnWrongMove = options.rollbackOnWrongMove !== false;
    var progressStore = options.progressStore || null;
    var lessonKey = typeof options.lessonKey === "string" ? options.lessonKey.trim() : "";

    var onStateChange = typeof options.onStateChange === "function" ? options.onStateChange : null;
    var onSolved = typeof options.onSolved === "function" ? options.onSolved : null;
    var onComplete = typeof options.onComplete === "function" ? options.onComplete : null;

    var boardCtrl = null;
    var currentIndex = 0;
    var completedLesson = false;
    var solved = false;
    var wrongAttempt = false;
    var hintShown = false;
    var feedbackKind = "";
    var feedbackMessage = "";
    var sessionCompletedIds = [];

    function recordSessionId(id) {
      if (id && sessionCompletedIds.indexOf(id) === -1) {
        sessionCompletedIds.push(id);
      }
      if (progressStore && lessonKey && id && typeof progressStore.markChallengeComplete === "function") {
        progressStore.markChallengeComplete(lessonKey, id);
      }
    }

    function currentChallenge() {
      if (completedLesson || currentIndex < 0 || currentIndex >= challenges.length) {
        return null;
      }
      return challenges[currentIndex];
    }

    function getState() {
      var ch = currentChallenge();
      var persistedIds = progressStore && lessonKey && typeof progressStore.getCompletedChallenges === "function"
        ? progressStore.getCompletedChallenges(lessonKey)
        : sessionCompletedIds.slice();

      return {
        index: currentIndex,
        total: challenges.length,
        completedLesson: completedLesson,
        challenge: ch
          ? {
              id: ch.id,
              piece: ch.piece,
              title: ch.title,
              difficulty: ch.difficulty,
              fen: ch.fen,
              side: ch.side,
              instruction: ch.instruction,
              hint: ch.hint,
              explanation: solved ? ch.explanation : ""
            }
          : null,
        difficulty: ch ? ch.difficulty : "",
        side: ch ? ch.side : "",
        solved: solved,
        wrongAttempt: wrongAttempt,
        hintShown: hintShown,
        feedbackKind: feedbackKind,
        feedbackMessage: feedbackMessage,
        explanation: ch && solved ? ch.explanation : "",
        canNext: solved && !completedLesson,
        canRetry: !completedLesson && Boolean(ch),
        completedIds: persistedIds,
        boardState: boardCtrl && typeof boardCtrl.getState === "function" ? boardCtrl.getState() : null
      };
    }

    function notifyState() {
      if (onStateChange) {
        onStateChange(getState());
      }
    }

    function handleMove(move, game) {
      var ch = currentChallenge();
      if (!ch || solved) {
        return false;
      }
      if (!rollbackOnWrongMove && wrongAttempt) {
        return false;
      }

      var result = validateMove(ch, move, game);
      if (result.valid) {
        solved = true;
        wrongAttempt = false;
        hintShown = false;
        feedbackKind = "ok";
        feedbackMessage = result.message;

        if (boardCtrl && typeof boardCtrl.lock === "function") {
          boardCtrl.lock();
        }

        recordSessionId(ch.id);

        if (onSolved) {
          onSolved(ch, currentIndex, result);
        }
        notifyState();
        return true;
      }

      wrongAttempt = true;
      feedbackKind = "err";
      feedbackMessage = result.message;

      if (!rollbackOnWrongMove && boardCtrl && typeof boardCtrl.lock === "function") {
        boardCtrl.lock();
      }

      notifyState();
      return !rollbackOnWrongMove;
    }

    function handleBoardReset() {
      var ch = currentChallenge();
      if (!ch) {
        return;
      }
      solved = false;
      wrongAttempt = false;
      hintShown = false;
      feedbackKind = "";
      feedbackMessage = "";
      if (boardCtrl) {
        if (boardCtrl.getState().initialFen !== ch.fen) {
          boardCtrl.load(ch.fen);
        }
        boardCtrl.unlock();
      }
      notifyState();
    }

    function handleBoardUndo() {
      var ch = currentChallenge();
      if (!ch) {
        return;
      }
      solved = false;
      wrongAttempt = false;
      feedbackKind = "";
      feedbackMessage = "";
      if (boardCtrl && typeof boardCtrl.unlock === "function") {
        boardCtrl.unlock();
      }
      notifyState();
    }

    function mountBoardForChallenge(ch) {
      if (!options.boardEl || typeof window.Board !== "function") {
        return;
      }

      var baseOpts = options.boardOptions && typeof options.boardOptions === "object"
        ? options.boardOptions
        : {};

      var mergedOpts = {
        showControls: baseOpts.showControls !== false,
        highlightLastMove: baseOpts.highlightLastMove !== false,
        locked: false,
        onMove: handleMove,
        onUndo: handleBoardUndo,
        onReset: handleBoardReset
      };

      if (boardCtrl && typeof boardCtrl.load === "function") {
        boardCtrl.unlock();
        boardCtrl.load(ch.fen);
      } else {
        boardCtrl = window.Board(options.boardEl, ch.fen, mergedOpts);
      }
    }

    function loadChallenge(index) {
      if (index < 0 || index >= challenges.length) {
        completedLesson = true;
        currentIndex = challenges.length;
        solved = false;
        wrongAttempt = false;
        hintShown = false;
        feedbackKind = "ok";
        feedbackMessage = "Lesson completed!";
        if (boardCtrl && typeof boardCtrl.lock === "function") {
          boardCtrl.lock();
        }
        if (onComplete) {
          onComplete(getState());
        }
        notifyState();
        return false;
      }

      var ch = challenges[index];
      var check = validatePosition(ch);
      if (!check.valid) {
        completedLesson = false;
        currentIndex = index;
        solved = false;
        wrongAttempt = false;
        hintShown = false;
        feedbackKind = "err";
        feedbackMessage = "Challenge validation failed: " + check.error;
        notifyState();
        return false;
      }

      completedLesson = false;
      currentIndex = index;
      solved = false;
      wrongAttempt = false;
      hintShown = false;
      feedbackKind = "";
      feedbackMessage = "";

      mountBoardForChallenge(ch);
      notifyState();
      return true;
    }

    function retry() {
      var ch = currentChallenge();
      if (!ch) {
        return false;
      }
      solved = false;
      wrongAttempt = false;
      hintShown = false;
      feedbackKind = "";
      feedbackMessage = "";
      if (boardCtrl) {
        boardCtrl.unlock();
        boardCtrl.load(ch.fen);
      }
      notifyState();
      return true;
    }

    function next() {
      if (completedLesson || !challenges.length) {
        return false;
      }
      return loadChallenge(currentIndex + 1);
    }

    function restart() {
      if (!challenges.length) {
        return false;
      }
      return loadChallenge(0);
    }

    function showHint() {
      var ch = currentChallenge();
      if (!ch || solved) {
        return false;
      }
      hintShown = true;
      notifyState();
      return true;
    }

    function toggleHint() {
      var ch = currentChallenge();
      if (!ch || solved) {
        return false;
      }
      hintShown = !hintShown;
      notifyState();
      return hintShown;
    }

    function submitMove(moveSpec) {
      var ch = currentChallenge();
      if (!ch || typeof window.Chess !== "function") {
        return { accepted: false, reason: "unavailable" };
      }
      if (solved || (!rollbackOnWrongMove && wrongAttempt)) {
        return { accepted: false, reason: "locked" };
      }

      var tempGame = new window.Chess(boardCtrl ? boardCtrl.getState().fen : ch.fen);
      var moveArg = typeof moveSpec === "string"
        ? moveSpec
        : { from: moveSpec.from, to: moveSpec.to, promotion: moveSpec.promotion || "q" };
      var move = tempGame.move(moveArg);
      if (!move) {
        feedbackKind = "info";
        feedbackMessage = "That move is not legal.";
        notifyState();
        return { accepted: false, reason: "illegal" };
      }

      var kept = handleMove(move, tempGame);
      if (boardCtrl && kept) {
        boardCtrl.load(tempGame.fen());
        boardCtrl.setLastMove({ from: move.from, to: move.to });
        if (solved || !rollbackOnWrongMove) {
          boardCtrl.lock();
        }
      }
      return {
        accepted: true,
        valid: solved,
        rolledBack: !kept,
        san: move.san,
        state: getState()
      };
    }

    if (challenges.length && options.autoStart !== false) {
      loadChallenge(0);
    }

    return {
      start: function (idx) {
        return loadChallenge(typeof idx === "number" ? idx : 0);
      },
      loadChallenge: loadChallenge,
      retry: retry,
      next: next,
      restart: restart,
      showHint: showHint,
      toggleHint: toggleHint,
      submitMove: submitMove,
      getState: getState
    };
  }

  window.LearnChess = window.LearnChess || {};
  window.LearnChess.ChallengeEngine = {
    DIFFICULTIES: DIFFICULTIES,
    create: create,
    normalizeChallenge: normalizeChallenge,
    validateMove: validateMove,
    validatePosition: validatePosition
  };
})();

(function () {
  "use strict";

  var GLYPHS = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟\uFE0E" };
  var NAMES = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };
  var FILES = "abcdefgh";

  var PUZZLES = [
    {
      id: "fools-mate",
      title: "Fool's Mate",
      difficulty: "Beginner",
      fen: "rnbqkbnr/pppp1ppp/8/8/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2",
      side: "Black",
      from: "d8",
      to: "h4",
      san: "Qh4#",
      hint: "Look at the open diagonal leading straight to White's king. Which long-range piece can attack along e1–h4?",
      explanation: "Black's queen moves to h4 to deliver checkmate. White's weakened king position leaves no legal escape."
    },
    {
      id: "queen-and-king-checkmate",
      title: "Queen and King Checkmate",
      difficulty: "Beginner",
      fen: "7k/6pp/5K2/8/8/8/8/6Q1 w - - 0 1",
      side: "White",
      from: "g1",
      to: "g7",
      san: "Qxg7#",
      hint: "Your king on f6 guards the square right in front of Black's king. Can your queen capture a defending pawn there with checkmate?",
      explanation: "The queen captures the pawn on g7 and delivers checkmate, supported by the white king."
    },
    {
      id: "queen-checkmate",
      title: "Queen Checkmate",
      difficulty: "Beginner",
      fen: "7k/8/5K2/8/8/8/6Q1/8 w - - 0 1",
      side: "White",
      from: "g2",
      to: "g7",
      san: "Qg7#",
      hint: "Your king on f6 already covers escape squares near Black's king. Bring your queen right up beside the black king so it cannot capture or escape.",
      explanation: "The queen moves to g7 to checkmate the black king, supported by the white king."
    }
  ];

  function createPuzzleController(elements) {
    if (!elements || !elements.boardWrap) {
      return null;
    }

    if (typeof window.Chess !== "function") {
      elements.boardWrap.innerHTML =
        '<div class="card"><h3>Could not load the chess engine</h3>' +
        "<p>Please check that local chess.js is loaded and reload the page.</p></div>";
      return null;
    }

    var currentIndex = 0;
    var game = new window.Chess();
    var sel = null;
    var lastMove = null;
    var solved = false;
    var wrongAttempt = false;
    var hintShown = false;

    elements.boardWrap.innerHTML =
      '<div class="board" role="group" aria-label="Puzzle chessboard"></div>' +
      '<p class="st" role="status" aria-live="polite"></p>';

    var boardEl = elements.boardWrap.querySelector(".board");
    var statusEl = elements.boardWrap.querySelector(".st");

    function activePuzzle() {
      return PUZZLES[currentIndex];
    }

    function setFeedback(kind, message) {
      if (!elements.feedbackEl) {
        return;
      }
      elements.feedbackEl.className = "puzzle-feedback" + (kind ? " " + kind : "");
      elements.feedbackEl.textContent = message;
      elements.feedbackEl.hidden = !message;
    }

    function updateCards() {
      if (!elements.cardsEl) {
        return;
      }
      var cards = elements.cardsEl.querySelectorAll("[data-puzzle-index]");
      cards.forEach(function (card) {
        var idx = parseInt(card.getAttribute("data-puzzle-index"), 10);
        var isCurrent = idx === currentIndex;
        card.classList.toggle("is-active", isCurrent);
        var btn = card.querySelector("button[data-select-puzzle]");
        if (btn) {
          btn.setAttribute("aria-pressed", isCurrent ? "true" : "false");
        }
      });
    }

    function updatePanel() {
      var p = activePuzzle();

      if (elements.progressEl) {
        elements.progressEl.textContent = "Puzzle " + (currentIndex + 1) + " of " + PUZZLES.length;
      }
      if (elements.difficultyEl) {
        elements.difficultyEl.textContent = p.difficulty;
      }
      if (elements.titleEl) {
        elements.titleEl.textContent = p.title;
      }
      if (elements.instructionsEl) {
        elements.instructionsEl.textContent =
          "Find checkmate in one move for " + p.side + ". Select a piece, then choose its target square.";
      }
      if (elements.sideEl) {
        var dotCls = p.side === "White" ? "w" : "b";
        elements.sideEl.classList.toggle("is-solved", solved);
        elements.sideEl.innerHTML = solved
          ? '<span class="turn-dot ' + dotCls + '" aria-hidden="true"></span><span>Checkmate! ' + p.side + " wins</span>"
          : '<span class="turn-dot ' + dotCls + '" aria-hidden="true"></span><span>' + p.side + " to move</span>";
      }
      if (elements.hintBox) {
        var showHintBox = hintShown && !solved;
        elements.hintBox.hidden = !showHintBox;
        elements.hintBox.textContent = showHintBox ? "Hint: " + p.hint : "";
      }
      if (elements.hintBtn) {
        elements.hintBtn.setAttribute("aria-expanded", hintShown && !solved ? "true" : "false");
        elements.hintBtn.disabled = solved;
      }
      if (elements.explanationBox) {
        elements.explanationBox.hidden = !solved;
        elements.explanationBox.innerHTML = solved
          ? "<strong>Solution (" + p.san + "):</strong> " + p.explanation
          : "";
      }

      updateCards();
    }

    function statusText() {
      var p = activePuzzle();
      if (solved) {
        return "Checkmate! " + p.side + " wins (" + p.san + ").";
      }
      if (wrongAttempt) {
        return "Incorrect move – click Retry to restore the puzzle.";
      }
      return p.side + " to move – find checkmate in 1.";
    }

    function draw() {
      var moves = sel && !solved && !wrongAttempt ? game.moves({ square: sel, verbose: true }) : [];
      var targets = {};
      moves.forEach(function (m) {
        targets[m.to] = 1;
      });

      var board = game.board();
      var html = "";
      var isLocked = solved || wrongAttempt;

      boardEl.classList.toggle("is-locked", isLocked);

      for (var r = 0; r < 8; r++) {
        for (var c = 0; c < 8; c++) {
          var sq = FILES[c] + (8 - r);
          var piece = board[r][c];
          var cls = "sq " + ((r + c) % 2 ? "d" : "l");

          if (lastMove && (sq === lastMove.from || sq === lastMove.to)) {
            cls += " mv";
          }
          if (sq === sel) {
            cls += " sel";
          }
          if (targets[sq]) {
            cls += piece ? " cap" : " t";
          }

          var isCheckedKing = piece && piece.type === "k" && piece.color === game.turn() && game.in_check();
          if (isCheckedKing) {
            cls += " chk";
          }

          var label = sq + ", " + (piece ? (piece.color === "w" ? "white " : "black ") + NAMES[piece.type] : "empty");
          if (sq === sel) {
            label += ", selected";
          }
          if (targets[sq]) {
            label += piece ? ", legal capture" : ", legal move";
          }
          if (isCheckedKing) {
            label += ", in check";
          }

          html +=
            '<button type="button" class="' + cls + '" data-s="' + sq + '" aria-label="' + label + '"' + (isLocked ? " disabled" : "") + ">" +
            (c === 0 ? '<span class="co r">' + (8 - r) + "</span>" : "") +
            (r === 7 ? '<span class="co f">' + FILES[c] + "</span>" : "") +
            (piece ? '<span class="pc ' + piece.color + '">' + GLYPHS[piece.type] + "</span>" : "") +
            "</button>";
        }
      }

      boardEl.innerHTML = html;
      statusEl.textContent = statusText();
    }

    function loadPuzzle(index, scrollIntoView) {
      if (index < 0 || index >= PUZZLES.length) {
        return false;
      }

      currentIndex = index;
      var p = activePuzzle();
      var loaded = game.load(p.fen);
      if (!loaded) {
        setFeedback("is-err", "Could not load this puzzle position.");
        return false;
      }

      sel = null;
      lastMove = null;
      solved = false;
      wrongAttempt = false;
      hintShown = false;

      setFeedback("", "");
      updatePanel();
      draw();

      if (scrollIntoView && window.innerWidth < 900 && elements.panelEl) {
        elements.panelEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }

      return true;
    }

    function tryMove(fromSq, toSq) {
      if (solved || wrongAttempt) {
        return { accepted: false, reason: "locked" };
      }

      var p = activePuzzle();
      var move = game.move({ from: fromSq, to: toSq, promotion: "q" });

      if (!move) {
        setFeedback("is-info", "That move is not legal. Tap a highlighted square.");
        return { accepted: false, reason: "illegal" };
      }

      sel = null;
      lastMove = { from: move.from, to: move.to };

      var isExpectedMove = move.from === p.from && move.to === p.to;
      var isMate = game.in_checkmate();

      if (isExpectedMove && isMate) {
        solved = true;
        hintShown = false;
        setFeedback("is-ok", "Correct! " + move.san + " is checkmate.");
        updatePanel();
        draw();
        return { accepted: true, correct: true, checkmate: true, san: move.san };
      }

      wrongAttempt = true;
      setFeedback(
        "is-err",
        "Incorrect move (" + move.san + "). That does not solve the puzzle. Click Retry to try again."
      );
      updatePanel();
      draw();
      return { accepted: true, correct: false, checkmate: isMate, san: move.san };
    }

    function retry() {
      return loadPuzzle(currentIndex, false);
    }

    function nextPuzzle() {
      var nextIdx = (currentIndex + 1) % PUZZLES.length;
      return loadPuzzle(nextIdx, false);
    }

    function showHint() {
      hintShown = true;
      updatePanel();
    }

    boardEl.addEventListener("click", function (event) {
      var target = event.target.closest(".sq");
      if (!target || solved || wrongAttempt) {
        return;
      }

      var sq = target.dataset.s;
      var legalFromSel = sel
        ? game.moves({ square: sel, verbose: true }).some(function (m) {
            return m.to === sq;
          })
        : false;

      if (legalFromSel) {
        tryMove(sel, sq);
        return;
      }

      var piece = game.get(sq);
      if (piece && piece.color === game.turn()) {
        sel = sq === sel ? null : sq;
        draw();
        return;
      }

      if (sel) {
        sel = null;
        setFeedback("is-info", "That move is not legal. Tap a highlighted square.");
        draw();
      }
    });

    if (elements.cardsEl) {
      elements.cardsEl.addEventListener("click", function (event) {
        var btn = event.target.closest("button[data-select-puzzle]");
        if (!btn) {
          return;
        }
        var idx = parseInt(btn.getAttribute("data-select-puzzle"), 10);
        if (!isNaN(idx)) {
          loadPuzzle(idx, true);
        }
      });
    }

    if (elements.hintBtn) {
      elements.hintBtn.addEventListener("click", showHint);
    }
    if (elements.retryBtn) {
      elements.retryBtn.addEventListener("click", retry);
    }
    if (elements.nextBtn) {
      elements.nextBtn.addEventListener("click", nextPuzzle);
    }

    loadPuzzle(0, false);

    return {
      getState: function () {
        return {
          index: currentIndex,
          fen: game.fen(),
          turn: game.turn(),
          solved: solved,
          wrongAttempt: wrongAttempt,
          hintShown: hintShown,
          status: statusText()
        };
      },
      loadPuzzle: loadPuzzle,
      tryMove: tryMove,
      retry: retry,
      nextPuzzle: nextPuzzle,
      showHint: showHint
    };
  }

  function initPuzzlesPage() {
    var boardWrap = document.getElementById("pb");
    if (!boardWrap) {
      return null;
    }

    var controller = createPuzzleController({
      boardWrap: boardWrap,
      panelEl: document.getElementById("puzzle-panel"),
      cardsEl: document.getElementById("puzzle-list"),
      progressEl: document.getElementById("puzzle-progress"),
      difficultyEl: document.getElementById("puzzle-difficulty"),
      titleEl: document.getElementById("puzzle-title"),
      instructionsEl: document.getElementById("puzzle-instructions"),
      sideEl: document.getElementById("puzzle-side"),
      feedbackEl: document.getElementById("puzzle-feedback"),
      hintBox: document.getElementById("puzzle-hint-box"),
      explanationBox: document.getElementById("puzzle-explanation"),
      hintBtn: document.getElementById("puzzle-hint"),
      retryBtn: document.getElementById("puzzle-retry"),
      nextBtn: document.getElementById("puzzle-next")
    });

    window.LearnChess = window.LearnChess || {};
    window.LearnChess.puzzleController = controller;
    return controller;
  }

  document.addEventListener("DOMContentLoaded", initPuzzlesPage);

  window.LearnChess = window.LearnChess || {};
  window.LearnChess.PUZZLES = PUZZLES;
  window.LearnChess.createPuzzleController = createPuzzleController;
})();

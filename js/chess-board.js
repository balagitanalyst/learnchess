(function () {
  "use strict";

  var GLYPHS = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟\uFE0E" };
  var NAMES = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };
  var FILES = "abcdefgh";
  var START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

  function normalizeMove(move) {
    if (!move || typeof move.from !== "string" || typeof move.to !== "string") {
      return null;
    }
    return { from: move.from, to: move.to };
  }

  function Board(el, fen, options) {
    if (!el) {
      return null;
    }

    if (typeof window.Chess !== "function") {
      el.innerHTML = '<div class="card"><h3>Could not load the chess engine</h3><p>Please check that local chess.js is loaded and reload the page.</p></div>';
      return null;
    }

    options = options || {};

    var showControls = options.showControls !== false;
    var highlightLastMove = options.highlightLastMove !== false;
    var isLocked = Boolean(options.locked);
    var onMove = typeof options.onMove === "function" ? options.onMove : null;
    var onUndo = typeof options.onUndo === "function" ? options.onUndo : null;
    var onReset = typeof options.onReset === "function" ? options.onReset : null;

    var initialFen = fen || START_FEN;
    var game = new window.Chess();
    if (fen && !game.load(fen)) {
      el.innerHTML = '<div class="card"><h3>Could not load board position</h3><p>The requested chess position is invalid.</p></div>';
      return null;
    }

    var sel = null;
    var lastMove = null;

    el.innerHTML =
      '<div class="board" role="group" aria-label="Chessboard"></div>' +
      '<p class="st" role="status" aria-live="polite"></p>' +
      (showControls
        ? '<div class="bc">' +
            '<button type="button" class="btn s" data-a="u">Undo move</button>' +
            '<button type="button" class="btn s" data-a="r">Reset board</button>' +
          "</div>"
        : "");

    var boardEl = el.querySelector(".board");
    var statusEl = el.querySelector(".st");
    var controlsEl = el.querySelector(".bc");

    function status() {
      var side = game.turn() === "w" ? "White" : "Black";
      var other = side === "White" ? "Black" : "White";

      if (game.in_checkmate()) {
        return "Checkmate! " + other + " wins.";
      }
      if (game.in_stalemate()) {
        return "Stalemate – a draw.";
      }
      if (game.in_draw()) {
        return "The game is a draw.";
      }
      return game.in_check() ? side + " to move – in check!" : side + " to move.";
    }

    function draw() {
      var moves = sel && !isLocked && !game.game_over()
        ? game.moves({ square: sel, verbose: true })
        : [];
      var targets = {};
      moves.forEach(function (m) {
        targets[m.to] = 1;
      });

      var board = game.board();
      var html = "";
      var disableSquares = isLocked || game.game_over();

      boardEl.classList.toggle("is-locked", isLocked);
      boardEl.setAttribute("aria-disabled", isLocked ? "true" : "false");

      for (var r = 0; r < 8; r++) {
        for (var c = 0; c < 8; c++) {
          var sq = FILES[c] + (8 - r);
          var piece = board[r][c];
          var cls = "sq " + ((r + c) % 2 ? "d" : "l");
          var isLastMoveSq = highlightLastMove && lastMove && (sq === lastMove.from || sq === lastMove.to);

          if (isLastMoveSq) {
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
      statusEl.textContent = status();
      boardEl.dataset.disabled = disableSquares ? "true" : "false";
    }

    function load(newFen) {
      if (typeof newFen !== "string" || !newFen.trim()) {
        return false;
      }
      if (!game.load(newFen)) {
        return false;
      }
      initialFen = newFen;
      sel = null;
      lastMove = null;
      draw();
      return true;
    }

    function lock() {
      isLocked = true;
      sel = null;
      draw();
    }

    function unlock() {
      isLocked = false;
      draw();
    }

    function setLastMove(move) {
      lastMove = normalizeMove(move);
      draw();
      return lastMove ? { from: lastMove.from, to: lastMove.to } : null;
    }

    function getState() {
      return {
        fen: game.fen(),
        initialFen: initialFen,
        turn: game.turn(),
        locked: isLocked,
        selected: sel,
        lastMove: lastMove ? { from: lastMove.from, to: lastMove.to } : null,
        inCheck: game.in_check(),
        inCheckmate: game.in_checkmate(),
        inStalemate: game.in_stalemate(),
        inDraw: game.in_draw(),
        gameOver: game.game_over(),
        history: game.history()
      };
    }

    boardEl.addEventListener("click", function (event) {
      var target = event.target.closest(".sq");
      if (!target || isLocked || game.game_over()) {
        return;
      }

      var sq = target.dataset.s;
      var legal = sel
        ? game.moves({ square: sel, verbose: true }).some(function (m) {
            return m.to === sq;
          })
        : false;

      if (legal) {
        var move = game.move({ from: sel, to: sq, promotion: "q" });
        sel = null;

        if (move) {
          var prevLastMove = lastMove;
          lastMove = highlightLastMove ? { from: move.from, to: move.to } : null;

          if (onMove) {
            var accepted = onMove(move, game);
            if (accepted === false) {
              game.undo();
              lastMove = prevLastMove;
            }
          }
        }
      } else {
        var piece = game.get(sq);
        sel = piece && piece.color === game.turn() && sq !== sel ? sq : null;
      }

      draw();
    });

    if (controlsEl) {
      controlsEl.addEventListener("click", function (event) {
        var btn = event.target.closest("[data-a]");
        if (!btn) {
          return;
        }

        var action = btn.dataset.a;
        if (action === "u") {
          var undone = game.undo();
          sel = null;
          if (undone) {
            var hist = game.history({ verbose: true });
            lastMove = highlightLastMove && hist.length
              ? { from: hist[hist.length - 1].from, to: hist[hist.length - 1].to }
              : null;
            draw();
            if (onUndo) {
              onUndo(game);
            }
          } else {
            draw();
          }
        } else if (action === "r") {
          game.load(initialFen);
          sel = null;
          lastMove = null;
          draw();
          if (onReset) {
            onReset(game);
          }
        }
      });
    }

    draw();

    return {
      load: load,
      lock: lock,
      unlock: unlock,
      setLastMove: setLastMove,
      getState: getState,
      redraw: draw
    };
  }

  document.addEventListener("DOMContentLoaded", function () {
    var autoBoards = document.querySelectorAll("[data-chess-board]");
    if (autoBoards.length) {
      autoBoards.forEach(function (el) {
        Board(el, el.getAttribute("data-fen") || undefined);
      });
      return;
    }

    var homeBoard = document.getElementById("hb");
    if (homeBoard) {
      Board(homeBoard);
    }
  });

  window.Board = Board;
  window.LearnChess = window.LearnChess || {};
  window.LearnChess.Board = Board;
})();

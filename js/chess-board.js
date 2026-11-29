(function () {
  "use strict";

  var GLYPHS = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟\uFE0E" };
  var NAMES = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };
  var FILES = "abcdefgh";
  var START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

  function Board(el, fen) {
    if (!el) {
      return null;
    }

    if (typeof window.Chess !== "function") {
      el.innerHTML = '<div class="card"><h3>Could not load the chess engine</h3><p>Please check that local chess.js is loaded and reload the page.</p></div>';
      return null;
    }

    var initialFen = fen || START_FEN;
    var game = new window.Chess(fen || undefined);
    var sel = null;

    el.innerHTML =
      '<div class="board" role="group" aria-label="Chessboard"></div>' +
      '<p class="st" role="status" aria-live="polite"></p>' +
      '<div class="bc">' +
        '<button type="button" class="btn s" data-a="u">Undo move</button>' +
        '<button type="button" class="btn s" data-a="r">Reset board</button>' +
      "</div>";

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
      var moves = sel ? game.moves({ square: sel, verbose: true }) : [];
      var targets = {};
      moves.forEach(function (m) {
        targets[m.to] = 1;
      });

      var board = game.board();
      var html = "";

      for (var r = 0; r < 8; r++) {
        for (var c = 0; c < 8; c++) {
          var sq = FILES[c] + (8 - r);
          var piece = board[r][c];
          var cls = "sq " + ((r + c) % 2 ? "d" : "l");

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
            '<button type="button" class="' + cls + '" data-s="' + sq + '" aria-label="' + label + '">' +
            (c === 0 ? '<span class="co r">' + (8 - r) + "</span>" : "") +
            (r === 7 ? '<span class="co f">' + FILES[c] + "</span>" : "") +
            (piece ? '<span class="pc ' + piece.color + '">' + GLYPHS[piece.type] + "</span>" : "") +
            "</button>";
        }
      }

      boardEl.innerHTML = html;
      statusEl.textContent = status();
    }

    boardEl.addEventListener("click", function (event) {
      var target = event.target.closest(".sq");
      if (!target || game.game_over()) {
        return;
      }

      var sq = target.dataset.s;
      var legal = sel
        ? game.moves({ square: sel, verbose: true }).some(function (m) {
            return m.to === sq;
          })
        : false;

      if (legal) {
        game.move({ from: sel, to: sq, promotion: "q" });
        sel = null;
      } else {
        var piece = game.get(sq);
        sel = piece && piece.color === game.turn() && sq !== sel ? sq : null;
      }

      draw();
    });

    controlsEl.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-a]");
      if (!btn) {
        return;
      }

      var action = btn.dataset.a;
      if (action === "u") {
        game.undo();
      } else if (action === "r") {
        game.load(initialFen);
      }
      sel = null;
      draw();
    });

    draw();

    return {
      game: game,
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

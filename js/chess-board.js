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

  function sanitizePieceMarkup(html) {
    if (typeof html !== "string") {
      return "";
    }
    var trimmed = html.trim();
    if (!trimmed) {
      return "";
    }
    return trimmed
      .replace(/<script\b[\s\S]*?<\/script>/gi, "")
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(/javascript:/gi, "");
  }

  function cloneHistoryVerbose(game) {
    return game.history({ verbose: true }).map(function (entry) {
      var copy = {
        color: entry.color,
        from: entry.from,
        to: entry.to,
        flags: entry.flags,
        piece: entry.piece,
        san: entry.san
      };
      if (entry.captured) {
        copy.captured = entry.captured;
      }
      if (entry.promotion) {
        copy.promotion = entry.promotion;
      }
      return copy;
    });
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
    var undoEnabled = options.allowUndo !== false;
    var onMove = typeof options.onMove === "function" ? options.onMove : null;
    var onUndo = typeof options.onUndo === "function" ? options.onUndo : null;
    var onReset = typeof options.onReset === "function" ? options.onReset : null;
    var onPromotion = typeof options.onPromotion === "function" ? options.onPromotion : null;
    var renderPiece = typeof options.renderPiece === "function" ? options.renderPiece : null;

    var initialFen = fen || START_FEN;
    var game = new window.Chess();
    if (fen && !game.load(fen)) {
      el.innerHTML = '<div class="card"><h3>Could not load board position</h3><p>The requested chess position is invalid.</p></div>';
      return null;
    }

    var sel = null;
    var lastMove = null;
    var pendingPromotion = null;
    var statusOverride = null;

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
    var undoBtn = controlsEl && typeof controlsEl.querySelector === "function"
      ? controlsEl.querySelector('[data-a="u"]')
      : null;

    function syncControls() {
      if (!undoBtn) {
        return;
      }
      undoBtn.disabled = !undoEnabled;
      undoBtn.setAttribute("aria-disabled", undoEnabled ? "false" : "true");
    }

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

          var pieceHtml = "";
          if (piece) {
            var customPiece = renderPiece
              ? sanitizePieceMarkup(renderPiece({ type: piece.type, color: piece.color, square: sq }))
              : "";
            pieceHtml = customPiece
              ? '<span class="pc ' + piece.color + '" aria-hidden="true">' + customPiece + "</span>"
              : '<span class="pc ' + piece.color + '">' + GLYPHS[piece.type] + "</span>";
          }

          html +=
            '<button type="button" class="' + cls + '" data-s="' + sq + '" aria-label="' + label + '"' + (isLocked ? " disabled" : "") + ">" +
            (c === 0 ? '<span class="co r">' + (8 - r) + "</span>" : "") +
            (r === 7 ? '<span class="co f">' + FILES[c] + "</span>" : "") +
            pieceHtml +
            "</button>";
        }
      }

      boardEl.innerHTML = html;
      statusEl.textContent = typeof statusOverride === "string" && statusOverride ? statusOverride : status();
      boardEl.dataset.disabled = disableSquares ? "true" : "false";
      syncControls();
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
      pendingPromotion = null;
      statusOverride = null;
      draw();
      return true;
    }

    function lock() {
      isLocked = true;
      sel = null;
      pendingPromotion = null;
      draw();
    }

    function unlock() {
      isLocked = false;
      draw();
    }

    function setUndoEnabled(enabled) {
      undoEnabled = Boolean(enabled);
      syncControls();
      return undoEnabled;
    }

    function setStatusText(text) {
      statusOverride = typeof text === "string" && text.trim() ? text.trim() : null;
      if (statusEl) {
        statusEl.textContent = statusOverride || status();
      }
      return statusOverride;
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
        undoEnabled: undoEnabled,
        selected: sel,
        lastMove: lastMove ? { from: lastMove.from, to: lastMove.to } : null,
        inCheck: game.in_check(),
        inCheckmate: game.in_checkmate(),
        inStalemate: game.in_stalemate(),
        inDraw: game.in_draw(),
        gameOver: game.game_over(),
        history: game.history(),
        historyVerbose: cloneHistoryVerbose(game)
      };
    }

    function commitBoardMove(moveSpec) {
      var move = game.move(moveSpec);
      if (!move) {
        draw();
        return null;
      }
      var prevLastMove = lastMove;
      lastMove = highlightLastMove ? { from: move.from, to: move.to } : null;

      if (onMove) {
        var accepted = onMove(move, game);
        if (accepted === false) {
          game.undo();
          lastMove = prevLastMove;
          draw();
          return null;
        }
      }

      draw();
      return move;
    }

    function performUndo() {
      if (!undoEnabled) {
        return false;
      }
      pendingPromotion = null;
      var undone = game.undo();
      sel = null;
      if (undone) {
        statusOverride = null;
        var hist = game.history({ verbose: true });
        lastMove = highlightLastMove && hist.length
          ? { from: hist[hist.length - 1].from, to: hist[hist.length - 1].to }
          : null;
        draw();
        if (onUndo) {
          onUndo(game);
        }
        return true;
      }
      draw();
      return false;
    }

    boardEl.addEventListener("click", function (event) {
      var target = event.target.closest(".sq");
      if (!target || isLocked || game.game_over() || pendingPromotion) {
        return;
      }

      var sq = target.dataset.s;
      var matchingMoves = sel
        ? game.moves({ square: sel, verbose: true }).filter(function (m) {
            return m.to === sq;
          })
        : [];
      var legal = matchingMoves.length > 0;

      if (legal) {
        var fromSq = sel;
        var isPromotionMove = matchingMoves.some(function (m) {
          return Boolean(m.promotion);
        });

        if (isPromotionMove && onPromotion) {
          var req = {
            from: fromSq,
            to: sq,
            color: game.turn(),
            captured: matchingMoves[0] && matchingMoves[0].captured ? matchingMoves[0].captured : null
          };
          var resolved = false;
          pendingPromotion = req;
          sel = null;
          draw();

          onPromotion({
            from: req.from,
            to: req.to,
            color: req.color,
            captured: req.captured
          }, function choose(pieceType) {
            if (resolved || pendingPromotion !== req) {
              return false;
            }
            resolved = true;
            pendingPromotion = null;
            var isValidPromo = pieceType === "q" || pieceType === "r" || pieceType === "b" || pieceType === "n";
            if (!isValidPromo) {
              draw();
              return false;
            }
            return Boolean(commitBoardMove({ from: req.from, to: req.to, promotion: pieceType }));
          });
          return;
        }

        sel = null;
        commitBoardMove({ from: fromSq, to: sq, promotion: "q" });
        return;
      }

      var piece = game.get(sq);
      sel = piece && piece.color === game.turn() && sq !== sel ? sq : null;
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
          performUndo();
        } else if (action === "r") {
          pendingPromotion = null;
          game.load(initialFen);
          sel = null;
          lastMove = null;
          statusOverride = null;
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
      undo: performUndo,
      setUndoEnabled: setUndoEnabled,
      setStatusText: setStatusText,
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

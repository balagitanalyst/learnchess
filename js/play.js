(function () {
  "use strict";

  function formatMovePairs(history) {
    var pairs = [];
    for (var i = 0; i < history.length; i += 2) {
      pairs.push({
        number: Math.floor(i / 2) + 1,
        white: history[i],
        black: history[i + 1] || ""
      });
    }
    return pairs;
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function snapshotFromGame(game) {
    return {
      fen: game.fen(),
      turn: game.turn(),
      inCheck: game.in_check(),
      inCheckmate: game.in_checkmate(),
      inStalemate: game.in_stalemate(),
      inDraw: game.in_draw(),
      gameOver: game.game_over(),
      history: game.history()
    };
  }

  function describeSpecialEvent(move) {
    if (!move || typeof move.flags !== "string") {
      return "";
    }
    if (move.flags.indexOf("k") !== -1) {
      return "Kingside castling (" + move.san + ").";
    }
    if (move.flags.indexOf("q") !== -1) {
      return "Queenside castling (" + move.san + ").";
    }
    if (move.flags.indexOf("e") !== -1) {
      return "En passant capture (" + move.san + ").";
    }
    if (move.flags.indexOf("p") !== -1) {
      return "Pawn promoted to Queen (" + move.san + ").";
    }
    return "";
  }

  function initPlayPage() {
    var boardHost = document.getElementById("play-board");
    if (!boardHost || typeof window.Board !== "function") {
      return null;
    }

    var turnEl = document.getElementById("play-turn");
    var countEl = document.getElementById("play-move-count");
    var noticeEl = document.getElementById("play-move-notice");
    var movesEl = document.getElementById("play-moves");

    var lastSpecialNotice = "";

    function renderPanel(state) {
      if (!state) {
        return;
      }

      if (turnEl) {
        var dot = state.turn === "b" ? "b" : "w";
        var label = state.turn === "b" ? "Black to move" : "White to move";
        if (state.inCheckmate) {
          var winner = state.turn === "b" ? "White" : "Black";
          dot = state.turn === "b" ? "w" : "b";
          label = "Checkmate · " + winner + " wins";
        } else if (state.inStalemate) {
          label = "Stalemate · Draw";
        } else if (state.inDraw) {
          label = "Game drawn";
        } else if (state.inCheck) {
          label += " (in check)";
        }

        turnEl.innerHTML =
          '<span class="turn-dot ' + dot + '" aria-hidden="true"></span>' +
          "<span>" + escapeHtml(label) + "</span>";
      }

      if (countEl) {
        var plies = Array.isArray(state.history) ? state.history.length : 0;
        countEl.textContent = plies + (plies === 1 ? " half-move" : " half-moves");
      }

      if (noticeEl) {
        if (state.inCheckmate) {
          var mateWinner = state.turn === "b" ? "White" : "Black";
          noticeEl.hidden = false;
          noticeEl.className = "puzzle-feedback is-ok";
          noticeEl.textContent = "Checkmate! " + mateWinner + " wins the game. Use Undo move to step back or Reset board to start a new game.";
        } else if (state.inStalemate) {
          noticeEl.hidden = false;
          noticeEl.className = "puzzle-feedback is-ok";
          noticeEl.textContent = "Stalemate — " + (state.turn === "b" ? "Black" : "White") + " has no legal moves and is not in check, so the game ends in a draw.";
        } else if (state.inDraw) {
          noticeEl.hidden = false;
          noticeEl.className = "puzzle-feedback is-ok";
          noticeEl.textContent = "Draw by chess rules (insufficient material, threefold repetition, or fifty-move rule).";
        } else if (lastSpecialNotice) {
          noticeEl.hidden = false;
          noticeEl.className = "puzzle-box";
          noticeEl.textContent = lastSpecialNotice;
        } else {
          noticeEl.hidden = true;
          noticeEl.className = "puzzle-feedback";
          noticeEl.textContent = "";
        }
      }

      if (movesEl) {
        var history = Array.isArray(state.history) ? state.history : [];
        if (!history.length) {
          movesEl.innerHTML = '<p class="small">No moves played yet. Select a white piece (for example e2 to e4) to start the game.</p>';
        } else {
          var pairs = formatMovePairs(history);
          movesEl.innerHTML =
            '<ol class="play-moves-list">' +
            pairs.map(function (pair) {
              return "<li>" + escapeHtml(pair.white) + (pair.black ? " " + escapeHtml(pair.black) : "") + "</li>";
            }).join("") +
            "</ol>";
        }
      }
    }

    var boardCtrl = window.Board(boardHost, undefined, {
      showControls: true,
      highlightLastMove: true,
      onMove: function (move, game) {
        lastSpecialNotice = describeSpecialEvent(move);
        renderPanel(snapshotFromGame(game));
        return true;
      },
      onUndo: function (game) {
        lastSpecialNotice = "";
        renderPanel(snapshotFromGame(game));
      },
      onReset: function (game) {
        lastSpecialNotice = "";
        renderPanel(snapshotFromGame(game));
      }
    });

    if (boardCtrl) {
      renderPanel(boardCtrl.getState());
    }

    var api = {
      getState: function () {
        return boardCtrl ? boardCtrl.getState() : null;
      },
      sync: function () {
        if (boardCtrl) {
          renderPanel(boardCtrl.getState());
        }
      }
    };

    window.LearnChess = window.LearnChess || {};
    window.LearnChess.playController = api;
    return api;
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading" && typeof document.addEventListener === "function") {
      document.addEventListener("DOMContentLoaded", initPlayPage);
    } else {
      initPlayPage();
    }
  }
})();

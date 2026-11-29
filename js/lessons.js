(function () {
  "use strict";

  var PIECES = [
    ["p", "♟\uFE0E", "Pawn", "Moves forward one square (two from its start) and captures diagonally."],
    ["r", "♜", "Rook", "Slides any number of squares in straight lines: up, down, left or right."],
    ["n", "♞", "Knight", "Jumps in an L-shape and is the only piece that can jump over others."],
    ["b", "♝", "Bishop", "Slides diagonally any number of squares and stays on one square colour."],
    ["q", "♛", "Queen", "Combines rook and bishop: the most powerful piece on the board."],
    ["k", "♚", "King", "Moves one square in any direction. Protect it: checkmate ends the game."]
  ];

  function getPieceDemoFen(pieceKey) {
    return pieceKey === "k"
      ? "4k3/8/8/8/3K4/8/8/R7 w - - 0 1"
      : "4k3/8/8/8/3" + pieceKey.toUpperCase() + "4/8/8/R3K3 w - - 0 1";
  }

  function renderPieceCards(container) {
    if (container.children.length) {
      return;
    }
    container.innerHTML = PIECES.map(function (p) {
      return (
        '<div class="card">' +
        '<span class="sym" aria-hidden="true">' + p[1] + "</span> " +
        '<h3 style="display:inline">' + p[2] + "</h3>" +
        "<p>" + p[3] + "</p>" +
        '<div class="bar"><i style="width:0"></i></div>' +
        '<p class="small">Full lesson: coming soon</p>' +
        '<button type="button" class="btn s" data-p="' + p[0] + '" aria-label="Learn more: try ' + p[2] + ' on the board" aria-pressed="false">Learn More: try it on the board</button>' +
        "</div>"
      );
    }).join("");
  }

  function initLessons() {
    var cardsEl = document.getElementById("pc");
    var boardEl = document.getElementById("db");
    var titleEl = document.getElementById("dt");

    if (!cardsEl || !boardEl || !titleEl) {
      return;
    }

    renderPieceCards(cardsEl);

    function show(pieceKey, scrollIntoView) {
      var match = PIECES.filter(function (p) {
        return p[0] === pieceKey;
      })[0];

      if (!match) {
        return;
      }

      titleEl.textContent = "Demo board: " + match[2] + " (on d4 – tap it)";

      var buttons = cardsEl.querySelectorAll("[data-p]");
      buttons.forEach(function (button) {
        button.setAttribute("aria-pressed", button.dataset.p === pieceKey ? "true" : "false");
      });

      if (typeof window.Board === "function") {
        window.Board(boardEl, getPieceDemoFen(pieceKey));
      }

      if (scrollIntoView && window.innerWidth < 900) {
        var demoCard = titleEl.closest(".card") || boardEl;
        demoCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }

    show("n", false);

    cardsEl.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-p]");
      if (!btn) {
        return;
      }
      show(btn.dataset.p, true);
    });
  }

  document.addEventListener("DOMContentLoaded", initLessons);

  window.LearnChess = window.LearnChess || {};
  window.LearnChess.PIECES = PIECES;
})();

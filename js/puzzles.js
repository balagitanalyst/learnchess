(function () {
  "use strict";

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function createPuzzleController() {
    var root = window.LearnChess || {};
    var PUZZLES = Array.isArray(root.PUZZLES) ? root.PUZZLES : [];
    var ChallengeEngine = root.ChallengeEngine;
    var ProgressStore = root.ProgressStore;

    var boardWrap = document.getElementById("pb");
    var panelEl = document.getElementById("puzzle-panel");
    var listEl = document.getElementById("puzzle-list");
    var filterEl = document.getElementById("puzzle-categories");
    var overallProgressEl = document.getElementById("puzzle-overall-progress");
    var progressEl = document.getElementById("puzzle-progress");
    var categoryEl = document.getElementById("puzzle-category");
    var difficultyEl = document.getElementById("puzzle-difficulty");
    var titleEl = document.getElementById("puzzle-title");
    var sideEl = document.getElementById("puzzle-side");
    var instructionsEl = document.getElementById("puzzle-instructions");
    var feedbackEl = document.getElementById("puzzle-feedback");
    var hintBoxEl = document.getElementById("puzzle-hint-box");
    var explanationEl = document.getElementById("puzzle-explanation");
    var guideLinkEl = document.getElementById("puzzle-guide-link");
    var hintBtn = document.getElementById("puzzle-hint");
    var retryBtn = document.getElementById("puzzle-retry");
    var nextBtn = document.getElementById("puzzle-next");

    if (!boardWrap || !titleEl || !sideEl || !PUZZLES.length || !ChallengeEngine) {
      return null;
    }

    var engine = null;
    var activeCategory = "all";

    function getCompletedIds() {
      if (ProgressStore && typeof ProgressStore.getCompletedPuzzles === "function") {
        return ProgressStore.getCompletedPuzzles();
      }
      return engine ? engine.getState().completedIds || [] : [];
    }

    function updateOverallProgress() {
      if (!overallProgressEl) {
        return;
      }
      var ids = PUZZLES.map(function (p) { return p.id; });
      if (ProgressStore && typeof ProgressStore.getPuzzleProgress === "function") {
        var prog = ProgressStore.getPuzzleProgress(ids);
        overallProgressEl.textContent =
          prog.completed + " of " + prog.total + " puzzles solved (" + prog.percentage + "%)";
        return;
      }
      var solvedCount = getCompletedIds().length;
      overallProgressEl.textContent = solvedCount + " of " + PUZZLES.length + " puzzles solved";
    }

    function getCategoryLabel(puzzle) {
      return puzzle.categoryLabel || puzzle.category || "Checkmate in 1";
    }

    function renderDynamicCardList(activeIndex, solvedSet) {
      if (!listEl) {
        return;
      }
      listEl.innerHTML = PUZZLES.map(function (puzzle, idx) {
        var isActive = idx === activeIndex;
        var isSolved = solvedSet.indexOf(puzzle.id) !== -1;
        var cat = puzzle.category || "checkmate-in-1";
        var isHidden = activeCategory !== "all" && cat !== activeCategory;
        return (
          '<div class="card puzzle-card' + (isActive ? " is-active" : "") + (isSolved ? " is-solved" : "") + '" data-puzzle-index="' + idx + '" data-category="' + escapeHtml(cat) + '"' + (isHidden ? " hidden" : "") + ">" +
            '<div class="puzzle-card-meta">' +
              '<span class="badge">' + escapeHtml(puzzle.difficulty) + "</span>" +
              '<span class="badge is-solved" data-puzzle-status' + (isSolved ? "" : " hidden") + ">Solved</span>" +
            "</div>" +
            "<h2>" + escapeHtml(puzzle.title) + "</h2>" +
            "<p>" + escapeHtml(puzzle.side) + " to move · " + escapeHtml(getCategoryLabel(puzzle)) + "</p>" +
            '<button type="button" class="btn s puzzle-card-btn" data-select-puzzle="' + idx + '" aria-label="Load Puzzle ' + (idx + 1) + ": " + escapeHtml(puzzle.title) + '" aria-pressed="' + (isActive ? "true" : "false") + '">Play Puzzle ' + (idx + 1) + "</button>" +
          "</div>"
        );
      }).join("");
    }

    function applyCategoryFilter(cat) {
      activeCategory = cat || "all";
      if (filterEl && typeof filterEl.querySelectorAll === "function") {
        var filterBtns = filterEl.querySelectorAll("[data-category-filter]");
        for (var i = 0; i < filterBtns.length; i++) {
          var btnCat = filterBtns[i].getAttribute("data-category-filter");
          var pressed = btnCat === activeCategory;
          filterBtns[i].classList.toggle("active", pressed);
          filterBtns[i].setAttribute("aria-pressed", pressed ? "true" : "false");
        }
      }
      if (!listEl) {
        return;
      }
      var cards = listEl.querySelectorAll(".puzzle-card");
      for (var j = 0; j < cards.length; j++) {
        var card = cards[j];
        var p = PUZZLES[j];
        var cardCat = card.getAttribute("data-category") || (p && p.category) || "checkmate-in-1";
        card.hidden = activeCategory !== "all" && cardCat !== activeCategory;
      }
    }

    function updateCardStates(activeIndex) {
      if (!listEl) {
        return;
      }
      var solvedIds = getCompletedIds();
      var cards = listEl.querySelectorAll(".puzzle-card");
      if (!cards || cards.length !== PUZZLES.length) {
        renderDynamicCardList(activeIndex, solvedIds);
        return;
      }

      for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        var puzzle = PUZZLES[i];
        var isActive = i === activeIndex;
        var isSolved = puzzle ? solvedIds.indexOf(puzzle.id) !== -1 : false;

        card.classList.toggle("is-active", isActive);
        card.classList.toggle("is-solved", isSolved);

        var btn = card.querySelector("[data-select-puzzle]");
        if (btn) {
          btn.setAttribute("aria-pressed", isActive ? "true" : "false");
        }
        var statusEl = card.querySelector("[data-puzzle-status]");
        if (statusEl) {
          statusEl.hidden = !isSolved;
        }
      }
    }

    function renderTurnState(puzzle, isSolved) {
      var dotClass = puzzle.side === "White" ? "w" : "b";
      if (isSolved) {
        var winText = puzzle.requireCheckmate
          ? "Checkmate! " + escapeHtml(puzzle.side) + " wins"
          : "Solved! Best move found for " + escapeHtml(puzzle.side);
        sideEl.innerHTML =
          '<span class="turn-dot ' + dotClass + '" aria-hidden="true"></span>' +
          "<span>" + winText + "</span>";
        sideEl.classList.add("is-solved");
      } else {
        sideEl.innerHTML =
          '<span class="turn-dot ' + dotClass + '" aria-hidden="true"></span>' +
          "<span>" + escapeHtml(puzzle.side) + " to move</span>";
        sideEl.classList.remove("is-solved");
      }
    }

    function renderFeedback(kind, message) {
      if (!feedbackEl) {
        return;
      }
      feedbackEl.classList.add("puzzle-feedback");
      feedbackEl.classList.remove("is-ok", "is-err", "is-info");
      if (kind === "ok") feedbackEl.classList.add("is-ok");
      else if (kind === "err") feedbackEl.classList.add("is-err");
      else if (kind === "info") feedbackEl.classList.add("is-info");
      feedbackEl.textContent = message || "";
      feedbackEl.hidden = !message;
    }

    function renderHintAndExplanation(puzzle, state) {
      if (hintBoxEl) {
        if (state.solved || !state.hintShown) {
          hintBoxEl.hidden = true;
          hintBoxEl.textContent = "";
        } else {
          hintBoxEl.hidden = false;
          hintBoxEl.textContent = puzzle.hint;
        }
      }
      if (hintBtn) {
        hintBtn.disabled = state.solved;
        hintBtn.setAttribute("aria-expanded", !state.solved && state.hintShown ? "true" : "false");
      }
      if (explanationEl) {
        if (state.solved && puzzle.explanation) {
          explanationEl.hidden = false;
          explanationEl.innerHTML = "<strong>Solution:</strong> " + escapeHtml(puzzle.explanation);
        } else {
          explanationEl.hidden = true;
          explanationEl.textContent = "";
        }
      }
      if (guideLinkEl) {
        if (puzzle.guideUrl && puzzle.guideLabel) {
          guideLinkEl.hidden = false;
          guideLinkEl.innerHTML =
            'Related guide: <a href="' + escapeHtml(puzzle.guideUrl) + '">' + escapeHtml(puzzle.guideLabel) + "</a>";
        } else {
          guideLinkEl.hidden = true;
          guideLinkEl.textContent = "";
        }
      }
    }

    function renderState(state) {
      var idx = typeof state.index === "number" && state.index >= 0 && state.index < PUZZLES.length
        ? state.index
        : 0;
      var puzzle = PUZZLES[idx];

      if (progressEl) {
        progressEl.textContent = "Puzzle " + (idx + 1) + " of " + PUZZLES.length;
      }
      if (categoryEl) {
        categoryEl.textContent = getCategoryLabel(puzzle);
      }
      if (difficultyEl) {
        difficultyEl.textContent = puzzle.difficulty;
      }
      titleEl.textContent = puzzle.title;
      if (instructionsEl) {
        instructionsEl.textContent = puzzle.instruction;
      }

      renderTurnState(puzzle, state.solved);
      renderFeedback(state.feedbackKind, state.feedbackMessage);
      renderHintAndExplanation(puzzle, state);
      updateCardStates(idx);
      updateOverallProgress();
    }

    engine = ChallengeEngine.create({
      challenges: PUZZLES,
      boardEl: boardWrap,
      boardOptions: {
        showControls: false,
        highlightLastMove: true
      },
      rollbackOnWrongMove: false,
      autoStart: false,
      onSolved: function (ch) {
        if (ProgressStore && typeof ProgressStore.markPuzzleComplete === "function") {
          ProgressStore.markPuzzleComplete(ch.id);
        }
      },
      onStateChange: renderState
    });

    function selectPuzzle(index, opts) {
      var safeIdx = ((index % PUZZLES.length) + PUZZLES.length) % PUZZLES.length;
      engine.loadChallenge(safeIdx);
      if (opts && opts.scroll && panelEl && window.innerWidth < 900 && panelEl.scrollIntoView) {
        panelEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    if (hintBtn) {
      hintBtn.addEventListener("click", function () {
        engine.toggleHint();
      });
    }

    if (retryBtn) {
      retryBtn.addEventListener("click", function () {
        engine.retry();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        var current = engine.getState().index;
        selectPuzzle((current + 1) % PUZZLES.length);
      });
    }

    if (filterEl) {
      filterEl.addEventListener("click", function (e) {
        var btn = e.target && typeof e.target.closest === "function"
          ? e.target.closest("[data-category-filter]")
          : null;
        if (!btn) {
          return;
        }
        applyCategoryFilter(btn.getAttribute("data-category-filter"));
      });
    }

    if (listEl) {
      listEl.addEventListener("click", function (e) {
        var btn = e.target && typeof e.target.closest === "function"
          ? e.target.closest("[data-select-puzzle]")
          : null;
        if (!btn) {
          return;
        }
        var idx = parseInt(btn.getAttribute("data-select-puzzle"), 10);
        if (!isNaN(idx)) {
          selectPuzzle(idx, { scroll: true });
        }
      });
    }

    selectPuzzle(0);

    return {
      selectPuzzle: selectPuzzle,
      filterCategory: applyCategoryFilter,
      tryMove: function (from, to, promotion) {
        var currentState = engine.getState();
        var puzzle = PUZZLES[currentState.index];
        var res = engine.submitMove({ from: from, to: to, promotion: promotion || "q" });
        if (!res.accepted) {
          return {
            correct: false,
            checkmate: false,
            reason: res.reason
          };
        }
        return {
          correct: Boolean(res.valid),
          checkmate: Boolean(res.valid && puzzle && puzzle.requireCheckmate),
          san: res.san,
          reason: res.valid ? "solved" : "wrong_move"
        };
      },
      retry: function () {
        return engine.retry();
      },
      toggleHint: function () {
        return engine.toggleHint();
      },
      getState: function () {
        var st = engine.getState();
        var puzzle = PUZZLES[st.index] || PUZZLES[0];
        return {
          index: st.index,
          total: st.total,
          puzzle: puzzle,
          categoryFilter: activeCategory,
          solved: st.solved,
          wrongAttempt: st.wrongAttempt,
          hintShown: st.hintShown,
          feedbackKind: st.feedbackKind,
          feedbackMessage: st.feedbackMessage,
          fen: st.boardState ? st.boardState.fen : puzzle.fen,
          lastMove: st.boardState ? st.boardState.lastMove : null,
          solvedIds: getCompletedIds()
        };
      }
    };
  }

  window.LearnChess = window.LearnChess || {};
  window.LearnChess.createPuzzleController = createPuzzleController;

  document.addEventListener("DOMContentLoaded", function () {
    window.LearnChess.puzzleController = createPuzzleController();
  });
})();

(function () {
  "use strict";

  function initLessons() {
    var data = window.LearnChess && window.LearnChess.LESSONS_DATA;
    var ChallengeEngine = window.LearnChess && window.LearnChess.ChallengeEngine;
    var ProgressStore = window.LearnChess && window.LearnChess.ProgressStore;

    var cardsEl = document.getElementById("pc");
    var boardEl = document.getElementById("db");
    var titleEl = document.getElementById("dt");

    if (!Array.isArray(data) || !data.length || !cardsEl || !boardEl || !titleEl) {
      return;
    }

    var panelEl = document.getElementById("lesson-panel");
    var backBtn = document.getElementById("back-to-pieces");
    var overallProgressEl = document.getElementById("overall-progress");
    var introEl = document.getElementById("lesson-intro");
    var rulesEl = document.getElementById("lesson-rules");
    var freeBtn = document.getElementById("free-mode");
    var challengeBtn = document.getElementById("challenge-mode");
    var difficultyBar = document.getElementById("difficulty-bar");
    var instructionsEl = document.getElementById("lesson-instructions");
    var controlsEl = document.getElementById("challenge-controls");
    var difficultyBadgeEl = document.getElementById("challenge-difficulty");
    var feedbackEl = document.getElementById("challenge-feedback");
    var hintBoxEl = document.getElementById("challenge-hint-box");
    var explanationEl = document.getElementById("challenge-explanation");
    var hintBtn = document.getElementById("challenge-hint");
    var retryBtn = document.getElementById("challenge-retry");
    var nextBtn = document.getElementById("next-challenge");
    var progressEl = document.getElementById("lesson-progress");

    var activePiece = data[0];
    var mode = "free";
    var difficultyFilter = "All";
    var engine = null;

    function getChallengeIds(piece) {
      return piece.challenges.map(function (c) {
        return c.id;
      });
    }

    function getPieceProgress(piece) {
      var ids = getChallengeIds(piece);
      if (ProgressStore && typeof ProgressStore.getLessonProgress === "function") {
        return ProgressStore.getLessonProgress(piece.id, ids);
      }
      return { completed: 0, total: ids.length, percentage: 0, ids: [] };
    }

    function renderOverallProgress() {
      if (!overallProgressEl) {
        return;
      }
      var completedTotal = 0;
      var challengeTotal = 0;
      data.forEach(function (piece) {
        var prog = getPieceProgress(piece);
        completedTotal += prog.completed;
        challengeTotal += prog.total;
      });
      var pct = challengeTotal > 0 ? Math.round((completedTotal / challengeTotal) * 100) : 0;
      overallProgressEl.textContent =
        "Overall lesson progress: " + completedTotal + " of " + challengeTotal + " challenges completed (" + pct + "%)";
    }

    function renderPieceCards() {
      cardsEl.innerHTML = data.map(function (piece) {
        var prog = getPieceProgress(piece);
        var isSelected = activePiece && piece.id === activePiece.id;
        return (
          '<div class="card piece-card' + (isSelected ? " is-active" : "") + '" data-piece-card="' + piece.id + '">' +
            '<span class="sym" aria-hidden="true">' + piece.symbol + "</span> " +
            '<h3 style="display:inline">' + piece.name + "</h3>" +
            "<p>" + piece.summary + "</p>" +
            '<div class="bar" aria-hidden="true"><i style="width:' + prog.percentage + '%"></i></div>' +
            '<p class="small piece-progress-text">' +
              prog.completed + " of " + prog.total + " challenges completed (" + prog.percentage + "%)" +
            "</p>" +
            '<button type="button" class="btn s" data-p="' + piece.id + '" aria-label="Practise ' + piece.name + ' lesson" aria-pressed="' + (isSelected ? "true" : "false") + '">' +
              "Practise " + piece.name +
            "</button>" +
          "</div>"
        );
      }).join("");
      renderOverallProgress();
    }

    function setFeedback(kind, message) {
      if (!feedbackEl) {
        return;
      }
      var cls = "puzzle-feedback";
      if (kind === "ok") cls += " is-ok";
      else if (kind === "err") cls += " is-err";
      else if (kind === "info") cls += " is-info";
      feedbackEl.className = cls;
      feedbackEl.textContent = message || "";
      feedbackEl.hidden = !message;
    }

    function setModeButtons() {
      if (!freeBtn || !challengeBtn) {
        return;
      }
      freeBtn.classList.toggle("active", mode === "free");
      challengeBtn.classList.toggle("active", mode === "challenge");
      freeBtn.setAttribute("aria-pressed", mode === "free" ? "true" : "false");
      challengeBtn.setAttribute("aria-pressed", mode === "challenge" ? "true" : "false");
    }

    function setDifficultyButtons() {
      if (!difficultyBar) {
        return;
      }
      difficultyBar.hidden = mode !== "challenge";
      var buttons = difficultyBar.querySelectorAll("[data-difficulty]");
      buttons.forEach(function (btn) {
        var val = btn.getAttribute("data-difficulty");
        var isCurrent = val === difficultyFilter;
        btn.classList.toggle("active", isCurrent);
        btn.setAttribute("aria-pressed", isCurrent ? "true" : "false");
      });
    }

    function filteredChallenges() {
      if (difficultyFilter === "All") {
        return activePiece.challenges;
      }
      return activePiece.challenges.filter(function (c) {
        return c.difficulty === difficultyFilter;
      });
    }

    function renderRules() {
      if (introEl) {
        introEl.textContent = activePiece.introduction;
      }
      if (rulesEl) {
        var special = activePiece.specialRules ? "<p>" + activePiece.specialRules + "</p>" : "";
        rulesEl.innerHTML = "<p>" + activePiece.movementExplanation + "</p>" + special;
      }
    }

    function startFreePractice() {
      mode = "free";
      engine = null;
      setModeButtons();
      setDifficultyButtons();

      titleEl.textContent = activePiece.title + " — Free Practice";
      renderRules();

      if (instructionsEl) {
        instructionsEl.textContent =
          "Free Practice: select the " + activePiece.name + " or any piece on the board to explore legal moves at your own pace.";
      }
      if (controlsEl) {
        controlsEl.hidden = true;
      }
      if (difficultyBadgeEl) {
        difficultyBadgeEl.hidden = true;
      }
      setFeedback("", "");
      if (hintBoxEl) {
        hintBoxEl.hidden = true;
        hintBoxEl.textContent = "";
      }
      if (explanationEl) {
        explanationEl.hidden = true;
        explanationEl.textContent = "";
      }

      var prog = getPieceProgress(activePiece);
      if (progressEl) {
        progressEl.textContent =
          "Free Practice — " + prog.completed + " of " + prog.total + " " + activePiece.name + " challenges completed (" + prog.percentage + "%).";
      }

      if (typeof window.Board === "function") {
        window.Board(boardEl, activePiece.freePracticeFen, {
          showControls: true,
          highlightLastMove: true
        });
      }
    }

    function renderChallengeState(state) {
      var pieceProg = getPieceProgress(activePiece);

      if (state.completedLesson) {
        titleEl.textContent = activePiece.name + " lesson complete!";
        if (difficultyBadgeEl) {
          difficultyBadgeEl.hidden = true;
        }
        if (instructionsEl) {
          instructionsEl.textContent =
            "You completed all " + state.total + " " +
            (difficultyFilter === "All" ? "" : difficultyFilter.toLowerCase() + " ") +
            activePiece.name + " challenges. Great work!";
        }
        setFeedback("ok", "Lesson completed!");
        if (hintBoxEl) {
          hintBoxEl.hidden = true;
          hintBoxEl.textContent = "";
        }
        if (hintBtn) {
          hintBtn.disabled = true;
          hintBtn.setAttribute("aria-expanded", "false");
          hintBtn.textContent = "Show Hint";
        }
        if (retryBtn) {
          retryBtn.disabled = true;
        }
        if (explanationEl) {
          explanationEl.hidden = true;
          explanationEl.textContent = "";
        }
        if (nextBtn) {
          nextBtn.hidden = false;
          nextBtn.textContent = "Try Again";
        }
        if (progressEl) {
          progressEl.textContent =
            "Completed: " + state.total + " of " + state.total + " in this set · Overall " +
            activePiece.name + " progress: " + pieceProg.completed + " of " + pieceProg.total + " (" + pieceProg.percentage + "%)";
        }
        renderPieceCards();
        return;
      }

      var ch = state.challenge;
      titleEl.textContent = activePiece.name + " Challenge " + (state.index + 1) + " of " + state.total;

      if (difficultyBadgeEl) {
        difficultyBadgeEl.hidden = false;
        difficultyBadgeEl.textContent = state.difficulty;
      }

      if (instructionsEl && ch) {
        instructionsEl.textContent = ch.instruction;
      }

      setFeedback(state.feedbackKind, state.feedbackMessage);

      if (hintBoxEl && ch) {
        var showHint = state.hintShown && !state.solved;
        hintBoxEl.hidden = !showHint;
        hintBoxEl.textContent = showHint ? "Hint: " + ch.hint : "";
      }

      if (hintBtn) {
        hintBtn.disabled = state.solved;
        hintBtn.setAttribute("aria-expanded", state.hintShown && !state.solved ? "true" : "false");
        hintBtn.textContent = state.hintShown && !state.solved ? "Hide Hint" : "Show Hint";
      }

      if (retryBtn) {
        retryBtn.disabled = false;
      }

      if (explanationEl) {
        explanationEl.hidden = !state.solved || !state.explanation;
        explanationEl.textContent = state.solved && state.explanation
          ? "Explanation: " + state.explanation
          : "";
      }

      if (nextBtn) {
        nextBtn.hidden = !state.solved;
        nextBtn.textContent = state.index === state.total - 1 ? "Finish Lesson" : "Next Challenge";
      }

      if (progressEl) {
        var statusLine = state.solved
          ? "Challenge " + (state.index + 1) + " completed!"
          : "Challenge " + (state.index + 1) + " of " + state.total;
        progressEl.textContent =
          statusLine + " · " + activePiece.name + " progress: " +
          pieceProg.completed + " of " + pieceProg.total + " (" + pieceProg.percentage + "%)";
      }

      if (state.solved) {
        renderPieceCards();
      }
    }

    function startChallengeMode() {
      mode = "challenge";
      setModeButtons();
      setDifficultyButtons();
      renderRules();

      if (controlsEl) {
        controlsEl.hidden = false;
      }

      var challenges = filteredChallenges();
      if (!challenges.length || !ChallengeEngine) {
        setFeedback("info", "No challenges match this difficulty filter.");
        return;
      }

      engine = ChallengeEngine.create({
        challenges: challenges,
        boardEl: boardEl,
        boardOptions: {
          showControls: true,
          highlightLastMove: true
        },
        rollbackOnWrongMove: true,
        progressStore: ProgressStore,
        lessonKey: activePiece.id,
        onStateChange: renderChallengeState
      });
    }

    function selectPiece(pieceId, scrollIntoView) {
      var found = data.filter(function (p) {
        return p.id === pieceId;
      })[0];

      if (!found) {
        return;
      }

      activePiece = found;
      difficultyFilter = "All";
      renderPieceCards();

      if (mode === "challenge") {
        startChallengeMode();
      } else {
        startFreePractice();
      }

      if (scrollIntoView && typeof window.innerWidth === "number" && window.innerWidth < 900 && panelEl) {
        panelEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }

    cardsEl.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-p]");
      if (!btn) {
        return;
      }
      selectPiece(btn.dataset.p, true);
    });

    if (freeBtn) {
      freeBtn.addEventListener("click", function () {
        startFreePractice();
      });
    }

    if (challengeBtn) {
      challengeBtn.addEventListener("click", function () {
        startChallengeMode();
      });
    }

    if (difficultyBar) {
      difficultyBar.addEventListener("click", function (event) {
        var btn = event.target.closest("[data-difficulty]");
        if (!btn) {
          return;
        }
        difficultyFilter = btn.getAttribute("data-difficulty") || "All";
        if (mode === "challenge") {
          startChallengeMode();
        } else {
          setDifficultyButtons();
        }
      });
    }

    if (hintBtn) {
      hintBtn.addEventListener("click", function () {
        if (engine) {
          engine.toggleHint();
        }
      });
    }

    if (retryBtn) {
      retryBtn.addEventListener("click", function () {
        if (engine) {
          engine.retry();
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        if (!engine) {
          return;
        }
        var st = engine.getState();
        if (st.completedLesson) {
          engine.restart();
        } else if (st.solved) {
          engine.next();
        }
      });
    }

    if (backBtn) {
      backBtn.addEventListener("click", function () {
        cardsEl.scrollIntoView({ behavior: "smooth", block: "start" });
        var currentBtn = cardsEl.querySelector('[data-p="' + activePiece.id + '"]');
        if (currentBtn && typeof currentBtn.focus === "function") {
          currentBtn.focus();
        }
      });
    }

    selectPiece(data[0].id, false);

    window.LearnChess = window.LearnChess || {};
    window.LearnChess.lessonController = {
      selectPiece: selectPiece,
      startFreePractice: startFreePractice,
      startChallengeMode: startChallengeMode,
      setDifficulty: function (diff) {
        difficultyFilter = diff || "All";
        if (mode === "challenge") {
          startChallengeMode();
        }
      },
      getState: function () {
        return {
          pieceId: activePiece.id,
          mode: mode,
          difficultyFilter: difficultyFilter,
          engineState: engine ? engine.getState() : null
        };
      }
    };
  }

  document.addEventListener("DOMContentLoaded", initLessons);
})();

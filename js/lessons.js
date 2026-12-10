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

    var selectorSectionEl = document.getElementById("piece-selector-section");
    var stripEl = document.getElementById("piece-strip");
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

    var activePiece = null;
    var lastSelectedId = data[0].id;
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
        var isSelected = Boolean(activePiece && piece.id === activePiece.id);
        return (
          '<article class="card piece-card' + (isSelected ? " is-active" : "") + '" data-piece-card="' + piece.id + '">' +
            '<div class="piece-card-top">' +
              '<div class="piece-card-title">' +
                '<span class="sym" aria-hidden="true">' + piece.symbol + "</span>" +
                "<h3>" + piece.name + "</h3>" +
              "</div>" +
              '<span class="badge">' + prog.total + " challenges</span>" +
            "</div>" +
            "<p>" + piece.summary + "</p>" +
            '<div class="piece-card-footer">' +
              '<div class="bar" aria-hidden="true"><i style="width:' + prog.percentage + '%"></i></div>' +
              '<p class="small piece-progress-text">' +
                prog.completed + " of " + prog.total + " completed (" + prog.percentage + "%)" +
              "</p>" +
              '<button type="button" class="btn s" data-p="' + piece.id + '" aria-label="Practise ' + piece.name + ' lesson" aria-pressed="' + (isSelected ? "true" : "false") + '">' +
                "Practise " + piece.name +
              "</button>" +
            "</div>" +
          "</article>"
        );
      }).join("");
      renderOverallProgress();
    }

    function renderPieceStrip() {
      if (!stripEl) {
        return;
      }
      stripEl.innerHTML = data.map(function (piece) {
        var isSelected = Boolean(activePiece && piece.id === activePiece.id);
        return (
          '<button type="button" class="btn s piece-strip-btn' + (isSelected ? " active" : "") + '" data-p="' + piece.id + '" aria-label="Switch to ' + piece.name + ' lesson" aria-pressed="' + (isSelected ? "true" : "false") + '">' +
            '<span aria-hidden="true">' + piece.symbol + "</span> " + piece.name +
          "</button>"
        );
      }).join("");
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
      if (!activePiece) {
        return [];
      }
      if (difficultyFilter === "All") {
        return activePiece.challenges;
      }
      return activePiece.challenges.filter(function (c) {
        return c.difficulty === difficultyFilter;
      });
    }

    function renderRules() {
      if (!activePiece) {
        return;
      }
      if (introEl) {
        introEl.textContent = activePiece.introduction;
      }
      if (rulesEl) {
        var special = activePiece.specialRules ? "<p>" + activePiece.specialRules + "</p>" : "";
        rulesEl.innerHTML = "<p>" + activePiece.movementExplanation + "</p>" + special;
      }
    }

    function showSelector(focusPieceId) {
      activePiece = null;
      engine = null;
      boardEl.innerHTML = "";
      if (selectorSectionEl) {
        selectorSectionEl.hidden = false;
      }
      if (panelEl) {
        panelEl.hidden = true;
      }
      renderPieceCards();
      renderPieceStrip();

      var targetId = focusPieceId || lastSelectedId;
      if (cardsEl && typeof cardsEl.scrollIntoView === "function" && typeof window.innerWidth === "number" && window.innerWidth < 900) {
        cardsEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      if (targetId && cardsEl) {
        var btn = cardsEl.querySelector('[data-p="' + targetId + '"]');
        if (btn && typeof btn.focus === "function") {
          btn.focus();
        }
      }
    }

    function startFreePractice() {
      if (!activePiece) {
        return;
      }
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
      if (!activePiece) {
        return;
      }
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
        renderPieceStrip();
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
      if (!activePiece) {
        return;
      }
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
      lastSelectedId = found.id;
      difficultyFilter = "All";

      if (selectorSectionEl) {
        selectorSectionEl.hidden = true;
      }
      if (panelEl) {
        panelEl.hidden = false;
      }

      renderPieceCards();
      renderPieceStrip();

      if (mode === "challenge") {
        startChallengeMode();
      } else {
        startFreePractice();
      }

      if (scrollIntoView && panelEl && typeof panelEl.scrollIntoView === "function") {
        panelEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    function onPieceClick(event) {
      var btn = event.target.closest("[data-p]");
      if (!btn) {
        return;
      }
      selectPiece(btn.dataset.p, true);
    }

    cardsEl.addEventListener("click", onPieceClick);
    if (stripEl) {
      stripEl.addEventListener("click", onPieceClick);
    }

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
        showSelector(lastSelectedId);
      });
    }

    // Initial landing view: show the 6 piece cards as primary focus without mounting an empty board
    renderPieceCards();
    renderPieceStrip();
    if (selectorSectionEl) {
      selectorSectionEl.hidden = false;
    }
    if (panelEl) {
      panelEl.hidden = true;
    }

    window.LearnChess = window.LearnChess || {};
    window.LearnChess.lessonController = {
      selectPiece: selectPiece,
      showSelector: showSelector,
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
          view: activePiece ? "workspace" : "selector",
          pieceId: activePiece ? activePiece.id : null,
          mode: mode,
          difficultyFilter: difficultyFilter,
          engineState: engine ? engine.getState() : null
        };
      }
    };
  }

  document.addEventListener("DOMContentLoaded", initLessons);
})();

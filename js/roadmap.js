(function () {
  "use strict";

  var STORAGE_KEY = "learnchess-roadmap-progress-v1";
  var TOTAL_STAGES = 7;

  function initRoadmap() {
    var nodes = Array.prototype.slice.call(document.querySelectorAll(".roadmap-node"));
    var stageButtons = Array.prototype.slice.call(document.querySelectorAll("[data-stage]"));
    var panels = Array.prototype.slice.call(document.querySelectorAll(".roadmap-details"));
    var progressFill = document.getElementById("progress-fill");
    var progressCount = document.getElementById("progress-count");
    var progressMessage = document.getElementById("progress-message");
    var progressTrack = document.getElementById("progress-track");
    var resetButton = document.getElementById("reset-roadmap");

    if (!nodes.length || !stageButtons.length || !panels.length || !progressFill || !progressCount || !progressMessage || !progressTrack || !resetButton) {
      return null;
    }

    var completed = new Array(TOTAL_STAGES).fill(false);

    function readProgress() {
      try {
        var saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) {
          return;
        }
        var parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === TOTAL_STAGES) {
          completed = parsed.map(function (value) {
            return value === true;
          });
        }
      } catch (error) {
        completed = new Array(TOTAL_STAGES).fill(false);
      }
    }

    function saveProgress() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
      } catch (error) {
        progressMessage.textContent = "Progress cannot be saved in this browser session.";
      }
    }

    function updateProgress() {
      var count = completed.filter(Boolean).length;
      var percentage = (count / TOTAL_STAGES) * 100;

      progressFill.style.width = percentage + "%";
      progressCount.textContent = count + " of " + TOTAL_STAGES + " completed";
      progressTrack.setAttribute("aria-valuenow", String(count));

      if (count === 0) {
        progressMessage.textContent = "Your chess journey is waiting to begin.";
      } else if (count === TOTAL_STAGES) {
        progressMessage.textContent = "All seven milestones marked complete. Congratulations!";
      } else {
        progressMessage.textContent = "Great progress! Keep going towards your next milestone.";
      }

      nodes.forEach(function (node, index) {
        var button = node.querySelector(".roadmap-node-card");
        var status = button ? button.querySelector(".roadmap-status") : null;
        if (node.classList && typeof node.classList.toggle === "function") {
          node.classList.toggle("is-complete", Boolean(completed[index]));
        }
        if (status) {
          status.textContent = completed[index] ? "✓ Milestone completed" : "Explore this stage →";
        }
      });

      panels.forEach(function (panel, index) {
        var checkbox = panel.querySelector('input[type="checkbox"]');
        if (checkbox) {
          checkbox.checked = Boolean(completed[index]);
        }
      });
    }

    function openStage(index) {
      panels.forEach(function (panel, panelIndex) {
        var isOpen = panelIndex === index && panel.hidden;
        panel.hidden = !isOpen;
        if (stageButtons[panelIndex]) {
          stageButtons[panelIndex].setAttribute("aria-expanded", String(isOpen));
        }
      });

      var activePanel = panels[index];
      if (activePanel && !activePanel.hidden && typeof activePanel.scrollIntoView === "function") {
        var prefersReducedMotion = typeof window.matchMedia === "function" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        activePanel.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
          block: "start"
        });
      }
    }

    stageButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var raw = button.dataset ? button.dataset.stage : button.getAttribute("data-stage");
        var index = Number(raw);
        if (!isNaN(index)) {
          openStage(index);
        }
      });
    });

    panels.forEach(function (panel, index) {
      var checkbox = panel.querySelector('input[type="checkbox"]');
      if (!checkbox) {
        return;
      }
      checkbox.addEventListener("change", function () {
        completed[index] = Boolean(checkbox.checked);
        saveProgress();
        updateProgress();
      });
    });

    resetButton.addEventListener("click", function () {
      var confirmed = typeof window.confirm === "function"
        ? window.confirm("Reset all seven completed milestones? This cannot be undone.")
        : true;
      if (!confirmed) {
        return;
      }

      completed = new Array(TOTAL_STAGES).fill(false);
      saveProgress();

      panels.forEach(function (panel) {
        panel.hidden = true;
      });
      stageButtons.forEach(function (button) {
        button.setAttribute("aria-expanded", "false");
      });

      updateProgress();
    });

    readProgress();
    updateProgress();

    return {
      openStage: openStage,
      getCompleted: function () {
        return completed.slice();
      }
    };
  }

  window.LearnChess = window.LearnChess || {};
  window.LearnChess.initRoadmap = initRoadmap;

  if (typeof document !== "undefined") {
    if (document.readyState === "loading" && typeof document.addEventListener === "function") {
      document.addEventListener("DOMContentLoaded", initRoadmap);
    } else {
      initRoadmap();
    }
  }
})();

(function () {
  "use strict";

  var STORAGE_KEY = "learnchess-play-prefs-v1";
  var PIECE_ORDER = { q: 0, r: 1, b: 2, n: 3, p: 4 };
  var PIECE_VALUES = { q: 9, r: 5, b: 3, n: 3, p: 1, k: 0 };
  var GLYPHS = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟\uFE0E" };
  var PIECE_NAMES = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };
  var PROMO_LABELS = { q: "Queen", r: "Rook", b: "Bishop", n: "Knight" };

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function sortCapturedPieces(list) {
    return list.slice().sort(function (a, b) {
      var oa = typeof PIECE_ORDER[a] === "number" ? PIECE_ORDER[a] : 99;
      var ob = typeof PIECE_ORDER[b] === "number" ? PIECE_ORDER[b] : 99;
      return oa - ob;
    });
  }

  function getCapturedPieces(historyVerbose) {
    var byWhite = [];
    var byBlack = [];

    if (!Array.isArray(historyVerbose)) {
      return { byWhite: byWhite, byBlack: byBlack };
    }

    historyVerbose.forEach(function (move) {
      if (!move || typeof move !== "object") {
        return;
      }
      var flags = typeof move.flags === "string" ? move.flags : "";
      var capturedType = typeof move.captured === "string" ? move.captured.toLowerCase() : "";
      if (!capturedType && flags.indexOf("e") !== -1) {
        capturedType = "p";
      }
      if (!capturedType) {
        return;
      }
      if (move.color === "w") {
        byWhite.push(capturedType);
      } else if (move.color === "b") {
        byBlack.push(capturedType);
      }
    });

    return {
      byWhite: sortCapturedPieces(byWhite),
      byBlack: sortCapturedPieces(byBlack)
    };
  }

  function resolveBoardMatrix(source) {
    if (Array.isArray(source)) {
      return source;
    }
    if (source && typeof source.board === "function") {
      return source.board();
    }
    if (typeof source === "string" && typeof window !== "undefined" && typeof window.Chess === "function") {
      var temp = new window.Chess();
      if (temp.load(source)) {
        return temp.board();
      }
    }
    return null;
  }

  function getMaterialAdvantage(boardSource) {
    var matrix = resolveBoardMatrix(boardSource);
    var whitePoints = 0;
    var blackPoints = 0;

    if (Array.isArray(matrix)) {
      for (var r = 0; r < matrix.length; r++) {
        var row = matrix[r];
        if (!Array.isArray(row)) {
          continue;
        }
        for (var c = 0; c < row.length; c++) {
          var sq = row[c];
          if (!sq || !sq.type) {
            continue;
          }
          var val = typeof PIECE_VALUES[sq.type] === "number" ? PIECE_VALUES[sq.type] : 0;
          if (sq.color === "w") {
            whitePoints += val;
          } else if (sq.color === "b") {
            blackPoints += val;
          }
        }
      }
    }

    var diff = whitePoints - blackPoints;
    return {
      whitePoints: whitePoints,
      blackPoints: blackPoints,
      diff: diff,
      leader: diff > 0 ? "w" : (diff < 0 ? "b" : null),
      advantage: Math.abs(diff)
    };
  }

  function buildMoveEntry(entry, index) {
    var san = entry && typeof entry.san === "string" ? entry.san : "";
    var flags = entry && typeof entry.flags === "string" ? entry.flags : "";
    var captured = entry && typeof entry.captured === "string" ? entry.captured : (flags.indexOf("e") !== -1 ? "p" : null);
    var promotion = entry && typeof entry.promotion === "string" ? entry.promotion : null;

    return {
      ply: index + 1,
      moveNumber: Math.floor(index / 2) + 1,
      color: entry && entry.color === "b" ? "b" : "w",
      san: san,
      from: entry && typeof entry.from === "string" ? entry.from : "",
      to: entry && typeof entry.to === "string" ? entry.to : "",
      piece: entry && typeof entry.piece === "string" ? entry.piece : "",
      captured: captured,
      promotion: promotion,
      flags: flags,
      isCapture: Boolean(captured) || flags.indexOf("c") !== -1 || flags.indexOf("e") !== -1,
      isEnPassant: flags.indexOf("e") !== -1,
      isCastling: flags.indexOf("k") !== -1 || flags.indexOf("q") !== -1,
      isPromotion: Boolean(promotion) || flags.indexOf("p") !== -1,
      isCheck: /[+#]$/.test(san),
      isCheckmate: /#$/.test(san)
    };
  }

  function buildMoveHistoryRows(historyVerbose) {
    if (!Array.isArray(historyVerbose) || !historyVerbose.length) {
      return [];
    }

    var rows = [];
    for (var i = 0; i < historyVerbose.length; i += 2) {
      var whiteMove = buildMoveEntry(historyVerbose[i], i);
      var blackMove = i + 1 < historyVerbose.length ? buildMoveEntry(historyVerbose[i + 1], i + 1) : null;
      rows.push({
        moveNumber: whiteMove.moveNumber,
        white: whiteMove,
        black: blackMove
      });
    }
    return rows;
  }

  function formatMovesText(historyVerbose) {
    var rows = buildMoveHistoryRows(historyVerbose);
    if (!rows.length) {
      return "";
    }
    return rows.map(function (row) {
      return row.moveNumber + ". " + row.white.san + (row.black ? " " + row.black.san : "");
    }).join(" ");
  }

  function formatResultShareText(result, profiles, clockLabel) {
    if (!result) {
      return "";
    }
    var whiteName = profiles && profiles.w ? profiles.w.name : "White";
    var blackName = profiles && profiles.b ? profiles.b.name : "Black";
    return (
      whiteName + " vs " + blackName + " — " + result.title +
      " (" + result.outcome + ") in " + result.plies + (result.plies === 1 ? " half-move" : " half-moves") +
      " [" + (clockLabel || "Untimed") + "] on LearnChess (https://learnchess.co.in/play-chess)"
    );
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
      var pname = PROMO_LABELS[move.promotion] || "Queen";
      return "Pawn promoted to " + pname + " (" + move.san + ").";
    }
    return "";
  }

  function resolveStorage() {
    try {
      return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
    } catch (err) {
      return null;
    }
  }

  function loadStoredTimeControl() {
    var PlayTimer = window.LearnChess && window.LearnChess.PlayTimer;
    if (!PlayTimer) {
      return { id: "untimed", label: "Untimed", baseMinutes: 0, incrementSec: 0, untimed: true };
    }
    var storage = resolveStorage();
    if (!storage || typeof storage.getItem !== "function") {
      return PlayTimer.parseTimeControl("untimed");
    }
    try {
      var raw = storage.getItem(STORAGE_KEY);
      if (!raw) {
        return PlayTimer.parseTimeControl("untimed");
      }
      var parsed = JSON.parse(raw);
      return PlayTimer.parseTimeControl(parsed && parsed.timeControl ? parsed.timeControl : "untimed");
    } catch (err) {
      return PlayTimer.parseTimeControl("untimed");
    }
  }

  function saveTimeControl(config) {
    var storage = resolveStorage();
    if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function") {
      return false;
    }
    var root = {};
    try {
      var raw = storage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          root = parsed;
        }
      }
    } catch (err) {
      root = {};
    }
    try {
      root.version = 1;
      root.timeControl = {
        id: config.id,
        baseMinutes: config.baseMinutes,
        incrementSec: config.incrementSec,
        untimed: Boolean(config.untimed)
      };
      storage.setItem(STORAGE_KEY, JSON.stringify(root));
      return true;
    } catch (saveErr) {
      return false;
    }
  }

  function copyToClipboard(text) {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return fallbackExecCopy(text);
      });
    }
    return Promise.resolve(fallbackExecCopy(text));
  }

  function fallbackExecCopy(text) {
    if (typeof document === "undefined" || typeof document.createElement !== "function" || !document.body) {
      return false;
    }
    try {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      if (typeof area.select === "function") {
        area.select();
      }
      var ok = typeof document.execCommand === "function" ? document.execCommand("copy") : false;
      document.body.removeChild(area);
      return Boolean(ok);
    } catch (err) {
      return false;
    }
  }

  function initPlayPage() {
    var boardHost = document.getElementById("play-board");
    if (!boardHost || typeof window.Board !== "function") {
      return null;
    }

    var LC = window.LearnChess || {};
    var PlayTimer = LC.PlayTimer || null;
    var PlayProfiles = LC.PlayProfiles || null;
    var PlayCustomizer = LC.PlayCustomizer || null;

    var stageEl = document.getElementById("play-stage");
    var turnEl = document.getElementById("play-turn");
    var countEl = document.getElementById("play-move-count");
    var clockBadgeEl = document.getElementById("play-clock-badge");
    var noticeEl = document.getElementById("play-move-notice");
    var movesEl = document.getElementById("play-moves");

    var panelW = document.getElementById("player-panel-w");
    var panelB = document.getElementById("player-panel-b");
    var avatarW = document.getElementById("player-avatar-w");
    var avatarB = document.getElementById("player-avatar-b");
    var nameW = document.getElementById("player-name-w");
    var nameB = document.getElementById("player-name-b");
    var badgeW = document.getElementById("player-badge-w");
    var badgeB = document.getElementById("player-badge-b");
    var capturedW = document.getElementById("captured-w");
    var capturedB = document.getElementById("captured-b");
    var clockBoxW = document.getElementById("clock-box-w");
    var clockBoxB = document.getElementById("clock-box-b");
    var clockW = document.getElementById("clock-w");
    var clockB = document.getElementById("clock-b");

    var startBtn = document.getElementById("play-start-btn");
    var pauseBtn = document.getElementById("play-pause-btn");
    var resetBtn = document.getElementById("play-reset-btn");
    var resignBtn = document.getElementById("play-resign-btn");
    var drawBtn = document.getElementById("play-draw-btn");

    var confirmBox = document.getElementById("play-confirm-box");
    var confirmMsg = document.getElementById("play-confirm-msg");
    var confirmYesBtn = document.getElementById("play-confirm-yes");
    var confirmNoBtn = document.getElementById("play-confirm-no");

    var resultCard = document.getElementById("play-result-card");
    var resultTitle = document.getElementById("play-result-title");
    var resultSubtitle = document.getElementById("play-result-subtitle");
    var resultMeta = document.getElementById("play-result-meta");
    var newGameBtn = document.getElementById("play-new-game-btn");
    var copyResultBtn = document.getElementById("play-copy-result-btn");
    var shareResultBtn = document.getElementById("play-share-result-btn");
    var shareStatusEl = document.getElementById("play-share-status");
    var copyMovesBtn = document.getElementById("play-copy-moves-btn");

    var promoDialog = document.getElementById("play-promo-dialog");
    var promoChoicesEl = document.getElementById("play-promo-choices");
    var promoCancelBtn = document.getElementById("play-promo-cancel");

    var presetGrid = document.getElementById("play-preset-grid");
    var customClockBox = document.getElementById("play-custom-clock");
    var customMinutesInput = document.getElementById("custom-minutes");
    var customIncInput = document.getElementById("custom-increment");
    var applyCustomClockBtn = document.getElementById("apply-custom-clock");
    var customClockErrEl = document.getElementById("custom-clock-error");

    var lastSpecialNotice = "";
    var terminalResult = null;
    var pendingConfirmAction = null;
    var activePromoChoose = null;

    var selectedTimeConfig = loadStoredTimeControl();
    var boardCtrl = null;

    var profilesCtrl = PlayProfiles ? PlayProfiles.create({
      onChange: function () {
        renderProfilesUI();
        if (boardCtrl) {
          renderGamePanel(boardCtrl.getState());
        }
      }
    }) : null;

    var customizerCtrl = PlayCustomizer ? PlayCustomizer.create({
      stageElement: stageEl,
      onChange: function () {
        renderCustomizerUI();
        if (boardCtrl) {
          boardCtrl.redraw();
          renderCapturesAndMaterial(boardCtrl.getState());
        }
      }
    }) : null;

    var timerCtrl = PlayTimer ? PlayTimer.create({
      preset: selectedTimeConfig,
      onTick: function (clockState) {
        renderClockUI(clockState);
      },
      onTimeout: function (ev) {
        handleTimeout(ev);
      }
    }) : null;

    function getProfilesSnapshot() {
      if (profilesCtrl) {
        return profilesCtrl.getState();
      }
      return {
        w: { name: "White" },
        b: { name: "Black" }
      };
    }

    function getTimerSnapshot() {
      if (timerCtrl) {
        return timerCtrl.getState();
      }
      return {
        presetId: "untimed",
        label: "Untimed",
        untimed: true,
        status: "untimed",
        started: false,
        paused: false,
        activeSide: null,
        whiteMs: 0,
        blackMs: 0,
        whiteFormatted: "--:--",
        blackFormatted: "--:--",
        timedOutSide: null
      };
    }

    function setShareStatus(msg) {
      if (!shareStatusEl) {
        return;
      }
      shareStatusEl.textContent = msg || "";
      shareStatusEl.hidden = !msg;
    }

    function closePromotionDialog(commitChoice) {
      var cb = activePromoChoose;
      activePromoChoose = null;
      if (promoDialog) {
        promoDialog.hidden = true;
      }
      if (cb) {
        cb(commitChoice || null);
      }
    }

    function openPromotionDialog(req, choose) {
      if (!promoDialog || !promoChoicesEl) {
        choose("q");
        return;
      }

      activePromoChoose = choose;
      var renderer = customizerCtrl ? customizerCtrl.getPieceRenderer() : null;
      var promoBtns = promoChoicesEl.querySelectorAll("[data-promo]");
      promoBtns.forEach(function (btn) {
        var pieceType = btn.getAttribute("data-promo");
        var label = PROMO_LABELS[pieceType] || "Queen";
        var icon = renderer
          ? renderer({ type: pieceType, color: req.color })
          : '<span class="pc ' + req.color + '" aria-hidden="true">' + GLYPHS[pieceType] + "</span>";
        btn.innerHTML = icon + "<span>" + label + "</span>";
        btn.setAttribute("aria-label", "Promote pawn to " + label);
      });

      promoDialog.hidden = false;
      var firstBtn = promoChoicesEl.querySelector('[data-promo="q"]');
      if (firstBtn && typeof firstBtn.focus === "function") {
        firstBtn.focus();
      }
    }

    function closeConfirmBox() {
      pendingConfirmAction = null;
      if (confirmBox) {
        confirmBox.hidden = true;
      }
    }

    function openConfirmBox(type, message, onConfirm) {
      pendingConfirmAction = { type: type, onConfirm: onConfirm };
      if (confirmMsg) {
        confirmMsg.textContent = message;
      }
      if (confirmBox) {
        confirmBox.hidden = false;
      }
      if (confirmYesBtn && typeof confirmYesBtn.focus === "function") {
        confirmYesBtn.focus();
      }
    }

    function isTimedActiveOrStarted() {
      var t = getTimerSnapshot();
      return !t.untimed && (t.started || t.status === "running" || t.status === "paused" || t.status === "ended");
    }

    function renderClockUI(clockState) {
      var t = clockState || getTimerSnapshot();
      if (clockW) {
        clockW.textContent = t.whiteFormatted;
      }
      if (clockB) {
        clockB.textContent = t.blackFormatted;
      }
      if (clockBadgeEl) {
        clockBadgeEl.textContent = t.label;
      }
      if (clockBoxW) {
        clockBoxW.classList.toggle("is-running", t.status === "running" && t.activeSide === "w");
        clockBoxW.classList.toggle("is-low", !t.untimed && t.whiteMs > 0 && t.whiteMs <= 30000);
      }
      if (clockBoxB) {
        clockBoxB.classList.toggle("is-running", t.status === "running" && t.activeSide === "b");
        clockBoxB.classList.toggle("is-low", !t.untimed && t.blackMs > 0 && t.blackMs <= 30000);
      }
      updatePresetDisabledState(t);
      updateMatchActionButtons();
    }

    function updatePresetDisabledState(t) {
      var locked = Boolean(terminalResult) || (!t.untimed && t.started);
      if (presetGrid) {
        presetGrid.querySelectorAll("[data-preset]").forEach(function (btn) {
          var isCur = btn.getAttribute("data-preset") === t.presetId;
          btn.classList.toggle("active", isCur);
          btn.classList.toggle("o", !isCur);
          btn.setAttribute("aria-pressed", isCur ? "true" : "false");
          btn.disabled = locked;
        });
      }
      if (customClockBox) {
        var isCustomSelected = t.presetId === "custom" || (customClockBox._openCustom && !locked);
        customClockBox.hidden = !isCustomSelected;
      }
      if (customMinutesInput) customMinutesInput.disabled = locked;
      if (customIncInput) customIncInput.disabled = locked;
      if (applyCustomClockBtn) applyCustomClockBtn.disabled = locked;
    }

    function renderCapturesAndMaterial(state) {
      var historyVerbose = state && Array.isArray(state.historyVerbose) ? state.historyVerbose : [];
      var caps = getCapturedPieces(historyVerbose);
      var mat = getMaterialAdvantage(state && state.fen ? state.fen : null);
      var renderer = customizerCtrl ? customizerCtrl.getPieceRenderer() : null;

      function renderTray(el, capturedList, capturedColor, isLeader, points) {
        if (!el) {
          return;
        }
        if (!capturedList.length && !isLeader) {
          el.innerHTML = '<span class="small">No captures</span>';
          el.setAttribute("aria-label", (capturedColor === "b" ? "White" : "Black") + " captures: none");
          return;
        }
        var namesCount = {};
        var html = capturedList.map(function (pt) {
          namesCount[pt] = (namesCount[pt] || 0) + 1;
          var icon = renderer
            ? renderer({ type: pt, color: capturedColor })
            : GLYPHS[pt];
          return '<span class="play-cap-glyph ' + capturedColor + '" aria-hidden="true">' + icon + "</span>";
        }).join("");

        if (isLeader && points > 0) {
          html += '<span class="play-material-pill" aria-label="Material advantage plus ' + points + '">+' + points + "</span>";
        }
        el.innerHTML = html;
        var summary = Object.keys(namesCount).map(function (pt) {
          return namesCount[pt] + " " + PIECE_NAMES[pt];
        }).join(", ");
        el.setAttribute(
          "aria-label",
          (capturedColor === "b" ? "Captured by White: " : "Captured by Black: ") +
          (summary || "none") +
          (isLeader && points > 0 ? ", material advantage +" + points : "")
        );
      }

      renderTray(capturedW, caps.byWhite, "b", mat.leader === "w", mat.advantage);
      renderTray(capturedB, caps.byBlack, "w", mat.leader === "b", mat.advantage);
    }

    function renderMoveHistory(state) {
      if (!movesEl) {
        return;
      }
      var historyVerbose = state && Array.isArray(state.historyVerbose) ? state.historyVerbose : [];
      if (!historyVerbose.length) {
        movesEl.innerHTML = '<p class="small">No moves played yet. Select a white piece (for example e2 to e4) to start the game.</p>';
        return;
      }

      var rows = buildMoveHistoryRows(historyVerbose);
      var latestPly = historyVerbose.length;

      function renderPly(plyObj) {
        if (!plyObj) {
          return '<span class="play-move-ply"></span>';
        }
        var isLatest = plyObj.ply === latestPly;
        var tag = "";
        if (plyObj.isCheckmate) tag = "#";
        else if (plyObj.isEnPassant) tag = "e.p.";
        else if (plyObj.isCapture) tag = "×";
        else if (plyObj.isCastling) tag = "O";

        return (
          '<span class="play-move-ply' + (isLatest ? " is-latest" : "") + '"' + (isLatest ? ' aria-current="step"' : "") + ">" +
            "<span>" + escapeHtml(plyObj.san) + "</span>" +
            (tag && plyObj.san.indexOf(tag) === -1 ? '<span class="play-move-tag">' + tag + "</span>" : "") +
          "</span>"
        );
      }

      movesEl.innerHTML =
        '<div class="play-moves-table">' +
        rows.map(function (row) {
          return (
            '<div class="play-move-row">' +
              '<span class="play-move-num">' + row.moveNumber + ".</span>" +
              renderPly(row.white) +
              renderPly(row.black) +
            "</div>"
          );
        }).join("") +
        "</div>";

      if (typeof movesEl.scrollHeight === "number") {
        movesEl.scrollTop = movesEl.scrollHeight;
      }
    }

    function updatePlayerPanelsTurn(state) {
      var turn = state ? state.turn : "w";
      var gameEnded = Boolean(terminalResult || (state && state.gameOver));
      var t = getTimerSnapshot();
      var waitingStart = !t.untimed && !t.started && !gameEnded;

      if (panelW) panelW.classList.toggle("is-active-turn", !gameEnded && !waitingStart && turn === "w");
      if (panelB) panelB.classList.toggle("is-active-turn", !gameEnded && !waitingStart && turn === "b");
      if (badgeW) badgeW.hidden = gameEnded || waitingStart || turn !== "w";
      if (badgeB) badgeB.hidden = gameEnded || waitingStart || turn !== "b";
    }

    function resolveTerminalBoardStatus(details, state) {
      if (!details) {
        return null;
      }
      if (state && (state.inCheckmate || state.inStalemate || state.inDraw)) {
        return null;
      }
      return details.title ? "Game over – " + details.title + "." : null;
    }

    function finishMatch(details) {
      if (terminalResult) {
        return;
      }
      closePromotionDialog(null);
      closeConfirmBox();
      if (timerCtrl) {
        timerCtrl.stop();
      }

      var profiles = getProfilesSnapshot();
      var state = boardCtrl ? boardCtrl.getState() : { historyVerbose: [] };
      var plies = Array.isArray(state.historyVerbose) ? state.historyVerbose.length : 0;
      var winnerName = details.winnerSide ? profiles[details.winnerSide].name : "";
      var outcome = details.winnerSide === "w" ? "1-0" : (details.winnerSide === "b" ? "0-1" : "1/2-1/2");

      terminalResult = {
        outcome: outcome,
        reason: details.reason,
        winnerSide: details.winnerSide || null,
        title: details.title,
        subtitle: details.subtitle,
        plies: plies
      };

      if (boardCtrl) {
        var boardStatus = resolveTerminalBoardStatus(terminalResult, state);
        if (typeof boardCtrl.setStatusText === "function") {
          boardCtrl.setStatusText(boardStatus);
        }
        boardCtrl.lock();
        boardCtrl.setUndoEnabled(false);
      }

      setShareStatus("");
      renderResultCard();
      renderGamePanel(boardCtrl ? boardCtrl.getState() : state);
      if (winnerName) {
        lastSpecialNotice = details.title;
      }
    }

    function handleTimeout(ev) {
      if (terminalResult || !ev) {
        return;
      }
      var profiles = getProfilesSnapshot();
      var winnerName = profiles[ev.winner].name;
      var loserName = profiles[ev.loser].name;
      finishMatch({
        reason: "timeout",
        winnerSide: ev.winner,
        title: winnerName + " wins on time",
        subtitle: loserName + "'s clock reached 00:00."
      });
    }

    function renderResultCard() {
      if (!resultCard) {
        return;
      }
      if (!terminalResult) {
        resultCard.hidden = true;
        return;
      }
      var profiles = getProfilesSnapshot();
      var clockState = getTimerSnapshot();
      resultCard.hidden = false;
      if (resultTitle) resultTitle.textContent = terminalResult.title;
      if (resultSubtitle) resultSubtitle.textContent = terminalResult.subtitle;
      if (resultMeta) {
        resultMeta.textContent =
          profiles.w.name + " vs " + profiles.b.name +
          " · Result: " + terminalResult.outcome +
          " · " + terminalResult.plies + (terminalResult.plies === 1 ? " half-move" : " half-moves") +
          " · " + clockState.label;
      }
      if (shareResultBtn) {
        shareResultBtn.hidden = !(typeof navigator !== "undefined" && typeof navigator.share === "function");
      }
    }

    function updateMatchActionButtons() {
      var t = getTimerSnapshot();
      var state = boardCtrl ? boardCtrl.getState() : { history: [], gameOver: false };
      var hasEnded = Boolean(terminalResult || state.gameOver);
      var hasStartedOrMoved = t.started || (Array.isArray(state.history) && state.history.length > 0);

      if (startBtn) {
        if (t.untimed) {
          startBtn.textContent = hasStartedOrMoved ? "Game Active" : "Start Game";
          startBtn.disabled = hasEnded || hasStartedOrMoved;
        } else {
          startBtn.textContent = t.started ? "Clock Started" : "Start Game";
          startBtn.disabled = t.started || hasEnded;
        }
      }

      if (pauseBtn) {
        pauseBtn.hidden = t.untimed || !t.started || hasEnded;
        pauseBtn.textContent = t.paused ? "Resume" : "Pause";
        pauseBtn.disabled = hasEnded;
      }

      if (resignBtn) {
        resignBtn.disabled = hasEnded || (!t.untimed && !t.started);
      }

      if (drawBtn) {
        drawBtn.disabled = hasEnded || (!t.untimed && !t.started);
      }

      if (copyMovesBtn) {
        copyMovesBtn.disabled = !(state.history && state.history.length);
      }
    }

    function renderGamePanel(state) {
      if (!state) {
        return;
      }
      var profiles = getProfilesSnapshot();
      var t = getTimerSnapshot();

      if (turnEl) {
        var dot = state.turn === "b" ? "b" : "w";
        var label = state.turn === "b"
          ? profiles.b.name + " (Black) to move"
          : profiles.w.name + " (White) to move";

        if (terminalResult) {
          dot = terminalResult.winnerSide === "b" ? "b" : "w";
          label = terminalResult.title;
        } else if (!t.untimed && !t.started) {
          dot = "w";
          label = "Timed match ready — press Start Game";
        } else if (t.paused) {
          label = "Game paused (" + (state.turn === "b" ? "Black" : "White") + " next)";
        } else if (state.inCheckmate) {
          var winner = state.turn === "b" ? "w" : "b";
          dot = winner;
          label = "Checkmate · " + profiles[winner].name + " wins";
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
        if (terminalResult && terminalResult.reason === "timeout") {
          noticeEl.hidden = false;
          noticeEl.className = "puzzle-feedback is-ok";
          noticeEl.textContent = terminalResult.title + ". " + terminalResult.subtitle;
        } else if (terminalResult && terminalResult.reason === "resign") {
          noticeEl.hidden = false;
          noticeEl.className = "puzzle-feedback is-ok";
          noticeEl.textContent = terminalResult.title + ".";
        } else if (terminalResult && terminalResult.reason === "agreement") {
          noticeEl.hidden = false;
          noticeEl.className = "puzzle-feedback is-ok";
          noticeEl.textContent = terminalResult.title + ".";
        } else if (state.inCheckmate) {
          var mateSide = state.turn === "b" ? "w" : "b";
          noticeEl.hidden = false;
          noticeEl.className = "puzzle-feedback is-ok";
          noticeEl.textContent = "Checkmate! " + profiles[mateSide].name + " wins the game.";
        } else if (state.inStalemate) {
          noticeEl.hidden = false;
          noticeEl.className = "puzzle-feedback is-ok";
          noticeEl.textContent = "Stalemate — " + (state.turn === "b" ? profiles.b.name : profiles.w.name) + " has no legal moves, so the game ends in a draw.";
        } else if (state.inDraw) {
          noticeEl.hidden = false;
          noticeEl.className = "puzzle-feedback is-ok";
          noticeEl.textContent = "Draw by chess rules (insufficient material, threefold repetition, or fifty-move rule).";
        } else if (t.paused) {
          noticeEl.hidden = false;
          noticeEl.className = "puzzle-box";
          noticeEl.textContent = "Clock is paused. Press Resume to continue.";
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

      renderCapturesAndMaterial(state);
      renderMoveHistory(state);
      updatePlayerPanelsTurn(state);
      renderResultCard();
      updateMatchActionButtons();
      renderClockUI(t);
    }

    function syncAfterNaturalEnd(state) {
      if (!state || terminalResult) {
        return;
      }
      var profiles = getProfilesSnapshot();
      if (state.inCheckmate) {
        var winnerSide = state.turn === "b" ? "w" : "b";
        finishMatch({
          reason: "checkmate",
          winnerSide: winnerSide,
          title: profiles[winnerSide].name + " wins by checkmate",
          subtitle: profiles[winnerSide === "w" ? "b" : "w"].name + " was checkmated."
        });
      } else if (state.inStalemate) {
        finishMatch({
          reason: "stalemate",
          winnerSide: null,
          title: "Draw by stalemate",
          subtitle: profiles[state.turn].name + " has no legal moves and is not in check."
        });
      } else if (state.inDraw) {
        finishMatch({
          reason: "draw",
          winnerSide: null,
          title: "Game drawn by chess rules",
          subtitle: "Drawn by insufficient material, threefold repetition, or the fifty-move rule."
        });
      }
    }

    function executeFullReset() {
      closePromotionDialog(null);
      closeConfirmBox();
      terminalResult = null;
      lastSpecialNotice = "";
      setShareStatus("");
      if (timerCtrl) {
        timerCtrl.reset(selectedTimeConfig);
      }
      if (boardCtrl) {
        if (typeof boardCtrl.setStatusText === "function") {
          boardCtrl.setStatusText(null);
        }
        boardCtrl.load("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
        if (selectedTimeConfig.untimed) {
          boardCtrl.unlock();
          boardCtrl.setUndoEnabled(true);
        } else {
          boardCtrl.lock();
          boardCtrl.setUndoEnabled(false);
        }
        renderGamePanel(boardCtrl.getState());
      }
    }

    function requestResetConfirmation() {
      var state = boardCtrl ? boardCtrl.getState() : { history: [] };
      var t = getTimerSnapshot();
      if (!terminalResult && (!state.history || !state.history.length) && !t.started) {
        executeFullReset();
        return;
      }
      openConfirmBox(
        "reset",
        "Reset the board and start a fresh game? Current moves and clock time will be cleared.",
        executeFullReset
      );
    }

    function startCurrentGame() {
      if (terminalResult) {
        return;
      }
      closeConfirmBox();
      var t = getTimerSnapshot();
      if (t.untimed) {
        if (timerCtrl) {
          timerCtrl.startGame();
        }
        if (boardCtrl) {
          boardCtrl.unlock();
          boardCtrl.setUndoEnabled(true);
        }
      } else {
        if (boardCtrl) {
          boardCtrl.setUndoEnabled(false);
          boardCtrl.unlock();
        }
        if (timerCtrl) {
          timerCtrl.startGame();
        }
      }
      renderGamePanel(boardCtrl ? boardCtrl.getState() : null);
    }

    function selectTimePreset(presetSpec) {
      if (!PlayTimer || terminalResult) {
        return false;
      }
      var t = getTimerSnapshot();
      if (!t.untimed && t.started) {
        return false;
      }
      selectedTimeConfig = PlayTimer.parseTimeControl(presetSpec);
      saveTimeControl(selectedTimeConfig);
      if (timerCtrl) {
        timerCtrl.reset(selectedTimeConfig);
      }
      if (boardCtrl) {
        if (selectedTimeConfig.untimed) {
          boardCtrl.unlock();
          boardCtrl.setUndoEnabled(true);
        } else {
          boardCtrl.lock();
          boardCtrl.setUndoEnabled(false);
        }
        renderGamePanel(boardCtrl.getState());
      }
      return true;
    }

    // Intercept board's own Reset button in capture phase when game is active so user always confirms resets
    boardHost.addEventListener("click", function (event) {
      var btn = event.target && typeof event.target.closest === "function" ? event.target.closest('[data-a="r"]') : null;
      if (!btn) {
        return;
      }
      var state = boardCtrl ? boardCtrl.getState() : { history: [] };
      var t = getTimerSnapshot();
      if (terminalResult || (state.history && state.history.length > 0) || t.started) {
        event.preventDefault();
        if (typeof event.stopPropagation === "function") {
          event.stopPropagation();
        }
        requestResetConfirmation();
      }
    }, true);

    boardCtrl = window.Board(boardHost, undefined, {
      showControls: true,
      highlightLastMove: true,
      locked: !selectedTimeConfig.untimed,
      allowUndo: selectedTimeConfig.untimed,
      onPromotion: openPromotionDialog,
      renderPiece: function (piece) {
        if (!customizerCtrl) {
          return "";
        }
        var fn = customizerCtrl.getPieceRenderer();
        return fn ? fn(piece) : "";
      },
      onMove: function (move, game) {
        if (terminalResult) {
          return false;
        }
        var t = getTimerSnapshot();
        if (!t.untimed && !t.started) {
          return false;
        }
        if (t.paused) {
          return false;
        }
        if (t.untimed && timerCtrl && !t.started) {
          timerCtrl.startGame();
        }
        if (timerCtrl && !t.untimed) {
          timerCtrl.commitTurn(move.color);
        }

        lastSpecialNotice = describeSpecialEvent(move);
        var nextState = boardCtrl
          ? {
              fen: game.fen(),
              turn: game.turn(),
              inCheck: game.in_check(),
              inCheckmate: game.in_checkmate(),
              inStalemate: game.in_stalemate(),
              inDraw: game.in_draw(),
              gameOver: game.game_over(),
              history: game.history(),
              historyVerbose: game.history({ verbose: true })
            }
          : null;
        renderGamePanel(nextState);
        syncAfterNaturalEnd(nextState);
        return true;
      },
      onUndo: function (game) {
        if (terminalResult || !getTimerSnapshot().untimed) {
          return;
        }
        lastSpecialNotice = "";
        if (boardCtrl) {
          boardCtrl.unlock();
        }
        renderGamePanel({
          fen: game.fen(),
          turn: game.turn(),
          inCheck: game.in_check(),
          inCheckmate: game.in_checkmate(),
          inStalemate: game.in_stalemate(),
          inDraw: game.in_draw(),
          gameOver: game.game_over(),
          history: game.history(),
          historyVerbose: game.history({ verbose: true })
        });
      },
      onReset: function (game) {
        terminalResult = null;
        lastSpecialNotice = "";
        setShareStatus("");
        if (boardCtrl && typeof boardCtrl.setStatusText === "function") {
          boardCtrl.setStatusText(null);
        }
        if (timerCtrl) {
          timerCtrl.reset(selectedTimeConfig);
        }
        if (boardCtrl) {
          if (selectedTimeConfig.untimed) {
            boardCtrl.unlock();
            boardCtrl.setUndoEnabled(true);
          } else {
            boardCtrl.lock();
            boardCtrl.setUndoEnabled(false);
          }
        }
        renderGamePanel({
          fen: game.fen(),
          turn: game.turn(),
          inCheck: game.in_check(),
          inCheckmate: game.in_checkmate(),
          inStalemate: game.in_stalemate(),
          inDraw: game.in_draw(),
          gameOver: game.game_over(),
          history: game.history(),
          historyVerbose: game.history({ verbose: true })
        });
      }
    });

    function syncOptionButtons(containerEl, selector, buildHtml, updateBtn) {
      if (!containerEl) {
        return;
      }
      var existing = typeof containerEl.querySelectorAll === "function" ? containerEl.querySelectorAll(selector) : [];
      if (!existing || !existing.length) {
        containerEl.innerHTML = buildHtml();
        existing = typeof containerEl.querySelectorAll === "function" ? containerEl.querySelectorAll(selector) : [];
      }
      if (existing && existing.length) {
        for (var i = 0; i < existing.length; i += 1) {
          updateBtn(existing[i]);
        }
      }
    }

    // Wire Profile Editor UI
    function renderProfilesUI() {
      var p = getProfilesSnapshot();
      if (nameW) nameW.textContent = p.w.name;
      if (nameB) nameB.textContent = p.b.name;

      if (avatarW && PlayProfiles) avatarW.innerHTML = PlayProfiles.renderAvatarMarkup(p.w, "w");
      if (avatarB && PlayProfiles) avatarB.innerHTML = PlayProfiles.renderAvatarMarkup(p.b, "b");

      var inW = document.getElementById("profile-input-name-w");
      var inB = document.getElementById("profile-input-name-b");
      if (inW && document.activeElement !== inW) inW.value = p.w.name;
      if (inB && document.activeElement !== inB) inB.value = p.b.name;

      ["w", "b"].forEach(function (side) {
        var picker = document.getElementById("avatar-picker-" + side);
        if (!picker || !PlayProfiles) {
          return;
        }
        syncOptionButtons(
          picker,
          "[data-avatar-id]",
          function () {
            return PlayProfiles.AVATARS.map(function (av) {
              var isSelected = p[side].avatarType === "preset" && p[side].avatarId === av.id;
              return (
                '<button type="button" class="play-avatar-btn' + (isSelected ? " active" : "") + '" data-avatar-side="' + side + '" data-avatar-id="' + av.id + '" aria-label="Select ' + escapeHtml(av.label) + ' avatar for ' + (side === "w" ? "White" : "Black") + '" aria-pressed="' + (isSelected ? "true" : "false") + '">' +
                  av.svg +
                "</button>"
              );
            }).join("");
          },
          function (btn) {
            var avId = btn.getAttribute("data-avatar-id");
            var isSelected = p[side].avatarType === "preset" && p[side].avatarId === avId;
            if (btn.classList && typeof btn.classList.toggle === "function") {
              btn.classList.toggle("active", isSelected);
            }
            btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
          }
        );
      });
    }

    // Wire Board Customizer UI
    function renderCustomizerUI() {
      if (!customizerCtrl || !PlayCustomizer) {
        return;
      }
      var st = customizerCtrl.getState();
      var draft = st.draft;

      [
        { elId: "cust-palettes", attr: "data-cust-palette", prop: "palette", items: PlayCustomizer.PALETTES },
        { elId: "cust-frames", attr: "data-cust-frame", prop: "frame", items: PlayCustomizer.FRAMES },
        { elId: "cust-pieces", attr: "data-cust-piece", prop: "pieceStyle", items: PlayCustomizer.PIECE_STYLES }
      ].forEach(function (group) {
        var groupEl = document.getElementById(group.elId);
        if (!groupEl) {
          return;
        }
        syncOptionButtons(
          groupEl,
          "[" + group.attr + "]",
          function () {
            return group.items.map(function (item) {
              var active = draft[group.prop] === item.id;
              return '<button type="button" class="btn s' + (active ? " active" : " o") + '" ' + group.attr + '="' + item.id + '" aria-pressed="' + (active ? "true" : "false") + '">' + escapeHtml(item.label) + "</button>";
            }).join("");
          },
          function (btn) {
            var active = draft[group.prop] === btn.getAttribute(group.attr);
            if (btn.classList && typeof btn.classList.toggle === "function") {
              btn.classList.toggle("active", active);
              btn.classList.toggle("o", !active);
            }
            btn.setAttribute("aria-pressed", active ? "true" : "false");
          }
        );
      });

      var coordsCheck = document.getElementById("cust-coords");
      if (coordsCheck) {
        coordsCheck.checked = Boolean(draft.showCoordinates);
      }

      var previewBadge = document.getElementById("customizer-preview-badge");
      if (previewBadge) {
        previewBadge.hidden = !st.isDirty;
      }

      var cancelCustBtn = document.getElementById("cust-cancel");
      if (cancelCustBtn) {
        cancelCustBtn.disabled = !st.isDirty;
      }
    }

    // Event bindings
    if (startBtn) {
      startBtn.addEventListener("click", startCurrentGame);
    }

    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        if (!timerCtrl || terminalResult) {
          return;
        }
        var t = getTimerSnapshot();
        if (t.status === "running") {
          timerCtrl.pause();
          if (boardCtrl) boardCtrl.lock();
        } else if (t.status === "paused") {
          timerCtrl.resume();
          if (boardCtrl) boardCtrl.unlock();
        }
        renderGamePanel(boardCtrl ? boardCtrl.getState() : null);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", requestResetConfirmation);
    }

    if (resignBtn) {
      resignBtn.addEventListener("click", function () {
        if (terminalResult || !boardCtrl) {
          return;
        }
        var state = boardCtrl.getState();
        var loserSide = state.turn === "b" ? "b" : "w";
        var winnerSide = loserSide === "w" ? "b" : "w";
        var profiles = getProfilesSnapshot();
        openConfirmBox(
          "resign",
          profiles[loserSide].name + " (" + (loserSide === "w" ? "White" : "Black") + ") resigns — award win to " + profiles[winnerSide].name + "?",
          function () {
            finishMatch({
              reason: "resign",
              winnerSide: winnerSide,
              title: profiles[winnerSide].name + " wins by resignation",
              subtitle: profiles[loserSide].name + " resigned the game."
            });
          }
        );
      });
    }

    if (drawBtn) {
      drawBtn.addEventListener("click", function () {
        if (terminalResult) {
          return;
        }
        openConfirmBox(
          "draw",
          "End this game as a draw by mutual agreement?",
          function () {
            finishMatch({
              reason: "agreement",
              winnerSide: null,
              title: "Draw by agreement",
              subtitle: "Both players agreed to a draw."
            });
          }
        );
      });
    }

    if (confirmYesBtn) {
      confirmYesBtn.addEventListener("click", function () {
        var action = pendingConfirmAction;
        closeConfirmBox();
        if (action && typeof action.onConfirm === "function") {
          action.onConfirm();
        }
      });
    }

    if (confirmNoBtn) {
      confirmNoBtn.addEventListener("click", closeConfirmBox);
    }

    if (newGameBtn) {
      newGameBtn.addEventListener("click", executeFullReset);
    }

    if (copyResultBtn) {
      copyResultBtn.addEventListener("click", function () {
        if (!terminalResult) {
          return;
        }
        var text = formatResultShareText(terminalResult, getProfilesSnapshot(), getTimerSnapshot().label);
        copyToClipboard(text).then(function (ok) {
          setShareStatus(ok ? "Result summary copied to clipboard." : "Could not copy result automatically.");
        });
      });
    }

    if (shareResultBtn) {
      shareResultBtn.addEventListener("click", function () {
        if (!terminalResult || typeof navigator === "undefined" || typeof navigator.share !== "function") {
          return;
        }
        var text = formatResultShareText(terminalResult, getProfilesSnapshot(), getTimerSnapshot().label);
        navigator.share({
          title: "LearnChess Game Result",
          text: text,
          url: "https://learnchess.co.in/play-chess"
        }).then(function () {
          setShareStatus("Game result shared.");
        }).catch(function (err) {
          if (err && err.name === "AbortError") {
            setShareStatus("");
          } else {
            setShareStatus("Share dismissed.");
          }
        });
      });
    }

    if (copyMovesBtn) {
      copyMovesBtn.addEventListener("click", function () {
        var state = boardCtrl ? boardCtrl.getState() : { historyVerbose: [] };
        var movesText = formatMovesText(state.historyVerbose);
        if (!movesText) {
          return;
        }
        copyToClipboard(movesText).then(function (ok) {
          if (ok && noticeEl) {
            noticeEl.hidden = false;
            noticeEl.className = "puzzle-box";
            noticeEl.textContent = "Moves copied: " + movesText;
          }
        });
      });
    }

    if (promoChoicesEl) {
      promoChoicesEl.addEventListener("click", function (event) {
        var btn = event.target && typeof event.target.closest === "function" ? event.target.closest("[data-promo]") : null;
        if (!btn) {
          return;
        }
        closePromotionDialog(btn.getAttribute("data-promo"));
      });
    }

    if (promoCancelBtn) {
      promoCancelBtn.addEventListener("click", function () {
        closePromotionDialog(null);
      });
    }

    if (typeof document.addEventListener === "function") {
      document.addEventListener("keydown", function (event) {
        if (event.key !== "Escape") {
          return;
        }
        if (activePromoChoose) {
          closePromotionDialog(null);
        } else if (pendingConfirmAction) {
          closeConfirmBox();
        }
      });
    }

    // Time presets wiring
    if (presetGrid) {
      presetGrid.addEventListener("click", function (event) {
        var btn = event.target && typeof event.target.closest === "function" ? event.target.closest("[data-preset]") : null;
        if (!btn || isTimedActiveOrStarted()) {
          return;
        }
        var presetId = btn.getAttribute("data-preset");
        if (customClockErrEl) {
          customClockErrEl.hidden = true;
          customClockErrEl.textContent = "";
        }
        if (presetId === "custom") {
          if (customClockBox) {
            customClockBox._openCustom = true;
            customClockBox.hidden = false;
          }
          if (customMinutesInput && typeof customMinutesInput.focus === "function") {
            customMinutesInput.focus();
          }
          return;
        }
        if (customClockBox) {
          customClockBox._openCustom = false;
        }
        selectTimePreset(presetId);
      });
    }

    if (applyCustomClockBtn) {
      applyCustomClockBtn.addEventListener("click", function () {
        if (!PlayTimer || isTimedActiveOrStarted()) {
          return;
        }
        var mins = customMinutesInput ? Number(customMinutesInput.value) : 10;
        var inc = customIncInput ? Number(customIncInput.value) : 0;
        var check = PlayTimer.validateCustomControl(mins, inc);
        if (!check.valid) {
          if (customClockErrEl) {
            customClockErrEl.hidden = false;
            customClockErrEl.textContent = check.error;
          }
          return;
        }
        if (customClockErrEl) {
          customClockErrEl.hidden = true;
          customClockErrEl.textContent = "";
        }
        selectTimePreset({ id: "custom", baseMinutes: check.baseMinutes, incrementSec: check.incrementSec });
      });
    }

    // Tabs wiring
    var tabButtons = [
      document.getElementById("tab-setup"),
      document.getElementById("tab-profiles"),
      document.getElementById("tab-customizer")
    ].filter(Boolean);

    tabButtons.forEach(function (tabBtn) {
      tabBtn.addEventListener("click", function () {
        var targetId = tabBtn.getAttribute("aria-controls");
        tabButtons.forEach(function (btn) {
          var isSel = btn === tabBtn;
          btn.classList.toggle("active", isSel);
          btn.classList.toggle("o", !isSel);
          btn.setAttribute("aria-selected", isSel ? "true" : "false");
          var panel = document.getElementById(btn.getAttribute("aria-controls"));
          if (panel) {
            panel.hidden = btn.getAttribute("aria-controls") !== targetId;
          }
        });
      });
    });

    // Profiles wiring
    ["w", "b"].forEach(function (side) {
      var nameInput = document.getElementById("profile-input-name-" + side);
      if (nameInput && profilesCtrl) {
        var commitName = function () {
          var nextProfile = profilesCtrl.setName(side, nameInput.value);
          if (nextProfile && nameInput.value !== nextProfile.name) {
            nameInput.value = nextProfile.name;
          }
        };
        nameInput.addEventListener("change", commitName);
        nameInput.addEventListener("blur", function () {
          var cur = profilesCtrl.getProfile(side);
          if (cur && nameInput.value !== cur.name) {
            commitName();
          }
        });
        nameInput.addEventListener("keydown", function (event) {
          if (event && event.key === "Enter") {
            commitName();
          }
        });
      }

      var picker = document.getElementById("avatar-picker-" + side);
      if (picker && profilesCtrl) {
        picker.addEventListener("click", function (event) {
          var btn = event.target && typeof event.target.closest === "function" ? event.target.closest("[data-avatar-id]") : null;
          if (!btn) {
            return;
          }
          var errEl = document.getElementById("profile-error-" + side);
          if (errEl) {
            errEl.hidden = true;
            errEl.textContent = "";
          }
          profilesCtrl.selectAvatarPreset(side, btn.getAttribute("data-avatar-id"));
        });
      }

      var uploadBtn = document.getElementById("profile-upload-btn-" + side);
      var uploadInput = document.getElementById("profile-upload-" + side);
      if (uploadBtn && uploadInput) {
        uploadBtn.addEventListener("click", function () {
          if (typeof uploadInput.click === "function") {
            uploadInput.click();
          }
        });
      }
      if (uploadInput && profilesCtrl) {
        uploadInput.addEventListener("change", function () {
          var file = uploadInput.files && uploadInput.files[0];
          var errEl = document.getElementById("profile-error-" + side);
          if (!file) {
            return;
          }
          profilesCtrl.uploadPhoto(side, file).then(function (res) {
            if (errEl) {
              errEl.hidden = res.ok;
              errEl.textContent = res.ok ? "" : res.error;
            }
            uploadInput.value = "";
          });
        });
      }

      var clearBtn = document.getElementById("profile-clear-photo-" + side);
      if (clearBtn && profilesCtrl) {
        clearBtn.addEventListener("click", function () {
          var errEl = document.getElementById("profile-error-" + side);
          if (errEl) {
            errEl.hidden = true;
            errEl.textContent = "";
          }
          profilesCtrl.clearPhoto(side);
        });
      }
    });

    var resetProfilesBtn = document.getElementById("profiles-reset-all");
    if (resetProfilesBtn && profilesCtrl) {
      resetProfilesBtn.addEventListener("click", function () {
        profilesCtrl.resetAll();
      });
    }

    // Customizer wiring
    var palettesHost = document.getElementById("cust-palettes");
    if (palettesHost && customizerCtrl) {
      palettesHost.addEventListener("click", function (event) {
        var btn = event.target && typeof event.target.closest === "function" ? event.target.closest("[data-cust-palette]") : null;
        if (btn) customizerCtrl.setPreview({ palette: btn.getAttribute("data-cust-palette") });
      });
    }

    var framesHost = document.getElementById("cust-frames");
    if (framesHost && customizerCtrl) {
      framesHost.addEventListener("click", function (event) {
        var btn = event.target && typeof event.target.closest === "function" ? event.target.closest("[data-cust-frame]") : null;
        if (btn) customizerCtrl.setPreview({ frame: btn.getAttribute("data-cust-frame") });
      });
    }

    var piecesHost = document.getElementById("cust-pieces");
    if (piecesHost && customizerCtrl) {
      piecesHost.addEventListener("click", function (event) {
        var btn = event.target && typeof event.target.closest === "function" ? event.target.closest("[data-cust-piece]") : null;
        if (btn) customizerCtrl.setPreview({ pieceStyle: btn.getAttribute("data-cust-piece") });
      });
    }

    var coordsCheckbox = document.getElementById("cust-coords");
    if (coordsCheckbox && customizerCtrl) {
      coordsCheckbox.addEventListener("change", function () {
        customizerCtrl.setPreview({ showCoordinates: Boolean(coordsCheckbox.checked) });
      });
    }

    var custApplyBtn = document.getElementById("cust-apply");
    if (custApplyBtn && customizerCtrl) {
      custApplyBtn.addEventListener("click", function () {
        customizerCtrl.apply();
      });
    }

    var custCancelBtn = document.getElementById("cust-cancel");
    if (custCancelBtn && customizerCtrl) {
      custCancelBtn.addEventListener("click", function () {
        customizerCtrl.cancel();
      });
    }

    var custRestoreBtn = document.getElementById("cust-restore");
    if (custRestoreBtn && customizerCtrl) {
      custRestoreBtn.addEventListener("click", function () {
        customizerCtrl.restoreDefaults();
      });
    }

    // Initial render pass
    renderProfilesUI();
    renderCustomizerUI();
    renderClockUI(getTimerSnapshot());
    if (boardCtrl) {
      renderGamePanel(boardCtrl.getState());
    }

    var api = {
      getState: function () {
        return boardCtrl ? boardCtrl.getState() : null;
      },
      getMatchState: function () {
        return {
          board: boardCtrl ? boardCtrl.getState() : null,
          timer: getTimerSnapshot(),
          profiles: getProfilesSnapshot(),
          customizer: customizerCtrl ? customizerCtrl.getState() : null,
          result: terminalResult
        };
      },
      sync: function () {
        if (boardCtrl) {
          renderGamePanel(boardCtrl.getState());
        }
      },
      startGame: startCurrentGame,
      selectPreset: selectTimePreset,
      resetGame: executeFullReset,
      requestReset: requestResetConfirmation,
      timer: timerCtrl,
      profiles: profilesCtrl,
      customizer: customizerCtrl
    };

    window.LearnChess = window.LearnChess || {};
    window.LearnChess.playController = api;
    return api;
  }

  window.LearnChess = window.LearnChess || {};
  window.LearnChess.PlayHelpers = {
    PIECE_ORDER: PIECE_ORDER,
    PIECE_VALUES: PIECE_VALUES,
    getCapturedPieces: getCapturedPieces,
    getMaterialAdvantage: getMaterialAdvantage,
    buildMoveHistoryRows: buildMoveHistoryRows,
    formatMovesText: formatMovesText,
    formatResultShareText: formatResultShareText
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading" && typeof document.addEventListener === "function") {
      document.addEventListener("DOMContentLoaded", initPlayPage);
    } else {
      initPlayPage();
    }
  }
})();

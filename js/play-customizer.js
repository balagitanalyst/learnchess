(function () {
  "use strict";

  var STORAGE_KEY = "learnchess-play-prefs-v1";

  var PALETTES = [
    { id: "classic", label: "Classic Wood", light: "#f0d9b5", dark: "#b58863" },
    { id: "green", label: "Tournament Green", light: "#eeeed2", dark: "#769656" },
    { id: "navy", label: "Ocean Navy", light: "#dee3e6", dark: "#5d7b9d" },
    { id: "slate", label: "Walnut Slate", light: "#e8dfd5", dark: "#7f675b" },
    { id: "contrast", label: "High Contrast", light: "#ffffff", dark: "#4a5568" }
  ];

  var FRAMES = [
    { id: "classic", label: "Classic Border" },
    { id: "wood", label: "Wood Frame" },
    { id: "minimal", label: "Minimal Clean" }
  ];

  var PIECE_STYLES = [
    { id: "classic", label: "Classic Unicode" },
    { id: "neo-svg", label: "Neo Staunton SVG" },
    { id: "bold-svg", label: "Bold Staunton SVG" }
  ];

  var DEFAULTS = {
    palette: "classic",
    frame: "classic",
    pieceStyle: "classic",
    showCoordinates: true
  };

  function indexById(list) {
    var map = {};
    list.forEach(function (item) {
      map[item.id] = item;
    });
    return map;
  }

  var PALETTE_MAP = indexById(PALETTES);
  var FRAME_MAP = indexById(FRAMES);
  var PIECE_STYLE_MAP = indexById(PIECE_STYLES);

  function cloneTheme(theme) {
    return {
      palette: theme.palette,
      frame: theme.frame,
      pieceStyle: theme.pieceStyle,
      showCoordinates: Boolean(theme.showCoordinates)
    };
  }

  function normalizeTheme(raw) {
    var src = raw && typeof raw === "object" ? raw : {};
    return {
      palette: typeof src.palette === "string" && PALETTE_MAP[src.palette] ? src.palette : DEFAULTS.palette,
      frame: typeof src.frame === "string" && FRAME_MAP[src.frame] ? src.frame : DEFAULTS.frame,
      pieceStyle: typeof src.pieceStyle === "string" && PIECE_STYLE_MAP[src.pieceStyle] ? src.pieceStyle : DEFAULTS.pieceStyle,
      showCoordinates: typeof src.showCoordinates === "boolean" ? src.showCoordinates : DEFAULTS.showCoordinates
    };
  }

  function themesEqual(a, b) {
    return (
      a.palette === b.palette &&
      a.frame === b.frame &&
      a.pieceStyle === b.pieceStyle &&
      Boolean(a.showCoordinates) === Boolean(b.showCoordinates)
    );
  }

  function renderStauntonSvg(type, color, pieceStyle) {
    var t = typeof type === "string" ? type.toLowerCase() : "";
    if ("kqrbnp".indexOf(t) === -1 || t.length !== 1) {
      return "";
    }
    if (pieceStyle !== "neo-svg" && pieceStyle !== "bold-svg") {
      return "";
    }

    var isWhite = color !== "b";
    var isBold = pieceStyle === "bold-svg";
    var fill = isWhite ? (isBold ? "#faf7f0" : "#ffffff") : (isBold ? "#111827" : "#1b2234");
    var stroke = isWhite ? "#14213d" : "#0b101b";
    var accent = isWhite ? "#14213d" : (isBold ? "#f0d9b5" : "#dfe5f2");
    var sw = isBold ? "2.35" : "1.65";

    var body = "";
    if (t === "k") {
      body =
        '<path d="M22.5 6.5v5M19.5 9h6" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linecap="round"/>' +
        '<path d="M22.5 11.8c-2.2 0-3.8 1.5-3.8 3.2-3.4-1.8-8.2-.2-8.2 4.6 0 3.7 2.8 6.4 4.8 8.4h14.4c2-2 4.8-4.7 4.8-8.4 0-4.8-4.8-6.4-8.2-4.6 0-1.7-1.6-3.2-3.8-3.2z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"/>' +
        '<path d="M15.3 28c4.6-1.4 9.8-1.4 14.4 0M14.5 31.8h16" stroke="' + accent + '" stroke-width="1.4" stroke-linecap="round"/>' +
        '<path d="M12.5 31.5h20l1 3.5c0 1.4-4.8 2.5-11 2.5s-11-1.1-11-2.5z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"/>';
    } else if (t === "q") {
      body =
        '<circle cx="9.5" cy="14" r="1.8" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.3"/>' +
        '<circle cx="15.5" cy="10.8" r="1.8" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.3"/>' +
        '<circle cx="22.5" cy="9.5" r="2" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.3"/>' +
        '<circle cx="29.5" cy="10.8" r="1.8" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.3"/>' +
        '<circle cx="35.5" cy="14" r="1.8" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.3"/>' +
        '<path d="M10.5 16l4 13.5h16l4-13.5-5.8 7-6.2-11.2L16.3 23z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"/>' +
        '<path d="M14.5 29.5c5.2-1.2 10.8-1.2 16 0" stroke="' + accent + '" stroke-width="1.4" stroke-linecap="round"/>' +
        '<path d="M12 32.5h21l1 3.2c0 1.3-5.2 2.3-11.5 2.3S11 37 11 35.7z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"/>';
    } else if (t === "r") {
      body =
        '<path d="M12.5 9.5h4.2v3.2h3.7V9.5h4.2v3.2h3.7V9.5h4.2v6.8l-2.8 2.4v10.8l2.5 2.6v4.6H12.8v-4.6l2.5-2.6V18.7l-2.8-2.4z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"/>' +
        '<path d="M15.4 18.7h14.2M15.4 29.5h14.2M13.8 32.4h17.4" stroke="' + accent + '" stroke-width="1.4" stroke-linecap="round"/>';
    } else if (t === "b") {
      body =
        '<circle cx="22.5" cy="9.2" r="2.3" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>' +
        '<path d="M22.5 11.8c-5.4 3.5-8 8.8-6.4 15.2h12.8c1.6-6.4-1-11.7-6.4-15.2z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"/>' +
        '<path d="M19.8 21.8l5.4-5.2M17 27h11" stroke="' + accent + '" stroke-width="1.5" stroke-linecap="round"/>' +
        '<path d="M13 30.8h19l1.2 4c0 1.4-4.8 2.5-10.7 2.5S11.8 36.2 11.8 34.8z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"/>';
    } else if (t === "n") {
      body =
        '<path d="M15.5 30.5h15.2c1.2-4.6 1.5-10.8-1-15.2-1.8-3.2-4.9-5.5-8.5-6.6l-.8 2.8-4-1.8-1.4 3.2-4.2 5.4c-.6.8-.1 2.2.9 2.6l2.8.8 3.6-1.4-1.8 3.4c-1.4 2.4-1.8 4.4-.8 6.8z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"/>' +
        '<circle cx="17.2" cy="15.8" r="1.25" fill="' + accent + '"/>' +
        '<path d="M26.5 13.5c2 3.4 2.5 7.6 1.8 13.2" stroke="' + accent + '" stroke-width="1.35" stroke-linecap="round" fill="none"/>' +
        '<path d="M12.5 31h20l1 4.2c0 1.3-4.9 2.3-11 2.3S11.5 36.5 11.5 35.2z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"/>';
    } else if (t === "p") {
      body =
        '<circle cx="22.5" cy="14.2" r="4.8" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>' +
        '<path d="M17.2 20.5h10.6c-1.4 3.5-.6 7.5 2.7 10.5H14.5c3.3-3 4.1-7 2.7-10.5z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"/>' +
        '<path d="M17 20.5h11" stroke="' + accent + '" stroke-width="1.35" stroke-linecap="round"/>' +
        '<path d="M13 31.4h19l1.2 3.8c0 1.3-4.8 2.3-10.7 2.3S11.8 36.5 11.8 35.2z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linejoin="round"/>';
    }

    return '<svg class="play-staunton-svg" viewBox="0 0 45 45" width="100%" height="100%" aria-hidden="true">' + body + "</svg>";
  }

  function getPieceRenderer(pieceStyle) {
    if (pieceStyle !== "neo-svg" && pieceStyle !== "bold-svg") {
      return null;
    }
    return function renderCustomPiece(piece) {
      if (!piece || !piece.type) {
        return "";
      }
      return renderStauntonSvg(piece.type, piece.color, pieceStyle);
    };
  }

  function applyToElement(el, theme) {
    if (!el || typeof el.setAttribute !== "function") {
      return;
    }
    var norm = normalizeTheme(theme);
    el.setAttribute("data-board-theme", norm.palette);
    el.setAttribute("data-board-frame", norm.frame);
    el.setAttribute("data-board-coords", norm.showCoordinates ? "true" : "false");
    el.setAttribute("data-piece-style", norm.pieceStyle);
  }

  function resolveStorage(customStorage) {
    if (typeof customStorage !== "undefined") {
      return customStorage;
    }
    try {
      return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
    } catch (err) {
      return null;
    }
  }

  function create(options) {
    options = options || {};
    var onChange = typeof options.onChange === "function" ? options.onChange : null;
    var stageEl = options.stageElement || null;
    var memoryTheme = cloneTheme(DEFAULTS);
    var storageAvailable = true;

    function readRootPrefs() {
      var storage = resolveStorage(options.storage);
      if (!storage || typeof storage.getItem !== "function") {
        storageAvailable = false;
        return null;
      }
      var raw;
      try {
        raw = storage.getItem(STORAGE_KEY);
        storageAvailable = true;
      } catch (err) {
        storageAvailable = false;
        return null;
      }
      if (!raw) {
        return {};
      }
      try {
        var parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
      } catch (parseErr) {
        return {};
      }
    }

    function loadSaved() {
      var root = readRootPrefs();
      if (!root) {
        return cloneTheme(memoryTheme);
      }
      var norm = normalizeTheme(root.boardTheme);
      memoryTheme = cloneTheme(norm);
      return cloneTheme(norm);
    }

    function persistSaved(theme) {
      var norm = normalizeTheme(theme);
      memoryTheme = cloneTheme(norm);

      var root = readRootPrefs();
      var storage = resolveStorage(options.storage);
      if (!storage || typeof storage.setItem !== "function" || root === null) {
        storageAvailable = false;
        return false;
      }

      try {
        root.version = 1;
        root.boardTheme = norm;
        storage.setItem(STORAGE_KEY, JSON.stringify(root));
        storageAvailable = true;
        return true;
      } catch (err) {
        storageAvailable = false;
        return false;
      }
    }

    var saved = loadSaved();
    var draft = cloneTheme(saved);
    applyToElement(stageEl, saved);

    function syncStageAndNotify(activeTheme, isPreview) {
      applyToElement(stageEl, activeTheme);
      if (onChange) {
        onChange(cloneTheme(activeTheme), { isPreview: Boolean(isPreview) });
      }
    }

    function setPreview(partial) {
      var next = normalizeTheme({
        palette: partial && "palette" in partial ? partial.palette : draft.palette,
        frame: partial && "frame" in partial ? partial.frame : draft.frame,
        pieceStyle: partial && "pieceStyle" in partial ? partial.pieceStyle : draft.pieceStyle,
        showCoordinates: partial && "showCoordinates" in partial ? partial.showCoordinates : draft.showCoordinates
      });
      draft = next;
      syncStageAndNotify(draft, true);
      return cloneTheme(draft);
    }

    function apply() {
      saved = cloneTheme(draft);
      persistSaved(saved);
      syncStageAndNotify(saved, false);
      return cloneTheme(saved);
    }

    function cancel() {
      draft = cloneTheme(saved);
      syncStageAndNotify(saved, false);
      return cloneTheme(saved);
    }

    function restoreDefaults() {
      saved = cloneTheme(DEFAULTS);
      draft = cloneTheme(DEFAULTS);
      persistSaved(saved);
      syncStageAndNotify(saved, false);
      return cloneTheme(saved);
    }

    function getState() {
      var dirty = !themesEqual(saved, draft);
      return {
        saved: cloneTheme(saved),
        draft: cloneTheme(draft),
        isDirty: dirty,
        previewing: dirty
      };
    }

    return {
      getState: getState,
      getApplied: function () { return cloneTheme(saved); },
      getDraft: function () { return cloneTheme(draft); },
      setPreview: setPreview,
      apply: apply,
      cancel: cancel,
      restoreDefaults: restoreDefaults,
      getPieceRenderer: function () {
        return getPieceRenderer(draft.pieceStyle);
      },
      isStorageAvailable: function () {
        readRootPrefs();
        return storageAvailable;
      }
    };
  }

  window.LearnChess = window.LearnChess || {};
  window.LearnChess.PlayCustomizer = {
    STORAGE_KEY: STORAGE_KEY,
    PALETTES: PALETTES.map(function (p) { return { id: p.id, label: p.label, light: p.light, dark: p.dark }; }),
    FRAMES: FRAMES.map(function (f) { return { id: f.id, label: f.label }; }),
    PIECE_STYLES: PIECE_STYLES.map(function (s) { return { id: s.id, label: s.label }; }),
    DEFAULTS: cloneTheme(DEFAULTS),
    normalizeTheme: normalizeTheme,
    renderStauntonSvg: renderStauntonSvg,
    getPieceRenderer: getPieceRenderer,
    applyToElement: applyToElement,
    create: create
  };
})();

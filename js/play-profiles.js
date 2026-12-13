(function () {
  "use strict";

  var STORAGE_KEY = "learnchess-play-prefs-v1";
  var MAX_NAME_LENGTH = 28;
  var ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
  var MAX_RAW_BYTES = 5 * 1024 * 1024;
  var TARGET_SIZE = 128;
  var MAX_OUTPUT_BYTES = 40 * 1024;
  var DATA_URL_REGEX = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i;

  var AVATARS = [
    {
      id: "knight",
      label: "Knight Crest",
      svg: '<svg viewBox="0 0 40 40" role="img" aria-label="Knight Crest"><rect width="40" height="40" rx="10" fill="#14213d"/><path d="M13 31h14v-3H13zm2-4h10l1.2-7.5c.4-2.8-.6-5.7-2.8-7.4l-2.4-2.1-1.3 1.7-3.4-1.7-2.6 4.4c-.4.7.1 1.6.9 1.6h3.2l-1.8 3.6c-.8 1.5-1 3.2-1 7.4z" fill="#e0a82e"/></svg>'
    },
    {
      id: "queen",
      label: "Golden Crown",
      svg: '<svg viewBox="0 0 40 40" role="img" aria-label="Golden Crown"><rect width="40" height="40" rx="10" fill="#2d6a4f"/><path d="M10 29h20v3H10zm1-3 2-12 4.5 5 2.5-7 2.5 7 4.5-5 2 12z" fill="#faf7f0"/><circle cx="13" cy="12" r="2" fill="#e0a82e"/><circle cx="20" cy="10" r="2.2" fill="#e0a82e"/><circle cx="27" cy="12" r="2" fill="#e0a82e"/></svg>'
    },
    {
      id: "rook",
      label: "Fortress Rook",
      svg: '<svg viewBox="0 0 40 40" role="img" aria-label="Fortress Rook"><rect width="40" height="40" rx="10" fill="#5d7b9d"/><path d="M12 31h16v-3H12zm2-4h12l-1-10 2-2V10h-3v2.5h-2.5V10h-3v2.5H16V10h-3v5l2 2z" fill="#ffffff"/></svg>'
    },
    {
      id: "bishop",
      label: "Emerald Mitre",
      svg: '<svg viewBox="0 0 40 40" role="img" aria-label="Emerald Mitre"><rect width="40" height="40" rx="10" fill="#1e3a5f"/><circle cx="20" cy="10.5" r="2.2" fill="#e0a82e"/><path d="M13 31h14v-3H13zm1.5-4h11c.5-4.5-.8-8.8-5.5-13.5-4.7 4.7-6 9-5.5 13.5z" fill="#faf7f0"/><path d="M17.5 22.5 22.5 17.5" stroke="#1e3a5f" stroke-width="2" stroke-linecap="round"/></svg>'
    },
    {
      id: "king",
      label: "Royal Shield",
      svg: '<svg viewBox="0 0 40 40" role="img" aria-label="Royal Shield"><rect width="40" height="40" rx="10" fill="#7a5600"/><path d="M19 8h2v4h3v2h-3v3h-2v-3h-3v-2h3z" fill="#faf7f0"/><path d="M13 31h14v-3H13zm1-4h12c1.2-4.2-.2-8-6-9-5.8 1-7.2 4.8-6 9z" fill="#e0a82e"/></svg>'
    },
    {
      id: "pawn",
      label: "Pioneer Pawn",
      svg: '<svg viewBox="0 0 40 40" role="img" aria-label="Pioneer Pawn"><rect width="40" height="40" rx="10" fill="#3a4a6b"/><circle cx="20" cy="13" r="4.2" fill="#faf7f0"/><path d="M13 31h14v-3H13zm2.5-4h9c-.6-3.8-2-6.5-4.5-8.5-2.5 2-3.9 4.7-4.5 8.5z" fill="#e0a82e"/></svg>'
    }
  ];

  var AVATAR_MAP = {};
  AVATARS.forEach(function (item) {
    AVATAR_MAP[item.id] = item;
  });

  function defaultNameForSide(side) {
    return side === "b" ? "Black" : "White";
  }

  function defaultAvatarForSide(side) {
    return side === "b" ? "queen" : "knight";
  }

  function defaultProfile(side) {
    return {
      name: defaultNameForSide(side),
      avatarType: "preset",
      avatarId: defaultAvatarForSide(side),
      photoDataUrl: ""
    };
  }

  function defaultProfilesState() {
    return {
      w: defaultProfile("w"),
      b: defaultProfile("b")
    };
  }

  function sanitizeName(raw, side) {
    if (typeof raw !== "string") {
      return defaultNameForSide(side);
    }
    var cleaned = raw.replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH).trim();
    return cleaned || defaultNameForSide(side);
  }

  function isValidPhotoDataUrl(url) {
    return typeof url === "string" && url.length <= 60000 && DATA_URL_REGEX.test(url);
  }

  function normalizeProfile(raw, side) {
    var base = defaultProfile(side);
    if (!raw || typeof raw !== "object") {
      return base;
    }

    base.name = sanitizeName(raw.name, side);
    if (typeof raw.avatarId === "string" && AVATAR_MAP[raw.avatarId]) {
      base.avatarId = raw.avatarId;
    }
    if (raw.avatarType === "photo" && isValidPhotoDataUrl(raw.photoDataUrl)) {
      base.avatarType = "photo";
      base.photoDataUrl = raw.photoDataUrl;
    } else {
      base.avatarType = "preset";
      base.photoDataUrl = "";
    }
    return base;
  }

  function normalizeProfilesState(raw) {
    var src = raw && typeof raw === "object" ? raw : {};
    return {
      w: normalizeProfile(src.w, "w"),
      b: normalizeProfile(src.b, "b")
    };
  }

  function cloneProfile(profile) {
    return {
      name: profile.name,
      avatarType: profile.avatarType,
      avatarId: profile.avatarId,
      photoDataUrl: profile.photoDataUrl
    };
  }

  function cloneProfilesState(state) {
    return {
      w: cloneProfile(state.w),
      b: cloneProfile(state.b)
    };
  }

  function dataUrlByteSize(dataUrl) {
    if (typeof dataUrl !== "string") {
      return 0;
    }
    var commaIdx = dataUrl.indexOf(",");
    if (commaIdx === -1) {
      return 0;
    }
    var b64 = dataUrl.slice(commaIdx + 1);
    var padding = b64.endsWith("==") ? 2 : (b64.endsWith("=") ? 1 : 0);
    return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
  }

  function validateImageFile(file) {
    if (!file || typeof file !== "object") {
      return { valid: false, error: "Please select an image file." };
    }

    var mime = typeof file.type === "string" ? file.type.trim().toLowerCase() : "";
    var name = typeof file.name === "string" ? file.name.trim().toLowerCase() : "";

    if (mime === "image/svg+xml" || /\.svgz?$/i.test(name)) {
      return {
        valid: false,
        error: "SVG images are not permitted. Please upload a PNG, JPEG, or WebP image."
      };
    }

    if (ALLOWED_IMAGE_TYPES.indexOf(mime) === -1) {
      return {
        valid: false,
        error: "Unsupported image format. Only PNG, JPEG, and WebP files are allowed."
      };
    }

    var size = Number(file.size);
    if (!Number.isFinite(size) || size <= 0) {
      return { valid: false, error: "The selected image file is empty." };
    }

    if (size > MAX_RAW_BYTES) {
      return {
        valid: false,
        error: "Image file is too large. Please choose a file up to 5 MB."
      };
    }

    return { valid: true, error: "", type: mime, size: size };
  }

  function defaultReadDataUrl(file) {
    return new Promise(function (resolve, reject) {
      if (typeof FileReader === "undefined") {
        reject(new Error("FileReader is unavailable."));
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        resolve(typeof reader.result === "string" ? reader.result : "");
      };
      reader.onerror = function () {
        reject(new Error("Could not read image file."));
      };
      reader.readAsDataURL(file);
    });
  }

  function defaultLoadImage(src) {
    return new Promise(function (resolve, reject) {
      if (typeof Image === "undefined") {
        reject(new Error("Image decoding is unavailable."));
        return;
      }
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth || img.width || 0;
        var h = img.naturalHeight || img.height || 0;
        if (w <= 0 || h <= 0) {
          reject(new Error("Decoded image has invalid dimensions."));
          return;
        }
        resolve(img);
      };
      img.onerror = function () {
        reject(new Error("Could not decode image."));
      };
      img.src = src;
    });
  }

  function defaultCreateCanvas(width, height) {
    if (typeof document === "undefined" || typeof document.createElement !== "function") {
      return null;
    }
    var canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function encodeCroppedCanvas(canvas, img) {
    var ctx = canvas && typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
    if (!ctx) {
      return "";
    }
    var iw = img.naturalWidth || img.width || TARGET_SIZE;
    var ih = img.naturalHeight || img.height || TARGET_SIZE;
    var side = Math.min(iw, ih);
    var sx = Math.floor((iw - side) / 2);
    var sy = Math.floor((ih - side) / 2);

    ctx.clearRect(0, 0, TARGET_SIZE, TARGET_SIZE);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, TARGET_SIZE, TARGET_SIZE);

    var attempts = [
      ["image/webp", 0.82],
      ["image/jpeg", 0.82],
      ["image/webp", 0.65],
      ["image/jpeg", 0.65],
      ["image/jpeg", 0.48],
      ["image/jpeg", 0.34]
    ];

    for (var i = 0; i < attempts.length; i++) {
      try {
        var out = canvas.toDataURL(attempts[i][0], attempts[i][1]);
        if (isValidPhotoDataUrl(out) && dataUrlByteSize(out) <= MAX_OUTPUT_BYTES) {
          return out;
        }
      } catch (err) {
        // Continue to next encoding format/quality
      }
    }
    return "";
  }

  function processAvatarFile(file, helpers) {
    helpers = helpers || {};
    var check = validateImageFile(file);
    if (!check.valid) {
      return Promise.resolve({ ok: false, error: check.error, photoDataUrl: "", byteSize: 0 });
    }

    var readDataUrl = typeof helpers.readDataUrl === "function" ? helpers.readDataUrl : defaultReadDataUrl;
    var loadImage = typeof helpers.loadImage === "function" ? helpers.loadImage : defaultLoadImage;
    var createCanvas = typeof helpers.createCanvas === "function" ? helpers.createCanvas : defaultCreateCanvas;

    return Promise.resolve()
      .then(function () {
        return readDataUrl(file);
      })
      .then(function (rawSrc) {
        if (!rawSrc || !/^data:image\/(png|jpeg|webp);/i.test(rawSrc)) {
          throw new Error("Unsupported decoded image header.");
        }
        return loadImage(rawSrc);
      })
      .then(function (img) {
        var canvas = createCanvas(TARGET_SIZE, TARGET_SIZE);
        var encoded = encodeCroppedCanvas(canvas, img);
        if (!encoded) {
          throw new Error("Could not resize and compress image within 40 KB.");
        }
        return {
          ok: true,
          error: "",
          photoDataUrl: encoded,
          byteSize: dataUrlByteSize(encoded)
        };
      })
      .catch(function (err) {
        return {
          ok: false,
          error: err && err.message ? err.message : "Unable to process image.",
          photoDataUrl: "",
          byteSize: 0
        };
      });
  }

  function escapeAttr(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderAvatarMarkup(profile, side) {
    var norm = normalizeProfile(profile, side);
    if (norm.avatarType === "photo" && isValidPhotoDataUrl(norm.photoDataUrl)) {
      return '<img class="play-avatar-img" src="' + escapeAttr(norm.photoDataUrl) + '" alt="' + escapeAttr(norm.name) + ' avatar" width="40" height="40">';
    }
    var preset = AVATAR_MAP[norm.avatarId] || AVATAR_MAP[defaultAvatarForSide(side)];
    return preset.svg;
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
    var memoryState = defaultProfilesState();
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

    function readProfiles() {
      var root = readRootPrefs();
      if (!root) {
        return cloneProfilesState(memoryState);
      }
      var normalized = normalizeProfilesState(root.profiles);
      memoryState = cloneProfilesState(normalized);
      return cloneProfilesState(normalized);
    }

    function writeProfiles(nextProfiles) {
      var normalized = normalizeProfilesState(nextProfiles);
      memoryState = cloneProfilesState(normalized);

      var root = readRootPrefs();
      var storage = resolveStorage(options.storage);
      if (!storage || typeof storage.setItem !== "function" || root === null) {
        storageAvailable = false;
        return false;
      }

      try {
        root.version = 1;
        root.profiles = normalized;
        storage.setItem(STORAGE_KEY, JSON.stringify(root));
        storageAvailable = true;
        return true;
      } catch (err) {
        storageAvailable = false;
        return false;
      }
    }

    function notify() {
      if (onChange) {
        onChange(readProfiles());
      }
    }

    function setName(side, rawName) {
      var s = side === "b" ? "b" : "w";
      var state = readProfiles();
      state[s].name = sanitizeName(rawName, s);
      writeProfiles(state);
      notify();
      return cloneProfile(state[s]);
    }

    function selectAvatarPreset(side, avatarId) {
      var s = side === "b" ? "b" : "w";
      if (!AVATAR_MAP[avatarId]) {
        return null;
      }
      var state = readProfiles();
      state[s].avatarType = "preset";
      state[s].avatarId = avatarId;
      state[s].photoDataUrl = "";
      writeProfiles(state);
      notify();
      return cloneProfile(state[s]);
    }

    function uploadPhoto(side, file, helpers) {
      var s = side === "b" ? "b" : "w";
      return processAvatarFile(file, helpers).then(function (res) {
        if (!res.ok) {
          return res;
        }
        var state = readProfiles();
        state[s].avatarType = "photo";
        state[s].photoDataUrl = res.photoDataUrl;
        writeProfiles(state);
        notify();
        return {
          ok: true,
          error: "",
          profile: cloneProfile(state[s]),
          byteSize: res.byteSize
        };
      });
    }

    function clearPhoto(side) {
      var s = side === "b" ? "b" : "w";
      var state = readProfiles();
      state[s].avatarType = "preset";
      state[s].photoDataUrl = "";
      writeProfiles(state);
      notify();
      return cloneProfile(state[s]);
    }

    function resetProfile(side) {
      var s = side === "b" ? "b" : "w";
      var state = readProfiles();
      state[s] = defaultProfile(s);
      writeProfiles(state);
      notify();
      return cloneProfile(state[s]);
    }

    function resetAll() {
      var clean = defaultProfilesState();
      writeProfiles(clean);
      notify();
      return cloneProfilesState(clean);
    }

    function getProfile(side) {
      var s = side === "b" ? "b" : "w";
      return cloneProfile(readProfiles()[s]);
    }

    // Initialize in-memory cache from storage safely
    readProfiles();

    return {
      getState: readProfiles,
      getProfile: getProfile,
      setName: setName,
      selectAvatarPreset: selectAvatarPreset,
      uploadPhoto: uploadPhoto,
      clearPhoto: clearPhoto,
      resetProfile: resetProfile,
      resetAll: resetAll,
      renderAvatar: function (side) {
        return renderAvatarMarkup(getProfile(side), side);
      },
      isStorageAvailable: function () {
        readRootPrefs();
        return storageAvailable;
      }
    };
  }

  window.LearnChess = window.LearnChess || {};
  window.LearnChess.PlayProfiles = {
    STORAGE_KEY: STORAGE_KEY,
    MAX_NAME_LENGTH: MAX_NAME_LENGTH,
    ALLOWED_IMAGE_TYPES: ALLOWED_IMAGE_TYPES.slice(),
    MAX_RAW_BYTES: MAX_RAW_BYTES,
    TARGET_SIZE: TARGET_SIZE,
    MAX_OUTPUT_BYTES: MAX_OUTPUT_BYTES,
    AVATARS: AVATARS.map(function (a) {
      return { id: a.id, label: a.label, svg: a.svg };
    }),
    sanitizeName: sanitizeName,
    validateImageFile: validateImageFile,
    processAvatarFile: processAvatarFile,
    renderAvatarMarkup: renderAvatarMarkup,
    create: create
  };
})();

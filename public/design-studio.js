/* Luma Prints design studio — customer photo and holiday-card layouts. */
(function (global) {
  "use strict";

  var DPI = 300;
  var MAX_LONG_EDGE = 4096;
  var MAX_CANVAS_PIXELS = 16000000;
  var WORK_MAX_EDGE = 2048;
  var PIXEL_RATIO_CAP = 2;
  var UNDO_LIMIT = 50;
  var YEAR = "2026";

  var FONTS = [
    { id: "serif", family: "Instrument Serif, Georgia, serif", label: "Instrument Serif" },
    { id: "sans", family: "Plus Jakarta Sans, Helvetica, sans-serif", label: "Plus Jakarta Sans" },
    { id: "body", family: "DM Sans, Helvetica, sans-serif", label: "DM Sans" },
    { id: "georgia", family: "Georgia, Times New Roman, serif", label: "Georgia" },
    { id: "montserrat", family: "Montserrat, Helvetica, sans-serif", label: "Montserrat" },
    { id: "playfair", family: "Playfair Display, Georgia, serif", label: "Playfair Display" },
    { id: "lora", family: "Lora, Georgia, serif", label: "Lora" },
    { id: "cormorant", family: "Cormorant Garamond, Georgia, serif", label: "Cormorant Garamond" },
    { id: "cinzel", family: "Cinzel, Georgia, serif", label: "Cinzel" },
    { id: "oswald", family: "Oswald, Helvetica, sans-serif", label: "Oswald" },
    { id: "great-vibes", family: "Great Vibes, cursive", label: "Great Vibes" },
    { id: "dancing", family: "Dancing Script, cursive", label: "Dancing Script" },
    { id: "pacifico", family: "Pacifico, cursive", label: "Pacifico" },
    { id: "amatic", family: "Amatic SC, cursive", label: "Amatic SC" },
    { id: "mountains", family: "Mountains of Christmas, cursive", label: "Mountains of Christmas" },
    { id: "inter", family: "Inter, Helvetica, sans-serif", label: "Inter" },
    { id: "lato", family: "Lato, Helvetica, sans-serif", label: "Lato" }
  ];

  var STUDIO_FONT_HREF = "https://fonts.googleapis.com/css2?family=Amatic+SC:wght@400;700&family=Cinzel:wght@400;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=Dancing+Script:wght@400;600;700&family=Great+Vibes&family=Lora:ital,wght@0,400;0,600;0,700;1,400&family=Montserrat:ital,wght@0,400;0,600;0,700;0,800;1,400&family=Inter:wght@400;500;600;700;800&family=Lato:wght@400;700;900&family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=DM+Sans:opsz,wght@9..40,400;9..40,600;9..40,700&family=Mountains+of+Christmas:wght@400;700&family=Oswald:wght@400;500;600&family=Pacifico&family=Playfair+Display:ital,wght@0,400;0,600;0,700;0,800;1,400&display=swap";

  // Bold / italic faces the card templates use, loaded up front so exports
  // never fall back to a synthetic bold.
  var STYLED_FACES = [
    '600 24px "Montserrat"', '700 24px "Montserrat"', '800 24px "Montserrat"',
    '500 24px "Inter"', '600 24px "Inter"', '700 24px "Inter"', '800 24px "Inter"',
    '700 24px "Lato"', '700 24px "Playfair Display"', '700 24px "Cinzel"', '600 24px "Lora"',
    'italic 24px "Cormorant Garamond"', '600 24px "Cormorant Garamond"', 'italic 24px "Playfair Display"'
  ];

  function injectFontStylesheet() {
    if (document.getElementById("ls-fonts-link")) return;
    var link = document.createElement("link");
    link.id = "ls-fonts-link";
    link.rel = "stylesheet";
    link.href = STUDIO_FONT_HREF;
    document.head.appendChild(link);
  }

  function fontName(family) {
    return String(family || "").split(",")[0].replace(/['"]/g, "").trim();
  }

  function ensureFontsLoaded() {
    injectFontStylesheet();
    var link = document.getElementById("ls-fonts-link");
    var sheetReady = Promise.resolve();
    if (link && !link.sheet) {
      sheetReady = new Promise(function (resolve) {
        var done = function () { resolve(); };
        link.addEventListener("load", done);
        link.addEventListener("error", done);
        setTimeout(done, 8000);
      });
    }
    return sheetReady.then(function () {
      if (!document.fonts || !document.fonts.load) return null;
      var loads = FONTS.map(function (f) {
        var name = fontName(f.family);
        return document.fonts.load('24px "' + name + '"').catch(function () { return null; });
      }).concat(STYLED_FACES.map(function (face) {
        return document.fonts.load(face).catch(function () { return null; });
      }));
      return Promise.all(loads).then(function () { return document.fonts.ready; });
    });
  }
  injectFontStylesheet();

  var BORDERS = [
    { id: "none", label: "None", width: 0, color: null, bottomExtra: 0, double: false },
    { id: "white-thin", label: "White thin", width: 0.02, color: "#ffffff", bottomExtra: 0, double: false },
    { id: "white-medium", label: "White medium", width: 0.045, color: "#ffffff", bottomExtra: 0, double: false },
    { id: "white-thick", label: "White thick", width: 0.08, color: "#ffffff", bottomExtra: 0, double: false },
    { id: "black-thin", label: "Black thin", width: 0.02, color: "#111111", bottomExtra: 0, double: false },
    { id: "black-medium", label: "Black medium", width: 0.045, color: "#111111", bottomExtra: 0, double: false },
    { id: "black-thick", label: "Black thick", width: 0.08, color: "#111111", bottomExtra: 0, double: false },
    { id: "color", label: "Custom color", width: 0.05, color: "custom", bottomExtra: 0, double: false },
    { id: "double", label: "Double line", width: 0.055, color: "#1a1a1a", bottomExtra: 0, double: true },
    { id: "polaroid", label: "Polaroid", width: 0.05, color: "#ffffff", bottomExtra: 0.12, double: false }
  ];

  var BACKGROUNDS = [
    { id: "ivory", label: "Ivory", color: "#FAF7F2", pattern: null },
    { id: "white", label: "White", color: "#FFFFFF", pattern: null },
    { id: "forest", label: "Forest", color: "#1F4E3D", pattern: null },
    { id: "cranberry", label: "Cranberry", color: "#7A2E2A", pattern: null },
    { id: "navy", label: "Navy", color: "#1C2A4A", pattern: null },
    { id: "gold", label: "Gold", color: "#C4A36A", pattern: null },
    { id: "charcoal", label: "Charcoal", color: "#2A2622", pattern: null },
    { id: "dots", label: "Ivory dots", color: "#FAF7F2", pattern: "dots" },
    { id: "stripes", label: "Soft stripes", color: "#F3EDE4", pattern: "stripes" },
    { id: "kraft", label: "Kraft", color: "#C4A07A", pattern: null },
    { id: "cream", label: "Cream", color: "#F4EFE6", pattern: null },
    { id: "sage", label: "Sage", color: "#5F6F5A", pattern: null },
    { id: "blush", label: "Blush", color: "#F3E0DC", pattern: null },
    { id: "mist", label: "Mist", color: "#E4E8EE", pattern: null }
  ];

  function fontFamily(id) {
    var f = FONTS.find(function (x) { return x.id === id; });
    return f ? f.family : FONTS[0].family;
  }

  function parseInches(sizeKey) {
    var m = String(sizeKey || "").match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)/i);
    if (!m) return { w: 4, h: 6 };
    return { w: parseFloat(m[1]), h: parseFloat(m[2]) };
  }

  function gridSlots(prefix, cols, rows, box, gap) {
    var slots = [];
    var n = 0;
    var cellW = (box.w - gap * (cols - 1)) / cols;
    var cellH = (box.h - gap * (rows - 1)) / rows;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        slots.push({
          id: prefix + n,
          x: box.x + c * (cellW + gap),
          y: box.y + r * (cellH + gap),
          w: cellW,
          h: cellH
        });
        n += 1;
      }
    }
    return slots;
  }

  function cardGridTexts(dense) {
    return [
      { id: "greeting", role: "greeting", text: "Happy Holidays", x: 0.06, y: dense ? 0.80 : 0.79, w: 0.88, fontId: "serif", fontSize: dense ? 0.042 : 0.05, color: "#2A2622", align: "center" },
      { id: "year", role: "year", text: YEAR, x: 0.06, y: dense ? 0.905 : 0.90, w: 0.88, fontId: "sans", fontSize: 0.024, color: "#5C534A", align: "center" }
    ];
  }

  function photoTemplates() {
    return [
      { id: "bleed", name: "Full bleed", slots: [{ id: "main", x: 0, y: 0, w: 1, h: 1 }], texts: [] },
      { id: "bordered", name: "Bordered", slots: [{ id: "main", x: 0.06, y: 0.06, w: 0.88, h: 0.88 }], texts: [] },
      { id: "caption", name: "Caption", slots: [{ id: "main", x: 0.06, y: 0.05, w: 0.88, h: 0.78 }], texts: [{ id: "caption", role: "caption", text: "", x: 0.08, y: 0.86, w: 0.84, fontId: "serif", fontSize: 0.035, color: "#2A2622", align: "center" }] },
      { id: "polaroid", name: "Polaroid", slots: [{ id: "main", x: 0.07, y: 0.06, w: 0.86, h: 0.74 }], texts: [{ id: "caption", role: "caption", text: "", x: 0.08, y: 0.84, w: 0.84, fontId: "serif", fontSize: 0.04, color: "#2A2622", align: "center" }] },
      { id: "grid-2-side", name: "Two photos side by side", slots: gridSlots("p", 2, 1, { x: 0.03, y: 0.03, w: 0.94, h: 0.94 }, 0.02), texts: [] },
      { id: "grid-2-stack", name: "Two photos stacked", slots: gridSlots("p", 1, 2, { x: 0.03, y: 0.03, w: 0.94, h: 0.94 }, 0.02), texts: [] },
      { id: "grid-4", name: "Four-photo grid", slots: gridSlots("p", 2, 2, { x: 0.03, y: 0.03, w: 0.94, h: 0.94 }, 0.016), texts: [] },
      { id: "grid-6", name: "Six-photo grid", slots: gridSlots("p", 2, 3, { x: 0.03, y: 0.03, w: 0.94, h: 0.94 }, 0.014), texts: [] },
      { id: "grid-8", name: "Eight-photo grid", slots: gridSlots("p", 2, 4, { x: 0.03, y: 0.03, w: 0.94, h: 0.94 }, 0.012), texts: [] },
      { id: "grid-9", name: "Nine-photo grid", slots: gridSlots("p", 3, 3, { x: 0.03, y: 0.03, w: 0.94, h: 0.94 }, 0.012), texts: [] },
      { id: "grid-10", name: "Ten-photo grid", slots: gridSlots("p", 2, 5, { x: 0.03, y: 0.03, w: 0.94, h: 0.94 }, 0.012), texts: [] },
      { id: "grid-4-caption", name: "Four-photo grid with caption", slots: gridSlots("p", 2, 2, { x: 0.03, y: 0.03, w: 0.94, h: 0.82 }, 0.016), texts: [{ id: "caption", role: "caption", text: "", x: 0.06, y: 0.90, w: 0.88, fontId: "serif", fontSize: 0.032, color: "#2A2622", align: "center" }] },
      { id: "travel-2", name: "Two photos with caption", slots: gridSlots("p", 2, 1, { x: 0.04, y: 0.04, w: 0.92, h: 0.78 }, 0.02), texts: [{ id: "caption", role: "caption", text: "", x: 0.08, y: 0.86, w: 0.84, fontId: "serif", fontSize: 0.036, color: "#2A2622", align: "center" }] },
      { id: "grid-10-caption", name: "Ten-photo year in review", slots: gridSlots("p", 2, 5, { x: 0.03, y: 0.02, w: 0.94, h: 0.84 }, 0.01), texts: [{ id: "caption", role: "caption", text: "", x: 0.06, y: 0.90, w: 0.88, fontId: "serif", fontSize: 0.028, color: "#2A2622", align: "center" }] }
    ];
  }

  function cardTemplates() {
    return [
      {
        id: "classic",
        name: "Classic one photo",
        slots: [{ id: "main", x: 0.08, y: 0.08, w: 0.84, h: 0.52 }],
        texts: [
          { id: "greeting", role: "greeting", text: "Happy Holidays", x: 0.08, y: 0.64, w: 0.84, fontId: "serif", fontSize: 0.07, color: "#2A2622", align: "center" },
          { id: "from", role: "from", text: "From our family to yours", x: 0.08, y: 0.76, w: 0.84, fontId: "body", fontSize: 0.032, color: "#5C534A", align: "center" },
          { id: "year", role: "year", text: YEAR, x: 0.08, y: 0.86, w: 0.84, fontId: "sans", fontSize: 0.028, color: "#5C534A", align: "center" }
        ]
      },
      {
        id: "collage",
        name: "Three-photo collage",
        slots: [
          { id: "left", x: 0.05, y: 0.06, w: 0.43, h: 0.42 },
          { id: "right", x: 0.52, y: 0.06, w: 0.43, h: 0.42 },
          { id: "bottom", x: 0.18, y: 0.51, w: 0.64, h: 0.26 }
        ],
        texts: [
          { id: "greeting", role: "greeting", text: "Happy Holidays", x: 0.08, y: 0.8, w: 0.84, fontId: "serif", fontSize: 0.055, color: "#2A2622", align: "center" },
          { id: "year", role: "year", text: YEAR, x: 0.08, y: 0.9, w: 0.84, fontId: "sans", fontSize: 0.026, color: "#5C534A", align: "center" }
        ]
      },
      {
        id: "text-on-photo",
        name: "Text on photo",
        slots: [{ id: "main", x: 0, y: 0, w: 1, h: 1 }],
        texts: [
          { id: "greeting", role: "greeting", text: "Happy Holidays", x: 0.08, y: 0.72, w: 0.84, fontId: "serif", fontSize: 0.075, color: "#ffffff", align: "center" },
          { id: "from", role: "from", text: "From our family to yours", x: 0.08, y: 0.84, w: 0.84, fontId: "body", fontSize: 0.03, color: "#ffffff", align: "center" }
        ]
      },
      { id: "grid-2-side", name: "Two photos side by side", slots: gridSlots("p", 2, 1, { x: 0.05, y: 0.04, w: 0.90, h: 0.70 }, 0.02), texts: cardGridTexts(false) },
      { id: "grid-2-stack", name: "Two photos stacked", slots: gridSlots("p", 1, 2, { x: 0.05, y: 0.04, w: 0.90, h: 0.70 }, 0.02), texts: cardGridTexts(false) },
      { id: "grid-4", name: "Four-photo collage", slots: gridSlots("p", 2, 2, { x: 0.05, y: 0.04, w: 0.90, h: 0.70 }, 0.016), texts: cardGridTexts(false) },
      { id: "grid-6", name: "Six-photo collage", slots: gridSlots("p", 2, 3, { x: 0.05, y: 0.04, w: 0.90, h: 0.70 }, 0.014), texts: cardGridTexts(false) },
      { id: "grid-8", name: "Eight-photo collage", slots: gridSlots("p", 2, 4, { x: 0.05, y: 0.035, w: 0.90, h: 0.72 }, 0.012), texts: cardGridTexts(true) },
      { id: "grid-9", name: "Nine-photo collage", slots: gridSlots("p", 3, 3, { x: 0.05, y: 0.035, w: 0.90, h: 0.72 }, 0.012), texts: cardGridTexts(true) },
      { id: "grid-10", name: "Ten-photo collage", slots: gridSlots("p", 2, 5, { x: 0.05, y: 0.035, w: 0.90, h: 0.72 }, 0.01), texts: cardGridTexts(true) }
    ];
  }

  function backMsgTexts(y, compact) {
    y = y == null ? 0.64 : y;
    return [
      { id: "message", role: "message", text: "Thinking of you this season", x: 0.08, y: y, w: 0.84, fontId: "serif", fontSize: compact ? 0.036 : 0.04, color: "#2A2622", align: "center" },
      { id: "from", role: "from", text: "With love", x: 0.08, y: y + (compact ? 0.12 : 0.14), w: 0.84, fontId: "body", fontSize: 0.028, color: "#5C534A", align: "center" }
    ];
  }

  function cardBackTemplates() {
    return [
      { id: "blank", name: "Blank back", slots: [], texts: [] },
      {
        id: "back-photo",
        name: "One photo",
        slots: [{ id: "main", x: 0.10, y: 0.08, w: 0.80, h: 0.50 }],
        texts: [
          { id: "message", role: "message", text: "Thinking of you this season", x: 0.08, y: 0.64, w: 0.84, fontId: "serif", fontSize: 0.042, color: "#2A2622", align: "center" },
          { id: "from", role: "from", text: "With love", x: 0.08, y: 0.80, w: 0.84, fontId: "body", fontSize: 0.03, color: "#5C534A", align: "center" }
        ]
      },
      { id: "grid-2-side", name: "Two photos side by side", slots: gridSlots("p", 2, 1, { x: 0.07, y: 0.08, w: 0.86, h: 0.48 }, 0.02), texts: backMsgTexts(0.62) },
      { id: "grid-2-stack", name: "Two photos stacked", slots: gridSlots("p", 1, 2, { x: 0.22, y: 0.06, w: 0.56, h: 0.54 }, 0.018), texts: backMsgTexts(0.66) },
      {
        id: "back-3",
        name: "Three photos",
        slots: [
          { id: "hero", x: 0.08, y: 0.06, w: 0.84, h: 0.34 },
          { id: "left", x: 0.08, y: 0.42, w: 0.40, h: 0.24 },
          { id: "right", x: 0.52, y: 0.42, w: 0.40, h: 0.24 }
        ],
        texts: backMsgTexts(0.72, true)
      },
      { id: "back-4", name: "Four photos", slots: gridSlots("p", 2, 2, { x: 0.08, y: 0.05, w: 0.84, h: 0.60 }, 0.016), texts: backMsgTexts(0.70, true) },
      {
        id: "back-message",
        name: "Personal message",
        slots: [],
        texts: [
          { id: "greeting", role: "greeting", text: "A note from us", x: 0.10, y: 0.14, w: 0.80, fontId: "serif", fontSize: 0.055, color: "#2A2622", align: "center" },
          { id: "message", role: "message", text: "May your days be warm, bright, and full of good company.", x: 0.12, y: 0.36, w: 0.76, fontId: "body", fontSize: 0.036, color: "#3A3734", align: "center" },
          { id: "from", role: "from", text: "With love", x: 0.10, y: 0.68, w: 0.80, fontId: "serif", fontSize: 0.034, color: "#2A2622", align: "center" },
          { id: "year", role: "year", text: YEAR, x: 0.10, y: 0.80, w: 0.80, fontId: "sans", fontSize: 0.026, color: "#5C534A", align: "center" }
        ]
      },
      {
        id: "back-greeting",
        name: "Centered greeting",
        slots: [],
        texts: [
          { id: "greeting", role: "greeting", text: "Happy Holidays", x: 0.08, y: 0.32, w: 0.84, fontId: "serif", fontSize: 0.08, color: "#2A2622", align: "center" },
          { id: "message", role: "message", text: "from our home to yours", x: 0.10, y: 0.52, w: 0.80, fontId: "body", fontSize: 0.034, color: "#5C534A", align: "center" },
          { id: "year", role: "year", text: YEAR, x: 0.10, y: 0.66, w: 0.80, fontId: "sans", fontSize: 0.028, color: "#5C534A", align: "center" }
        ]
      }
    ];
  }

  var cardFrontCache = null;
  function cardFrontTemplates() {
    if (!cardFrontCache) cardFrontCache = cardTemplates().concat(global.LUMA_ART_LAYOUTS || []);
    return cardFrontCache;
  }

  function templatesFor(product, side) {
    if (product === "card") return side === "back" ? cardBackTemplates() : cardFrontTemplates();
    return photoTemplates();
  }

  function isTwoPhotoTemplate(id) {
    return id === "grid-2-side" || id === "grid-2-stack";
  }

  function twoPhotoIdForSize(sizeKey) {
    var inch = parseInches(sizeKey);
    return inch.w >= inch.h ? "grid-2-side" : "grid-2-stack";
  }

  function maybeAutoOrientTwoPhoto() {
    if (!studio.state) return;
    function orient(page) {
      if (!page || !isTwoPhotoTemplate(page.templateId)) return;
      var next = twoPhotoIdForSize(studio.state.sizeKey);
      if (next !== page.templateId) page.templateId = next;
    }
    if (studio.state.product === "card") {
      orient(studio.state.front);
      orient(studio.state.back);
    } else orient(studio.state);
  }

  function defaultTemplate(product, side) {
    return templatesFor(product, side)[0];
  }

  var renderCtx = null;

  function inPreviewDraw() {
    return !!(renderCtx && renderCtx.drawing);
  }

  function design(st) {
    st = st || (inPreviewDraw() && renderCtx.state) || studio.state;
    if (!st) return null;
    var side = st.side;
    if (inPreviewDraw() && renderCtx.state === st && renderCtx.side) side = renderCtx.side;
    if (st.product === "card") return side === "back" ? st.back : st.front;
    return st;
  }

  function isBackDesigned(st) {
    st = st || studio.state;
    if (!st || st.product !== "card" || !st.back) return false;
    if (st.back.templateId && st.back.templateId !== "blank") return true;
    if ((st.back.stickers || []).length) return true;
    if ((st.back.texts || []).some(function (t) { return t && t.text && String(t.text).trim() && !t._stock; })) {
      var tpl = templatesFor("card", "back").find(function (t) { return t.id === st.back.templateId; });
      var stock = {};
      (tpl && tpl.texts || []).forEach(function (t) { stock[t.id] = t.text; });
      return st.back.texts.some(function (t) { return t && t.text && String(t.text).trim() && t.text !== stock[t.id]; });
    }
    return false;
  }

  function pageFromTemplate(product, templateId, side) {
    var tpl = templatesFor(product, side).find(function (t) { return t.id === templateId; }) || defaultTemplate(product, side);
    var slots = {};
    tpl.slots.forEach(function (s) { slots[s.id] = { photoId: null, zoom: 1, x: 0.5, y: 0.5, rotation: 0 }; });
    var texts = tpl.texts.map(function (t) {
      return {
        id: t.id,
        role: t.role || "text",
        text: t.text,
        x: t.x,
        y: t.y,
        w: t.w,
        fontId: t.fontId,
        fontSize: t.fontSize,
        color: t.color,
        align: t.align || "center"
      };
    });
    return {
      templateId: tpl.id,
      backgroundId: product === "card" ? "ivory" : "white",
      borderId: product === "photo" && tpl.id === "bleed" ? "none" : (tpl.id === "polaroid" ? "polaroid" : (product === "card" ? "none" : "white-medium")),
      borderColor: "#ffffff",
      radius: 0,
      slots: slots,
      texts: texts,
      filters: { brightness: 0, contrast: 0, saturation: 0, look: "none" },
      stickers: [],
      bands: []
    };
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function cappedPixelRatio() {
    var dpr = (typeof global !== "undefined" && global.devicePixelRatio) || 1;
    return Math.max(1, Math.min(dpr, PIXEL_RATIO_CAP));
  }

  function applyPixelRatio() {
    if (global.Konva) global.Konva.pixelRatio = cappedPixelRatio();
  }

  function freeCanvases(root) {
    if (!root || !root.querySelectorAll) return;
    var list = root.querySelectorAll("canvas");
    for (var i = 0; i < list.length; i++) {
      try { list[i].width = 0; list[i].height = 0; } catch (e) {}
    }
  }

  function destroyKonvaStage(stage) {
    var container = null;
    try { if (stage && typeof stage.container === "function") container = stage.container(); } catch (e) {}
    try { if (stage) stage.destroy(); } catch (e) {}
    freeCanvases(container);
  }

  function capExportSize(w, h) {
    w = Math.max(1, Math.round(w));
    h = Math.max(1, Math.round(h));
    var long = Math.max(w, h);
    if (long > MAX_LONG_EDGE) {
      var s = MAX_LONG_EDGE / long;
      w = Math.max(1, Math.round(w * s));
      h = Math.max(1, Math.round(h * s));
    }
    if (w * h > MAX_CANVAS_PIXELS) {
      var s2 = Math.sqrt(MAX_CANVAS_PIXELS / (w * h));
      w = Math.max(1, Math.floor(w * s2));
      h = Math.max(1, Math.floor(h * s2));
    }
    return { w: w, h: h };
  }

  function showStudioCrash(err) {
    try {
      if (typeof console !== "undefined" && console.error) console.error(err);
      if (studio && studio.root) {
        var banner = studio.root.querySelector("#ls-crash");
        if (banner) {
          banner.hidden = false;
          banner.textContent = "Something went wrong in the design studio, but your cart is still here. Close this and try again, or upload photos without the studio.";
        }
      }
    } catch (e) {}
  }

  function hideStudioCrash() {
    var banner = studio.root && studio.root.querySelector("#ls-crash");
    if (banner) banner.hidden = true;
  }

  function templateThumbUrl(id, side, large) {
    var s = side === "back" ? "back" : "front";
    return "img/template-thumbs/" + id + "-" + s + (large ? "-lg" : "") + ".jpg";
  }

  function loadImageFromSrc(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error("Could not read photo")); };
      img.src = src;
    });
  }

  function canvasToImage(canvas, quality) {
    return new Promise(function (resolve, reject) {
      var w = canvas.width, h = canvas.height;
      if (!canvas.toBlob) {
        try { canvas.width = 0; canvas.height = 0; } catch (e) {}
        return reject(new Error("Could not process photo"));
      }
      canvas.toBlob(function (blob) {
        try { canvas.width = 0; canvas.height = 0; } catch (e) {}
        if (!blob) return reject(new Error("Could not process photo"));
        var url = URL.createObjectURL(blob);
        var img = new Image();
        img.onload = function () { resolve({ img: img, url: url, width: w, height: h }); };
        img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("Could not process photo")); };
        img.src = url;
      }, "image/jpeg", quality || 0.9);
    });
  }

  function downscaleIfNeeded(img, maxEdge) {
    var w = img.naturalWidth || 0, h = img.naturalHeight || 0;
    if (!w || !h) return Promise.resolve({ img: img, width: w, height: h, scaled: false });
    if (Math.max(w, h) <= maxEdge) return Promise.resolve({ img: img, width: w, height: h, scaled: false });
    var s = maxEdge / Math.max(w, h);
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * s));
    c.height = Math.max(1, Math.round(h * s));
    var ctx = c.getContext("2d", { alpha: false });
    if (!ctx) return Promise.resolve({ img: img, width: w, height: h, scaled: false });
    ctx.imageSmoothingEnabled = true;
    if (ctx.imageSmoothingQuality) ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return canvasToImage(c, 0.9).then(function (out) {
      try { img.src = ""; } catch (e) {}
      return { img: out.img, width: out.width, height: out.height, url: out.url, scaled: true };
    });
  }

  function installStudioErrorGuard() {
    if (studio._guardInstalled) return;
    studio._guardInstalled = true;
    global.addEventListener("error", function (ev) {
      if (!studio.open) return;
      var src = (ev && ev.filename) || "";
      var msg = ev && ev.message ? String(ev.message) : "";
      if (/ResizeObserver|Script error/i.test(msg)) return;
      if (src && src.indexOf("design-studio") === -1 && src.indexOf("konva") === -1 && src.indexOf("studio-") === -1) return;
      showStudioCrash(ev && ev.error ? ev.error : ev);
    });
    global.addEventListener("unhandledrejection", function (ev) {
      if (!studio.open) return;
      showStudioCrash(ev && ev.reason ? ev.reason : ev);
    });
  }

  function uid(prefix) {
    return (prefix || "id") + "-" + Math.random().toString(36).slice(2, 9);
  }

  function defaultState(opts) {
    var product = opts.product || "photo";
    var sizeKey = opts.sizeKey || (product === "card" ? "5x7 (Pack of 25)" : "4x6");
    if (product === "card") {
      return {
        product: "card",
        sizeKey: sizeKey,
        side: "front",
        front: pageFromTemplate("card", opts.templateId, "front"),
        back: pageFromTemplate("card", "blank", "back")
      };
    }
    var page = pageFromTemplate("photo", opts.templateId, "front");
    page.product = "photo";
    page.sizeKey = sizeKey;
    page.side = "front";
    return page;
  }

  function normalizeState(st) {
    if (!st) return st;
    if (st.product === "card" && !st.front) {
      st.front = {
        templateId: st.templateId || "classic",
        backgroundId: st.backgroundId || "ivory",
        borderId: st.borderId || "none",
        borderColor: st.borderColor || "#ffffff",
        radius: st.radius || 0,
        slots: st.slots || {},
        texts: st.texts || [],
        filters: st.filters || { brightness: 0, contrast: 0, saturation: 0, look: "none" },
        stickers: st.stickers || []
      };
      st.back = pageFromTemplate("card", "blank", "back");
    }
    if (st.product === "card") {
      if (!st.front.stickers) st.front.stickers = [];
      if (!st.front.bands) st.front.bands = [];
      if (st.back && !st.back.stickers) st.back.stickers = [];
      if (st.back && !st.back.bands) st.back.bands = [];
      if (!st.side) st.side = "front";
    } else {
      if (!st.stickers) st.stickers = [];
      if (!st.bands) st.bands = [];
    }
    return st;
  }

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      if (k === "class") n.className = attrs[k];
      else if (k === "html") n.innerHTML = attrs[k];
      else if (k === "text") n.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
      else if (k === "style" && typeof attrs[k] === "object") Object.assign(n.style, attrs[k]);
      else if (attrs[k] === false || attrs[k] == null) { /* skip */ }
      else if (attrs[k] === true) n.setAttribute(k, "");
      else n.setAttribute(k, String(attrs[k]));
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  function patternCanvas(kind, color) {
    var c = document.createElement("canvas");
    c.width = 32;
    c.height = 32;
    var ctx = c.getContext("2d");
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 32, 32);
    if (kind === "dots") {
      ctx.fillStyle = "rgba(42,38,34,0.1)";
      ctx.beginPath(); ctx.arc(8, 8, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(24, 24, 1.6, 0, Math.PI * 2); ctx.fill();
    } else if (kind === "stripes") {
      ctx.strokeStyle = "rgba(42,38,34,0.08)";
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-8, 16); ctx.lineTo(16, -8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(40, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(16, 40); ctx.lineTo(48, 8); ctx.stroke();
    }
    return c;
  }

  var studio = {
    open: false,
    root: null,
    stage: null,
    layer: null,
    tray: [],
    images: {},
    state: null,
    history: [],
    future: [],
    selected: null,
    opts: null,
    exporting: false,
    dirty: false
  };

  function currentTemplate() {
    var st = (inPreviewDraw() && renderCtx.state) || studio.state;
    var d = design(st);
    if (!st || !d) return defaultTemplate("photo");
    var side = (inPreviewDraw() && renderCtx.state === st && renderCtx.side) || st.side;
    return templatesFor(st.product, side).find(function (t) { return t.id === d.templateId; }) || defaultTemplate(st.product, side);
  }

  function inches() {
    return parseInches(studio.state.sizeKey);
  }

  var STICKER_GROUP = "holiday";
  var STICKER_GROUPS = (global.LUMA_STICKER_GROUPS || []).slice();
  var STICKER_DATA = (global.LUMA_STICKER_DATA || []).slice();

  function stickerPalette(c) {
    return { P: c, PD: shade(c, -32), PL: shade(c, 40), PM: shade(c, -14) };
  }
  function stickerSvg(template, c) {
    var pal = stickerPalette(c || "#1F4E3D");
    return String(template).replace(/\{\{\s*(P|PD|PL|PM)\s*\}\}/g, function (_, k) { return pal[k]; });
  }
  function stickerList() {
    return STICKER_DATA.map(function (d) {
      return {
        id: d.id,
        group: d.group,
        name: d.name,
        tintable: d.tintable !== false,
        tint: d.tint,
        viewBox: d.viewBox,
        scale: d.scale,
        wide: !!d.wide,
        svg: function (c) { return stickerSvg(d.template, c); }
      };
    });
  }

  function badgeSvg(text, c, w, h, italic) {
    var ink = contrastInk(c);
    return '<rect x="2" y="6" width="'+(w-4)+'" height="'+(h-12)+'" rx="14" fill="'+c+'"/><text x="'+ (w/2) +'" y="'+ (h/2+6) +'" text-anchor="middle" font-family="Georgia, Times New Roman, serif" font-style="'+(italic ? "italic" : "normal")+'" font-size="16" font-weight="700" fill="'+ink+'">'+text+'</text>';
  }

  function contrastInk(c) {
    var h = (c || "#000").replace("#", "");
    if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    var y = (r * 299 + g * 587 + b * 114) / 1000;
    return y > 160 ? "#2A2622" : "#FAF7F2";
  }

  function shade(hex, amt) {
    var h = (hex || "#888888").replace("#", "");
    if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    var n = function (v) { return ("0" + Math.max(0, Math.min(255, v + amt)).toString(16)).slice(-2); };
    return "#" + n(parseInt(h.slice(0, 2), 16)) + n(parseInt(h.slice(2, 4), 16)) + n(parseInt(h.slice(4, 6), 16));
  }

  function iconWrap(parent, size, vbW, vbH) {
    vbW = vbW || 100;
    vbH = vbH || 100;
    var scale = size / Math.max(vbW, vbH);
    var g = new global.Konva.Group({ x: -vbW * scale / 2, y: -vbH * scale / 2, scaleX: scale, scaleY: scale, listening: false });
    parent.add(g);
    return g;
  }

  function stickerById(id) {
    return stickerList().find(function (s) { return s.id === id; });
  }

  function selectedSticker() {
    if (!studio.selected || studio.selected.kind !== "sticker") return null;
    var list = (design() && design().stickers) || [];
    return list.find(function (s) { return s.id === studio.selected.id; }) || null;
  }

  function addSticker(type) {
    var def = stickerById(type);
    var d = design();
    if (!def || !d) return null;
    pushHistory();
    if (!d.stickers) d.stickers = [];
    var z = 0;
    d.stickers.forEach(function (s) { if ((s.z || 0) >= z) z = (s.z || 0) + 1; });
    var n = d.stickers.length;
    var item = {
      id: uid("stk"),
      type: def.id,
      x: 0.72 - (n % 4) * 0.08,
      y: 0.16 + (n % 5) * 0.08,
      scale: def.scale || 0.22,
      rotation: 0,
      flipH: false,
      tint: def.tint,
      z: z
    };
    d.stickers.push(item);
    studio.selected = { kind: "sticker", id: item.id };
    studio.cropping = null;
    if (isPhoneStudio()) setMobileTab("stickers");
    renderChrome();
    redrawPage();
    return item;
  }

  function removeSelectedSticker() {
    var s = selectedSticker();
    var d = design();
    if (!s || !d) return;
    pushHistory();
    d.stickers = (d.stickers || []).filter(function (x) { return x.id !== s.id; });
    studio.selected = null;
    renderChrome();
    redrawPage();
  }

  function shiftStickerLayer(dir) {
    var s = selectedSticker();
    var d = design();
    if (!s || !d) return;
    var list = (d.stickers || []).slice().sort(function (a, b) { return (a.z || 0) - (b.z || 0); });
    var i = list.findIndex(function (x) { return x.id === s.id; });
    var j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    pushHistory();
    var tmp = list[i].z || 0;
    list[i].z = list[j].z || 0;
    list[j].z = tmp;
    redrawPage();
    syncStickerChrome();
  }

  function bindStickerDom(root) {
    root.querySelector("#ls-sticker-groups").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-sticker-group]");
      if (!btn) return;
      STICKER_GROUP = btn.getAttribute("data-sticker-group");
      syncStickerChrome();
    });
    root.querySelector("#ls-sticker-lib").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-sticker]");
      if (btn) addSticker(btn.getAttribute("data-sticker"));
    });
    root.querySelector("#ls-sticker-up").addEventListener("click", function () { shiftStickerLayer(1); });
    root.querySelector("#ls-sticker-down").addEventListener("click", function () { shiftStickerLayer(-1); });
    root.querySelector("#ls-sticker-flip").addEventListener("click", function () {
      var s = selectedSticker();
      if (!s) return;
      pushHistory();
      s.flipH = !s.flipH;
      redrawPage();
    });
    root.querySelector("#ls-sticker-del").addEventListener("click", removeSelectedSticker);
    root.querySelector("#ls-sticker-tint").addEventListener("input", function (e) {
      var s = selectedSticker();
      if (!s) return;
      s.tint = e.target.value;
      redrawPage();
    });
    root.querySelector("#ls-sticker-tint").addEventListener("change", function () { if (selectedSticker()) pushHistory(); });
  }

  function syncStickerChrome() {
    var root = studio.root;
    if (!root) return;
    var groupsBox = root.querySelector("#ls-sticker-groups");
    if (groupsBox) {
      groupsBox.innerHTML = "";
      (STICKER_GROUPS.length ? STICKER_GROUPS : [{ id: "holiday", label: "Holiday" }]).forEach(function (g) {
        var on = g.id === STICKER_GROUP;
        var b = el("button", { type: "button", "data-sticker-group": g.id, "aria-selected": on ? "true" : "false", text: g.label });
        if (on) b.classList.add("is-on");
        groupsBox.appendChild(b);
      });
    }
    var lib = root.querySelector("#ls-sticker-lib");
    if (lib) {
      lib.innerHTML = "";
      stickerList().filter(function (d) { return d.group === STICKER_GROUP; }).forEach(function (d) {
        var b = el("button", { type: "button", class: "ls-sticker-btn" + (d.wide ? " is-wide" : ""), "data-sticker": d.id, title: d.name, "aria-label": d.name });
        b.innerHTML = '<svg viewBox="'+d.viewBox+'" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+d.svg(d.tint)+'</svg><span>'+d.name+'</span>';
        lib.appendChild(b);
      });
    }
    var s = selectedSticker();
    var def = s ? stickerById(s.type) : null;
    var controls = root.querySelector("#ls-sticker-controls");
    var empty = root.querySelector("#ls-sticker-empty");
    if (controls) controls.hidden = !s;
    if (empty) empty.hidden = !!s;
    var tintWrap = root.querySelector("#ls-sticker-tint-wrap");
    if (tintWrap) tintWrap.hidden = !(s && def && def.tintable);
    var tint = root.querySelector("#ls-sticker-tint");
    if (tint && s) tint.value = toHex(s.tint || (def && def.tint) || "#1F4E3D");
  }

  function parseStickerViewBox(def) {
    var p = String((def && def.viewBox) || "0 0 100 100").trim().split(/[\s,]+/).map(Number);
    return { x: p[0] || 0, y: p[1] || 0, w: p[2] || 100, h: p[3] || 100 };
  }

  function stickerBoxSize(box, def) {
    var vb = parseStickerViewBox(def);
    var aspect = vb.w / vb.h;
    if (aspect >= 1) return { w: box, h: box / aspect, vb: vb };
    return { w: box * aspect, h: box, vb: vb };
  }

  function getStickerImage(def, tint, px) {
    studio.stickerImgs = studio.stickerImgs || {};
    var key = def.id + "|" + (tint || "") + "|" + px;
    var rec = studio.stickerImgs[key];
    if (rec && rec.img && rec.img.complete && rec.img.naturalWidth) return rec.img;
    if (rec && rec.promise) {
      studio._stickerWaits = studio._stickerWaits || [];
      studio._stickerWaits.push(rec.promise);
      return rec.img;
    }
    var img = new Image();
    var promise = new Promise(function (resolve) {
      img.onload = function () {
        resolve(img);
        if (!studio._exporting && studio.stage && !studio._stickerRedrawQueued) {
          studio._stickerRedrawQueued = true;
          requestAnimationFrame(function () {
            studio._stickerRedrawQueued = false;
            if (studio.stage && !studio._exporting) redrawPage();
          });
        }
      };
      img.onerror = function () { resolve(null); };
    });
    var vb = parseStickerViewBox(def);
    var aspect = vb.w / vb.h;
    var w, h;
    if (aspect >= 1) { w = px; h = Math.max(1, Math.round(px / aspect)); }
    else { h = px; w = Math.max(1, Math.round(px * aspect)); }
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + def.viewBox + '" width="' + w + '" height="' + h + '">' + def.svg(tint) + "</svg>";
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    studio.stickerImgs[key] = { img: img, promise: promise };
    studio._stickerWaits = studio._stickerWaits || [];
    studio._stickerWaits.push(promise);
    return img;
  }

  function waitForStickerImages() {
    var waits = (studio._stickerWaits || []).slice();
    studio._stickerWaits = [];
    if (!waits.length) return Promise.resolve();
    return Promise.all(waits);
  }

  function drawStickers(parent, layout, mount) {
    var Konva = global.Konva;
    var page = design();
    var list = ((page && page.stickers) || []).slice().sort(function (a, b) { return (a.z || 0) - (b.z || 0); });
    studio.transformer = null;
    list.forEach(function (s) { drawOneSticker(parent, s, layout, mount); });
  }

  function drawOneSticker(parent, s, layout, mount) {
    var def = stickerById(s.type);
    if (!def) return;
    var Konva = global.Konva;
    var box = Math.max(18, (s.scale || 0.22) * Math.min(layout.pw, layout.ph));
    var cx = (s.x == null ? 0.5 : s.x) * layout.pw;
    var cy = (s.y == null ? 0.5 : s.y) * layout.ph;
    var group = new Konva.Group({
      x: cx,
      y: cy,
      rotation: s.rotation || 0,
      scaleX: s.flipH ? -1 : 1,
      scaleY: 1,
      draggable: !studio.cropping,
      name: "sticker-" + s.id
    });
    var dim = stickerBoxSize(box, def);
    var hitW = dim.w;
    var hitH = dim.h;
    var imgPx = Math.max(128, Math.ceil(Math.max(dim.w, dim.h) * (studio._exporting ? 1 : 2)));
    var image = getStickerImage(def, s.tint || def.tint, imgPx);
    if (image && image.complete && image.naturalWidth) {
      group.add(new Konva.Image({
        image: image,
        x: -dim.w / 2,
        y: -dim.h / 2,
        width: dim.w,
        height: dim.h,
        listening: false
      }));
    }
    group.add(new Konva.Rect({
      x: -hitW / 2,
      y: -hitH / 2,
      width: hitW,
      height: hitH,
      fill: "rgba(0,0,0,0)"
    }));
    group.on("mousedown touchstart", function (e) {
      e.cancelBubble = true;
      studio.selected = { kind: "sticker", id: s.id };
      if (isPhoneStudio()) setMobileTab("stickers");
      renderChrome();
      redrawPage();
    });
    group.on("dragend", function () {
      pushHistory();
      s.x = group.x() / layout.pw;
      s.y = group.y() / layout.ph;
      s.x = Math.min(1.05, Math.max(-0.05, s.x));
      s.y = Math.min(1.05, Math.max(-0.05, s.y));
      redrawPage();
    });
    group.on("transformend", function () {
      pushHistory();
      var sx = Math.abs(group.scaleX()) || 1;
      var sy = Math.abs(group.scaleY()) || 1;
      s.scale = (s.scale || 0.2) * ((sx + sy) / 2);
      s.rotation = group.rotation();
      s.x = group.x() / layout.pw;
      s.y = group.y() / layout.ph;
      group.scaleX(s.flipH ? -1 : 1);
      group.scaleY(1);
      redrawPage();
    });
    parent.add(group);
    var selected = !inPreviewDraw() && studio.selected && studio.selected.kind === "sticker" && studio.selected.id === s.id;
    if (selected && !studio.cropping) {
      var tr = new Konva.Transformer({
        nodes: [group],
        rotateEnabled: true,
        enabledAnchors: ["top-left", "top-right", "bottom-left", "bottom-right"],
        boundBoxFunc: function (oldBox, newBox) {
          if (Math.abs(newBox.width) < 16 || Math.abs(newBox.height) < 16) return oldBox;
          return newBox;
        },
        rotateAnchorOffset: 18,
        borderStroke: "#1F4E3D",
        anchorStroke: "#1F4E3D",
        anchorFill: "#FAF7F2",
        anchorSize: 10
      });
      (mount || parent).add(tr);
      studio.transformer = tr;
    }
  }

  function drawBadgeSticker(group, def, s, w, h) {
    var K = global.Konva;
    var c = s.tint || def.tint;
    var ink = contrastInk(c);
    group.add(new K.Rect({
      x: -w / 2,
      y: -h / 2,
      width: w,
      height: h,
      fill: c,
      cornerRadius: h * 0.28,
      listening: false
    }));
    group.add(new K.Text({
      x: -w / 2 + 4,
      y: -h / 2,
      width: w - 8,
      height: h,
      text: def.badge.text,
      fontSize: Math.max(10, h * 0.38),
      fontFamily: def.badge.font,
      fontStyle: def.badge.italic ? "italic" : "normal",
      fontWeight: "700",
      fill: ink,
      align: "center",
      verticalAlign: "middle",
      listening: false
    }));
  }


  function studioMarkup() {
    return (
      '<div class="ls-shell">' +
        '<p class="ls-crash" id="ls-crash" hidden role="alert"></p>' +
        '<header class="ls-top">' +
          '<button type="button" class="ls-icon ls-close" aria-label="Close">&times;</button>' +
          '<div class="ls-title-block">' +
            '<p class="ls-kicker">Luma Prints</p>' +
            '<h2 class="ls-title">Design studio</h2>' +
          '</div>' +
          '<div class="ls-top-actions">' +
            '<button type="button" class="ls-icon" data-act="undo" aria-label="Undo" title="Undo">&#8617;</button>' +
            '<button type="button" class="ls-icon" data-act="redo" aria-label="Redo" title="Redo">&#8618;</button>' +
            '<button type="button" class="btn ls-add">Add to cart</button>' +
          '</div>' +
        '</header>' +
        '<div class="ls-card-nav" hidden>' +
          '<div class="ls-sides" role="tablist" aria-label="Card side">' +
            '<button type="button" class="ls-side is-on" data-side="front" aria-selected="true">Front</button>' +
            '<button type="button" class="ls-side" data-side="back" aria-selected="false">Back</button>' +
          '</div>' +
          '<p class="ls-side-note"></p>' +
        '</div>' +
        '<div class="ls-body">' +
          '<section class="ls-preview-col">' +
            '<div class="ls-stage-wrap">' +
              '<div class="ls-page-shadow">' +
                '<div class="ls-stage-host" id="ls-stage-host"></div>' +
              '</div>' +
            '</div>' +
            '<p class="ls-warn" hidden></p>' +
            '<div id="ls-crop-bar" class="ls-crop-bar" hidden>' +
              '<p class="ls-crop-kicker">Crop photo</p>' +
              '<div class="ls-zoom-row">' +
                '<button type="button" class="ls-icon" id="ls-zoom-out" aria-label="Zoom out">&minus;</button>' +
                '<label class="ls-label ls-zoom-label">Zoom <input type="range" id="ls-crop-zoom" min="0.25" max="4" step="0.01" value="1"></label>' +
                '<button type="button" class="ls-icon" id="ls-zoom-in" aria-label="Zoom in">+</button>' +
              '</div>' +
              '<div class="ls-btn-row">' +
                '<button type="button" class="ls-chip" id="ls-rot-left">Rotate 90&deg; left</button>' +
                '<button type="button" class="ls-chip" id="ls-rot-right">Rotate 90&deg; right</button>' +
              '</div>' +
              '<div class="ls-btn-row">' +
                '<button type="button" class="ls-chip" id="ls-fit">Fit whole photo</button>' +
                '<button type="button" class="ls-chip" id="ls-fill">Fill frame</button>' +
              '</div>' +
              '<div class="ls-btn-row ls-crop-actions">' +
                '<button type="button" class="ls-chip" id="ls-crop-reset">Reset</button>' +
                '<button type="button" class="btn" id="ls-crop-done">Done</button>' +
              '</div>' +
            '</div>' +
            '<p class="ls-hint mute">Tap a photo to crop it. Drag to move it in the frame, or use pinch and the zoom slider. Double-tap text to edit.</p>' +
          '</section>' +
          '<aside class="ls-tools">' +
            '<div class="ls-tool-scroll">' +
              '<div class="ls-section is-open" data-panel="templates">' +
                '<h3>Templates</h3>' +
                '<p class="ls-empty mute" id="ls-tpl-lead">Start from a finished design, then add your photos and edit the words.</p>' +
                '<div class="ls-tpl-filters" id="ls-tpl-filters" role="tablist" aria-label="Template categories"></div>' +
                '<div class="ls-tpl-grid" id="ls-tpl-grid"></div>' +
              '</div>' +
              '<div class="ls-section is-open" data-panel="layout">' +
                '<h3>Product</h3>' +
                '<div class="ls-seg" data-field="product">' +
                  '<button type="button" data-product="photo">Photo print</button>' +
                  '<button type="button" data-product="card">Holiday card</button>' +
                '</div>' +
                '<label class="ls-label">Size <select id="ls-size"></select></label>' +
                '<div class="ls-finish-row"></div>' +
              '</div>' +
              '<div class="ls-section is-open" data-panel="layout">' +
                '<h3 id="ls-layout-heading">Layout</h3>' +
                '<div class="ls-templates" id="ls-templates"></div>' +
              '</div>' +
              '<div class="ls-section" data-panel="photos">' +
                '<div class="ls-section-head">' +
                  '<h3>Photos</h3>' +
                  '<div class="ls-photo-acts">' +
                    '<button type="button" class="ls-text-btn" id="ls-add-photos">Add photos</button>' +
                    '<button type="button" class="ls-text-btn" id="ls-autofill">Auto-fill</button>' +
                  '</div>' +
                '</div>' +
                '<div class="ls-tray" id="ls-tray"></div>' +
                '<input type="file" id="ls-file" accept="image/*" multiple hidden>' +
              '</div>' +
              '<div class="ls-section" id="ls-photo-tools" data-panel="crop">' +
                '<h3>Photo in slot</h3>' +
                '<p class="ls-empty mute" id="ls-photo-empty">Select a photo slot to zoom, pan, or rotate.</p>' +
                '<div id="ls-photo-controls" hidden>' +
                  '<label class="ls-label">Zoom <input type="range" id="ls-zoom" min="1" max="4" step="0.01" value="1"></label>' +
                  '<label class="ls-label">Rotate <input type="range" id="ls-rotate" min="-180" max="180" step="1" value="0"></label>' +
                  '<div class="ls-btn-row">' +
                    '<button type="button" class="ls-chip" data-flip="h">Flip H</button>' +
                    '<button type="button" class="ls-chip" data-rot="-90">-90°</button>' +
                    '<button type="button" class="ls-chip" data-rot="90">+90°</button>' +
                    '<button type="button" class="ls-chip" id="ls-clear-slot">Clear slot</button>' +
                  '</div>' +
                  '<label class="ls-label">Brightness <input type="range" id="ls-bright" min="-1" max="1" step="0.02" value="0"></label>' +
                  '<label class="ls-label">Contrast <input type="range" id="ls-contrast" min="-100" max="100" step="1" value="0"></label>' +
                  '<label class="ls-label">Saturation <input type="range" id="ls-sat" min="-1" max="1" step="0.02" value="0"></label>' +
                  '<div class="ls-btn-row" id="ls-looks">' +
                    '<button type="button" class="ls-chip" data-look="none">Original</button>' +
                    '<button type="button" class="ls-chip" data-look="bw">B&amp;W</button>' +
                    '<button type="button" class="ls-chip" data-look="sepia">Sepia</button>' +
                    '<button type="button" class="ls-chip" data-look="warm">Warm</button>' +
                    '<button type="button" class="ls-chip" data-look="cool">Cool</button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="ls-section" data-panel="text">' +
                '<div class="ls-section-head">' +
                  '<h3>Text</h3>' +
                  '<button type="button" class="ls-text-btn" id="ls-add-text">Add text box</button>' +
                '</div>' +
                '<p class="ls-empty mute" id="ls-text-empty">Tap a text box on the design to edit it.</p>' +
                '<div id="ls-text-controls" hidden>' +
                  '<label class="ls-label">Words <textarea id="ls-text" rows="2"></textarea></label>' +
                  '<p class="ls-label">Font</p><div class="ls-fonts" id="ls-fonts" role="listbox" aria-label="Font"></div>' +
                  '<label class="ls-label">Size <input type="range" id="ls-font-size" min="0.018" max="0.14" step="0.002" value="0.04"></label>' +
                  '<label class="ls-label">Color <input type="color" id="ls-font-color" value="#2A2622"></label>' +
                  '<div class="ls-btn-row">' +
                    '<button type="button" class="ls-chip" data-align="left">Left</button>' +
                    '<button type="button" class="ls-chip" data-align="center">Center</button>' +
                    '<button type="button" class="ls-chip" data-align="right">Right</button>' +
                    '<button type="button" class="ls-chip danger" id="ls-del-text">Remove</button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div class="ls-section" data-panel="bg">' +
                '<h3>Background</h3>' +
                '<div class="ls-swatches" id="ls-bgs"></div>' +
              '</div>' +
              '<div class="ls-section" data-panel="stickers" id="ls-sticker-tools">' +
                '<h3>Stickers</h3>' +
                '<div class="ls-sticker-groups" id="ls-sticker-groups" role="tablist" aria-label="Sticker groups">' +
                  '<button type="button" class="is-on" data-sticker-group="holiday" aria-selected="true">Holiday</button>' +
                  '<button type="button" data-sticker-group="celebration" aria-selected="false">Celebration</button>' +
                  '<button type="button" data-sticker-group="shapes" aria-selected="false">Shapes</button>' +
                '</div>' +
                '<div class="ls-sticker-lib" id="ls-sticker-lib"></div>' +
                '<div id="ls-sticker-controls" hidden>' +
                  '<div class="ls-btn-row">' +
                    '<button type="button" class="ls-chip" id="ls-sticker-up">Layer up</button>' +
                    '<button type="button" class="ls-chip" id="ls-sticker-down">Layer down</button>' +
                    '<button type="button" class="ls-chip" id="ls-sticker-flip">Flip</button>' +
                    '<button type="button" class="ls-chip danger" id="ls-sticker-del">Remove</button>' +
                  '</div>' +
                  '<label class="ls-label" id="ls-sticker-tint-wrap">Color <input type="color" id="ls-sticker-tint" value="#1F4E3D"></label>' +
                '</div>' +
                '<p class="ls-empty mute" id="ls-sticker-empty">Tap a sticker to add it. Drag, pinch, or use the handles to move, size, and turn it.</p>' +
              '</div>' +
              '<div class="ls-section" data-panel="border">' +
                '<h3>Border &amp; frame</h3>' +
                '<div class="ls-borders" id="ls-borders"></div>' +
                '<label class="ls-label" id="ls-border-color-wrap" hidden>Border color <input type="color" id="ls-border-color" value="#c4a36a"></label>' +
                '<label class="ls-label">Rounded corners <input type="range" id="ls-radius" min="0" max="0.08" step="0.005" value="0"></label>' +
              '</div>' +
              '<p class="ls-note mute">No extra charge to design or adjust a print. We print the file you save, as-is. Original uploads stay on the order for photo edits.</p>' +
            '</div>' +
          '</aside>' +
        '</div>' +
        '<div class="ls-cart-bar" id="ls-cart-bar"></div>' +
        '<nav class="ls-tabbar" id="ls-tabbar" aria-label="Studio tools">' +
          '<button type="button" data-tab="templates" class="is-on" aria-selected="true">Templates</button>' +
          '<button type="button" data-tab="layout" aria-selected="false">Layout</button>' +
          '<button type="button" data-tab="photos" aria-selected="false">Photos</button>' +
          '<button type="button" data-tab="crop" aria-selected="false">Crop</button>' +
          '<button type="button" data-tab="text" aria-selected="false">Text</button>' +
          '<button type="button" data-tab="stickers" aria-selected="false">Stickers</button>' +
          '<button type="button" data-tab="bg" aria-selected="false">Back<br>ground</button>' +
          '<button type="button" data-tab="border" aria-selected="false">Border</button>' +
        '</nav>' +
                '<div id="ls-tpl-preview" class="ls-dialog ls-tpl-preview" hidden role="dialog" aria-modal="true" aria-labelledby="ls-tpl-preview-title">' +
          '<div class="ls-dialog-card ls-tpl-preview-card">' +
            '<button type="button" class="ls-icon ls-tpl-preview-close" id="ls-tpl-preview-close" aria-label="Close preview">&times;</button>' +
            '<p class="ls-kicker" id="ls-tpl-preview-meta"></p>' +
            '<h3 id="ls-tpl-preview-title"></h3>' +
            '<p class="ls-dialog-copy mute" id="ls-tpl-preview-desc"></p>' +
            '<div class="ls-tpl-preview-sides" id="ls-tpl-preview-sides" hidden>' +
              '<button type="button" class="ls-chip is-on" data-preview-side="front">Front</button>' +
              '<button type="button" class="ls-chip" data-preview-side="back">Back</button>' +
            '</div>' +
            '<div class="ls-tpl-preview-art"><img id="ls-tpl-preview-img" alt="Template preview"></div>' +
            '<button type="button" class="btn" id="ls-tpl-use">Use this template</button>' +
          '</div>' +
        '</div>' +
                '<div id="ls-lowres-dialog" class="ls-dialog" hidden role="dialog" aria-modal="true" aria-labelledby="ls-lowres-title">' +
          '<div class="ls-dialog-card">' +
            '<p id="ls-lowres-title">This photo may print a little soft. Order anyway?</p>' +
            '<p class="ls-dialog-copy mute" id="ls-lowres-copy">It is below 300 DPI in the frame. You can still order it &mdash; we will print the file as-is.</p>' +
            '<button type="button" class="btn" id="ls-order-anyway">Order anyway</button>' +
            '<button type="button" class="ls-text-btn" id="ls-choose-photo">Choose another photo</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function ensureDom() {
    if (studio.root) return studio.root;
    var root = el("div", { id: "luma-studio", class: "ls-root", hidden: true, role: "dialog", "aria-modal": "true", "aria-label": "Design studio" });
    root.innerHTML = studioMarkup();
    document.body.appendChild(root);
    studio.root = root;
    renderFontPicker(root, null);
    bindDom(root);
    window.addEventListener("resize", onResize);
    document.addEventListener("keydown", onKey);
    return root;
  }

  function bindDom(root) {
    root.querySelector(".ls-close").addEventListener("click", requestClose);
    root.querySelector(".ls-add").addEventListener("click", addToCart);
    bindTemplateDom(root);
    root.querySelector('[data-act="undo"]').addEventListener("click", undo);
    root.querySelector('[data-act="redo"]').addEventListener("click", redo);
    root.querySelectorAll("[data-product]").forEach(function (b) {
      b.addEventListener("click", function () { changeProduct(b.getAttribute("data-product")); });
    });
    root.querySelector("#ls-size").addEventListener("change", function (e) {
      pushHistory();
      studio.state.sizeKey = e.target.value;
      maybeAutoOrientTwoPhoto();
      renderChrome();
      rebuildStage();
    });
    root.querySelector("#ls-add-photos").addEventListener("click", function () {
      root.querySelector("#ls-file").click();
    });
    root.querySelector("#ls-file").addEventListener("change", function (e) {
      addFiles(e.target.files);
      e.target.value = "";
    });
    root.querySelector("#ls-autofill").addEventListener("click", autoFill);
    function onZoomInput(e) {
      setSlotZoom(parseFloat(e.target.value), { history: false });
    }
    root.querySelector("#ls-zoom").addEventListener("input", onZoomInput);
    root.querySelector("#ls-zoom").addEventListener("change", function () { pushHistory(); });
    root.querySelector("#ls-crop-zoom").addEventListener("input", onZoomInput);
    root.querySelector("#ls-crop-zoom").addEventListener("change", function () { pushHistory(); });
    root.querySelector("#ls-zoom-out").addEventListener("click", function () { nudgeZoom(1 / 1.15); });
    root.querySelector("#ls-zoom-in").addEventListener("click", function () { nudgeZoom(1.15); });
    root.querySelector("#ls-fit").addEventListener("click", function () { fitWholePhoto(); });
    root.querySelector("#ls-fill").addEventListener("click", function () { fillFrame(); });
    root.querySelector("#ls-rot-left").addEventListener("click", function () { rotateSlot(-90); });
    root.querySelector("#ls-rot-right").addEventListener("click", function () { rotateSlot(90); });
    root.querySelector("#ls-crop-reset").addEventListener("click", function () { resetCrop(); });
    root.querySelector("#ls-crop-done").addEventListener("click", function () { exitCrop(); });
    root.querySelector("#ls-order-anyway").addEventListener("click", function () {
      hideLowResConfirm();
      finishAddToCart(true);
    });
    root.querySelector("#ls-choose-photo").addEventListener("click", function () {
      hideLowResConfirm();
      setMobileTab("photos");
      var soft = collectSoftPhotos();
      if (soft[0]) {
        studio.selected = { kind: "slot", id: soft[0].id };
        renderChrome();
      }
      var tray = root.querySelector("#ls-tray");
      if (tray && tray.scrollIntoView) tray.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    root.querySelector("#ls-rotate").addEventListener("input", function (e) {
      var slot = selectedSlot();
      if (!slot) return;
      slot.rotation = parseFloat(e.target.value);
      clampSlotZoom(slot);
      redrawPage();
      updateWarn();
      syncCropChrome();
    });
    root.querySelector("#ls-rotate").addEventListener("change", function () { pushHistory(); });
    root.querySelectorAll("[data-flip], [data-rot]").forEach(function (b) {
      b.addEventListener("click", function () {
        var slot = selectedSlot();
        if (!slot) return;
        pushHistory();
        if (b.hasAttribute("data-flip")) slot.flipH = !slot.flipH;
        if (b.hasAttribute("data-rot")) slot.rotation = ((slot.rotation || 0) + parseFloat(b.getAttribute("data-rot")) + 540) % 360 - 180;
        clampSlotZoom(slot);
        renderChrome();
        redrawPage();
      });
    });
    root.querySelector("#ls-clear-slot").addEventListener("click", function () {
      var id = selectedSlotId();
      if (!id) return;
      pushHistory();
      design().slots[id].photoId = null;
      design().slots[id].zoom = 1;
      design().slots[id].x = 0.5;
      design().slots[id].y = 0.5;
      studio.selected = null;
      studio.cropping = null;
      renderChrome();
      redrawPage();
    });
    ["ls-bright", "ls-contrast", "ls-sat"].forEach(function (id) {
      var node = root.querySelector("#" + id);
      node.addEventListener("input", function () {
        readFilters();
        redrawPage();
      });
      node.addEventListener("change", function () { pushHistory(); });
    });
    root.querySelector("#ls-looks").addEventListener("click", function (e) {
      var b = e.target.closest("[data-look]");
      if (!b) return;
      pushHistory();
      design().filters.look = b.getAttribute("data-look");
      renderChrome();
      redrawPage();
    });
    root.querySelector("#ls-add-text").addEventListener("click", function () { setMobileTab("text"); addTextBox(); });
    root.querySelector("#ls-text").addEventListener("input", function (e) {
      var t = selectedText();
      if (!t) return;
      t.text = e.target.value;
      redrawPage();
    });
    root.querySelector("#ls-text").addEventListener("change", function () { pushHistory(); });
    root.querySelector("#ls-fonts").addEventListener("click", function (e) {
      var b = e.target.closest("[data-font]");
      if (!b) return;
      var t = selectedText();
      if (!t) return;
      pushHistory();
      t.fontId = b.getAttribute("data-font");
      renderChrome();
      redrawPage();
    });
    root.querySelector("#ls-font-size").addEventListener("input", function (e) {
      var t = selectedText();
      if (!t) return;
      t.fontSize = parseFloat(e.target.value);
      redrawPage();
    });
    root.querySelector("#ls-font-size").addEventListener("change", function () { pushHistory(); });
    root.querySelector("#ls-font-color").addEventListener("input", function (e) {
      var t = selectedText();
      if (!t) return;
      t.color = e.target.value;
      redrawPage();
    });
    root.querySelector("#ls-font-color").addEventListener("change", function () { pushHistory(); });
    root.querySelectorAll("[data-align]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = selectedText();
        if (!t) return;
        pushHistory();
        t.align = b.getAttribute("data-align");
        renderChrome();
        redrawPage();
      });
    });
    root.querySelector("#ls-del-text").addEventListener("click", function () {
      var t = selectedText();
      if (!t) return;
      pushHistory();
      design().texts = design().texts.filter(function (x) { return x.id !== t.id; });
      studio.selected = null;
      renderChrome();
      redrawPage();
    });
    root.querySelector("#ls-border-color").addEventListener("input", function (e) {
      design().borderColor = e.target.value;
      redrawPage();
    });
    root.querySelector("#ls-border-color").addEventListener("change", function () { pushHistory(); });
    root.querySelector("#ls-radius").addEventListener("input", function (e) {
      design().radius = parseFloat(e.target.value);
      redrawPage();
    });
    root.querySelector("#ls-radius").addEventListener("change", function () { pushHistory(); });
    root.querySelectorAll("[data-side]").forEach(function (b) {
      b.addEventListener("click", function () { changeSide(b.getAttribute("data-side")); });
    });
    bindStickerDom(root);
    root.querySelector("#ls-tabbar").addEventListener("scroll", function (e) { markTabbarEnd(e.currentTarget); }, { passive: true });
    root.querySelector("#ls-tabbar").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-tab]");
      if (btn) setMobileTab(btn.getAttribute("data-tab"));
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", onVisualViewport);
      window.visualViewport.addEventListener("scroll", onVisualViewport);
    }
    layoutStudioChrome();
  }

  function isPhoneStudio() {
    return window.matchMedia("(max-width: 899px)").matches;
  }

  function onVisualViewport() {
    if (!studio.root || !studio.open) return;
    var vv = window.visualViewport;
    if (!vv) return;
    var overlap = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    studio.root.style.paddingBottom = overlap ? overlap + "px" : "";
  }

  function layoutStudioChrome() {
    placeCropBar();
    placeAddButton();
    applyMobileTabChrome();
  }

  function applyMobileTabChrome() {
    var root = studio.root;
    if (!root) return;
    var tab = studio.mobileTab || "layout";
    root.querySelectorAll(".ls-section[data-panel]").forEach(function (sec) {
      sec.classList.toggle("is-open", sec.getAttribute("data-panel") === tab);
    });
    root.querySelectorAll("#ls-tabbar [data-tab]").forEach(function (btn) {
      var on = btn.getAttribute("data-tab") === tab;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
      if (on) keepTabInView(btn);
    });
  }

  // The phone tab bar scrolls sideways; keep the chosen tab fully on screen
  // and drop the fade hint once the last tab (Border) is visible.
  function keepTabInView(btn) {
    var bar = btn && btn.parentNode;
    if (!bar || bar.scrollWidth <= bar.clientWidth) return;
    var left = btn.offsetLeft - 6, right = btn.offsetLeft + btn.offsetWidth + 6;
    if (left < bar.scrollLeft) bar.scrollLeft = left;
    else if (right > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = right - bar.clientWidth;
  }
  function markTabbarEnd(bar) {
    if (!bar) return;
    bar.classList.toggle("at-end", bar.scrollLeft + bar.clientWidth >= bar.scrollWidth - 2);
  }

  function placeCropBar() {
    var root = studio.root;
    if (!root) return;
    var bar = root.querySelector("#ls-crop-bar");
    var preview = root.querySelector(".ls-preview-col");
    var cropSec = root.querySelector("#ls-photo-tools");
    var hint = root.querySelector(".ls-hint");
    if (!bar || !preview || !cropSec) return;
    if (isPhoneStudio()) {
      if (bar.parentNode !== cropSec) cropSec.insertBefore(bar, cropSec.querySelector("h3").nextSibling);
    } else if (bar.parentNode !== preview && hint) {
      preview.insertBefore(bar, hint);
    }
  }

  function placeAddButton() {
    var root = studio.root;
    if (!root) return;
    var btn = root.querySelector(".ls-add");
    var bar = root.querySelector("#ls-cart-bar");
    var actions = root.querySelector(".ls-top-actions");
    if (!btn || !bar || !actions) return;
    if (isPhoneStudio()) {
      if (btn.parentNode !== bar) bar.appendChild(btn);
    } else if (btn.parentNode !== actions) {
      actions.appendChild(btn);
    }
  }

  function setMobileTab(id, opts) {
    opts = opts || {};
    var next = id || "layout";
    var changed = studio.mobileTab !== next;
    studio.mobileTab = next;
    applyMobileTabChrome();
    if (changed || opts.force) {
      layoutStudioChrome();
      scheduleStudioLayout();
    }
    if (next === "crop" && !opts.skipEnter) {
      var slot = selectedSlot();
      var sid = slot && slot.photoId ? selectedSlotId() : null;
      if (sid && studio.cropping !== sid) enterCrop(sid);
    }
  }

  function scheduleStudioLayout() {
    if (!studio.open || !studio.stage) return;
    if (studio._layoutFrame) cancelAnimationFrame(studio._layoutFrame);
    studio._layoutFrame = requestAnimationFrame(function () {
      studio._layoutFrame = 0;
      onResize();
    });
  }

  function onKey(e) {
    if (!studio.open) return;
    var meta = e.metaKey || e.ctrlKey;
    if (meta && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    } else if (e.key === "Escape") {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT")) return;
      if (studio.tplPreviewId) { hideTemplatePreview(); return; }
      requestClose();
    }
  }

  function requestClose() {
    if (studio.dirty && !confirm("Close the design studio? Your unsaved design will be lost.")) return;
    closeStudio(false);
  }

  function closeStudio(fromDone) {
    hideLowResConfirm();
    hideStudioCrash();
    studio.cropping = null;
    studio.open = false;
    destroyStage();
    if (studio.root) studio.root.hidden = true;
    document.body.classList.remove("ls-open");
    var cancel = studio.opts && studio.opts.onCancel;
    studio.opts = null;
    if (!fromDone && typeof cancel === "function") cancel();
  }

  function pushHistory() {
    studio.history.push(clone(studio.state));
    if (studio.history.length > UNDO_LIMIT) studio.history.shift();
    studio.future = [];
    studio.dirty = true;
    updateUndoBtns();
  }

  function undo() {
    if (!studio.history.length) return;
    studio.future.push(clone(studio.state));
    studio.state = studio.history.pop();
    studio.selected = null;
    renderChrome();
    rebuildStage();
    updateUndoBtns();
  }

  function redo() {
    if (!studio.future.length) return;
    studio.history.push(clone(studio.state));
    studio.state = studio.future.pop();
    studio.selected = null;
    renderChrome();
    rebuildStage();
    updateUndoBtns();
  }

  function updateUndoBtns() {
    if (!studio.root) return;
    studio.root.querySelector('[data-act="undo"]').disabled = !studio.history.length;
    studio.root.querySelector('[data-act="redo"]').disabled = !studio.future.length;
  }

  function selectedSlotId() {
    return studio.selected && studio.selected.kind === "slot" ? studio.selected.id : null;
  }
  function selectedSlot() {
    var id = selectedSlotId();
    return id ? design().slots[id] : null;
  }
  function selectedText() {
    if (!studio.selected || studio.selected.kind !== "text") return null;
    return design().texts.find(function (t) { return t.id === studio.selected.id; }) || null;
  }

  function currentSlotDef() {
    var id = selectedSlotId();
    if (!id) return null;
    return currentTemplate().slots.find(function (s) { return s.id === id; }) || null;
  }

  function slotPhoto(slotState) {
    if (!slotState || !slotState.photoId) return null;
    return studio.tray.find(function (p) { return p.id === slotState.photoId; }) || null;
  }

  function slotFitZoom(def, slotState) {
    var photo = slotPhoto(slotState);
    if (!photo || !def) return 1;
    var inch = inches();
    var layout = layoutMetrics(1000, 1000 * (inch.h / inch.w));
    var r = slotRect(def, layout);
    return fitZoomValue(photo.width, photo.height, r.w, r.h, slotState.rotation);
  }

  function clampSlotZoom(slot) {
    if (!slot) return 1;
    var def = currentSlotDef();
    var minZ = slotFitZoom(def, slot);
    var z = slot.zoom == null ? 1 : Number(slot.zoom);
    if (!isFinite(z) || z <= 0) z = 1;
    slot.zoom = Math.min(4, Math.max(minZ, z));
    return slot.zoom;
  }

  function setSlotZoom(zoom, opts) {
    var slot = selectedSlot();
    if (!slot) return;
    slot.zoom = zoom;
    clampSlotZoom(slot);
    redrawPage();
    updateWarn();
    syncCropChrome();
    if (opts && opts.history) pushHistory();
  }

  function nudgeZoom(factor) {
    var slot = selectedSlot();
    if (!slot) return;
    setSlotZoom((slot.zoom || 1) * factor, { history: true });
  }

  function fitWholePhoto() {
    var slot = selectedSlot();
    var def = currentSlotDef();
    if (!slot || !def) return;
    setSlotZoom(slotFitZoom(def, slot), { history: true });
  }

  function fillFrame() {
    var slot = selectedSlot();
    if (!slot) return;
    setSlotZoom(1, { history: true });
  }

  function rotateSlot(delta) {
    var slot = selectedSlot();
    if (!slot) return;
    pushHistory();
    slot.rotation = ((slot.rotation || 0) + delta + 540) % 360 - 180;
    clampSlotZoom(slot);
    renderChrome();
    redrawPage();
  }

  function resetCrop() {
    var slot = selectedSlot();
    if (!slot) return;
    pushHistory();
    slot.zoom = 1;
    slot.x = 0.5;
    slot.y = 0.5;
    slot.rotation = 0;
    slot.flipH = false;
    renderChrome();
    redrawPage();
  }

  function enterCrop(slotId) {
    if (!slotId || !design().slots[slotId] || !design().slots[slotId].photoId) return;
    var already = studio.cropping === slotId && studio.selected && studio.selected.kind === "slot" && studio.selected.id === slotId;
    studio.selected = { kind: "slot", id: slotId };
    studio.cropping = slotId;
    if (isPhoneStudio()) setMobileTab("crop", { skipEnter: true, force: true });
    renderChrome();
    if (!already) redrawPage();
    scheduleStudioLayout();
  }

  function exitCrop() {
    if (!studio.cropping && !(studio.root && !studio.root.querySelector("#ls-crop-bar").hidden)) return;
    studio.cropping = null;
    renderChrome();
    redrawPage();
  }

  function maybeEnterCropAfterFill() {
    var tpl = currentTemplate();
    if (!tpl || tpl.slots.length !== 1) return;
    var s = tpl.slots[0];
    if (design().slots[s.id] && design().slots[s.id].photoId) enterCrop(s.id);
  }

  function syncCropChrome() {
    var root = studio.root;
    if (!root) return;
    var slot = selectedSlot();
    var def = currentSlotDef();
    var bar = root.querySelector("#ls-crop-bar");
    var cropping = !!(studio.cropping && slot && slot.photoId);
    if (bar) bar.hidden = !cropping;
    if (!slot) return;
    var minZ = slotFitZoom(def, slot);
    var z = slot.zoom || 1;
    ["#ls-zoom", "#ls-crop-zoom"].forEach(function (sel) {
      var el = root.querySelector(sel);
      if (!el) return;
      el.min = String(Math.max(0.05, Math.round(minZ * 100) / 100));
      el.max = "4";
      el.value = String(z);
    });
    var rot = root.querySelector("#ls-rotate");
    if (rot) rot.value = String(slot.rotation || 0);
    var fitBtn = root.querySelector("#ls-fit");
    var fillBtn = root.querySelector("#ls-fill");
    if (fitBtn) fitBtn.classList.toggle("is-on", Math.abs(z - minZ) < 0.02);
    if (fillBtn) fillBtn.classList.toggle("is-on", Math.abs(z - 1) < 0.02);
  }

  function readFilters() {
    var f = design().filters;
    f.brightness = parseFloat(studio.root.querySelector("#ls-bright").value);
    f.contrast = parseFloat(studio.root.querySelector("#ls-contrast").value);
    f.saturation = parseFloat(studio.root.querySelector("#ls-sat").value);
  }

  function catalogSizes(product) {
    var prices = global.LUMA_PRICES || {};
    var products = global.LUMA_PRODUCTS || {};
    if (product === "card") {
      var invKey = products.invitations && products.invitations.keys && products.invitations.keys.Matte;
      var inv = prices[invKey] || prices.invitations_matte || {};
      if (inv.sizes) return Array.isArray(inv.sizes) ? inv.sizes.slice() : Object.keys(inv.sizes);
      return ["5x7 (Pack of 25)"];
    }
    var photoKey = products.photo && products.photo.keys && products.photo.keys.Matte;
    var ph = prices[photoKey] || prices.standard || {};
    if (ph.sizes) return Array.isArray(ph.sizes) ? ph.sizes.slice() : Object.keys(ph.sizes);
    return ["4x6"];
  }

  function sizeOptions(product) {
    return catalogSizes(product);
  }

  function finishOptions(product) {
    var prices = global.LUMA_PRICES || {};
    var products = global.LUMA_PRODUCTS || {};
    var entry = product === "card" ? products.invitations : products.photo;
    var finishes = entry && entry.keys ? Object.keys(entry.keys) : [];
    var firstKey = entry && entry.keys && finishes[0] ? entry.keys[finishes[0]] : null;
    var papers = firstKey && prices[firstKey] && prices[firstKey].papers ? prices[firstKey].papers.slice() : [];
    if (product === "card" && !papers.length && global.LUMA_INVITATION_PAPERS) papers = global.LUMA_INVITATION_PAPERS.slice();
    return { finishes: finishes, papers: papers };
  }

  function changeProduct(product) {
    if (studio.state.product === product) return;
    pushHistory();
    var keepSize = parseInches(studio.state.sizeKey);
    var options = sizeOptions(product);
    var match = options.find(function (s) {
      var i = parseInches(s);
      return i.w === keepSize.w && i.h === keepSize.h;
    });
    var old = design();
    var next = defaultState({ product: product, sizeKey: match || options[0] });
    var dest = product === "card" ? next.front : next;
    var photos = Object.keys(old.slots || {}).map(function (id) { return old.slots[id].photoId; }).filter(Boolean);
    Object.keys(dest.slots).forEach(function (id, i) {
      if (photos[i]) dest.slots[id].photoId = photos[i];
    });
    if (old.stickers && old.stickers.length) dest.stickers = clone(old.stickers);
    studio.state = next;
    studio.selected = null;
    studio.cropping = null;
    renderChrome();
    rebuildStage();
  }

  function changeTemplate(id) {
    var d = design();
    if (!d || d.templateId === id) return;
    pushHistory();
    var product = studio.state.product;
    var side = studio.state.side;
    var prevSlots = d.slots;
    var prevTexts = d.texts;
    var prevStickers = d.stickers || [];
    var page = pageFromTemplate(product, id, side);
    page.backgroundId = d.backgroundId;
    page.borderId = id === "polaroid" ? "polaroid" : d.borderId;
    page.borderColor = d.borderColor;
    page.radius = d.radius;
    page.filters = clone(d.filters);
    page.stickers = clone(prevStickers);
    page.bands = [];
    page.art = d.art && d.art.bg !== false ? { id: d.art.id, bg: true, decor: false } : null;
    var oldPhotos = Object.keys(prevSlots).map(function (k) { return prevSlots[k]; }).filter(function (s) { return s.photoId; });
    Object.keys(page.slots).forEach(function (sid, i) {
      if (oldPhotos[i]) page.slots[sid] = clone(oldPhotos[i]);
    });
    page.texts.forEach(function (t) {
      var prev = prevTexts.find(function (p) { return p.role && p.role === t.role; });
      if (prev) t.text = prev.text;
    });
    if (product === "card") {
      if (side === "back") studio.state.back = page;
      else studio.state.front = page;
    } else {
      page.product = "photo";
      page.sizeKey = studio.state.sizeKey;
      page.side = "front";
      studio.state = page;
    }
    studio.selected = null;
    studio.cropping = null;
    renderChrome();
    rebuildStage();
  }

  function changeSide(side) {
    if (!studio.state || studio.state.product !== "card" || studio.state.side === side) return;
    studio.state.side = side;
    studio.selected = null;
    studio.cropping = null;
    if (studio.transformer) { studio.transformer.nodes([]); }
    renderChrome();
    redrawPage();
    scheduleStudioLayout();
  }

  function renderFontPicker(root, selectedId) {
    var box = (root || studio.root).querySelector("#ls-fonts");
    if (!box) return;
    box.innerHTML = "";
    FONTS.forEach(function (f) {
      var b = el("button", {
        type: "button",
        class: "ls-font-opt" + (f.id === selectedId ? " is-on" : ""),
        "data-font": f.id,
        text: f.label,
        role: "option",
        "aria-selected": f.id === selectedId ? "true" : "false",
        style: { fontFamily: f.family }
      });
      box.appendChild(b);
    });
  }

  function renderChrome() {
    var root = studio.root;
    var st = studio.state;
    root.querySelectorAll("[data-product]").forEach(function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-product") === st.product);
    });
    var sizeSel = root.querySelector("#ls-size");
    var options = sizeOptions(st.product);
    if (sizeSel.dataset.product !== st.product || sizeSel.options.length !== options.length) {
      sizeSel.innerHTML = "";
      options.forEach(function (s) { sizeSel.appendChild(el("option", { value: s, text: s })); });
      sizeSel.dataset.product = st.product;
    }
    if (options.indexOf(st.sizeKey) === -1) st.sizeKey = options[0];
    sizeSel.value = st.sizeKey;

    var fo = finishOptions(st.product);
    var finishRow = root.querySelector(".ls-finish-row");
    var html = "";
    if (fo.finishes.length) {
      html += '<label class="ls-label">Finish <select id="ls-finish">';
      fo.finishes.forEach(function (f) {
        html += "<option" + ((studio.opts.finish || fo.finishes[0]) === f ? " selected" : "") + ">" + escapeHtml(f) + "</option>";
      });
      html += "</select></label>";
    }
    if (fo.papers.length) {
      html += '<label class="ls-label">Paper <select id="ls-paper">';
      fo.papers.forEach(function (f) {
        html += "<option" + ((studio.opts.paper || fo.papers[0]) === f ? " selected" : "") + ">" + escapeHtml(f) + "</option>";
      });
      html += "</select></label>";
    }
    finishRow.innerHTML = html;

    var d = design();
    var layoutHead = root.querySelector("#ls-layout-heading");
    if (layoutHead) layoutHead.textContent = st.product === "card" && st.side === "back" ? "Back layout" : (st.product === "card" ? "Front layout" : "Layout");
    var tplBox = root.querySelector("#ls-templates");
    tplBox.innerHTML = "";
    templatesFor(st.product, st.side).forEach(function (t) {
      if (t.hidden && t.id !== d.templateId) return;
      var b = el("button", { type: "button", class: "ls-tpl" + (t.id === d.templateId ? " is-on" : ""), text: t.name });
      b.addEventListener("click", function () { changeTemplate(t.id); });
      tplBox.appendChild(b);
    });

    syncTemplateChrome();
    renderTray();

    var slot = selectedSlot();
    root.querySelector("#ls-photo-empty").hidden = !!slot;
    root.querySelector("#ls-photo-controls").hidden = !slot;
    if (slot) {
      root.querySelector("#ls-bright").value = String(d.filters.brightness || 0);
      root.querySelector("#ls-contrast").value = String(d.filters.contrast || 0);
      root.querySelector("#ls-sat").value = String(d.filters.saturation || 0);
      root.querySelectorAll("#ls-looks [data-look]").forEach(function (b) {
        b.classList.toggle("is-on", b.getAttribute("data-look") === (d.filters.look || "none"));
      });
    }
    syncCropChrome();

    var text = selectedText();
    root.querySelector("#ls-text-empty").hidden = !!text;
    root.querySelector("#ls-text-controls").hidden = !text;
    if (text) {
      root.querySelector("#ls-text").value = text.text;
      renderFontPicker(root, text.fontId);
      root.querySelector("#ls-font-size").value = String(text.fontSize);
      root.querySelector("#ls-font-color").value = toHex(text.color);
      root.querySelectorAll("[data-align]").forEach(function (b) {
        b.classList.toggle("is-on", b.getAttribute("data-align") === text.align);
      });
    }

    var bgBox = root.querySelector("#ls-bgs");
    bgBox.innerHTML = "";
    BACKGROUNDS.forEach(function (bg) {
      var b = el("button", { type: "button", class: "ls-swatch" + (bg.id === d.backgroundId ? " is-on" : ""), title: bg.label, "aria-label": bg.label, style: { background: bg.color } });
      if (bg.pattern) b.classList.add("ls-swatch-" + bg.pattern);
      b.addEventListener("click", function () {
        pushHistory();
        design().backgroundId = bg.id;
        if (design().art) design().art.bg = false;
        renderChrome();
        redrawPage();
      });
      bgBox.appendChild(b);
    });

    var bdBox = root.querySelector("#ls-borders");
    bdBox.innerHTML = "";
    BORDERS.forEach(function (bd) {
      var b = el("button", { type: "button", class: "ls-border-btn" + (bd.id === d.borderId ? " is-on" : ""), text: bd.label });
      b.addEventListener("click", function () {
        pushHistory();
        design().borderId = bd.id;
        renderChrome();
        redrawPage();
      });
      bdBox.appendChild(b);
    });
    var custom = d.borderId === "color";
    root.querySelector("#ls-border-color-wrap").hidden = !custom;
    root.querySelector("#ls-border-color").value = toHex(d.borderColor || "#c4a36a");
    root.querySelector("#ls-radius").value = String(d.radius || 0);

    var nav = root.querySelector(".ls-card-nav");
    if (nav) nav.hidden = st.product !== "card";
    var sides = root.querySelector(".ls-sides");
    if (sides) sides.hidden = st.product !== "card";
    root.querySelectorAll("[data-side]").forEach(function (b) {
      var on = b.getAttribute("data-side") === st.side;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    var sideNote = root.querySelector(".ls-side-note");
    if (sideNote) {
      if (st.product !== "card") sideNote.textContent = "";
      else if (st.side === "back") sideNote.textContent = isBackDesigned() ? "Editing the back" : "Editing the back · blank unless you pick a layout";
      else sideNote.textContent = "Editing the front";
    }
    var backBtn = root.querySelector('.ls-side[data-side="back"]');
    if (backBtn) backBtn.textContent = st.product === "card" && isBackDesigned() ? "Back" : "Back";

    root.querySelector(".ls-title").textContent = st.product === "card" ? (st.side === "back" ? "Design the back" : "Design your card") : "Customize your print";
    syncStickerChrome();
    updateUndoBtns();
    updateWarn();
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function toHex(c) {
    if (!c) return "#2A2622";
    if (c[0] === "#" && c.length === 7) return c;
    var ctx = document.createElement("canvas").getContext("2d");
    ctx.fillStyle = c;
    var v = ctx.fillStyle;
    if (v[0] === "#") return v.length === 4 ? "#" + v[1] + v[1] + v[2] + v[2] + v[3] + v[3] : v;
    return "#2A2622";
  }

  function renderTray() {
    var box = studio.root.querySelector("#ls-tray");
    box.innerHTML = "";
    if (!studio.tray.length) {
      box.appendChild(el("p", { class: "ls-empty mute", text: "Add photos to place them in your design." }));
      return;
    }
    studio.tray.forEach(function (p) {
      var item = el("button", { type: "button", class: "ls-tray-item" + (studio.selected && studio.selected.kind === "tray" && studio.selected.id === p.id ? " is-on" : ""), title: p.name || "Photo" });
      var img = el("img", { alt: p.name || "Photo", draggable: "true" });
      img.src = p.url;
      item.appendChild(img);
      item.addEventListener("click", function () {
        studio.selected = { kind: "tray", id: p.id };
        renderTray();
      });
      img.addEventListener("dragstart", function (e) {
        e.dataTransfer.setData("text/luma-photo", p.id);
        e.dataTransfer.effectAllowed = "copy";
      });
      box.appendChild(item);
    });
  }

  function mapInSeries(list, fn) {
    var out = [];
    return list.reduce(function (chain, item) {
      return chain.then(function () { return fn(item); }).then(function (value) {
        out.push(value);
        return out;
      });
    }, Promise.resolve());
  }

  function addFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []).filter(function (f) { return /^image\//.test(f.type) && f.type !== "image/svg+xml"; });
    if (!files.length) return;
    mapInSeries(files, loadPhotoFile).then(function (photos) {
      photos.forEach(function (p) { studio.tray.push(p); });
      renderTray();
      var placed = false;
      var tpl = currentTemplate();
      var i = 0;
      tpl.slots.forEach(function (s) {
        if (!design().slots[s.id].photoId && photos[i]) {
          design().slots[s.id].photoId = photos[i].id;
          design().slots[s.id].zoom = 1;
          design().slots[s.id].x = 0.5;
          design().slots[s.id].y = 0.5;
          i += 1;
          placed = true;
        }
      });
      if (placed) {
        pushHistory();
        redrawPage();
      }
    });
  }

  function storeWorkingPhoto(photo, work, sourceImg) {
    studio.images[photo.id] = work.img;
    if (work.scaled && work.url) photo.workUrl = work.url;
    if (work.scaled && sourceImg) {
      try { sourceImg.src = ""; } catch (e) {}
    }
    return photo;
  }

  function bitmapToWorking(bmp, maxEdge) {
    var w = bmp.width, h = bmp.height;
    var long = Math.max(w, h) || 1;
    var dw = w, dh = h, scaled = false;
    if (long > maxEdge) {
      var s = maxEdge / long;
      dw = Math.max(1, Math.round(w * s));
      dh = Math.max(1, Math.round(h * s));
      scaled = true;
    }
    var c = document.createElement("canvas");
    c.width = dw;
    c.height = dh;
    var ctx = c.getContext("2d", { alpha: false });
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      if (ctx.imageSmoothingQuality) ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bmp, 0, 0, dw, dh);
    }
    try { if (bmp && bmp.close) bmp.close(); } catch (e) {}
    return canvasToImage(c, 0.9).then(function (out) {
      return { img: out.img, width: out.width, height: out.height, url: out.url, scaled: scaled, origW: w, origH: h };
    });
  }

  function loadWorkingFromBlob(blob, maxEdge) {
    if (typeof createImageBitmap === "function") {
      return createImageBitmap(blob).then(function (bmp) {
        return bitmapToWorking(bmp, maxEdge);
      });
    }
    var url = URL.createObjectURL(blob);
    return loadImageFromSrc(url).then(function (full) {
      var origW = full.naturalWidth, origH = full.naturalHeight;
      return downscaleIfNeeded(full, maxEdge).then(function (work) {
        work.origW = origW;
        work.origH = origH;
        if (work.scaled) {
          try { URL.revokeObjectURL(url); } catch (e) {}
        } else {
          work.url = work.url || url;
        }
        return work;
      });
    }).catch(function (err) {
      try { URL.revokeObjectURL(url); } catch (e) {}
      throw err;
    });
  }

  function loadPhotoFile(file) {
    return loadWorkingFromBlob(file, WORK_MAX_EDGE).then(function (work) {
      var photo = {
        id: uid("photo"),
        file: file,
        url: work.url,
        name: file.name || "Photo",
        width: work.origW,
        height: work.origH,
        workUrl: work.url
      };
      studio.images[photo.id] = work.img;
      return photo;
    });
  }

  function loadPhotoFromUrl(entry) {
    if (entry && entry.file) return loadPhotoFile(entry.file).catch(function () { return null; });
    if (!entry || !entry.url) return Promise.resolve(null);
    if (typeof createImageBitmap === "function") {
      return fetch(entry.url).then(function (r) { return r.blob(); }).then(function (blob) {
        return loadWorkingFromBlob(blob, WORK_MAX_EDGE);
      }).then(function (work) {
        var photo = {
          id: entry.id || uid("photo"),
          file: entry.file || null,
          url: work.url || entry.url,
          name: entry.name || "Photo",
          width: work.origW,
          height: work.origH,
          workUrl: work.url
        };
        studio.images[photo.id] = work.img;
        return photo;
      }).catch(function () { return null; });
    }
    return loadImageFromSrc(entry.url).then(function (full) {
      var photo = {
        id: entry.id || uid("photo"),
        file: entry.file || null,
        url: entry.url,
        name: entry.name || "Photo",
        width: full.naturalWidth,
        height: full.naturalHeight
      };
      return downscaleIfNeeded(full, WORK_MAX_EDGE).then(function (work) {
        if (work.scaled && work.url) photo.workUrl = work.url;
        return storeWorkingPhoto(photo, work, work.scaled ? full : null);
      });
    }).catch(function () { return null; });
  }

  function autoFill(opts) {
    var silent = opts && opts.silent;
    var tpl = currentTemplate();
    var used = {};
    Object.keys(design().slots).forEach(function (id) {
      var pid = design().slots[id].photoId;
      if (pid) used[pid] = true;
    });
    var unused = studio.tray.filter(function (p) { return !used[p.id]; });
    var i = 0;
    var changed = false;
    if (!silent) pushHistory();
    tpl.slots.forEach(function (s) {
      if (!design().slots[s.id].photoId) {
        var p = unused[i++];
        if (p) {
          design().slots[s.id].photoId = p.id;
          design().slots[s.id].zoom = 1;
          design().slots[s.id].x = 0.5;
          design().slots[s.id].y = 0.5;
          changed = true;
        }
      }
    });
    if (!changed) {
      tpl.slots.forEach(function (s, idx) {
        var p = studio.tray[idx];
        design().slots[s.id].photoId = p ? p.id : null;
        design().slots[s.id].zoom = 1;
        design().slots[s.id].x = 0.5;
        design().slots[s.id].y = 0.5;
      });
    }
    studio.selected = null;
    studio.cropping = null;
    renderChrome();
    redrawPage();
    maybeEnterCropAfterFill();
  }

  function addTextBox() {
    pushHistory();
    var t = {
      id: uid("text"),
      role: "custom",
      text: "Your text",
      x: 0.1,
      y: 0.8,
      w: 0.8,
      fontId: "serif",
      fontSize: 0.04,
      color: studio.state.product === "card" ? "#2A2622" : "#ffffff",
      align: "center"
    };
    design().texts.push(t);
    studio.selected = { kind: "text", id: t.id };
    studio.cropping = null;
    renderChrome();
    redrawPage();
  }

  function pagePixels(exporting) {
    var inch = inches();
    if (exporting) {
      var sized = capExportSize(inch.w * DPI, inch.h * DPI);
      return { w: sized.w, h: sized.h, inch: inch };
    }
    var host = studio.root.querySelector("#ls-stage-host");
    var wrap = studio.root.querySelector(".ls-stage-wrap");
    var maxW = Math.max(200, (wrap && wrap.clientWidth) || host.clientWidth || 320);
    var maxH = Math.max(180, (wrap && wrap.clientHeight) || host.clientHeight || 420);
    var scale = Math.min(maxW / inch.w, maxH / inch.h);
    return { w: Math.round(inch.w * scale), h: Math.round(inch.h * scale), inch: inch };
  }

  function destroyStage() {
    if (studio.stage) {
      destroyKonvaStage(studio.stage);
      studio.stage = null;
      studio.layer = null;
    }
    var host = studio.root && studio.root.querySelector("#ls-stage-host");
    if (host) {
      freeCanvases(host);
      host.innerHTML = "";
    }
  }

  function rebuildStage() {
    destroyStage();
    if (typeof global.Konva === "undefined") {
      studio.root.querySelector("#ls-stage-host").textContent = "The design canvas could not load. Refresh and try again.";
      return;
    }
    applyPixelRatio();
    var px = pagePixels(false);
    var host = studio.root.querySelector("#ls-stage-host");
    host.style.width = px.w + "px";
    host.style.height = px.h + "px";
    var stage = new global.Konva.Stage({
      container: host,
      width: px.w,
      height: px.h
    });
    var layer = new global.Konva.Layer();
    stage.add(layer);
    studio.stage = stage;
    studio.layer = layer;
    bindStageEvents(stage);
    redrawPage();
  }

  function onResize() {
    if (!studio.open || !studio.stage) return;
    layoutStudioChrome();
    var px = pagePixels(false);
    var host = studio.root.querySelector("#ls-stage-host");
    host.style.width = px.w + "px";
    host.style.height = px.h + "px";
    studio.stage.width(px.w);
    studio.stage.height(px.h);
    redrawPage();
  }

  function bindStageEvents(stage) {
    stage.on("mousedown touchstart", function (e) {
      if (e.target === stage) {
        studio.selected = null;
        studio.cropping = null;
        renderChrome();
        redrawPage();
      }
    });
    var host = studio.root.querySelector("#ls-stage-host");
    host.addEventListener("touchmove", function (e) {
      if (studio.cropping) e.preventDefault();
    }, { passive: false });
    host.addEventListener("dragover", function (e) { e.preventDefault(); });
    host.addEventListener("drop", function (e) {
      e.preventDefault();
      var id = e.dataTransfer.getData("text/luma-photo");
      if (!id) return;
      var pos = stage.getPointerPosition() || { x: e.offsetX, y: e.offsetY };
      var slot = hitSlot(pos.x, pos.y);
      if (slot) placePhotoInSlot(slot.id, id);
    });
  }

  function hitSlot(x, y) {
    var tpl = currentTemplate();
    var layout = layoutMetrics(studio.stage.width(), studio.stage.height());
    for (var i = 0; i < tpl.slots.length; i++) {
      var s = tpl.slots[i];
      var r = slotRect(s, layout);
      if (x >= r.x && y >= r.y && x <= r.x + r.w && y <= r.y + r.h) return s;
    }
    return null;
  }

  function placePhotoInSlot(slotId, photoId) {
    pushHistory();
    design().slots[slotId].photoId = photoId;
    design().slots[slotId].zoom = 1;
    design().slots[slotId].x = 0.5;
    design().slots[slotId].y = 0.5;
    design().slots[slotId].rotation = 0;
    design().slots[slotId].flipH = false;
    studio.selected = { kind: "slot", id: slotId };
    studio.cropping = slotId;
    renderChrome();
    redrawPage();
  }

  function layoutMetrics(pw, ph, page) {
    var st = page || design() || {};
    var border = BORDERS.find(function (b) { return b.id === st.borderId; }) || BORDERS[0];
    var color = border.color === "custom" ? (st.borderColor || "#c4a36a") : border.color;
    var bw = (border.width || 0) * pw;
    var extra = (border.bottomExtra || 0) * ph;
    return {
      pw: pw,
      ph: ph,
      border: border,
      borderColor: color,
      bw: bw,
      extra: extra,
      innerX: bw,
      innerY: bw,
      innerW: Math.max(1, pw - bw * 2),
      innerH: Math.max(1, ph - bw * 2 - extra),
      radius: (st.radius || 0) * Math.min(pw, ph)
    };
  }

  function slotRect(slot, layout) {
    return {
      x: layout.innerX + slot.x * layout.innerW,
      y: layout.innerY + slot.y * layout.innerH,
      w: slot.w * layout.innerW,
      h: slot.h * layout.innerH
    };
  }

  function redrawPage() {
    var preview = inPreviewDraw();
    var stage = preview ? renderCtx.stage : studio.stage;
    var layer = preview ? renderCtx.layer : studio.layer;
    if (!stage || !layer) return;
    layer.destroyChildren();
    var st = preview ? renderCtx.state : studio.state;
    var pw = stage.width();
    var ph = stage.height();
    var Konva = global.Konva;
    var pad = (!preview && studio.cropping) ? Math.max(22, Math.round(Math.min(pw, ph) * 0.1)) : 0;
    var contentW = Math.max(1, pw - pad * 2);
    var contentH = Math.max(1, ph - pad * 2);
    var layout = layoutMetrics(contentW, contentH);

    var pageData = design();
    var blankBack = st.product === "card" && st.side === "back" && pageData && pageData.templateId === "blank" && !(pageData.stickers || []).length && !(pageData.texts || []).length;
    if (blankBack) {
      if (pad) layer.add(new Konva.Rect({ x: 0, y: 0, width: pw, height: ph, fill: "#D9D1C7", listening: false }));
      var backGroup = pad ? new Konva.Group({ x: pad, y: pad }) : layer;
      if (pad) layer.add(backGroup);
      drawCardBack(backGroup, layout);
      layer.draw();
      updateWarn();
      return;
    }

    if (pad) {
      layer.add(new Konva.Rect({ x: 0, y: 0, width: pw, height: ph, fill: "#D9D1C7", listening: false }));
    }

    var bg = BACKGROUNDS.find(function (b) { return b.id === pageData.backgroundId; }) || BACKGROUNDS[0];
    var page = new Konva.Rect({
      x: 0, y: 0, width: contentW, height: contentH,
      fill: bg.color,
      cornerRadius: layout.radius,
      listening: false
    });
    if (bg.pattern) {
      page.fillPatternImage(patternCanvas(bg.pattern, bg.color));
      page.fillPatternRepeat("repeat");
      page.fillPriority("pattern");
    }
    var pageW = layout.pw;
    var pageH = layout.ph;
    var mount = layer;
    if (pad) {
      mount = new Konva.Group({ x: pad, y: pad });
      layer.add(mount);
    }
    mount.add(page);
    var art = pageArt(pageData);
    if (art && pageData.art.bg !== false) drawArtLayer(mount, art, "bg", layout);
    if (art && pageData.art.decor !== false) drawArtLayer(mount, art, "panel", layout);

    if (layout.border.id !== "none" && layout.bw > 0) {
      var frame = new Konva.Rect({
        x: layout.bw / 2,
        y: layout.bw / 2,
        width: pageW - layout.bw,
        height: pageH - layout.bw,
        stroke: layout.borderColor || "#fff",
        strokeWidth: layout.bw,
        cornerRadius: layout.radius,
        listening: false
      });
      mount.add(frame);
      if (layout.border.double) {
        var inset = layout.bw * 1.7;
        mount.add(new Konva.Rect({
          x: inset, y: inset,
          width: pageW - inset * 2,
          height: pageH - inset * 2,
          stroke: layout.borderColor || "#111",
          strokeWidth: Math.max(1, layout.bw * 0.25),
          cornerRadius: Math.max(0, layout.radius - inset / 2),
          listening: false
        }));
      }
    }

    var clipGroup = new Konva.Group({
      clipFunc: function (ctx) {
        var rad = layout.radius;
        ctx.beginPath();
        if (studio.cropping) ctx.rect(-pad, -pad, pw, ph);
        else if (typeof ctx.roundRect === "function") ctx.roundRect(0, 0, pageW, pageH, rad);
        else ctx.rect(0, 0, pageW, pageH);
        ctx.closePath();
      }
    });
    mount.add(clipGroup);

    var tpl = currentTemplate();
    var cropId = preview ? null : studio.cropping;
    tpl.slots.forEach(function (s) {
      if (s.id !== cropId) drawSlot(clipGroup, s, layout);
    });
    if (cropId) {
      var cropDef = tpl.slots.find(function (s) { return s.id === cropId; });
      if (cropDef) drawSlot(clipGroup, cropDef, layout);
      drawCropChrome(clipGroup, cropDef, layout, pad);
    }
    if (art && pageData.art.decor !== false) drawArtLayer(clipGroup, art, "over", layout);
    drawBands(clipGroup, pageData, layout);
    pageData.texts.forEach(function (t) { drawText(clipGroup, t, layout); });
    var stickerGroup = new Konva.Group({
      clipFunc: function (ctx) {
        var rad = layout.radius;
        ctx.beginPath();
        if (studio.cropping) ctx.rect(-pad, -pad, pw, ph);
        else if (typeof ctx.roundRect === "function") ctx.roundRect(0, 0, pageW, pageH, rad);
        else ctx.rect(0, 0, pageW, pageH);
        ctx.closePath();
      }
    });
    mount.add(stickerGroup);
    drawStickers(stickerGroup, layout, mount);

    layer.draw();
    updateWarn();
  }

  function drawCardBack(layer, layout) {
    var Konva = global.Konva;
    var pw = layout.pw, ph = layout.ph;
    var bg = BACKGROUNDS.find(function (b) { return b.id === design().backgroundId; }) || BACKGROUNDS[0];
    var rect = new Konva.Rect({ x: 0, y: 0, width: pw, height: ph, fill: bg.color, cornerRadius: layout.radius, listening: false });
    layer.add(rect);
    if (bg.pattern) {
      rect.fillPatternImage(patternCanvas(bg.pattern, bg.color));
      rect.fillPatternRepeat("repeat");
      rect.fillPriority("pattern");
    }
    layer.add(new Konva.Text({
      x: pw * 0.1,
      y: ph * 0.42,
      width: pw * 0.8,
      text: "This card is printed on the front only.\nThe back is left blank.",
      fontSize: Math.max(12, ph * 0.032),
      fontFamily: fontFamily("body"),
      fill: "#5C534A",
      align: "center",
      listening: false
    }));
  }

  function applyLooks(imageNode) {
    if (typeof global.Konva === "undefined" || !global.Konva.Filters) return;
    var f = design().filters || {};
    var filters = [];
    if (f.brightness) filters.push(global.Konva.Filters.Brighten);
    if (f.contrast) filters.push(global.Konva.Filters.Contrast);
    if (f.saturation || f.look === "warm" || f.look === "cool") filters.push(global.Konva.Filters.HSV);
    if (f.look === "bw") filters.push(global.Konva.Filters.Grayscale);
    if (f.look === "sepia") filters.push(global.Konva.Filters.Sepia);
    imageNode.filters(filters);
    imageNode.brightness(f.brightness || 0);
    imageNode.contrast(f.contrast || 0);
    var hue = 0;
    var satBoost = 0;
    if (f.look === "warm") { hue = 12; satBoost = 0.12; }
    if (f.look === "cool") { hue = -12; satBoost = 0.08; }
    imageNode.hue(hue);
    imageNode.saturation((f.saturation || 0) + satBoost);
    try { imageNode.cache(); } catch (err) { /* cache can fail on zero size */ }
  }

  function rotationBounds(imgW, imgH, rotation) {
    var rot = ((rotation || 0) * Math.PI) / 180;
    if (Math.abs(rotation || 0) <= 1) return { w: imgW, h: imgH };
    var absC = Math.abs(Math.cos(rot));
    var absS = Math.abs(Math.sin(rot));
    return { w: imgW * absC + imgH * absS, h: imgW * absS + imgH * absC };
  }

  function coverScale(imgW, imgH, slotW, slotH, rotation) {
    var b = rotationBounds(imgW, imgH, rotation);
    return Math.max(slotW / b.w, slotH / b.h);
  }

  function containScale(imgW, imgH, slotW, slotH, rotation) {
    var b = rotationBounds(imgW, imgH, rotation);
    return Math.min(slotW / b.w, slotH / b.h);
  }

  function fitZoomValue(imgW, imgH, slotW, slotH, rotation) {
    var cover = coverScale(imgW, imgH, slotW, slotH, rotation);
    if (!cover) return 1;
    return containScale(imgW, imgH, slotW, slotH, rotation) / cover;
  }

  function coverPlacement(imgW, imgH, slotW, slotH, zoom, cx, cy, rotation, flipH) {
    var cover = coverScale(imgW, imgH, slotW, slotH, rotation);
    var minZ = fitZoomValue(imgW, imgH, slotW, slotH, rotation);
    var z = zoom == null ? 1 : Number(zoom);
    if (!isFinite(z) || z <= 0) z = 1;
    z = Math.min(4, Math.max(minZ, z));
    var scale = cover * z;
    var drawW = imgW * scale;
    var drawH = imgH * scale;
    var x = slotW / 2 - ((cx == null ? 0.5 : cx) - 0.5) * (drawW - slotW);
    var y = slotH / 2 - ((cy == null ? 0.5 : cy) - 0.5) * (drawH - slotH);
    var maxX = drawW / 2;
    var minX = slotW - drawW / 2;
    var maxY = drawH / 2;
    var minY = slotH - drawH / 2;
    if (drawW >= slotW) x = Math.min(maxX, Math.max(minX, x));
    else x = slotW / 2;
    if (drawH >= slotH) y = Math.min(maxY, Math.max(minY, y));
    else y = slotH / 2;
    return { x: x, y: y, scaleX: scale * (flipH ? -1 : 1), scaleY: scale, drawW: drawW, drawH: drawH, zoom: z };
  }


  // ---- Template artwork (studio-art.js) ----
  // SVG art is decoded once per layer and drawn scaled to the page, so it stays
  // sharp at print size without keeping big bitmaps around (iOS memory).
  var artImages = {};
  function pageArt(page) {
    var a = page && page.art;
    return a && global.LUMA_TEMPLATE_ART ? global.LUMA_TEMPLATE_ART[a.id] || null : null;
  }
  function artImage(id, layerName, svgText) {
    var key = id + ":" + layerName;
    var rec = artImages[key];
    if (!rec) {
      var img = new Image();
      rec = artImages[key] = { img: img, ready: null };
      rec.ready = new Promise(function (resolve) {
        img.onload = function () { rec.loaded = true; resolve(); };
        img.onerror = function () { rec.failed = true; resolve(); };
      });
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText);
    }
    return rec;
  }
  function drawArtLayer(parent, art, layerName, layout) {
    var svgText = art[layerName];
    if (!svgText) return;
    var id = (design() && design().art && design().art.id) || "art";
    var rec = artImage(id, layerName, svgText);
    if (!rec.loaded) {
      if (rec.failed) return;
      studio._stickerWaits = (studio._stickerWaits || []).concat([rec.ready]);
      if (!inPreviewDraw() && !studio._exporting) rec.ready.then(function () { if (studio.open && studio.stage) redrawPage(); });
      return;
    }
    parent.add(new global.Konva.Image({ image: rec.img, x: 0, y: 0, width: layout.pw, height: layout.ph, listening: false, name: "art-" + layerName }));
  }
  function slotShapePath(ctx, shape, w, h, inset) {
    var i = inset ? inset / 2 : 0;
    ctx.beginPath();
    if (shape === "oval") {
      if (typeof ctx.ellipse === "function") ctx.ellipse(w / 2, h / 2, Math.max(1, w / 2 - i), Math.max(1, h / 2 - i), 0, 0, Math.PI * 2);
      else ctx.rect(i, i, w - 2 * i, h - 2 * i);
    } else {
      var r = Math.min(w / 2, h) - i;
      ctx.moveTo(i, h - i);
      ctx.lineTo(i, r + i);
      ctx.arc(w / 2, r + i, r, Math.PI, 0, false);
      ctx.lineTo(w - i, h - i);
      ctx.closePath();
    }
  }

  function drawBands(parent, page, layout) {
    var Konva = global.Konva;
    ((page && page.bands) || []).forEach(function (b) {
      parent.add(new Konva.Rect({
        x: (b.x || 0) * layout.pw,
        y: (b.y || 0) * layout.ph,
        width: (b.w || 1) * layout.pw,
        height: (b.h || 0.2) * layout.ph,
        fill: b.fill || "rgba(26,23,20,0.45)",
        listening: false
      }));
    });
  }

  function drawSlot(parent, def, layout) {
    var Konva = global.Konva;
    var r = slotRect(def, layout);
    var slotState = design().slots[def.id] || { photoId: null, zoom: 1, x: 0.5, y: 0.5, rotation: 0 };
    var selected = !inPreviewDraw() && studio.selected && studio.selected.kind === "slot" && studio.selected.id === def.id;
    var cropping = !!(!inPreviewDraw() && studio.cropping && studio.cropping === def.id);
    var shaped = !cropping && (def.shape === "oval" || def.shape === "arch");
    var group = shaped ? new Konva.Group({
      x: r.x,
      y: r.y,
      clipFunc: function (ctx) { slotShapePath(ctx, def.shape, r.w, r.h); },
      name: "slot-" + def.id
    }) : new Konva.Group({
      x: r.x,
      y: r.y,
      clipX: cropping ? -layout.pw : 0,
      clipY: cropping ? -layout.ph : 0,
      clipWidth: cropping ? layout.pw * 3 : r.w,
      clipHeight: cropping ? layout.ph * 3 : r.h,
      name: "slot-" + def.id
    });
    parent.add(group);

    group.add(new Konva.Rect({
      x: 0, y: 0, width: r.w, height: r.h,
      // Template art sits behind frames, so an empty frame is a solid soft
      // placeholder there instead of a see-through tint.
      fill: !slotState.photoId && pageArt(design()) ? "#E9E3DA" : "rgba(42,38,34,0.06)",
      listening: true
    }));

    if (!slotState.photoId) {
      var label = r.w < 54 || r.h < 40 ? (r.w >= 22 && r.h >= 18 ? "+" : "") : "Add photo";
      var fs = r.w < 54 || r.h < 40 ? Math.max(12, Math.min(18, Math.min(r.w, r.h) * 0.4)) : Math.max(10, Math.min(14, r.w * 0.06));
      group.add(new Konva.Text({
        x: 2,
        y: r.h / 2 - fs / 2,
        width: Math.max(4, r.w - 4),
        text: label,
        fontSize: fs,
        fontFamily: fontFamily("body"),
        fill: "#8A8176",
        align: "center",
        listening: false
      }));
    } else {
      var tray = (inPreviewDraw() && renderCtx.tray) || studio.tray || [];
      var photo = tray.find(function (p) { return p.id === slotState.photoId; });
      var img = photo && studio.images[photo.id];
      if (img) {
        var place = coverPlacement(img.naturalWidth, img.naturalHeight, r.w, r.h, slotState.zoom, slotState.x, slotState.y, slotState.rotation, slotState.flipH);
        var node = new Konva.Image({
          image: img,
          x: place.x,
          y: place.y,
          width: img.naturalWidth,
          height: img.naturalHeight,
          offsetX: img.naturalWidth / 2,
          offsetY: img.naturalHeight / 2,
          scaleX: place.scaleX,
          scaleY: place.scaleY,
          rotation: slotState.rotation || 0,
          draggable: true,
          name: "photo"
        });
        applyLooks(node);
        node.on("dragmove", function () {
          var lx = node.x();
          var ly = node.y();
          var dw = img.naturalWidth * Math.abs(node.scaleX());
          var dh = img.naturalHeight * Math.abs(node.scaleY());
          var maxX = dw / 2;
          var minX = r.w - dw / 2;
          var maxY = dh / 2;
          var minY = r.h - dh / 2;
          if (dw >= r.w) lx = Math.min(maxX, Math.max(minX, lx));
          else lx = r.w / 2;
          if (dh >= r.h) ly = Math.min(maxY, Math.max(minY, ly));
          else ly = r.h / 2;
          node.x(lx);
          node.y(ly);
        });
        node.on("dragend", function () {
          var dw = img.naturalWidth * Math.abs(node.scaleX());
          var dh = img.naturalHeight * Math.abs(node.scaleY());
          var overflowX = Math.max(1, dw - r.w);
          var overflowY = Math.max(1, dh - r.h);
          slotState.x = 0.5 - (node.x() - r.w / 2) / overflowX;
          slotState.y = 0.5 - (node.y() - r.h / 2) / overflowY;
          slotState.x = Math.min(1, Math.max(0, slotState.x));
          slotState.y = Math.min(1, Math.max(0, slotState.y));
          pushHistory();
          updateWarn();
        });
        bindPinch(group, node, slotState, r, img);
        group.add(node);
      }
    }

    if (shaped) {
      group.add(new Konva.Shape({
        sceneFunc: function (ctx, shape) { slotShapePath(ctx, def.shape, r.w, r.h, 1); ctx.strokeShape(shape); },
        stroke: selected ? "#1F4E3D" : (slotState.photoId ? "transparent" : "rgba(92,83,74,0.28)"),
        strokeWidth: selected ? 3 : 1.5,
        dash: slotState.photoId ? [] : [6, 4],
        listening: false,
        name: "slot-frame"
      }));
    } else group.add(new Konva.Rect({
      x: 0.5, y: 0.5, width: r.w - 1, height: r.h - 1,
      stroke: selected ? "#1F4E3D" : (slotState.photoId ? "transparent" : "rgba(92,83,74,0.28)"),
      strokeWidth: selected ? 2 : 1,
      dash: slotState.photoId ? [] : [6, 4],
      listening: false,
      name: "slot-frame"
    }));

    group.on("mousedown touchstart", function (e) {
      e.cancelBubble = true;
      if (studio.selected && studio.selected.kind === "tray" && studio.selected.id) {
        placePhotoInSlot(def.id, studio.selected.id);
        return;
      }
      if (slotState.photoId) {
        if (studio.cropping === def.id) return;
        enterCrop(def.id);
        return;
      }
      studio.selected = { kind: "slot", id: def.id };
      studio.cropping = null;
      renderChrome();
      redrawPage();
    });
  }

  function drawCropChrome(parent, def, layout, pad) {
    if (!def) return;
    var Konva = global.Konva;
    var r = slotRect(def, layout);
    var pw = layout.pw;
    var ph = layout.ph;
    var m = pad || 0;
    var dim = "rgba(42,38,34,0.5)";
    parent.add(new Konva.Rect({ x: -m, y: -m, width: pw + m * 2, height: Math.max(0, r.y + m), fill: dim, listening: false, name: "crop-dim" }));
    parent.add(new Konva.Rect({ x: -m, y: r.y + r.h, width: pw + m * 2, height: Math.max(0, ph - r.y - r.h + m), fill: dim, listening: false, name: "crop-dim" }));
    parent.add(new Konva.Rect({ x: -m, y: r.y, width: Math.max(0, r.x + m), height: r.h, fill: dim, listening: false, name: "crop-dim" }));
    parent.add(new Konva.Rect({ x: r.x + r.w, y: r.y, width: Math.max(0, pw - r.x - r.w + m), height: r.h, fill: dim, listening: false, name: "crop-dim" }));
    parent.add(new Konva.Rect({
      x: r.x, y: r.y, width: r.w, height: r.h,
      stroke: "#ffffff",
      strokeWidth: 2,
      listening: false,
      name: "crop-frame"
    }));
    parent.add(new Konva.Rect({
      x: r.x, y: r.y, width: r.w, height: r.h,
      stroke: "#1F4E3D",
      strokeWidth: 1,
      listening: false,
      name: "crop-frame"
    }));
    [1 / 3, 2 / 3].forEach(function (t) {
      parent.add(new Konva.Line({
        points: [r.x + r.w * t, r.y, r.x + r.w * t, r.y + r.h],
        stroke: "rgba(255,255,255,0.75)",
        strokeWidth: 1,
        listening: false,
        name: "crop-grid"
      }));
      parent.add(new Konva.Line({
        points: [r.x, r.y + r.h * t, r.x + r.w, r.y + r.h * t],
        stroke: "rgba(255,255,255,0.75)",
        strokeWidth: 1,
        listening: false,
        name: "crop-grid"
      }));
    });
  }

  function bindPinch(group, node, slotState, r, img) {
    var lastDist = 0;
    group.on("touchmove", function (e) {
      var touches = e.evt.touches;
      if (!touches || touches.length !== 2) return;
      e.evt.preventDefault();
      if (node.draggable()) node.draggable(false);
      var dx = touches[0].clientX - touches[1].clientX;
      var dy = touches[0].clientY - touches[1].clientY;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (lastDist) {
        var factor = dist / lastDist;
        var minZ = fitZoomValue(img.naturalWidth, img.naturalHeight, r.w, r.h, slotState.rotation);
        slotState.zoom = Math.min(4, Math.max(minZ, (slotState.zoom || 1) * factor));
        var place = coverPlacement(img.naturalWidth, img.naturalHeight, r.w, r.h, slotState.zoom, slotState.x, slotState.y, slotState.rotation, slotState.flipH);
        node.x(place.x);
        node.y(place.y);
        node.scaleX(place.scaleX);
        node.scaleY(place.scaleY);
        if (studio.root) {
          ["#ls-zoom", "#ls-crop-zoom"].forEach(function (sel) {
            var zoom = studio.root.querySelector(sel);
            if (zoom) zoom.value = String(slotState.zoom);
          });
        }
        updateWarn();
      }
      lastDist = dist;
    });
    group.on("touchend touchcancel", function () {
      node.draggable(true);
      if (lastDist) {
        lastDist = 0;
        pushHistory();
        syncCropChrome();
      }
    });
  }

  function drawText(parent, t, layout) {
    var Konva = global.Konva;
    var pw = layout.pw;
    var ph = layout.ph;
    var x = t.x * pw;
    var y = t.y * ph;
    var w = (t.w || 0.8) * pw;
    var size = Math.max(8, (t.fontSize || 0.04) * ph);
    var selected = !inPreviewDraw() && studio.selected && studio.selected.kind === "text" && studio.selected.id === t.id;
    var style = (t.italic ? "italic " : "") + (t.weight ? String(t.weight) : "normal");
    var node = new Konva.Text({
      x: x,
      y: y,
      width: w,
      text: t.text || "",
      fontSize: size,
      fontFamily: fontFamily(t.fontId),
      fontStyle: style === "normal" ? "normal" : style.replace(/ normal$/, ""),
      letterSpacing: t.ls ? t.ls * size : 0,
      lineHeight: t.lh || 1,
      fill: t.color || "#2A2622",
      align: t.align || "center",
      draggable: true,
      name: "text-" + t.id
    });
    if (selected) {
      parent.add(new Konva.Rect({
        x: x - 4,
        y: y - 4,
        width: w + 8,
        height: node.height() + 8,
        stroke: "#1F4E3D",
        strokeWidth: 1.5,
        dash: [4, 3],
        listening: false
      }));
    }
    node.on("mousedown touchstart", function (e) {
      e.cancelBubble = true;
      studio.selected = { kind: "text", id: t.id };
      if (isPhoneStudio()) setMobileTab("text");
      renderChrome();
      redrawPage();
    });
    node.on("dragend", function () {
      pushHistory();
      t.x = node.x() / pw;
      t.y = node.y() / ph;
      t.x = Math.min(0.95, Math.max(-0.05, t.x));
      t.y = Math.min(0.95, Math.max(-0.05, t.y));
      redrawPage();
    });
    node.on("dblclick dbltap", function () {
      studio.selected = { kind: "text", id: t.id };
      if (isPhoneStudio()) setMobileTab("text");
      renderChrome();
      var ta = studio.root.querySelector("#ls-text");
      ta.focus();
      ta.select();
    });
    parent.add(node);
  }

  function collectSoftPhotos() {
    var out = [];
    if (!studio.state) return out;
    var stt = studio.state;
    if (stt.product === "card") {
      collectSoftOnPage(out, stt.front, "front");
      if (isBackDesigned()) collectSoftOnPage(out, stt.back, "back");
    } else {
      collectSoftOnPage(out, stt, "front");
    }
    return out;
  }

  function collectSoftOnPage(out, page, side) {
    if (!page) return;
    var inch = inches();
    var tpl = templatesFor(studio.state.product, side).find(function (t) { return t.id === page.templateId; }) || { slots: [] };
    var layout = layoutMetrics(1000, 1000 * (inch.h / inch.w), page);
    tpl.slots.forEach(function (s) {
      var st = page.slots[s.id];
      if (!st || !st.photoId) return;
      var photo = studio.tray.find(function (p) { return p.id === st.photoId; });
      if (!photo) return;
      var r = slotRect(s, layout);
      var slotInchW = (r.w / 1000) * inch.w;
      var slotInchH = (r.h / (1000 * inch.h / inch.w)) * inch.h;
      var place = coverPlacement(photo.width, photo.height, r.w, r.h, st.zoom, st.x, st.y, st.rotation, st.flipH);
      var visW = r.w / Math.abs(place.scaleX);
      var visH = r.h / Math.abs(place.scaleY);
      var needW = slotInchW * DPI;
      var needH = slotInchH * DPI;
      if (visW < needW - 1 || visH < needH - 1) {
        var dpi = Math.floor(Math.min(visW / slotInchW, visH / slotInchH));
        out.push({ id: s.id, side: side, dpi: dpi, inch: inch });
      }
    });
  }

  function updateWarn() {
    var elw = studio.root && studio.root.querySelector(".ls-warn");
    if (!elw) return;
    var soft = collectSoftPhotos();
    if (!soft.length) {
      elw.hidden = true;
      elw.textContent = "";
      return;
    }
    var inch = soft[0].inch;
    elw.hidden = false;
    if (soft.length > 1) {
      elw.textContent = soft.length + " photos may print a little soft for their frames (300 DPI is recommended for " + inch.w + "\u00d7" + inch.h + " in). You can still order them, or choose larger photos or zoom out a bit.";
    } else {
      elw.textContent = "This photo may print a little soft (about " + soft[0].dpi + " DPI in its frame; 300 DPI is recommended for " + inch.w + "\u00d7" + inch.h + " in). You can still order it, or choose a larger photo or zoom out a bit.";
    }
  }

  function currentFinish() {
    var f = studio.root.querySelector("#ls-finish");
    return f ? f.value : (studio.opts.finish || "");
  }
  function currentPaper() {
    var p = studio.root.querySelector("#ls-paper");
    return p ? p.value : (studio.opts.paper || "");
  }

  function usedPhotoCount() {
    var ids = {};
    function take(page) {
      if (!page || !page.slots) return;
      Object.keys(page.slots).forEach(function (k) {
        var id = page.slots[k].photoId;
        if (id) ids[id] = true;
      });
    }
    if (studio.state && studio.state.product === "card") {
      take(studio.state.front);
      take(studio.state.back);
    } else take(design());
    return Object.keys(ids).length;
  }

  function exportFileName(side) {
    var inch = inches();
    var kind = studio.state.product === "card" ? "card" : "print";
    var base = "luma-" + kind + "-" + inch.w + "x" + inch.h;
    if (kind === "card" && isBackDesigned()) base += side === "back" ? "_back" : "_front";
    return base + ".jpg";
  }

  function usedPhotos() {
    var ids = {};
    function take(page) {
      if (!page || !page.slots) return;
      Object.keys(page.slots).forEach(function (k) {
        var id = page.slots[k].photoId;
        if (id) ids[id] = true;
      });
    }
    if (studio.state && studio.state.product === "card") {
      take(studio.state.front);
      take(studio.state.back);
    } else take(design());
    return studio.tray.filter(function (p) { return ids[p.id]; });
  }

  function exportNeedForPhoto(photo, px) {
    var need = Math.max(px.w, px.h);
    function scan(page, side) {
      if (!page) return;
      var tpl = templatesFor(studio.state.product, side).find(function (t) { return t.id === page.templateId; }) || { slots: [] };
      var layout = layoutMetrics(px.w, px.h, page);
      tpl.slots.forEach(function (s) {
        var st = page.slots[s.id];
        if (!st || st.photoId !== photo.id) return;
        var r = slotRect(s, layout);
        var z = Math.max(1, st.zoom || 1);
        need = Math.max(need, Math.max(r.w, r.h) * z * 1.25);
      });
    }
    if (studio.state && studio.state.product === "card") {
      scan(studio.state.front, "front");
      if (isBackDesigned()) scan(studio.state.back, "back");
    } else scan(design(), "front");
    return Math.min(Math.max(photo.width, photo.height, 1), Math.max(64, Math.round(need)), MAX_LONG_EDGE);
  }

  function prepareExportImages(px) {
    var restores = [];
    var chain = Promise.resolve();
    usedPhotos().forEach(function (photo) {
      chain = chain.then(function () {
        var img = studio.images[photo.id];
        var need = exportNeedForPhoto(photo, px);
        if (img && Math.max(img.naturalWidth || 0, img.naturalHeight || 0) >= need * 0.95) return;
        var source = photo.file || photo.url;
        if (!source) return;
        var load = photo.file && typeof createImageBitmap === "function"
          ? createImageBitmap(photo.file).then(function (bmp) { return bitmapToWorking(bmp, need); })
          : loadImageFromSrc(typeof source === "string" ? source : URL.createObjectURL(source)).then(function (full) {
              return downscaleIfNeeded(full, need);
            });
        return load.then(function (work) {
          var prev = studio.images[photo.id];
          studio.images[photo.id] = work.img;
          restores.push(function () {
            studio.images[photo.id] = prev;
            try { if (work.url) URL.revokeObjectURL(work.url); } catch (e) {}
            try { work.img.src = ""; } catch (e) {}
          });
        }).catch(function () {});
      });
    });
    return chain.then(function () {
      return function restoreExportImages() {
        restores.forEach(function (fn) { try { fn(); } catch (e) {} });
      };
    });
  }

  function snapshotSide(side, pxOverride) {
    return new Promise(function (resolve, reject) {
      if (!global.Konva) return reject(new Error("Nothing to export"));
      var prevSide = studio.state.side;
      studio.state.side = side || "front";
      var px = pxOverride || pagePixels(true);
      applyPixelRatio();
      var Konva = global.Konva;
      var container = document.createElement("div");
      container.style.cssText = "position:fixed;left:-9999px;top:-9999px;width:" + px.w + "px;height:" + px.h + "px;";
      document.body.appendChild(container);
      var stage = new Konva.Stage({ container: container, width: px.w, height: px.h });
      var layer = new Konva.Layer();
      stage.add(layer);
      var savedStage = studio.stage;
      var savedLayer = studio.layer;
      var savedSelected = studio.selected;
      var savedCrop = studio.cropping;
      studio.stage = stage;
      studio.layer = layer;
      studio.selected = null;
      studio.cropping = null;
      studio._exporting = true;
      var restoreImages = function () {};
      function finishSnap(err, blob) {
        studio.stage = savedStage;
        studio.layer = savedLayer;
        studio.selected = savedSelected;
        studio.cropping = savedCrop;
        studio.state.side = prevSide;
        try { restoreImages(); } catch (e) {}
        destroyKonvaStage(stage);
        if (container && container.parentNode) container.remove();
        studio._exporting = false;
        if (err) return reject(err);
        if (!blob) return reject(new Error("Export failed"));
        var file = new File([blob], exportFileName(side || "front"), { type: "image/jpeg" });
        var url = URL.createObjectURL(blob);
        resolve({ file: file, url: url, width: px.w, height: px.h });
      }
      prepareExportImages(px).then(function (restore) {
        restoreImages = restore || function () {};
        redrawPage();
        return waitForStickerImages();
      }).then(function () {
        if (layer && typeof layer.draw === "function") layer.draw();
        requestAnimationFrame(function () {
          try {
            stage.toBlob({
              mimeType: "image/jpeg",
              quality: 0.92,
              pixelRatio: 1,
              callback: function (blob) { finishSnap(null, blob); }
            });
          } catch (err) {
            finishSnap(err);
          }
        });
      }).catch(function (err) {
        finishSnap(err);
      });
    });
  }

  function exportDesign() {
    studio.fontsReadyAtExport = false;
    return ensureFontsLoaded().then(function () {
      studio.fontsReadyAtExport = true;
      var prevSide = studio.state && studio.state.side;
      var prevSel = studio.selected;
      var prevCrop = studio.cropping;
      studio.selected = null;
      studio.cropping = null;
      return snapshotSide("front").then(function (front) {
        var result = { file: front.file, url: front.url, width: front.width, height: front.height };
        if (studio.state && studio.state.product === "card" && isBackDesigned()) {
          return snapshotSide("back").then(function (back) {
            result.backFile = back.file;
            result.backUrl = back.url;
            result.backWidth = back.width;
            result.backHeight = back.height;
            result.doubleSided = true;
            return result;
          });
        }
        return result;
      }).then(function (result) {
        studio.state.side = prevSide;
        studio.selected = prevSel;
        studio.cropping = prevCrop;
        if (studio.stage) redrawPage();
        return result;
      }).catch(function (err) {
        if (studio.state) studio.state.side = prevSide;
        studio.selected = prevSel;
        studio.cropping = prevCrop;
        if (studio.stage) redrawPage();
        throw err;
      });
    });
  }

  function showLowResConfirm() {
    var dialog = studio.root.querySelector("#ls-lowres-dialog");
    var title = studio.root.querySelector("#ls-lowres-title");
    var copy = studio.root.querySelector("#ls-lowres-copy");
    var n = collectSoftPhotos().length;
    if (title) title.textContent = n > 1
      ? "These photos may print a little soft. Order anyway?"
      : "This photo may print a little soft. Order anyway?";
    if (copy) copy.textContent = (n > 1 ? "They are" : "It is") + " below 300 DPI in the frame. You can still order " + (n > 1 ? "them" : "it") + " — we will print the file as-is.";
    if (dialog) dialog.hidden = false;
  }

  function hideLowResConfirm() {
    var dialog = studio.root && studio.root.querySelector("#ls-lowres-dialog");
    if (dialog) dialog.hidden = true;
  }

  function pageHasEmptySlots(page, product, side) {
    if (!page) return false;
    var tpl = templatesFor(product, side).find(function (t) { return t.id === page.templateId; });
    if (!tpl || !tpl.slots.length) return false;
    return tpl.slots.some(function (s) { return !page.slots[s.id] || !page.slots[s.id].photoId; });
  }

  function anyEmptySlots() {
    var st = studio.state;
    if (!st) return false;
    if (st.product !== "card") return pageHasEmptySlots(st, "photo", "front");
    if (pageHasEmptySlots(st.front, "card", "front")) return true;
    if (isBackDesigned()) return pageHasEmptySlots(st.back, "card", "back");
    return false;
  }

  function attachExportFields(result, out) {
    result.file = out.file;
    result.previewUrl = out.url;
    result.width = out.width;
    result.height = out.height;
    if (out.doubleSided) {
      result.backFile = out.backFile;
      result.backUrl = out.backUrl;
      result.backWidth = out.backWidth;
      result.backHeight = out.backHeight;
      result.doubleSided = true;
    }
    return result;
  }

  function addToCart() {
    if (studio.exporting) return;
    if (anyEmptySlots() && !confirm("Some photo slots are empty. Add this design to your cart anyway?")) return;
    if (collectSoftPhotos().length) {
      showLowResConfirm();
      return;
    }
    finishAddToCart(false);
  }

  function finishAddToCart(acceptedLow) {
    if (studio.exporting) return;
    if (acceptedLow) studio.acceptedLowRes = true;
    studio.exporting = true;
    var btn = studio.root.querySelector(".ls-add");
    btn.disabled = true;
    btn.textContent = "Preparing print\u2026";
    exportDesign().then(function (out) {
      var designed = studio.state.product === "card" || usedPhotoCount() > 1 || currentTemplate().id !== "bleed";
      if (studio.state.product === "photo" && usedPhotoCount() <= 1 && ["bleed", "bordered", "caption", "polaroid"].indexOf(currentTemplate().id) !== -1 && studio.opts.existingLine) {
        designed = false;
      }
      var result = attachExportFields({
        product: studio.state.product,
        sizeKey: studio.state.sizeKey,
        type: studio.state.product === "card" ? "invitations" : (studio.opts.type || "photos"),
        finish: currentFinish(),
        paper: currentPaper(),
        customerDesigned: designed || studio.state.product === "card",
        customerEdited: !designed && studio.state.product === "photo",
        sourcePhotos: studio.tray.slice(),
        state: clone(studio.state),
        acceptedLowRes: !!studio.acceptedLowRes
      }, out);
      studio.dirty = false;
      studio.exporting = false;
      btn.disabled = false;
      btn.textContent = "Add to cart";
      var onDone = studio.opts.onDone;
      closeStudio(true);
      if (typeof onDone === "function") onDone(result);
    }).catch(function (err) {
      studio.exporting = false;
      btn.disabled = false;
      btn.textContent = "Add to cart";
      showStudioCrash(err);
      var banner = studio.root && studio.root.querySelector("#ls-crash");
      if (banner) {
        banner.hidden = false;
        banner.textContent = "Could not prepare the print file. " + (err && err.message ? err.message : "Try again.") + " Your cart is still here.";
      } else {
        alert("Could not prepare the print file. " + (err && err.message ? err.message : "Try again."));
      }
    });
  }


  function designTemplateById(id) {
    return (global.LUMA_DESIGN_TEMPLATES || []).find(function (t) { return t.id === id; }) || null;
  }

  function templateMetaLabel(def) {
    var CAT = { "holiday": "Holiday card", "classic-holiday": "Holiday card", "modern-holiday": "Holiday card", "birthday": "Birthday card", "thank-you": "Thank-you card", "baby": "Baby announcement", "celebration": "Announcement" };
    var cat = CAT[def.category] || "Photo print";
    var size = String(def.sizeKey || "").replace(" (Pack of 25)", " pack");
    return cat + " · " + size;
  }

  function paintPage(page, style, layoutId, product, side) {
    if (!page || !style) return page;
    if (layoutId && layoutId !== page.templateId) {
      var rebuilt = pageFromTemplate(product, layoutId, side);
      page.templateId = rebuilt.templateId;
      page.slots = rebuilt.slots;
    }
    if (style.backgroundId) page.backgroundId = style.backgroundId;
    if (style.borderId) page.borderId = style.borderId;
    if (style.borderColor) page.borderColor = style.borderColor;
    if (style.radius != null) page.radius = style.radius;
    page.bands = style.bands ? clone(style.bands) : [];
    if (style.texts) {
      page.texts = style.texts.map(function (t) {
        return {
          id: t.id,
          role: t.role || "text",
          text: t.text == null ? "" : t.text,
          x: t.x,
          y: t.y,
          w: t.w,
          fontId: t.fontId,
          fontSize: t.fontSize,
          color: t.color,
          align: t.align || "center",
          backdrop: t.backdrop,
          weight: t.weight,
          italic: t.italic,
          ls: t.ls,
          lh: t.lh
        };
      });
    }
    // Template artwork (patterns, panels, ornaments) is part of the template,
    // not stickers: it cannot be dragged off and is redrawn at print size.
    page.art = style.art && global.LUMA_TEMPLATE_ART && global.LUMA_TEMPLATE_ART[style.art] ? { id: style.art, bg: true, decor: true } : null;
    page.stickers = (style.stickers || []).map(function (sticker, i) {
      return {
        id: uid("stk"),
        type: sticker.type,
        x: sticker.x,
        y: sticker.y,
        scale: sticker.scale || 0.22,
        rotation: sticker.rotation || 0,
        flipH: !!sticker.flipH,
        tint: sticker.tint,
        z: sticker.z != null ? sticker.z : i
      };
    });
    return page;
  }

  function stateFromDesignTemplate(def) {
    var st = defaultState({
      product: def.product,
      sizeKey: def.sizeKey,
      templateId: def.front && def.front.layoutId
    });
    if (def.product === "card") {
      paintPage(st.front, def.front, def.front && def.front.layoutId, "card", "front");
      if (def.back) paintPage(st.back, def.back, def.back.layoutId, "card", "back");
    } else {
      paintPage(st, def.front, def.front && def.front.layoutId, "photo", "front");
    }
    st.designTemplateId = def.id;
    st.side = "front";
    return st;
  }

  function applyDesignTemplate(id) {
    var def = designTemplateById(id);
    if (!def || !studio.state) return false;
    pushHistory();
    studio.state = stateFromDesignTemplate(def);
    studio.selected = null;
    studio.cropping = null;
    hideTemplatePreview();
    renderChrome();
    rebuildStage();
    if (studio.tray.length) autoFill({ silent: true });
    if (isPhoneStudio()) setMobileTab("photos");
    return true;
  }

  function pagePixelsForSize(sizeKey, maxEdge) {
    var inch = parseInches(sizeKey);
    var scale = (maxEdge || 400) / Math.max(inch.w, inch.h);
    return { w: Math.max(1, Math.round(inch.w * scale)), h: Math.max(1, Math.round(inch.h * scale)), inch: inch };
  }

  function ensureSamplePhotos() {
    if (studio._sampleReady) return studio._sampleReady;
    var urls = global.LUMA_TEMPLATE_SAMPLES || [];
    studio._sampleReady = Promise.all(urls.map(function (url, i) {
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
          var photo = {
            id: "sample-" + i,
            file: null,
            url: url,
            name: "Sample " + (i + 1),
            width: img.naturalWidth,
            height: img.naturalHeight,
            sample: true
          };
          studio.images[photo.id] = img;
          resolve(photo);
        };
        img.onerror = function () { resolve(null); };
        img.src = url;
      });
    })).then(function (photos) {
      studio._sampleTray = photos.filter(Boolean);
      return studio._sampleTray;
    });
    return studio._sampleReady;
  }

  function samplesForTemplate(def, samples) {
    if (!samples || !samples.length) return [];
    if (def && def.samples && def.samples.length) {
      var picked = def.samples.map(function (name) {
        return samples.find(function (p) { return p.url && p.url.indexOf(name) !== -1; });
      }).filter(Boolean);
      if (picked.length) {
        var rest = samples.filter(function (p) { return picked.indexOf(p) === -1; });
        return picked.concat(rest);
      }
    }
    return samples;
  }

  function fillStateWithSamples(st, samples, def) {
    samples = samplesForTemplate(def, samples);
    if (!samples || !samples.length) return;
    function fill(page, product, side) {
      if (!page) return;
      var tpl = templatesFor(product, side).find(function (t) { return t.id === page.templateId; });
      if (!tpl) return;
      tpl.slots.forEach(function (s, i) {
        var p = samples[i % samples.length];
        if (!page.slots[s.id]) page.slots[s.id] = { photoId: null, zoom: 1, x: 0.5, y: 0.5, rotation: 0 };
        page.slots[s.id].photoId = p.id;
        page.slots[s.id].zoom = 1;
        page.slots[s.id].x = 0.5;
        page.slots[s.id].y = 0.5;
      });
    }
    if (st.product === "card") {
      fill(st.front, "card", "front");
      if (st.back) fill(st.back, "card", "back");
    } else fill(st, "photo", "front");
  }

  var templatePreviewQueue = Promise.resolve();

  function renderTemplatePreview(id, opts) {
    opts = opts || {};
    var key = id + ":" + (opts.side || "front") + ":" + (opts.maxEdge || 400) + ":" + (opts.samples === false ? "e" : "s");
    studio._tplThumbCache = studio._tplThumbCache || {};
    if (studio._tplThumbCache[key]) return Promise.resolve(studio._tplThumbCache[key]);
    templatePreviewQueue = templatePreviewQueue.then(function () {
      return renderTemplatePreviewNow(id, opts, key);
    });
    return templatePreviewQueue;
  }

  function renderTemplatePreviewNow(id, opts, key) {
    var def = designTemplateById(id);
    if (!def) return Promise.reject(new Error("Unknown template"));
    return ensureFontsLoaded().then(function () {
      return opts.samples === false ? [] : ensureSamplePhotos();
    }).then(function (samples) {
      return new Promise(function (resolve, reject) {
        if (!global.Konva) return reject(new Error("Nothing to export"));
        var st = stateFromDesignTemplate(def);
        if (opts.samples !== false) fillStateWithSamples(st, samples, def);
        st.side = opts.side || "front";
        var px = pagePixelsForSize(def.sizeKey, opts.maxEdge || 400);
        applyPixelRatio();
        var Konva = global.Konva;
        var container = document.createElement("div");
        container.style.cssText = "position:fixed;left:-9999px;top:-9999px;width:" + px.w + "px;height:" + px.h + "px;";
        document.body.appendChild(container);
        var stage = new Konva.Stage({ container: container, width: px.w, height: px.h });
        var layer = new Konva.Layer();
        stage.add(layer);
        var prevCtx = renderCtx;
        var prevExporting = studio._exporting;
        renderCtx = {
          state: st,
          side: st.side,
          stage: stage,
          layer: layer,
          tray: opts.samples === false ? [] : (samples || []).slice()
        };
        studio._exporting = true;
        function cleanup(err) {
          renderCtx = prevCtx;
          studio._exporting = prevExporting;
          try { destroyKonvaStage(stage); } catch (e) {}
          if (container && container.parentNode) container.remove();
          if (err) reject(err);
        }
        function drawPreview() {
          renderCtx.drawing = true;
          try { redrawPage(); }
          finally { renderCtx.drawing = false; }
        }
        try { drawPreview(); } catch (err) {
          cleanup(err);
          return;
        }
        waitForStickerImages().then(function () {
          try { drawPreview(); } catch (err) { cleanup(err); return; }
          if (layer && typeof layer.draw === "function") layer.draw();
          requestAnimationFrame(function () {
            try {
              stage.toBlob({
                mimeType: "image/jpeg",
                quality: 0.92,
                pixelRatio: 1,
                callback: function (blob) {
                  cleanup();
                  if (!blob) return reject(new Error("Preview failed"));
                  var url = URL.createObjectURL(blob);
                  var reader = new FileReader();
                  reader.onload = function () {
                    var result = { url: url, dataUrl: reader.result, width: px.w, height: px.h, blob: blob };
                    studio._tplThumbCache[key] = result;
                    resolve(result);
                  };
                  reader.onerror = function () {
                    resolve({ url: url, dataUrl: "", width: px.w, height: px.h, blob: blob });
                  };
                  reader.readAsDataURL(blob);
                }
              });
            } catch (err) {
              cleanup(err);
            }
          });
        }).catch(cleanup);
      });
    });
  }

  function bindTemplateDom(root) {
    root.querySelector("#ls-tpl-filters").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-tpl-filter]");
      if (!btn) return;
      studio.tplFilter = btn.getAttribute("data-tpl-filter");
      studio._tplGridBuilt = false;
      syncTemplateChrome();
    });
    root.querySelector("#ls-tpl-grid").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-design-template]");
      if (!btn) return;
      openTemplatePreview(btn.getAttribute("data-design-template"));
    });
    root.querySelector("#ls-tpl-preview-close").addEventListener("click", hideTemplatePreview);
    root.querySelector("#ls-tpl-preview").addEventListener("click", function (e) {
      if (e.target && e.target.id === "ls-tpl-preview") hideTemplatePreview();
    });
    root.querySelector("#ls-tpl-use").addEventListener("click", function () {
      if (studio.tplPreviewId) applyDesignTemplate(studio.tplPreviewId);
    });
    root.querySelector("#ls-tpl-preview-sides").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-preview-side]");
      if (!btn || !studio.tplPreviewId) return;
      showPreviewSide(btn.getAttribute("data-preview-side"));
    });
  }

  function syncTemplateChrome() {
    var root = studio.root;
    if (!root) return;
    var filters = root.querySelector("#ls-tpl-filters");
    var grid = root.querySelector("#ls-tpl-grid");
    if (!filters || !grid) return;
    var groups = global.LUMA_TEMPLATE_GROUPS || [
      { id: "all", label: "All" },
      { id: "holiday", label: "Holiday" },
      { id: "prints", label: "Prints" },
      { id: "celebration", label: "Celebration" }
    ];
    var filter = studio.tplFilter || "all";
    if (!studio._tplFiltersBuilt) {
      filters.innerHTML = "";
      groups.forEach(function (g) {
        filters.appendChild(el("button", {
          type: "button",
          "data-tpl-filter": g.id,
          text: g.label,
          "aria-selected": "false"
        }));
      });
      studio._tplFiltersBuilt = true;
    }
    filters.querySelectorAll("[data-tpl-filter]").forEach(function (b) {
      var on = b.getAttribute("data-tpl-filter") === filter;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    if (studio._tplGridBuilt && studio._tplGridFilter === filter) {
      grid.querySelectorAll("[data-design-template]").forEach(function (b) {
        b.classList.toggle("is-on", !!(studio.state && studio.state.designTemplateId === b.getAttribute("data-design-template")));
      });
      return;
    }
    grid.innerHTML = "";
    var list = (global.LUMA_DESIGN_TEMPLATES || []).filter(function (t) {
      return filter === "all" || t.category === filter;
    });
    list.forEach(function (t) {
      var bg = BACKGROUNDS.find(function (b) { return b.id === (t.front && t.front.backgroundId); });
      var card = el("button", {
        type: "button",
        class: "ls-tpl-card" + (studio.state && studio.state.designTemplateId === t.id ? " is-on" : ""),
        "data-design-template": t.id,
        "aria-label": t.name
      });
      var thumb = el("span", { class: "ls-tpl-thumb" });
      thumb.style.background = (bg && bg.color) || "#FAF7F2";
      var img = el("img", { alt: "", src: templateThumbUrl(t.id, "front", false), loading: "lazy", decoding: "async" });
      thumb.appendChild(img);
      card.appendChild(thumb);
      card.appendChild(el("span", { class: "ls-tpl-name", text: t.name }));
      card.appendChild(el("span", { class: "ls-tpl-meta", text: templateMetaLabel(t) }));
      grid.appendChild(card);
    });
    studio._tplGridBuilt = true;
    studio._tplGridFilter = filter;
  }

  function openTemplatePreview(id) {
    var def = designTemplateById(id);
    var root = studio.root;
    if (!def || !root) return;
    studio.tplPreviewId = id;
    studio.tplPreviewSide = "front";
    root.querySelector("#ls-tpl-preview-title").textContent = def.name;
    root.querySelector("#ls-tpl-preview-desc").textContent = def.description || "";
    root.querySelector("#ls-tpl-preview-meta").textContent = templateMetaLabel(def);
    var sides = root.querySelector("#ls-tpl-preview-sides");
    sides.hidden = !(def.product === "card" && def.back);
    sides.querySelectorAll("[data-preview-side]").forEach(function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-preview-side") === "front");
    });
    var img = root.querySelector("#ls-tpl-preview-img");
    img.removeAttribute("src");
    img.alt = def.name + " preview";
    root.querySelector("#ls-tpl-preview").hidden = false;
    showPreviewSide("front");
  }

  function showPreviewSide(side) {
    var def = designTemplateById(studio.tplPreviewId);
    var root = studio.root;
    if (!def || !root) return;
    studio.tplPreviewSide = side || "front";
    root.querySelectorAll("#ls-tpl-preview-sides [data-preview-side]").forEach(function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-preview-side") === studio.tplPreviewSide);
    });
    var img = root.querySelector("#ls-tpl-preview-img");
    img.src = templateThumbUrl(def.id, studio.tplPreviewSide, true);
  }

  function hideTemplatePreview() {
    var root = studio.root;
    studio.tplPreviewId = null;
    if (root) {
      var box = root.querySelector("#ls-tpl-preview");
      if (box) box.hidden = true;
    }
  }

  function openStudio(opts) {
    opts = opts || {};
    if (typeof global.Konva === "undefined") {
      showStudioCrash(new Error("The design studio could not load."));
      alert("The design studio could not load. Refresh the page and try again.");
      return;
    }
    try {
    applyPixelRatio();
    injectFontStylesheet();
    ensureDom();
    installStudioErrorGuard();
    hideStudioCrash();
    studio.opts = opts;
    studio.tray = [];
    studio.images = {};
    studio.history = [];
    studio.future = [];
    studio.selected = null;
    studio.cropping = null;
    studio.acceptedLowRes = false;
    studio.mobileTab = "layout";
    studio.tplFilter = studio.tplFilter || "all";
    studio.dirty = false;
    studio.exporting = false;
    var product = opts.product || "photo";
    studio.state = defaultState({
      product: product,
      sizeKey: opts.sizeKey || (product === "card" ? "5x7 (Pack of 25)" : "4x6"),
      templateId: opts.templateId
    });
    if (opts.finish) studio.opts.finish = opts.finish;
    if (opts.paper) studio.opts.paper = opts.paper;
    studio.open = true;
    studio.root.hidden = false;
    document.body.classList.add("ls-open");
    var fresh = !opts.state && !(opts.photos && opts.photos.length);
    setMobileTab(fresh ? "templates" : "layout", { force: true, skipEnter: true });
    renderChrome();
    rebuildStage();
    syncTemplateChrome();
    scheduleStudioLayout();
    ensureFontsLoaded().then(function () {
      if (studio.open && studio.stage) redrawPage();
    });

    if (opts.state) {
      studio.state = normalizeState(clone(opts.state));
      if (opts.sizeKey) studio.state.sizeKey = opts.sizeKey;
      studio.state.side = "front";
      renderChrome();
      rebuildStage();
    }
    // Deep link from a sample gallery: start from that design template.
    var startDef = !opts.state && opts.designTemplateId ? designTemplateById(opts.designTemplateId) : null;
    if (startDef && startDef.product === product) {
      applyDesignTemplate(startDef.id);
      studio.history = [];
      studio.future = [];
      updateUndoBtns();
    }

    var incoming = (opts.photos || []).filter(function (p) { return p && p.url; });
    function afterPhotos() {
      studio.dirty = false;
      studio.history = [];
      studio.future = [];
      updateUndoBtns();
      if (opts.autoExport) {
        exportDesign().then(function (out) {
          var designed = studio.state.product === "card" || usedPhotoCount() > 1 || currentTemplate().id !== "bleed";
          if (studio.state.product === "photo" && usedPhotoCount() <= 1 && ["bleed", "bordered", "caption", "polaroid"].indexOf(currentTemplate().id) !== -1 && studio.opts && studio.opts.existingLine) {
            designed = false;
          }
          var result = attachExportFields({
            product: studio.state.product,
            sizeKey: studio.state.sizeKey,
            type: studio.state.product === "card" ? "invitations" : ((studio.opts && studio.opts.type) || "photos"),
            finish: currentFinish(),
            paper: currentPaper(),
            customerDesigned: designed || studio.state.product === "card",
            customerEdited: !designed && studio.state.product === "photo",
            sourcePhotos: studio.tray.slice(),
            state: clone(studio.state),
            acceptedLowRes: !!studio.acceptedLowRes
          }, out);
          var onDone = studio.opts && studio.opts.onDone;
          closeStudio(true);
          if (typeof onDone === "function") onDone(result);
        }).catch(function (err) {
          closeStudio(false);
          if (opts.onExportError) opts.onExportError(err);
        });
      }
    }
    if (incoming.length) {
      mapInSeries(incoming, loadPhotoFromUrl).then(function (photos) {
        photos.filter(Boolean).forEach(function (p) { studio.tray.push(p); });
        if (opts.state) {
          renderChrome();
          rebuildStage();
        } else if (studio.tray.length && currentTemplate().slots[0] && !design().slots[currentTemplate().slots[0].id].photoId) {
          autoFill({ silent: true });
        } else {
          renderTray();
          redrawPage();
          maybeEnterCropAfterFill();
        }
        afterPhotos();
      });
    } else {
      afterPhotos();
    }
    } catch (err) {
      showStudioCrash(err);
    }
  }

  global.LumaStudio = {
    open: openStudio,
    isOpen: function () { return !!studio.open; },
    parseInches: parseInches,
    sameInches: function (a, b) {
      var A = parseInches(a), B = parseInches(b);
      return A.w === B.w && A.h === B.h;
    },
    fonts: function () { return FONTS.slice(); },
    templatesFor: templatesFor,
    ensureFontsLoaded: ensureFontsLoaded,
    getState: function () {
      if (!studio.state) return null;
      var st = clone(studio.state);
      if (st.product === "card") {
        var page = st.side === "back" ? st.back : st.front;
        if (page) {
          st.templateId = page.templateId;
          st.backgroundId = page.backgroundId;
          st.borderId = page.borderId;
          st.borderColor = page.borderColor;
          st.radius = page.radius;
          st.slots = page.slots;
          st.texts = page.texts;
          st.filters = page.filters;
          st.stickers = page.stickers;
          st.art = page.art || null;
        }
      }
      return st;
    },
    currentTemplate: function () { return studio.state ? currentTemplate() : null; },
    exportDesign: exportDesign,
    fontsReadyAtExport: function () { return !!studio.fontsReadyAtExport; },
    inCropMode: function () { return !!studio.cropping; },
    cropSlotId: function () { return studio.cropping || null; },
    softPhotos: function () { return collectSoftPhotos(); },
    twoPhotoLayoutFor: twoPhotoIdForSize,
    mobileTab: function () { return studio.mobileTab || "layout"; },
    setMobileTab: setMobileTab,
    changeSide: changeSide,
    isBackDesigned: function () { return isBackDesigned(); },
    isDoubleSided: function () { return isBackDesigned(); },
    addSticker: addSticker,
    stickers: function () { return stickerList().map(function (s) { return { id: s.id, group: s.group, name: s.name }; }); },
    designTemplates: function () {
      return (global.LUMA_DESIGN_TEMPLATES || []).map(function (t) {
        var front = t.front || {};
        var slots = 0;
        try {
          var layout = templatesFor(t.product, "front").find(function (l) { return l.id === front.layoutId; });
          slots = layout ? layout.slots.length : 0;
        } catch (e) { slots = 0; }
        return {
          id: t.id,
          name: t.name,
          category: t.category,
          product: t.product,
          sizeKey: t.sizeKey,
          description: t.description,
          photoCount: slots,
          art: front.art || null,
          hasBack: !!(t.product === "card" && t.back)
        };
      });
    },
    applyDesignTemplate: applyDesignTemplate,
    renderTemplatePreview: renderTemplatePreview,
    templateSampleUrls: function () { return (global.LUMA_TEMPLATE_SAMPLES || []).slice(); },
    openTemplatePreview: openTemplatePreview,
    hideTemplatePreview: hideTemplatePreview,
    templateThumbUrl: templateThumbUrl,
    memoryCaps: function () {
      return {
        workMaxEdge: WORK_MAX_EDGE,
        maxLongEdge: MAX_LONG_EDGE,
        maxCanvasPixels: MAX_CANVAS_PIXELS,
        pixelRatio: cappedPixelRatio(),
        pixelRatioCap: PIXEL_RATIO_CAP
      };
    },
    workingImageSize: function (id) {
      var img = studio.images[id];
      if (!img) return null;
      return { width: img.naturalWidth, height: img.naturalHeight };
    },
    exportPixelSize: function () { return pagePixels(true); },
    showCrashMessage: showStudioCrash
  };
})(window);

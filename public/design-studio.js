/* Luma Prints design studio — customer photo and holiday-card layouts. */
(function (global) {
  "use strict";

  var DPI = 300;
  var MAX_LONG_EDGE = 5400;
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
    { id: "mountains", family: "Mountains of Christmas, cursive", label: "Mountains of Christmas" }
  ];

  var STUDIO_FONT_HREF = "https://fonts.googleapis.com/css2?family=Amatic+SC:wght@400;700&family=Cinzel:wght@400;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=Dancing+Script:wght@400;600;700&family=Great+Vibes&family=Lora:ital,wght@0,400;0,600;0,700;1,400&family=Montserrat:ital,wght@0,400;0,600;0,700;1,400&family=Mountains+of+Christmas:wght@400;700&family=Oswald:wght@400;500;600&family=Pacifico&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&display=swap";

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
      });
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
    { id: "stripes", label: "Soft stripes", color: "#F3EDE4", pattern: "stripes" }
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
      { id: "grid-10", name: "Ten-photo grid", slots: gridSlots("p", 2, 5, { x: 0.03, y: 0.03, w: 0.94, h: 0.94 }, 0.012), texts: [] }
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

  function templatesFor(product) {
    return product === "card" ? cardTemplates() : photoTemplates();
  }

  function isTwoPhotoTemplate(id) {
    return id === "grid-2-side" || id === "grid-2-stack";
  }

  function twoPhotoIdForSize(sizeKey) {
    var inch = parseInches(sizeKey);
    return inch.w >= inch.h ? "grid-2-side" : "grid-2-stack";
  }

  function maybeAutoOrientTwoPhoto() {
    if (!studio.state || !isTwoPhotoTemplate(studio.state.templateId)) return;
    var next = twoPhotoIdForSize(studio.state.sizeKey);
    if (next !== studio.state.templateId) studio.state.templateId = next;
  }

  function defaultTemplate(product) {
    return templatesFor(product)[0];
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function uid(prefix) {
    return (prefix || "id") + "-" + Math.random().toString(36).slice(2, 9);
  }

  function defaultState(opts) {
    var product = opts.product || "photo";
    var sizeKey = opts.sizeKey || (product === "card" ? "5x7 (Pack of 25)" : "4x6");
    var tpl = templatesFor(product).find(function (t) { return t.id === opts.templateId; }) || defaultTemplate(product);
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
      product: product,
      sizeKey: sizeKey,
      templateId: tpl.id,
      backgroundId: product === "card" ? "ivory" : "white",
      borderId: product === "photo" && tpl.id === "bleed" ? "none" : (tpl.id === "polaroid" ? "polaroid" : (product === "card" ? "none" : "white-medium")),
      borderColor: "#ffffff",
      radius: 0,
      side: "front",
      slots: slots,
      texts: texts,
      filters: { brightness: 0, contrast: 0, saturation: 0, look: "none" }
    };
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
    return templatesFor(studio.state.product).find(function (t) { return t.id === studio.state.templateId; }) || defaultTemplate(studio.state.product);
  }

  function inches() {
    return parseInches(studio.state.sizeKey);
  }

  function studioMarkup() {
    return (
      '<div class="ls-shell">' +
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
        '<div class="ls-body">' +
          '<section class="ls-preview-col">' +
            '<div class="ls-sides" hidden>' +
              '<button type="button" class="ls-side is-on" data-side="front">Front</button>' +
              '<button type="button" class="ls-side" data-side="back">Back</button>' +
            '</div>' +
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
                '<h3>Layout</h3>' +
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
          '<button type="button" data-tab="layout" class="is-on" aria-selected="true">Layout</button>' +
          '<button type="button" data-tab="photos" aria-selected="false">Photos</button>' +
          '<button type="button" data-tab="crop" aria-selected="false">Crop</button>' +
          '<button type="button" data-tab="text" aria-selected="false">Text</button>' +
          '<button type="button" data-tab="bg" aria-selected="false">Back<br>ground</button>' +
          '<button type="button" data-tab="border" aria-selected="false">Border</button>' +
        '</nav>' +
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
      studio.state.slots[id].photoId = null;
      studio.state.slots[id].zoom = 1;
      studio.state.slots[id].x = 0.5;
      studio.state.slots[id].y = 0.5;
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
      studio.state.filters.look = b.getAttribute("data-look");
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
      studio.state.texts = studio.state.texts.filter(function (x) { return x.id !== t.id; });
      studio.selected = null;
      renderChrome();
      redrawPage();
    });
    root.querySelector("#ls-border-color").addEventListener("input", function (e) {
      studio.state.borderColor = e.target.value;
      redrawPage();
    });
    root.querySelector("#ls-border-color").addEventListener("change", function () { pushHistory(); });
    root.querySelector("#ls-radius").addEventListener("input", function (e) {
      studio.state.radius = parseFloat(e.target.value);
      redrawPage();
    });
    root.querySelector("#ls-radius").addEventListener("change", function () { pushHistory(); });
    root.querySelectorAll("[data-side]").forEach(function (b) {
      b.addEventListener("click", function () {
        studio.state.side = b.getAttribute("data-side");
        renderChrome();
        redrawPage();
      });
    });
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
    });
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
      requestClose();
    }
  }

  function requestClose() {
    if (studio.dirty && !confirm("Close the design studio? Your unsaved design will be lost.")) return;
    closeStudio(false);
  }

  function closeStudio(fromDone) {
    hideLowResConfirm();
    studio.cropping = null;
    studio.open = false;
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
    return id ? studio.state.slots[id] : null;
  }
  function selectedText() {
    if (!studio.selected || studio.selected.kind !== "text") return null;
    return studio.state.texts.find(function (t) { return t.id === studio.selected.id; }) || null;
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
    if (!slotId || !studio.state.slots[slotId] || !studio.state.slots[slotId].photoId) return;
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
    if (studio.state.slots[s.id] && studio.state.slots[s.id].photoId) enterCrop(s.id);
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
    var f = studio.state.filters;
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
    var next = defaultState({ product: product, sizeKey: match || options[0] });
    var ids = Object.keys(studio.state.slots);
    var photos = ids.map(function (id) { return studio.state.slots[id].photoId; }).filter(Boolean);
    Object.keys(next.slots).forEach(function (id, i) {
      if (photos[i]) next.slots[id].photoId = photos[i];
    });
    studio.state = next;
    studio.selected = null;
    studio.cropping = null;
    renderChrome();
    rebuildStage();
  }

  function changeTemplate(id) {
    if (studio.state.templateId === id) return;
    pushHistory();
    var product = studio.state.product;
    var prevSlots = studio.state.slots;
    var prevTexts = studio.state.texts;
    var next = defaultState({ product: product, sizeKey: studio.state.sizeKey, templateId: id });
    next.backgroundId = studio.state.backgroundId;
    next.borderId = id === "polaroid" ? "polaroid" : studio.state.borderId;
    next.borderColor = studio.state.borderColor;
    next.radius = studio.state.radius;
    next.filters = clone(studio.state.filters);
    var oldPhotos = Object.keys(prevSlots).map(function (k) { return prevSlots[k]; }).filter(function (s) { return s.photoId; });
    Object.keys(next.slots).forEach(function (sid, i) {
      if (oldPhotos[i]) next.slots[sid] = clone(oldPhotos[i]);
    });
    next.texts.forEach(function (t) {
      var prev = prevTexts.find(function (p) { return p.role && p.role === t.role; });
      if (prev) t.text = prev.text;
    });
    studio.state = next;
    studio.selected = null;
    studio.cropping = null;
    renderChrome();
    rebuildStage();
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

    var tplBox = root.querySelector("#ls-templates");
    tplBox.innerHTML = "";
    templatesFor(st.product).forEach(function (t) {
      var b = el("button", { type: "button", class: "ls-tpl" + (t.id === st.templateId ? " is-on" : ""), text: t.name });
      b.addEventListener("click", function () { changeTemplate(t.id); });
      tplBox.appendChild(b);
    });

    renderTray();

    var slot = selectedSlot();
    root.querySelector("#ls-photo-empty").hidden = !!slot;
    root.querySelector("#ls-photo-controls").hidden = !slot;
    if (slot) {
      root.querySelector("#ls-bright").value = String(st.filters.brightness || 0);
      root.querySelector("#ls-contrast").value = String(st.filters.contrast || 0);
      root.querySelector("#ls-sat").value = String(st.filters.saturation || 0);
      root.querySelectorAll("#ls-looks [data-look]").forEach(function (b) {
        b.classList.toggle("is-on", b.getAttribute("data-look") === (st.filters.look || "none"));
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
      var b = el("button", { type: "button", class: "ls-swatch" + (bg.id === st.backgroundId ? " is-on" : ""), title: bg.label, "aria-label": bg.label, style: { background: bg.color } });
      if (bg.pattern) b.classList.add("ls-swatch-" + bg.pattern);
      b.addEventListener("click", function () {
        pushHistory();
        st.backgroundId = bg.id;
        renderChrome();
        redrawPage();
      });
      bgBox.appendChild(b);
    });

    var bdBox = root.querySelector("#ls-borders");
    bdBox.innerHTML = "";
    BORDERS.forEach(function (bd) {
      var b = el("button", { type: "button", class: "ls-border-btn" + (bd.id === st.borderId ? " is-on" : ""), text: bd.label });
      b.addEventListener("click", function () {
        pushHistory();
        st.borderId = bd.id;
        renderChrome();
        redrawPage();
      });
      bdBox.appendChild(b);
    });
    var custom = st.borderId === "color";
    root.querySelector("#ls-border-color-wrap").hidden = !custom;
    root.querySelector("#ls-border-color").value = toHex(st.borderColor || "#c4a36a");
    root.querySelector("#ls-radius").value = String(st.radius || 0);

    var sides = root.querySelector(".ls-sides");
    sides.hidden = st.product !== "card";
    root.querySelectorAll("[data-side]").forEach(function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-side") === st.side);
    });

    root.querySelector(".ls-title").textContent = st.product === "card" ? "Design your card" : "Customize your print";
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

  function addFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []).filter(function (f) { return /^image\//.test(f.type) && f.type !== "image/svg+xml"; });
    if (!files.length) return;
    Promise.all(files.map(loadPhotoFile)).then(function (photos) {
      photos.forEach(function (p) { studio.tray.push(p); });
      renderTray();
      var placed = false;
      var tpl = currentTemplate();
      var i = 0;
      tpl.slots.forEach(function (s) {
        if (!studio.state.slots[s.id].photoId && photos[i]) {
          studio.state.slots[s.id].photoId = photos[i].id;
          studio.state.slots[s.id].zoom = 1;
          studio.state.slots[s.id].x = 0.5;
          studio.state.slots[s.id].y = 0.5;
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

  function loadPhotoFile(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var photo = { id: uid("photo"), file: file, url: url, name: file.name, width: img.naturalWidth, height: img.naturalHeight };
        studio.images[photo.id] = img;
        resolve(photo);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("Could not read photo")); };
      img.src = url;
    });
  }

  function loadPhotoFromUrl(entry) {
    return new Promise(function (resolve) {
      if (entry.file) return loadPhotoFile(entry.file).then(resolve);
      var img = new Image();
      img.onload = function () {
        var photo = { id: entry.id || uid("photo"), file: entry.file || null, url: entry.url, name: entry.name || "Photo", width: img.naturalWidth, height: img.naturalHeight };
        studio.images[photo.id] = img;
        resolve(photo);
      };
      img.onerror = function () { resolve(null); };
      img.src = entry.url;
    });
  }

  function autoFill(opts) {
    var silent = opts && opts.silent;
    var tpl = currentTemplate();
    var used = {};
    Object.keys(studio.state.slots).forEach(function (id) {
      var pid = studio.state.slots[id].photoId;
      if (pid) used[pid] = true;
    });
    var unused = studio.tray.filter(function (p) { return !used[p.id]; });
    var i = 0;
    var changed = false;
    if (!silent) pushHistory();
    tpl.slots.forEach(function (s) {
      if (!studio.state.slots[s.id].photoId) {
        var p = unused[i++];
        if (p) {
          studio.state.slots[s.id].photoId = p.id;
          studio.state.slots[s.id].zoom = 1;
          studio.state.slots[s.id].x = 0.5;
          studio.state.slots[s.id].y = 0.5;
          changed = true;
        }
      }
    });
    if (!changed) {
      tpl.slots.forEach(function (s, idx) {
        var p = studio.tray[idx];
        studio.state.slots[s.id].photoId = p ? p.id : null;
        studio.state.slots[s.id].zoom = 1;
        studio.state.slots[s.id].x = 0.5;
        studio.state.slots[s.id].y = 0.5;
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
    studio.state.texts.push(t);
    studio.selected = { kind: "text", id: t.id };
    studio.cropping = null;
    renderChrome();
    redrawPage();
  }

  function pagePixels(exporting) {
    var inch = inches();
    if (exporting) {
      var w = Math.round(inch.w * DPI);
      var h = Math.round(inch.h * DPI);
      var long = Math.max(w, h);
      if (long > MAX_LONG_EDGE) {
        var s = MAX_LONG_EDGE / long;
        w = Math.round(w * s);
        h = Math.round(h * s);
      }
      return { w: w, h: h, inch: inch };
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
      studio.stage.destroy();
      studio.stage = null;
      studio.layer = null;
    }
    var host = studio.root && studio.root.querySelector("#ls-stage-host");
    if (host) host.innerHTML = "";
  }

  function rebuildStage() {
    destroyStage();
    if (typeof global.Konva === "undefined") {
      studio.root.querySelector("#ls-stage-host").textContent = "The design canvas could not load. Refresh and try again.";
      return;
    }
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
    studio.state.slots[slotId].photoId = photoId;
    studio.state.slots[slotId].zoom = 1;
    studio.state.slots[slotId].x = 0.5;
    studio.state.slots[slotId].y = 0.5;
    studio.state.slots[slotId].rotation = 0;
    studio.state.slots[slotId].flipH = false;
    studio.selected = { kind: "slot", id: slotId };
    studio.cropping = slotId;
    renderChrome();
    redrawPage();
  }

  function layoutMetrics(pw, ph) {
    var st = studio.state;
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
    if (!studio.stage || !studio.layer) return;
    var layer = studio.layer;
    layer.destroyChildren();
    var st = studio.state;
    var pw = studio.stage.width();
    var ph = studio.stage.height();
    var Konva = global.Konva;
    var pad = studio.cropping ? Math.max(22, Math.round(Math.min(pw, ph) * 0.1)) : 0;
    var contentW = Math.max(1, pw - pad * 2);
    var contentH = Math.max(1, ph - pad * 2);
    var layout = layoutMetrics(contentW, contentH);

    if (st.product === "card" && st.side === "back") {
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

    var bg = BACKGROUNDS.find(function (b) { return b.id === st.backgroundId; }) || BACKGROUNDS[0];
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
    var cropId = studio.cropping;
    tpl.slots.forEach(function (s) {
      if (s.id !== cropId) drawSlot(clipGroup, s, layout);
    });
    if (cropId) {
      var cropDef = tpl.slots.find(function (s) { return s.id === cropId; });
      if (cropDef) drawSlot(clipGroup, cropDef, layout);
      drawCropChrome(clipGroup, cropDef, layout, pad);
    }
    st.texts.forEach(function (t) { drawText(clipGroup, t, layout); });

    layer.draw();
    updateWarn();
  }

  function drawCardBack(layer, layout) {
    var Konva = global.Konva;
    var pw = layout.pw, ph = layout.ph;
    var bg = BACKGROUNDS.find(function (b) { return b.id === studio.state.backgroundId; }) || BACKGROUNDS[0];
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
    var f = studio.state.filters || {};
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

  function drawSlot(parent, def, layout) {
    var Konva = global.Konva;
    var r = slotRect(def, layout);
    var slotState = studio.state.slots[def.id] || { photoId: null, zoom: 1, x: 0.5, y: 0.5, rotation: 0 };
    var selected = studio.selected && studio.selected.kind === "slot" && studio.selected.id === def.id;
    var cropping = !!(studio.cropping && studio.cropping === def.id);
    var group = new Konva.Group({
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
      fill: "rgba(42,38,34,0.06)",
      listening: true
    }));

    if (!slotState.photoId) {
      var label = r.w < 54 || r.h < 40 ? (r.w >= 22 && r.h >= 18 ? "+" : "") : "Drop a photo here";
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
      var photo = studio.tray.find(function (p) { return p.id === slotState.photoId; });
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

    group.add(new Konva.Rect({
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
    var selected = studio.selected && studio.selected.kind === "text" && studio.selected.id === t.id;
    var node = new Konva.Text({
      x: x,
      y: y,
      width: w,
      text: t.text || "",
      fontSize: size,
      fontFamily: fontFamily(t.fontId),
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
    if (!studio.state || (studio.state.product === "card" && studio.state.side === "back")) return out;
    var inch = inches();
    var tpl = currentTemplate();
    var layout = layoutMetrics(1000, 1000 * (inch.h / inch.w));
    tpl.slots.forEach(function (s) {
      var st = studio.state.slots[s.id];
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
        out.push({ id: s.id, dpi: dpi, inch: inch });
      }
    });
    return out;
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
    Object.keys(studio.state.slots).forEach(function (k) {
      var id = studio.state.slots[k].photoId;
      if (id) ids[id] = true;
    });
    return Object.keys(ids).length;
  }

  function exportFileName() {
    var inch = inches();
    var kind = studio.state.product === "card" ? "card" : "print";
    return "luma-" + kind + "-" + inch.w + "x" + inch.h + ".jpg";
  }

  function exportDesign() {
    studio.fontsReadyAtExport = false;
    return ensureFontsLoaded().then(function () {
      studio.fontsReadyAtExport = true;
      return new Promise(function (resolve, reject) {
      if (!studio.stage) return reject(new Error("Nothing to export"));
      var prevSide = studio.state.side;
      studio.state.side = "front";
      var px = pagePixels(true);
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
      redrawPage();
      requestAnimationFrame(function () {
        try {
          stage.toBlob({
            mimeType: "image/jpeg",
            quality: 0.95,
            pixelRatio: 1,
            callback: function (blob) {
              studio.stage = savedStage;
              studio.layer = savedLayer;
              studio.selected = savedSelected;
              studio.cropping = savedCrop;
              studio.state.side = prevSide;
              stage.destroy();
              container.remove();
              if (savedStage) redrawPage();
              if (!blob) return reject(new Error("Export failed"));
              var file = new File([blob], exportFileName(), { type: "image/jpeg" });
              var url = URL.createObjectURL(blob);
              resolve({ file: file, url: url, width: px.w, height: px.h });
            }
          });
        } catch (err) {
          studio.stage = savedStage;
          studio.layer = savedLayer;
          studio.selected = savedSelected;
          studio.cropping = savedCrop;
          studio.state.side = prevSide;
          stage.destroy();
          container.remove();
          if (savedStage) redrawPage();
          reject(err);
        }
      });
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

  function addToCart() {
    if (studio.exporting) return;
    var empty = currentTemplate().slots.some(function (s) { return !studio.state.slots[s.id].photoId; });
    if (empty && !confirm("Some photo slots are empty. Add this design to your cart anyway?")) return;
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
      var result = {
        file: out.file,
        previewUrl: out.url,
        width: out.width,
        height: out.height,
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
      };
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
      alert("Could not prepare the print file. " + (err && err.message ? err.message : "Try again."));
    });
  }

  function openStudio(opts) {
    opts = opts || {};
    if (typeof global.Konva === "undefined") {
      alert("The design studio could not load. Refresh the page and try again.");
      return;
    }
    injectFontStylesheet();
    ensureDom();
    studio.opts = opts;
    studio.tray = [];
    studio.images = {};
    studio.history = [];
    studio.future = [];
    studio.selected = null;
    studio.cropping = null;
    studio.acceptedLowRes = false;
    studio.mobileTab = "layout";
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
    setMobileTab("layout", { force: true, skipEnter: true });
    renderChrome();
    rebuildStage();
    scheduleStudioLayout();
    ensureFontsLoaded().then(function () {
      if (studio.open && studio.stage) redrawPage();
    });

    if (opts.state) {
      studio.state = clone(opts.state);
      if (opts.sizeKey) studio.state.sizeKey = opts.sizeKey;
      studio.state.side = "front";
      renderChrome();
      rebuildStage();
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
          var result = {
            file: out.file,
            previewUrl: out.url,
            width: out.width,
            height: out.height,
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
          };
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
      Promise.all(incoming.map(loadPhotoFromUrl)).then(function (photos) {
        photos.filter(Boolean).forEach(function (p) { studio.tray.push(p); });
        if (opts.state) {
          renderChrome();
          rebuildStage();
        } else if (studio.tray.length && currentTemplate().slots[0] && !studio.state.slots[currentTemplate().slots[0].id].photoId) {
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
    getState: function () { return studio.state ? clone(studio.state) : null; },
    currentTemplate: function () { return studio.state ? currentTemplate() : null; },
    exportDesign: exportDesign,
    fontsReadyAtExport: function () { return !!studio.fontsReadyAtExport; },
    inCropMode: function () { return !!studio.cropping; },
    cropSlotId: function () { return studio.cropping || null; },
    softPhotos: function () { return collectSoftPhotos(); },
    twoPhotoLayoutFor: twoPhotoIdForSize,
    mobileTab: function () { return studio.mobileTab || "layout"; },
    setMobileTab: setMobileTab
  };
})(window);

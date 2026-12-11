/* Photo book layouts, shared by the browser builder (book-builder.js) and the server PDF
   (book-pdf.js). All geometry is in inches from the top-left corner of the trimmed page.
   The print file adds BLEED on every side; full-bleed photos run into it. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LUMA_BOOK = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var BLEED = 0.125, SAFE = 0.375, GUTTER = 0.125, PAGES = 60;
  var LOWRES_DPI = 200, RECOMMENDED_DPI = 300, MAX_PHOTOS = 120, MAX_ZOOM = 4;
  var SIZES = { '6x6': { w: 6, h: 6 }, '7.5x8': { w: 7.5, h: 8 }, '10x10': { w: 10, h: 10 } };
  var COVERS = ['Hardcover', 'Softcover'];
  var LAYOUTS = [
    { id: 'one', label: '1 photo', slots: 1 },
    { id: 'full', label: 'Full bleed', slots: 1 },
    { id: 'two-cols', label: '2 side by side', slots: 2 },
    { id: 'two-rows', label: '2 stacked', slots: 2 },
    { id: 'three-left', label: '3 photos', slots: 3 },
    { id: 'three-top', label: '3 photos, big top', slots: 3 },
    { id: 'four', label: '4 photos', slots: 4 },
    { id: 'text', label: 'Text only', slots: 0 }
  ];
  var COVER_STYLES = [
    { id: 'label', label: 'Photo + label' },
    { id: 'band', label: 'Photo + band' },
    { id: 'frame', label: 'Framed photo' }
  ];
  // Fonts are original OFL TTFs in /fonts/book/, the same files the PDF embeds.
  var FONTS = [
    { id: 'playfair', label: 'Playfair Display', family: 'BB Playfair', file: 'playfair-600.ttf', weight: 600, style: 'normal' },
    { id: 'cormorant', label: 'Cormorant Italic', family: 'BB Cormorant', file: 'cormorant-italic.ttf', weight: 500, style: 'italic' },
    { id: 'dancing', label: 'Dancing Script', family: 'BB Dancing', file: 'dancing-600.ttf', weight: 600, style: 'normal' },
    { id: 'sans', label: 'DM Sans', family: 'BB Sans Bold', file: 'dmsans-600.ttf', weight: 600, style: 'normal' }
  ];
  var BODY_FONT = { id: 'body', family: 'BB Sans', file: 'dmsans-400.ttf', weight: 400, style: 'normal' };
  var COLORS = [
    { id: 'white', hex: '#FFFFFF' }, { id: 'cream', hex: '#FAF7F2' }, { id: 'sand', hex: '#F3ECE1' },
    { id: 'blush', hex: '#F2DCD5' }, { id: 'sage', hex: '#DCE3D3' }, { id: 'sky', hex: '#D9E4EE' },
    { id: 'gold', hex: '#B5834B' }, { id: 'navy', hex: '#1F2A44' }, { id: 'ink', hex: '#1C1917' }
  ];
  var LIMITS = { caption: 140, text: 400, title: 50, subtitle: 60, name: 120 };

  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function layoutOf(id) { for (var i = 0; i < LAYOUTS.length; i++) if (LAYOUTS[i].id === id) return LAYOUTS[i]; return null; }
  function fontOf(id) { for (var i = 0; i < FONTS.length; i++) if (FONTS[i].id === id) return FONTS[i]; return FONTS[0]; }
  function colorOf(id) { for (var i = 0; i < COLORS.length; i++) if (COLORS[i].id === id) return COLORS[i]; return COLORS[0]; }
  function trimOf(size) { return has(SIZES, size) ? SIZES[size] : null; }
  function isDark(colorId) {
    var h = colorOf(colorId).hex, r = parseInt(h.substr(1, 2), 16), g = parseInt(h.substr(3, 2), 16), b = parseInt(h.substr(5, 2), 16);
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) < 140;
  }
  function inkFor(colorId) { return isDark(colorId) ? '#FAF7F2' : '#1C1917'; }

  // Type sizes in points, scaled with the book.
  function captionPt(W, H) { return 10 + (Math.min(W, H) - 6) * 0.75; }
  function textPt(W, H) { return 20 + (Math.min(W, H) - 6) * 2.5; }
  function captionBand(W, H) { return Math.max(0.45, Math.min(W, H) * 0.085); }

  // Slot rectangles for an interior page. Full bleed runs BLEED past the trim on every side.
  function slotRects(layoutId, W, H, opts) {
    var o = opts || {};
    if (layoutId === 'full') return [{ x: -BLEED, y: -BLEED, w: W + 2 * BLEED, h: H + 2 * BLEED, bleed: true }];
    if (layoutId === 'text') return [];
    var cap = o.caption ? captionBand(W, H) : 0;
    var x = SAFE, y = SAFE, w = W - 2 * SAFE, h = H - 2 * SAFE - cap, g = GUTTER;
    var r = function (a, b, c, d) { return { x: a, y: b, w: c, h: d }; };
    switch (layoutId) {
      case 'one': return [r(x, y, w, h)];
      case 'two-cols': return [r(x, y, (w - g) / 2, h), r(x + (w + g) / 2, y, (w - g) / 2, h)];
      case 'two-rows': return [r(x, y, w, (h - g) / 2), r(x, y + (h + g) / 2, w, (h - g) / 2)];
      case 'three-left': { var lw = (w - g) * 0.6; return [r(x, y, lw, h), r(x + lw + g, y, w - lw - g, (h - g) / 2), r(x + lw + g, y + (h + g) / 2, w - lw - g, (h - g) / 2)]; }
      case 'three-top': { var th = (h - g) * 0.6; return [r(x, y, w, th), r(x, y + th + g, (w - g) / 2, h - th - g), r(x + (w + g) / 2, y + th + g, (w - g) / 2, h - th - g)]; }
      case 'four': return [r(x, y, (w - g) / 2, (h - g) / 2), r(x + (w + g) / 2, y, (w - g) / 2, (h - g) / 2), r(x, y + (h + g) / 2, (w - g) / 2, (h - g) / 2), r(x + (w + g) / 2, y + (h + g) / 2, (w - g) / 2, (h - g) / 2)];
    }
    return [];
  }
  function captionRect(W, H) { var c = captionBand(W, H); return { x: SAFE, y: H - SAFE - c, w: W - 2 * SAFE, h: c }; }
  function textRect(W, H) { return { x: SAFE + 0.25, y: SAFE, w: W - 2 * SAFE - 0.5, h: H - 2 * SAFE }; }

  // Front cover geometry.
  function coverGeometry(style, W, H) {
    var m = Math.min(W, H), titlePt = 14 + m * 3.2, subPt = 8 + m * 0.9;
    if (style === 'band') {
      var ph = H * 0.7;
      return { photo: { x: -BLEED, y: -BLEED, w: W + 2 * BLEED, h: ph + BLEED, bleed: true }, box: null, text: { x: SAFE, y: ph, w: W - 2 * SAFE, h: H - ph }, titlePt: titlePt * 0.9, subPt: subPt, onBg: true };
    }
    if (style === 'frame') {
      var fx = W * 0.12, fy = H * 0.1, fw = W * 0.76, fh = H * 0.6;
      return { photo: { x: fx, y: fy, w: fw, h: fh }, box: null, text: { x: SAFE, y: fy + fh, w: W - 2 * SAFE, h: H - fy - fh - SAFE * 0.6 }, titlePt: titlePt * 0.85, subPt: subPt, onBg: true };
    }
    var bw = W * 0.7, bh = H * 0.24;
    return { photo: { x: -BLEED, y: -BLEED, w: W + 2 * BLEED, h: H + 2 * BLEED, bleed: true }, box: { x: (W - bw) / 2, y: H - bh - H * 0.1, w: bw, h: bh }, text: { x: (W - bw) / 2 + 0.15, y: H - bh - H * 0.1, w: bw - 0.3, h: bh }, titlePt: titlePt * 0.8, subPt: subPt, onBg: false };
  }

  // Which part of a photo (oriented pixel size pw x ph) shows in a slot of sw x sh inches.
  // crop = { x, y } center as a fraction of the photo, z = zoom (1 = just covers the slot).
  function cropSource(pw, ph, sw, sh, crop) {
    var c = crop || {}, z = Math.min(MAX_ZOOM, Math.max(1, Number(c.z) || 1));
    var s0 = Math.max(sw / pw, sh / ph), vw = sw / (s0 * z), vh = sh / (s0 * z);
    var cx = (isFinite(c.x) ? c.x : 0.5) * pw, cy = (isFinite(c.y) ? c.y : 0.5) * ph;
    cx = Math.min(pw - vw / 2, Math.max(vw / 2, cx)); cy = Math.min(ph - vh / 2, Math.max(vh / 2, cy));
    return { sx: cx - vw / 2, sy: cy - vh / 2, sw: vw, sh: vh, z: z };
  }
  function dpiFor(photo, rect, crop) {
    if (!photo || !photo.w || !photo.h) return null;
    var s = cropSource(photo.w, photo.h, rect.w, rect.h, crop);
    return Math.round(Math.min(s.sw / rect.w, s.sh / rect.h));
  }

  // Text: only characters every book font has. Newlines only on text pages.
  function cleanText(s, max, multiline) {
    var t = String(s == null ? '' : s).replace(/\r\n?/g, '\n');
    t = t.replace(/[^\n\u0020-\u007E\u00A0-\u00FF\u2010-\u2027\u20AC]|[<>]/g, '');
    t = multiline ? t.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n') : t.replace(/\s+/g, ' ');
    return t.trim().slice(0, max);
  }
  // Greedy word wrap with a measure(text) -> width function (same in browser and PDF).
  function wrapText(text, maxWidth, measure) {
    var out = [];
    String(text || '').split('\n').forEach(function (para) {
      var words = para.split(' '), line = '';
      words.forEach(function (w) {
        var next = line ? line + ' ' + w : w;
        if (!line || measure(next) <= maxWidth * 0.98) { line = next; return; }
        out.push(line); line = w;
      });
      out.push(line);
    });
    return out;
  }

  function emptyCrop() { return { x: 0.5, y: 0.5, z: 1 }; }
  function blankPage(layout) {
    var L = layoutOf(layout || 'one');
    var slots = []; for (var i = 0; i < L.slots; i++) slots.push({ photo: null, crop: emptyCrop() });
    return { layout: L.id, slots: slots, caption: '', bg: 'white' };
  }
  function newProject(size, cover) {
    var pages = []; for (var i = 0; i < PAGES; i++) pages.push(blankPage('one'));
    return { v: 1, size: has(SIZES, size) ? size : '6x6', cover: COVERS.indexOf(cover) > -1 ? cover : 'Hardcover', sort: 'added', photos: [],
      front: { style: 'label', photo: null, crop: emptyCrop(), title: '', subtitle: '', font: 'playfair', bg: 'cream' }, pages: pages };
  }
  // Change a page's layout, keeping its photos in order where they fit.
  function setLayout(page, layoutId) {
    var L = layoutOf(layoutId); if (!L) return page;
    var photos = page.slots.filter(function (s) { return s.photo; });
    var slots = []; for (var i = 0; i < L.slots; i++) slots.push(photos[i] ? { photo: photos[i].photo, crop: emptyCrop() } : { photo: null, crop: emptyCrop() });
    page.layout = L.id; page.slots = slots; return page;
  }
  function sortedPhotos(project) {
    var list = project.photos.slice();
    if (project.sort === 'date') list.sort(function (a, b) {
      if (a.taken && b.taken && a.taken !== b.taken) return a.taken < b.taken ? -1 : 1;
      if (a.taken && !b.taken) return -1; if (!a.taken && b.taken) return 1;
      return a.added - b.added;
    }); else list.sort(function (a, b) { return a.added - b.added; });
    return list;
  }
  // Lay every photo into the 60 pages, in tray order. The first photo also goes on the cover.
  function autoFill(project) {
    var list = sortedPhotos(project).slice(0, PAGES * 4), n = list.length, pages = [];
    var counts = [];
    for (var i = 0; i < PAGES; i++) counts.push(n >= PAGES ? Math.floor((i + 1) * n / PAGES) - Math.floor(i * n / PAGES) : (i < n ? 1 : 0));
    var k = 0;
    for (var p = 0; p < PAGES; p++) {
      var c = counts[p], group = list.slice(k, k + c); k += c;
      var landscape = group.filter(function (ph) { return ph.w > ph.h; }).length;
      var layout = c === 0 ? 'one' : c === 1 ? (p % 5 === 0 ? 'full' : 'one') : c === 2 ? (landscape === 2 ? 'two-rows' : 'two-cols') : c === 3 ? (landscape >= 2 ? 'three-top' : 'three-left') : 'four';
      var page = blankPage(layout);
      group.forEach(function (ph, j) { page.slots[j].photo = ph.id; });
      var old = project.pages[p]; if (old) { page.caption = old.caption || ''; page.bg = old.bg || 'white'; }
      pages.push(page);
    }
    project.pages = pages;
    if (list[0] && !project.front.photo) { project.front.photo = list[0].id; project.front.crop = emptyCrop(); }
    return project;
  }
  function usage(project) {
    var u = {};
    project.pages.forEach(function (pg) { pg.slots.forEach(function (s) { if (s.photo) u[s.photo] = (u[s.photo] || 0) + 1; }); });
    if (project.front.photo) u[project.front.photo] = (u[project.front.photo] || 0) + 1;
    return u;
  }
  function emptyPages(project) {
    var out = [];
    project.pages.forEach(function (pg, i) {
      if (pg.layout === 'text') { if (!pg.caption) out.push(i + 1); return; }
      if (pg.slots.some(function (s) { return !s.photo; })) out.push(i + 1);
    });
    return out;
  }
  function lowResList(project) {
    var t = trimOf(project.size), byId = {}, out = [];
    project.photos.forEach(function (p) { byId[p.id] = p; });
    project.pages.forEach(function (pg, i) {
      var rects = slotRects(pg.layout, t.w, t.h, { caption: !!pg.caption });
      pg.slots.forEach(function (s, j) { var d = s.photo && dpiFor(byId[s.photo], rects[j], s.crop); if (d && d < LOWRES_DPI) out.push({ page: i + 1, dpi: d }); });
    });
    if (project.front.photo) { var g = coverGeometry(project.front.style, t.w, t.h), d = dpiFor(byId[project.front.photo], g.photo, project.front.crop); if (d && d < LOWRES_DPI) out.push({ page: 'cover', dpi: d }); }
    return out;
  }

  function num(v, lo, hi, dflt) { var n = Number(v); return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt; }
  function cleanCrop(c) { c = c || {}; return { x: num(c.x, 0, 1, 0.5), y: num(c.y, 0, 1, 0.5), z: num(c.z, 1, MAX_ZOOM, 1) }; }
  // Server-side check of a project sent by the browser. Returns a clean copy with only known
  // fields, or errors. photoIds: the photos that were actually uploaded with the order.
  function validateProject(input, opts) {
    var o = opts || {}, errors = [], p = input;
    if (!p || typeof p !== 'object' || Array.isArray(p)) return { ok: false, errors: ['The book layout is missing.'] };
    if (!has(SIZES, p.size)) errors.push('Unknown book size.');
    if (COVERS.indexOf(p.cover) < 0) errors.push('Unknown cover.');
    if (!Array.isArray(p.photos) || !p.photos.length) errors.push('The book has no photos.');
    if (Array.isArray(p.photos) && p.photos.length > MAX_PHOTOS) errors.push('A photo book can have up to ' + MAX_PHOTOS + ' photos.');
    if (!Array.isArray(p.pages) || p.pages.length !== PAGES) errors.push('A photo book has exactly ' + PAGES + ' pages.');
    if (errors.length) return { ok: false, errors: errors };
    var known = {}, photos = [];
    p.photos.forEach(function (ph, i) {
      if (!ph || typeof ph.id !== 'string' || !/^[\w-]{1,40}$/.test(ph.id) || known[ph.id]) { errors.push('Photo ' + (i + 1) + ' is not valid.'); return; }
      if (o.photoIds && o.photoIds.indexOf(ph.id) < 0) { errors.push('Photo ' + (i + 1) + ' was not uploaded.'); return; }
      known[ph.id] = 1;
      photos.push({ id: ph.id, name: cleanText(ph.name, LIMITS.name, false) || 'photo', w: Math.round(num(ph.w, 1, 100000, 1)), h: Math.round(num(ph.h, 1, 100000, 1)), taken: typeof ph.taken === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(ph.taken) ? ph.taken : null, added: Math.round(num(ph.added, 0, 1e9, i)) });
    });
    var ref = function (id, where) { if (id == null || id === '') return null; if (typeof id !== 'string' || !known[id]) { errors.push(where + ' uses a photo that is not in the book.'); return null; } return id; };
    var pages = p.pages.map(function (pg, i) {
      pg = pg || {};
      var L = layoutOf(pg.layout);
      if (!L) { errors.push('Page ' + (i + 1) + ' has an unknown layout.'); L = layoutOf('one'); }
      var slots = Array.isArray(pg.slots) ? pg.slots : [];
      if (slots.length !== L.slots) errors.push('Page ' + (i + 1) + ' should have ' + L.slots + ' photo slot' + (L.slots === 1 ? '' : 's') + '.');
      var out = []; for (var j = 0; j < L.slots; j++) { var s = slots[j] || {}; out.push({ photo: ref(s.photo, 'Page ' + (i + 1)), crop: cleanCrop(s.crop) }); }
      var bg = pg.bg && COLORS.some(function (c) { return c.id === pg.bg; }) ? pg.bg : 'white';
      return { layout: L.id, slots: out, caption: cleanText(pg.caption, L.id === 'text' ? LIMITS.text : LIMITS.caption, L.id === 'text'), bg: bg };
    });
    var f = p.front || {};
    var front = { style: COVER_STYLES.some(function (s) { return s.id === f.style; }) ? f.style : 'label', photo: ref(f.photo, 'The cover'), crop: cleanCrop(f.crop), title: cleanText(f.title, LIMITS.title, false), subtitle: cleanText(f.subtitle, LIMITS.subtitle, false), font: fontOf(f.font).id, bg: COLORS.some(function (c) { return c.id === f.bg; }) ? f.bg : 'cream' };
    if (errors.length) return { ok: false, errors: errors.slice(0, 10) };
    var clean = { v: 1, size: p.size, cover: p.cover, sort: p.sort === 'date' ? 'date' : 'added', photos: photos, front: front, pages: pages };
    var used = usage(clean);
    if (!Object.keys(used).length) return { ok: false, errors: ['Add at least one photo to the book.'] };
    return { ok: true, project: clean, used: used };
  }

  // Minimal EXIF reader: orientation and date taken from a JPEG's first bytes.
  function readExif(buf) {
    var out = { orientation: 1, taken: null };
    try {
      var b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
      if (b[0] !== 0xFF || b[1] !== 0xD8) return out;
      var i = 2;
      while (i + 4 < b.length) {
        if (b[i] !== 0xFF) return out;
        var marker = b[i + 1], len = (b[i + 2] << 8) | b[i + 3];
        if (marker === 0xE1 && b[i + 4] === 0x45 && b[i + 5] === 0x78 && b[i + 6] === 0x69 && b[i + 7] === 0x66) {
          var t = i + 10, le = b[t] === 0x49;
          var u16 = function (o) { return le ? b[t + o] | (b[t + o + 1] << 8) : (b[t + o] << 8) | b[t + o + 1]; };
          var u32 = function (o) { return le ? (b[t + o] | (b[t + o + 1] << 8) | (b[t + o + 2] << 16)) + b[t + o + 3] * 16777216 : b[t + o] * 16777216 + ((b[t + o + 1] << 16) | (b[t + o + 2] << 8) | b[t + o + 3]); };
          var str = function (o, n) { var s = ''; for (var k = 0; k < n && b[t + o + k]; k++) s += String.fromCharCode(b[t + o + k]); return s; };
          var dt = null, dto = null;
          var ifd = function (off, cb) { if (t + off + 2 > b.length) return; var n = u16(off); for (var k = 0; k < n; k++) { var e = off + 2 + k * 12; if (t + e + 12 > b.length) return; cb(u16(e), u32(e + 4), e); } };
          ifd(u32(4), function (tag, count, e) {
            if (tag === 0x0112) out.orientation = u16(e + 8) || 1;
            if (tag === 0x0132) dt = str(u32(e + 8), 19);
            if (tag === 0x8769) ifd(u32(e + 8), function (tag2, c2, e2) { if (tag2 === 0x9003) dto = str(u32(e2 + 8), 19); });
          });
          var d = dto || dt;
          if (d && /^\d{4}:\d\d:\d\d \d\d:\d\d:\d\d$/.test(d)) out.taken = d.replace(/^(\d{4}):(\d\d):(\d\d) /, '$1-$2-$3T');
          if (out.orientation < 1 || out.orientation > 8) out.orientation = 1;
          return out;
        }
        if (marker === 0xDA) return out;
        i += 2 + len;
      }
    } catch (e) { /* not readable: defaults */ }
    return out;
  }

  // Spreads for the preview: the cover alone, then pages as a real book opens.
  function spreads() {
    var s = [{ left: null, right: 'cover' }, { left: 'inside', right: 1 }];
    for (var p = 2; p < PAGES; p += 2) s.push({ left: p, right: p + 1 });
    s.push({ left: PAGES, right: 'inside' });
    return s;
  }

  return { BLEED: BLEED, SAFE: SAFE, GUTTER: GUTTER, PAGES: PAGES, LOWRES_DPI: LOWRES_DPI, RECOMMENDED_DPI: RECOMMENDED_DPI, MAX_PHOTOS: MAX_PHOTOS, MAX_ZOOM: MAX_ZOOM,
    SIZES: SIZES, COVERS: COVERS, LAYOUTS: LAYOUTS, COVER_STYLES: COVER_STYLES, FONTS: FONTS, BODY_FONT: BODY_FONT, COLORS: COLORS, LIMITS: LIMITS,
    layoutOf: layoutOf, fontOf: fontOf, colorOf: colorOf, trimOf: trimOf, isDark: isDark, inkFor: inkFor, captionPt: captionPt, textPt: textPt,
    slotRects: slotRects, captionRect: captionRect, textRect: textRect, coverGeometry: coverGeometry, cropSource: cropSource, dpiFor: dpiFor,
    cleanText: cleanText, wrapText: wrapText, emptyCrop: emptyCrop, blankPage: blankPage, newProject: newProject, setLayout: setLayout,
    sortedPhotos: sortedPhotos, autoFill: autoFill, usage: usage, emptyPages: emptyPages, lowResList: lowResList, validateProject: validateProject,
    readExif: readExif, spreads: spreads };
});

/* Luma Prints photo book builder. Mobile first, works on desktop.
   - Layout math, validation and auto-fill: book-layouts.js (shared with the server PDF).
   - Prices: pricing.js (the server re-prices every order from size and cover).
   - Autosave: the project and every photo live in IndexedDB, so a refresh loses nothing.
   - Photos are shown from small thumbnails made one at a time; the full-size originals are
     only read again when the order is uploaded. */
(function () {
  'use strict';
  var B = window.LUMA_BOOK, RP = window.LUMA_PRICING;
  if (!B || !RP) return;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var pretty = function (s) { return String(s).replace('x', '×'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var params = new URLSearchParams(location.search);

  var P = null;                 // the project (plain JSON, autosaved)
  var urls = { small: {}, mid: {} };
  var ui = { view: 'photos', page: 0, slot: -1, crop: null, spread: 0, sheetTarget: null, busy: false, cfg: null };
  var uploadIds = {};           // photo id -> staged upload id (kept for retries)

  // ---------- IndexedDB ----------
  var dbp = new Promise(function (resolve) {
    if (!window.indexedDB) return resolve(null);
    var req = indexedDB.open('luma-photobook', 1);
    req.onupgradeneeded = function () { var db = req.result; db.createObjectStore('meta'); db.createObjectStore('photos'); };
    req.onsuccess = function () { resolve(req.result); };
    req.onerror = function () { resolve(null); };
  });
  function idb(store, mode, fn) {
    return dbp.then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(store, mode), st = tx.objectStore(store), out = fn(st);
        tx.oncomplete = function () { resolve(out && 'result' in out ? out.result : out); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error || new Error('Storage is full.')); };
      });
    });
  }
  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    setSaved('Saving…');
    saveTimer = setTimeout(function () {
      idb('meta', 'readwrite', function (st) { return st.put(JSON.parse(JSON.stringify(P)), 'project'); })
        .then(function () { setSaved('Saved'); })
        .catch(function () { setSaved('Not saved'); toast('Your browser storage is full, so this book is not being saved. Free up space or order soon.'); });
    }, 250);
  }
  function setSaved(t) { $('#bb-saved').textContent = t; }

  // ---------- helpers ----------
  function trim() { return B.trimOf(P.size); }
  function photoById(id) { for (var i = 0; i < P.photos.length; i++) if (P.photos[i].id === id) return P.photos[i]; return null; }
  function price() { var r = RP.priceBook(P.size, P.cover); return r.ok ? r.lineTotal : null; }
  function toast(msg) { var t = $('#bb-toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 3600); }
  var measureCtx = document.createElement('canvas').getContext('2d');
  function measurer(font, pt) {
    measureCtx.font = font.style + ' ' + font.weight + ' 100px "' + font.family + '"';
    return function (t) { return measureCtx.measureText(t).width * pt / 100; };
  }
  function urlFor(id, kind) { return (urls[kind] && urls[kind][id]) || urls.small[id] || urls.mid[id] || ''; }

  // ---------- rendering a page or the cover into an element ----------
  // All positions are percentages of the trimmed page, so one function draws the big editor,
  // the strip thumbnails and the preview spreads. Text uses container-relative units.
  function pct(v, of) { return (v / of * 100).toFixed(4) + '%'; }
  function photoEl(id, rect, crop, kind) {
    var ph = photoById(id); if (!ph) return '';
    var s = B.cropSource(ph.w, ph.h, rect.w, rect.h, crop);
    var st = 'width:' + (ph.w / s.sw * 100).toFixed(3) + '%;height:' + (ph.h / s.sh * 100).toFixed(3) + '%;left:' + (-s.sx / s.sw * 100).toFixed(3) + '%;top:' + (-s.sy / s.sh * 100).toFixed(3) + '%';
    return '<img src="' + urlFor(id, kind) + '" alt="" draggable="false" decoding="async" style="' + st + '">';
  }
  function textEl(str, rect, font, pt, ink, W, H, cls) {
    if (!str) return '';
    var lines = B.wrapText(str, rect.w * 72, measurer(font, pt));
    var size = (pt / 72 / W * 100).toFixed(4) + 'cqw';
    return '<div class="bb-text ' + (cls || '') + '" style="left:' + pct(rect.x, W) + ';top:' + pct(rect.y, H) + ';width:' + pct(rect.w, W) + ';height:' + pct(rect.h, H) + ';font-family:\'' + font.family + '\';font-weight:' + font.weight + ';font-style:' + font.style + ';font-size:' + size + ';color:' + ink + '">' +
      lines.map(function (l) { return '<span>' + (esc(l) || '&nbsp;') + '</span>'; }).join('') + '</div>';
  }
  function slotHtml(i, rect, slot, o, W, H) {
    var cls = 'bb-slot' + (slot && slot.photo ? '' : ' empty') + (o.interactive && ui.slot === i ? ' sel' : '') + (o.interactive && ui.crop && ui.crop.slot === i ? ' cropping' : '');
    var inner = slot && slot.photo ? photoEl(slot.photo, rect, slot.crop, o.kind) : (o.interactive ? '<span class="bb-plus">＋<small>Add photo</small></span>' : '');
    var d = slot && slot.photo && B.dpiFor(photoById(slot.photo), rect, slot.crop);
    if (o.interactive && d && d < B.LOWRES_DPI) inner += '<span class="bb-lowres" title="About ' + d + ' DPI">Low res</span>';
    return '<div class="' + cls + '" data-slot="' + i + '" style="left:' + pct(rect.x, W) + ';top:' + pct(rect.y, H) + ';width:' + pct(rect.w, W) + ';height:' + pct(rect.h, H) + '">' + inner + '</div>';
  }
  function pageHtml(pg, o) {
    var t = trim(), W = t.w, H = t.h, ink = B.inkFor(pg.bg), h = '';
    if (pg.layout === 'text') {
      h += pg.caption ? textEl(pg.caption, B.textRect(W, H), B.BODY_FONT, B.textPt(W, H), ink, W, H, 'bb-pagetext') : (o.interactive ? '<div class="bb-text bb-hint" style="left:10%;top:40%;width:80%;height:20%;color:' + ink + '"><span>Type your page text below</span></div>' : '');
    } else {
      var rects = B.slotRects(pg.layout, W, H, { caption: !!pg.caption });
      rects.forEach(function (r, i) { h += slotHtml(i, r, pg.slots[i], o, W, H); });
      if (pg.caption && pg.layout !== 'full') h += textEl(pg.caption, B.captionRect(W, H), B.BODY_FONT, B.captionPt(W, H), ink, W, H);
    }
    return h;
  }
  function coverHtml(o) {
    var t = trim(), W = t.w, H = t.h, f = P.front, g = B.coverGeometry(f.style, W, H), h = '';
    h += slotHtml(0, g.photo, { photo: f.photo, crop: f.crop }, o, W, H);
    if (g.box) h += '<div class="bb-box" style="left:' + pct(g.box.x, W) + ';top:' + pct(g.box.y, H) + ';width:' + pct(g.box.w, W) + ';height:' + pct(g.box.h, H) + '"></div>';
    var ink = g.onBg ? B.inkFor(f.bg) : B.inkFor('cream'), tf = B.fontOf(f.font);
    var tLines = f.title ? B.wrapText(f.title, g.text.w * 72, measurer(tf, g.titlePt)) : [];
    var tH = tLines.length * g.titlePt * 1.25 / 72, sH = f.subtitle ? (g.subPt * 1.25 + g.subPt * 0.5) / 72 : 0;
    var top = g.text.y + g.text.h / 2 - (tH + sH) / 2;
    if (f.title) h += textEl(f.title, { x: g.text.x, y: top, w: g.text.w, h: tH }, tf, g.titlePt, ink, W, H, 'bb-title');
    if (f.subtitle) h += textEl(f.subtitle, { x: g.text.x, y: top + tH + g.subPt * 0.5 / 72, w: g.text.w, h: g.subPt * 1.25 / 72 }, B.BODY_FONT, g.subPt, ink, W, H);
    if (!f.title && !f.subtitle && o.interactive) h += '<div class="bb-text bb-hint" style="left:' + pct(g.text.x, W) + ';top:' + pct(g.text.y, H) + ';width:' + pct(g.text.w, W) + ';height:' + pct(g.text.h, H) + ';color:' + ink + '"><span>Add a title below</span></div>';
    return h;
  }
  function paintInto(el, what, o) {
    var t = trim(), bg = what === 'cover' ? P.front.bg : P.pages[what].bg;
    el.className = 'bb-page' + (o.interactive ? ' live' : '') + (o.cls ? ' ' + o.cls : '');
    el.style.aspectRatio = t.w + ' / ' + t.h;
    el.style.background = B.colorOf(bg).hex;
    el.innerHTML = what === 'cover' ? coverHtml(o) : pageHtml(P.pages[what], o);
  }

  // ---------- header, tabs ----------
  function paintHeader() {
    var p = price();
    $('#bb-price').textContent = p == null ? '—' : RP.money(p);
    $('#bb-spec').textContent = pretty(P.size) + ' · ' + P.cover;
  }
  function go(view) {
    if (ui.crop) endCrop();
    ui.view = view;
    $$('.bb-view').forEach(function (v) { v.classList.toggle('on', v.dataset.view === view); });
    $$('#bb-tabs button').forEach(function (b) { if (b.dataset.view === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    document.body.dataset.view = view;
    if (view === 'photos') paintPhotos();
    if (view === 'cover') paintCover();
    if (view === 'pages') { paintStrip(); paintEditor(); }
    if (view === 'preview') paintSpread();
    if (view === 'order') paintOrder();
    window.scrollTo(0, 0);
    try { history.replaceState(null, '', '#' + view); } catch (e) { /* ignore */ }
  }
  $('#bb-tabs').addEventListener('click', function (e) { var b = e.target.closest('button[data-view]'); if (b) go(b.dataset.view); });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });

  // ---------- Photos view ----------
  function chips(el, items, current, onPick) {
    el.innerHTML = items.map(function (it) { return '<button type="button" role="radio" aria-checked="' + (it.id === current) + '" data-id="' + esc(it.id) + '">' + it.html + '</button>'; }).join('');
    el.onclick = function (e) { var b = e.target.closest('button[data-id]'); if (b) onPick(b.dataset.id); };
  }
  function trayHtml(selectable) {
    var used = B.usage(P), list = B.sortedPhotos(P);
    return list.map(function (ph) {
      var n = used[ph.id] || 0;
      return '<button type="button" class="bb-tp' + (n ? ' used' : '') + '" data-photo="' + ph.id + '" aria-label="' + esc(ph.name) + (n ? ', used ' + n + (n === 1 ? ' time' : ' times') : ', not used yet') + '">' +
        (urls.small[ph.id] ? '<img src="' + urls.small[ph.id] + '" alt="" decoding="async">' : '<span class="bb-tp-wait">…</span>') + (n ? '<span class="bb-used">' + (n > 1 ? '×' + n : '✓') + '</span>' : '') +
        (selectable ? '' : '<span class="bb-tp-rm" data-remove="' + ph.id + '" aria-label="Remove photo">×</span>') + '</button>';
    }).join('');
  }
  function paintPhotos() {
    chips($('#bb-sizes'), Object.keys(B.SIZES).map(function (s) { var a = RP.priceBook(s, P.cover); return { id: s, html: '<b>' + pretty(s) + '</b><small>' + (a.ok ? RP.money(a.lineTotal) : '') + '</small>' }; }), P.size, function (s) { P.size = s; changed('all'); paintPhotos(); });
    chips($('#bb-covers'), B.COVERS.map(function (c) { var a = RP.priceBook(P.size, c); return { id: c, html: '<b>' + c + '</b><small>' + (a.ok ? RP.money(a.lineTotal) : '') + '</small>' }; }), P.cover, function (c) { P.cover = c; changed('all'); paintPhotos(); });
    $$('#bb-sort button').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.sort === P.sort)); b.setAttribute('role', 'radio'); });
    var used = Object.keys(B.usage(P)).length, n = P.photos.length;
    $('#bb-photo-count').textContent = n ? n + ' photo' + (n === 1 ? '' : 's') + ' · ' + used + ' used in the book' + (n > B.PAGES * 4 ? ' · auto-fill uses the first ' + B.PAGES * 4 : '') : 'No photos yet. Add up to ' + B.MAX_PHOTOS + '.';
    $('#bb-tray').innerHTML = trayHtml(false);
    $('#bb-autofill').disabled = !n;
  }
  $('#bb-sort').addEventListener('click', function (e) { var b = e.target.closest('button[data-sort]'); if (!b) return; P.sort = b.dataset.sort; changed(); paintPhotos(); toast(P.sort === 'date' ? 'Sorted by date taken. Auto-fill uses this order.' : 'Back to the order you added them.'); });
  $('#bb-autofill').addEventListener('click', function () {
    var hasLayout = P.pages.some(function (pg) { return pg.slots.some(function (s) { return s.photo; }); });
    if (hasLayout && !confirm('Auto-fill replaces the photos on all 60 pages. Your captions and colors stay. Continue?')) return;
    B.autoFill(P); changed('all'); paintPhotos();
    var empty = B.emptyPages(P).length;
    toast(empty ? 'Filled ' + (B.PAGES - empty) + ' pages. ' + empty + ' pages are still empty. Add more photos or change layouts.' : 'All 60 pages are filled.');
    ui.page = 0; go('pages');
  });
  $('#bb-tray').addEventListener('click', function (e) {
    var rm = e.target.closest('[data-remove]'); if (!rm) return;
    e.preventDefault(); removePhoto(rm.dataset.remove);
  });
  $('#bb-reset').addEventListener('click', function () {
    if (!confirm('Start a new book? This removes the current book and its photos from this device.')) return;
    idb('photos', 'readwrite', function (st) { return st.clear(); }).then(function () {
      Object.keys(urls.small).forEach(function (k) { URL.revokeObjectURL(urls.small[k]); }); Object.keys(urls.mid).forEach(function (k) { URL.revokeObjectURL(urls.mid[k]); });
      urls = { small: {}, mid: {} }; uploadIds = {};
      P = B.newProject(P.size, P.cover); changed('all'); go('photos');
    });
  });
  function removePhoto(id) {
    var used = B.usage(P)[id];
    if (used && !confirm('This photo is in your book. Remove it from the book too?')) return;
    P.photos = P.photos.filter(function (p) { return p.id !== id; });
    P.pages.forEach(function (pg) { pg.slots.forEach(function (s) { if (s.photo === id) { s.photo = null; s.crop = B.emptyCrop(); } }); });
    if (P.front.photo === id) P.front.photo = null;
    idb('photos', 'readwrite', function (st) { return st.delete(id); });
    ['small', 'mid'].forEach(function (k) { if (urls[k][id]) URL.revokeObjectURL(urls[k][id]); delete urls[k][id]; });
    changed('all'); paintPhotos();
  }

  // ---------- adding photos: EXIF, thumbnails, IndexedDB ----------
  var addQueue = Promise.resolve(), addSeq = 0;
  function loadImage(blob) {
    return new Promise(function (resolve, reject) {
      var u = URL.createObjectURL(blob), img = new Image();
      img.onload = function () { resolve({ img: img, url: u }); };
      img.onerror = function () { URL.revokeObjectURL(u); reject(new Error('This photo could not be opened.')); };
      img.src = u;
    });
  }
  function toBlob(canvas, type, q) { return new Promise(function (r) { canvas.toBlob(r, type, q); }); }
  function scaled(img, edge, type, q) {
    var k = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return toBlob(c, type || 'image/jpeg', q || 0.82).then(function (b) { c.width = c.height = 0; return b; });
  }
  function addOne(file) {
    return file.slice(0, 262144).arrayBuffer().then(function (head) {
      var exif = B.readExif(head);
      return loadImage(file).then(function (L) {
        var img = L.img, w = img.naturalWidth, h = img.naturalHeight;
        var jpegOrPng = /^image\/(jpeg|png)$/i.test(file.type);
        // Print files need JPEG or PNG. Other formats (HEIC, WebP) are converted once here,
        // at full size up to about 24 megapixels.
        var original = jpegOrPng ? Promise.resolve(file) : scaled(img, Math.sqrt(24e6 * Math.max(w, h) / Math.min(w, h)), 'image/jpeg', 0.92);
        return original.then(function (orig) { return Promise.all([orig, scaled(img, 1400), scaled(img, 360, 'image/jpeg', 0.75)]); }).then(function (r) {
          URL.revokeObjectURL(L.url);
          var id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          var rec = { id: id, file: r[0], mid: r[1], small: r[2], type: r[0].type || 'image/jpeg' };
          return idb('photos', 'readwrite', function (st) { return st.put(rec, id); }).then(function () {
            urls.mid[id] = URL.createObjectURL(r[1]); urls.small[id] = URL.createObjectURL(r[2]);
            var added = P.photos.reduce(function (m, p) { return Math.max(m, p.added + 1); }, 0);
            P.photos.push({ id: id, name: B.cleanText(file.name, 120, false) || 'photo', w: w, h: h, taken: exif.taken, added: added });
          });
        });
      });
    });
  }
  function addFiles(list) {
    var files = Array.prototype.slice.call(list).filter(function (f) { return /^image\//i.test(f.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name); });
    var room = B.MAX_PHOTOS - P.photos.length;
    if (files.length > room) { toast('A book can have up to ' + B.MAX_PHOTOS + ' photos, so ' + (files.length - Math.max(0, room)) + ' were not added.'); files = files.slice(0, Math.max(0, room)); }
    if (!files.length) return;
    var prog = $('#bb-progress'), total = files.length, done = 0, failed = 0, myRun = ++addSeq;
    prog.hidden = false; prog.textContent = 'Adding photos… 0 of ' + total;
    files.forEach(function (f) {
      addQueue = addQueue.then(function () { return addOne(f); }).catch(function () { failed++; }).then(function () {
        done++; prog.textContent = 'Adding photos… ' + done + ' of ' + total + ' (you can keep working)';
        if (done % 6 === 0 || done === total) { changed(); if (ui.view === 'photos') paintPhotos(); if (!$('#bb-sheet').hidden) paintSheet(); }
        if (done === total && myRun === addSeq) {
          prog.textContent = (total - failed) + ' photo' + (total - failed === 1 ? '' : 's') + ' added' + (failed ? '. ' + failed + ' could not be opened. Try JPG or PNG.' : '.');
          setTimeout(function () { prog.hidden = true; }, 4000);
        }
      });
    });
  }
  $('#bb-files').addEventListener('change', function (e) { addFiles(e.target.files); e.target.value = ''; });

  // ---------- photo picker sheet ----------
  function openSheet(target) { ui.sheetTarget = target; paintSheet(); $('#bb-sheet').hidden = false; }
  function closeSheet() { $('#bb-sheet').hidden = true; ui.sheetTarget = null; }
  function paintSheet() { $('#bb-sheet-tray').innerHTML = P.photos.length ? trayHtml(true) : '<p class="bb-small">No photos yet. Add some below.</p>'; }
  $('#bb-sheet-close').onclick = closeSheet;
  $('#bb-sheet').addEventListener('click', function (e) { if (e.target === e.currentTarget) closeSheet(); });
  $('#bb-sheet-tray').addEventListener('click', function (e) {
    var b = e.target.closest('[data-photo]'); if (!b || !ui.sheetTarget) return;
    var t = ui.sheetTarget, id = b.dataset.photo;
    if (t.cover) { P.front.photo = id; P.front.crop = B.emptyCrop(); changed(); closeSheet(); paintCover(); return; }
    var pg = P.pages[t.page];
    if (pg.layout === 'text') B.setLayout(pg, 'one');
    pg.slots[t.slot].photo = id; pg.slots[t.slot].crop = B.emptyCrop();
    ui.slot = t.slot;
    changed('page', t.page); closeSheet(); paintEditor();
  });

  // ---------- Cover view ----------
  function paintCover() {
    paintInto($('#bb-cover-stage'), 'cover', { interactive: true, kind: 'mid' });
    var f = P.front;
    chips($('#bb-cover-styles'), B.COVER_STYLES.map(function (s) { return { id: s.id, html: '<b>' + s.label + '</b>' }; }), f.style, function (id) { f.style = id; f.crop = B.emptyCrop(); changed(); paintCover(); });
    chips($('#bb-fonts'), B.FONTS.map(function (fo) { return { id: fo.id, html: '<b style="font-family:\'' + fo.family + '\';font-weight:' + fo.weight + ';font-style:' + fo.style + '">' + fo.label + '</b>' }; }), f.font, function (id) { f.font = id; changed(); paintCover(); });
    swatches($('#bb-cover-bg'), f.bg, function (id) { f.bg = id; changed(); paintCover(); });
    if (document.activeElement !== $('#bb-title')) $('#bb-title').value = f.title;
    if (document.activeElement !== $('#bb-subtitle')) $('#bb-subtitle').value = f.subtitle;
    $('#bb-cover-crop').disabled = !f.photo;
  }
  function swatches(el, current, onPick) {
    el.innerHTML = B.COLORS.map(function (c) { return '<button type="button" role="radio" aria-checked="' + (c.id === current) + '" aria-label="' + c.id + '" data-id="' + c.id + '" style="background:' + c.hex + '"></button>'; }).join('');
    el.onclick = function (e) { var b = e.target.closest('button[data-id]'); if (b) onPick(b.dataset.id); };
  }
  $('#bb-title').addEventListener('input', function (e) { P.front.title = B.cleanText(e.target.value, B.LIMITS.title, false); changed(); paintInto($('#bb-cover-stage'), 'cover', { interactive: true, kind: 'mid' }); });
  $('#bb-subtitle').addEventListener('input', function (e) { P.front.subtitle = B.cleanText(e.target.value, B.LIMITS.subtitle, false); changed(); paintInto($('#bb-cover-stage'), 'cover', { interactive: true, kind: 'mid' }); });
  $('#bb-cover-photo').onclick = function () { openSheet({ cover: true }); };
  $('#bb-cover-crop').onclick = function () { startCrop({ cover: true, slot: 0 }); };
  $('#bb-cover-stage').addEventListener('click', function (e) {
    if (ui.crop) return;
    var s = e.target.closest('.bb-slot'); if (!s) return;
    if (!P.front.photo) openSheet({ cover: true }); else startCrop({ cover: true, slot: 0 });
  });

  // ---------- Pages view ----------
  function stripItem(i) {
    var empty = B.emptyPages(P).indexOf(i + 1) > -1;
    return '<button type="button" class="bb-thumb' + (i === ui.page ? ' cur' : '') + (empty ? ' is-empty' : '') + '" data-page="' + i + '" aria-label="Page ' + (i + 1) + (empty ? ', has empty spots' : '') + '"><div class="bb-page"></div><span>' + (i + 1) + '</span></button>';
  }
  function paintStrip() {
    var el = $('#bb-strip');
    el.innerHTML = P.pages.map(function (_, i) { return stripItem(i); }).join('');
    $$('.bb-thumb', el).forEach(function (b, i) { paintInto($('.bb-page', b), i, { kind: 'small' }); });
    scrollStrip();
  }
  function paintStripOne(i) {
    var b = $('#bb-strip .bb-thumb[data-page="' + i + '"]'); if (!b) return;
    var empty = B.emptyPages(P).indexOf(i + 1) > -1;
    b.classList.toggle('is-empty', empty);
    paintInto($('.bb-page', b), i, { kind: 'small' });
  }
  function scrollStrip() {
    var el = $('#bb-strip'), cur = $('.bb-thumb.cur', el);
    $$('.bb-thumb', el).forEach(function (b) { b.classList.toggle('cur', Number(b.dataset.page) === ui.page); });
    cur = $('.bb-thumb.cur', el);
    if (cur) el.scrollLeft = cur.offsetLeft - el.clientWidth / 2 + cur.clientWidth / 2;
  }
  $('#bb-strip').addEventListener('click', function (e) { var b = e.target.closest('[data-page]'); if (!b) return; if (ui.crop) endCrop(); ui.page = Number(b.dataset.page); ui.slot = -1; scrollStrip(); paintEditor(); });
  function layoutIcon(id) {
    var rects = B.slotRects(id, 6, 6, {}), s = '<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="1" y="1" width="58" height="58" rx="3" class="pg"/>';
    if (id === 'text') s += '<path d="M16 24h28M16 30h28M20 36h20" class="tx"/>';
    rects.forEach(function (r) { var x = Math.max(1, r.x * 10), y = Math.max(1, r.y * 10); s += '<rect x="' + x + '" y="' + y + '" width="' + (Math.min(59, (r.x + r.w) * 10) - x) + '" height="' + (Math.min(59, (r.y + r.h) * 10) - y) + '" rx="1.5" class="ph"/>'; });
    return s + '</svg>';
  }
  function paintEditor() {
    var pg = P.pages[ui.page], stage = $('#bb-page-stage');
    if (ui.slot >= pg.slots.length) ui.slot = -1;
    paintInto(stage, ui.page, { interactive: true, kind: 'mid' });
    $('#bb-pageno').textContent = 'Page ' + (ui.page + 1) + ' of ' + B.PAGES;
    $('#bb-prev').disabled = ui.page === 0; $('#bb-next').disabled = ui.page === B.PAGES - 1;
    var lay = $('#bb-layouts');
    lay.innerHTML = B.LAYOUTS.map(function (L) { return '<button type="button" role="radio" aria-checked="' + (L.id === pg.layout) + '" data-id="' + L.id + '" title="' + L.label + '">' + layoutIcon(L.id) + '<small>' + L.label + '</small></button>'; }).join('');
    var isText = pg.layout === 'text';
    $('#bb-caption-label').textContent = isText ? 'Page text' : 'Caption (optional)';
    var cap = $('#bb-caption');
    cap.maxLength = isText ? B.LIMITS.text : B.LIMITS.caption; cap.rows = isText ? 4 : 2;
    cap.placeholder = isText ? 'Type a few lines for this page' : 'Add a caption for this page';
    if (document.activeElement !== cap) cap.value = pg.caption;
    cap.disabled = pg.layout === 'full';
    $('#bb-caption-note').hidden = pg.layout !== 'full';
    swatches($('#bb-page-bg'), pg.bg, function (id) { pg.bg = id; changed('page', ui.page); paintEditor(); });
    $('#bb-move-left').disabled = ui.page === 0; $('#bb-move-right').disabled = ui.page === B.PAGES - 1;
    paintSlotbar();
  }
  function paintSlotbar() {
    var bar = $('#bb-slotbar'), pg = P.pages[ui.page], s = pg.slots[ui.slot];
    if (ui.crop || !s || !s.photo) { bar.hidden = true; return; }
    var rect = B.slotRects(pg.layout, trim().w, trim().h, { caption: !!pg.caption })[ui.slot];
    var d = B.dpiFor(photoById(s.photo), rect, s.crop);
    bar.hidden = false;
    bar.innerHTML = '<div class="bb-row"><button type="button" class="btn sm" data-act="replace">Replace photo</button><button type="button" class="btn sm ghost" data-act="crop">Crop</button><button type="button" class="btn sm ghost" data-act="remove">Remove</button></div>' + lowresHtml(d);
  }
  function lowresHtml(d) { return d && d < B.LOWRES_DPI ? '<p class="bb-warnline">This photo is about ' + d + ' DPI here, so it may print a little soft (' + B.RECOMMENDED_DPI + ' DPI is recommended). You can still order it, or zoom out or use a smaller layout.</p>' : ''; }
  $('#bb-slotbar').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var pg = P.pages[ui.page];
    if (b.dataset.act === 'replace') openSheet({ page: ui.page, slot: ui.slot });
    if (b.dataset.act === 'crop') startCrop({ page: ui.page, slot: ui.slot });
    if (b.dataset.act === 'remove') { pg.slots[ui.slot].photo = null; pg.slots[ui.slot].crop = B.emptyCrop(); changed('page', ui.page); paintEditor(); }
  });
  $('#bb-page-stage').addEventListener('click', function (e) {
    if (ui.crop) return;
    var s = e.target.closest('.bb-slot'); if (!s) { ui.slot = -1; paintEditor(); return; }
    var i = Number(s.dataset.slot), slot = P.pages[ui.page].slots[i];
    if (!slot.photo) { ui.slot = i; openSheet({ page: ui.page, slot: i }); return; }
    ui.slot = ui.slot === i ? -1 : i; paintEditor();
  });
  $('#bb-layouts').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-id]'); if (!b) return;
    endCrop(); B.setLayout(P.pages[ui.page], b.dataset.id); ui.slot = -1; changed('page', ui.page); paintEditor();
  });
  $('#bb-caption').addEventListener('input', function (e) {
    var pg = P.pages[ui.page], multi = pg.layout === 'text';
    var had = !!pg.caption;
    pg.caption = B.cleanText(e.target.value, multi ? B.LIMITS.text : B.LIMITS.caption, multi);
    if (multi && /\n$/.test(e.target.value)) { /* keep typing a new line */ }
    changed('page', ui.page);
    paintInto($('#bb-page-stage'), ui.page, { interactive: true, kind: 'mid' });
    if (had !== !!pg.caption) paintSlotbar();
  });
  $('#bb-prev').onclick = function () { if (ui.page > 0) { endCrop(); ui.page--; ui.slot = -1; scrollStrip(); paintEditor(); } };
  $('#bb-next').onclick = function () { if (ui.page < B.PAGES - 1) { endCrop(); ui.page++; ui.slot = -1; scrollStrip(); paintEditor(); } };
  function movePage(d) {
    var i = ui.page, j = i + d; if (j < 0 || j >= B.PAGES) return;
    endCrop();
    var t = P.pages[i]; P.pages[i] = P.pages[j]; P.pages[j] = t; ui.page = j;
    changed(); paintStripOne(i); paintStripOne(j); scrollStrip(); paintEditor();
    toast('Moved to page ' + (j + 1));
  }
  $('#bb-move-left').onclick = function () { movePage(-1); };
  $('#bb-move-right').onclick = function () { movePage(1); };
  $('#bb-clear').onclick = function () { endCrop(); var pg = P.pages[ui.page]; pg.slots.forEach(function (s) { s.photo = null; s.crop = B.emptyCrop(); }); pg.caption = ''; ui.slot = -1; changed('page', ui.page); paintEditor(); };

  // ---------- crop: drag to move, pinch or slider to zoom ----------
  function cropTarget() {
    var c = ui.crop; if (!c) return null;
    if (c.cover) { var g = B.coverGeometry(P.front.style, trim().w, trim().h); return { obj: P.front, photo: P.front.photo, rect: g.photo, stage: $('#bb-cover-stage'), bar: $('#bb-cover-cropbar') }; }
    var pg = P.pages[c.page], rect = B.slotRects(pg.layout, trim().w, trim().h, { caption: !!pg.caption })[c.slot];
    return { obj: pg.slots[c.slot], photo: pg.slots[c.slot].photo, rect: rect, stage: $('#bb-page-stage'), bar: $('#bb-page-cropbar') };
  }
  function startCrop(c) {
    endCrop();
    ui.crop = c; var t = cropTarget(); if (!t || !t.photo) { ui.crop = null; return; }
    t.bar.hidden = false;
    t.bar.innerHTML = '<p class="bb-small"><b>Crop:</b> drag the photo to move it. Pinch or use the slider to zoom.</p><div class="bb-row"><label class="bb-zoom">Zoom <input type="range" min="1" max="' + B.MAX_ZOOM + '" step="0.01" value="' + (t.obj.crop.z || 1) + '" id="bb-zoom"></label><button type="button" class="btn sm" id="bb-crop-done">Done</button></div><div class="bb-crop-low"></div>';
    $('#bb-zoom', t.bar).oninput = function (e) { t.obj.crop.z = Number(e.target.value); applyCrop(); };
    $('#bb-crop-done', t.bar).onclick = function () { endCrop(); };
    if (c.cover) paintInto(t.stage, 'cover', { interactive: true, kind: 'mid' }); else { $('#bb-slotbar').hidden = true; paintInto(t.stage, c.page, { interactive: true, kind: 'mid' }); }
    applyCrop();
  }
  function endCrop() {
    if (!ui.crop) return;
    var c = ui.crop, t = cropTarget(); ui.crop = null;
    if (t) t.bar.hidden = true;
    changed(c.cover ? null : 'page', c.page);
    if (c.cover) paintCover(); else if (ui.view === 'pages') paintEditor();
  }
  function applyCrop() {
    var t = cropTarget(); if (!t) return;
    var ph = photoById(t.photo), s = B.cropSource(ph.w, ph.h, t.rect.w, t.rect.h, t.obj.crop);
    t.obj.crop.x = (s.sx + s.sw / 2) / ph.w; t.obj.crop.y = (s.sy + s.sh / 2) / ph.h; t.obj.crop.z = s.z;
    var img = $('.bb-slot.cropping img', t.stage) || $('.bb-slot[data-slot="' + ui.crop.slot + '"] img', t.stage);
    if (img) { img.style.width = (ph.w / s.sw * 100) + '%'; img.style.height = (ph.h / s.sh * 100) + '%'; img.style.left = (-s.sx / s.sw * 100) + '%'; img.style.top = (-s.sy / s.sh * 100) + '%'; }
    var d = B.dpiFor(ph, t.rect, t.obj.crop), low = $('.bb-crop-low', t.bar); if (low) low.innerHTML = lowresHtml(d);
    var z = $('#bb-zoom', t.bar); if (z && Math.abs(Number(z.value) - s.z) > 0.001) z.value = s.z;
    save();
  }
  var pointers = {}, pinch = null;
  function cropPointer(stage) {
    stage.addEventListener('pointerdown', function (e) {
      if (!ui.crop) return;
      var slot = e.target.closest('.bb-slot.cropping'); if (!slot) return;
      e.preventDefault(); slot.setPointerCapture && slot.setPointerCapture(e.pointerId);
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pointers);
      if (ids.length === 2) { var a = pointers[ids[0]], b = pointers[ids[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cropTarget().obj.crop.z }; }
    });
    stage.addEventListener('pointermove', function (e) {
      if (!ui.crop || !pointers[e.pointerId]) return;
      var t = cropTarget(), slot = $('.bb-slot.cropping', stage); if (!t || !slot) return;
      var prev = pointers[e.pointerId], cur = { x: e.clientX, y: e.clientY }; pointers[e.pointerId] = cur;
      var ids = Object.keys(pointers);
      if (ids.length >= 2 && pinch) { var a = pointers[ids[0]], b = pointers[ids[1]]; t.obj.crop.z = Math.max(1, Math.min(B.MAX_ZOOM, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d)); applyCrop(); return; }
      var ph = photoById(t.photo), s = B.cropSource(ph.w, ph.h, t.rect.w, t.rect.h, t.obj.crop), px = slot.getBoundingClientRect();
      t.obj.crop.x -= (cur.x - prev.x) * (s.sw / px.width) / ph.w;
      t.obj.crop.y -= (cur.y - prev.y) * (s.sh / px.height) / ph.h;
      applyCrop();
    });
    var up = function (e) { delete pointers[e.pointerId]; if (Object.keys(pointers).length < 2) pinch = null; };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', function (e) {
      if (!ui.crop || !e.target.closest('.bb-slot.cropping')) return;
      e.preventDefault(); var t = cropTarget(); t.obj.crop.z = Math.max(1, Math.min(B.MAX_ZOOM, t.obj.crop.z * (e.deltaY < 0 ? 1.06 : 1 / 1.06))); applyCrop();
    }, { passive: false });
  }
  cropPointer($('#bb-page-stage')); cropPointer($('#bb-cover-stage'));

  // ---------- Preview ----------
  var SPREADS = B.spreads();
  function paintSpread() {
    if (ui.spread >= SPREADS.length) ui.spread = SPREADS.length - 1;
    var sp = SPREADS[ui.spread], el = $('#bb-spread');
    var side = function (what, cls) {
      if (what == null) return '<div class="bb-sp-side bb-sp-none ' + cls + '"></div>';
      if (what === 'inside') return '<div class="bb-sp-side ' + cls + '"><div class="bb-page bb-inside" style="aspect-ratio:' + trim().w + ' / ' + trim().h + '"><span>Inside cover</span></div></div>';
      return '<div class="bb-sp-side ' + cls + '" data-what="' + what + '"><div class="bb-page"></div><span class="bb-sp-num">' + (what === 'cover' ? 'Front cover' : 'Page ' + what) + '</span></div>';
    };
    el.className = 'bb-spread' + (sp.right === 'cover' ? ' is-cover' : '');
    el.innerHTML = side(sp.left, 'l') + side(sp.right, 'r');
    $$('[data-what]', el).forEach(function (s) { var w = s.dataset.what; paintInto($('.bb-page', s), w === 'cover' ? 'cover' : Number(w) - 1, { kind: 'mid' }); });
    $('#bb-sp-label').textContent = sp.right === 'cover' ? 'Cover' : (typeof sp.left === 'number' ? 'Pages ' + sp.left + (typeof sp.right === 'number' ? '–' + sp.right : '') : 'Page ' + sp.right) + ' (' + ui.spread + ' of ' + (SPREADS.length - 1) + ')';
    $('#bb-sp-prev').disabled = ui.spread === 0; $('#bb-sp-next').disabled = ui.spread === SPREADS.length - 1;
    $('#bb-preview-warn').innerHTML = warningsHtml();
  }
  $('#bb-sp-prev').onclick = function () { if (ui.spread > 0) { ui.spread--; paintSpread(); } };
  $('#bb-sp-next').onclick = function () { if (ui.spread < SPREADS.length - 1) { ui.spread++; paintSpread(); } };
  (function swipe() {
    var x0 = null, el = $('#bb-spread');
    el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) (dx < 0 ? $('#bb-sp-next') : $('#bb-sp-prev')).click(); });
  })();
  document.addEventListener('keydown', function (e) {
    if (ui.view !== 'preview' || /input|textarea/i.test((e.target || {}).tagName)) return;
    if (e.key === 'ArrowRight') $('#bb-sp-next').click(); if (e.key === 'ArrowLeft') $('#bb-sp-prev').click();
  });
  function listPages(arr) { return arr.length > 12 ? arr.slice(0, 12).join(', ') + ' and ' + (arr.length - 12) + ' more' : arr.join(', '); }
  function warningsHtml() {
    var empty = B.emptyPages(P), low = B.lowResList(P), h = '';
    if (!P.front.photo && !P.front.title) h += '<p class="bb-warn">Your cover is empty. <button type="button" class="bb-link" data-go="cover">Add a cover photo or title</button></p>';
    if (empty.length) h += '<p class="bb-warn"><b>' + empty.length + ' of 60 pages ' + (empty.length === 1 ? 'has' : 'have') + ' empty spots</b> (page ' + listPages(empty) + '). Empty spots print blank. <button type="button" class="bb-link" data-page-jump="' + empty[0] + '">Go to page ' + empty[0] + '</button></p>';
    if (low.length) h += '<p class="bb-warn soft">' + low.length + ' photo' + (low.length === 1 ? '' : 's') + ' may print a little soft (' + listPages(low.map(function (l) { return l.page === 'cover' ? 'cover' : 'p. ' + l.page; })) + '). You can still order.</p>';
    return h;
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-page-jump]'); if (!b) return; ui.page = Number(b.dataset.pageJump) - 1; ui.slot = -1; go('pages'); });

  // ---------- Order ----------
  fetch('/api/config').then(function (r) { return r.json(); }).then(function (c) { ui.cfg = c; paintPay(); }).catch(function () { ui.cfg = { stripe: false, xMoneyHandle: null }; paintPay(); });
  function paintPay() {
    var c = ui.cfg || {};
    if (c.stripe) { $('#bb-pay-card').disabled = false; $('#bb-pay-apple').disabled = false; if (!$('[name=payMethod]:checked') || $('#bb-pay-venmo').checked && !ui.payTouched) $('#bb-pay-card').checked = true; }
    else { $('#bb-pay-card').closest('label').querySelector('small').textContent = 'Not available yet'; $('#bb-pay-apple').closest('label').querySelector('small').textContent = 'Not available yet'; }
    if (c.xMoneyHandle) { $('#bb-pay-xmoney').disabled = false; $('#bb-xmoney-note').textContent = '@' + c.xMoneyHandle; } else { $('#bb-pay-xmoney').disabled = true; $('#bb-xmoney-note').textContent = 'coming soon'; }
    paintPayLabel();
  }
  var payMethod = function () { return ($('[name=payMethod]:checked') || {}).value || 'venmo'; };
  function paintPayLabel() { if (ui.busy || !P) return; var m = payMethod(); $('#bb-pay').textContent = (m === 'card' || m === 'applepay') && ui.cfg && ui.cfg.stripe ? 'Pay ' + RP.money(price()) + ' & place order' : 'Place order · ' + RP.money(price()); }
  $$('[name=payMethod]').forEach(function (r) { r.addEventListener('change', function () { ui.payTouched = true; paintPayLabel(); }); });
  function paintOrder() {
    $('#bb-ord-spec').textContent = pretty(P.size) + ' · ' + P.cover + ' · ' + B.PAGES + ' pages';
    var used = Object.keys(B.usage(P)).length;
    $('#bb-ord-photos').textContent = used + ' photo' + (used === 1 ? '' : 's') + ' in your layout' + (P.front.title ? ' · “' + P.front.title + '”' : '');
    $('#bb-ord-price').textContent = RP.money(price());
    var empty = B.emptyPages(P);
    $('#bb-ord-warn').innerHTML = warningsHtml() + (empty.length ? '<label class="bb-confirm"><input type="checkbox" id="bb-empty-ok"> Print my book with ' + empty.length + ' page' + (empty.length === 1 ? '' : 's') + ' that have empty spots</label>' : '');
    paintPayLabel();
  }
  function uploadOne(id) {
    return idb('photos', 'readonly', function (st) { return st.get(id); }).then(function (rec) {
      if (!rec || !rec.file) throw new Error('A photo is missing on this device. Remove it from the book and add it again.');
      var attempt = 0;
      var tryIt = function () {
        var fd = new FormData();
        var ext = /png/i.test(rec.type) ? '.png' : '.jpg', ph = photoById(id);
        var name = (ph && ph.name ? ph.name.replace(/\.[a-z0-9]+$/i, '') : id) + ext;
        fd.append('photo', rec.file, name);
        return fetch('/api/uploads', { method: 'POST', body: fd }).then(function (r) { return r.json().then(function (j) { if (r.ok && j.id) { uploadIds[id] = j.id; return; } throw Object.assign(new Error(j.error || 'Upload failed.'), { stop: r.status === 400 || r.status === 413 }); }); })
          .catch(function (e) { if (e.stop || ++attempt >= 3) throw e; return new Promise(function (r) { setTimeout(r, 800 * attempt); }).then(tryIt); });
      };
      return tryIt();
    });
  }
  $('#bb-form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (ui.busy) return;
    var err = $('#bb-err'); err.hidden = true;
    var fail = function (m) { err.textContent = m; err.hidden = false; err.scrollIntoView({ block: 'center' }); };
    if (!$('#bb-name').value.trim() || !/^\S+@\S+\.\S+$/.test($('#bb-email').value.trim())) return fail('Please add your name and email.');
    var usedMap = B.usage(P), usedIds = B.sortedPhotos(P).map(function (p) { return p.id; }).filter(function (id) { return usedMap[id]; });
    if (!usedIds.length) return fail('Add at least one photo to your book first.');
    var ok = $('#bb-empty-ok'); if (ok && !ok.checked) return fail('Some pages have empty spots. Fill them, or tick the box to print them blank.');
    ui.busy = true; var pay = $('#bb-pay'); pay.disabled = true;
    var todo = usedIds.filter(function (id) { return !uploadIds[id]; }), done = usedIds.length - todo.length, next = 0, failed = null;
    var show = function () { pay.textContent = 'Uploading photo ' + Math.min(done + 1, usedIds.length) + ' of ' + usedIds.length + '…'; };
    show();
    var worker = function () { if (failed || next >= todo.length) return Promise.resolve(); var id = todo[next++]; return uploadOne(id).then(function () { done++; show(); }, function (x) { failed = failed || x; }).then(worker); };
    Promise.all([worker(), worker(), worker()]).then(function () {
      if (failed) throw failed;
      pay.textContent = 'Placing order…';
      var proj = JSON.parse(JSON.stringify(P));
      proj.photos = usedIds.map(function (id) { var p = photoById(id); return { id: p.id, name: p.name, w: p.w, h: p.h, taken: p.taken, added: p.added }; });
      var fd = new FormData($('#bb-form'));
      fd.set('delivery', 'pickup');
      fd.set('payMethod', payMethod());
      fd.set('uploads', JSON.stringify(usedIds.map(function (id) { return uploadIds[id]; })));
      fd.set('items', JSON.stringify([{ finish: RP.BOOK.covers[P.cover], size: P.size, qty: 1 }]));
      fd.set('bookProject', JSON.stringify(proj));
      if (P.front.title) fd.set('bookTitle', P.front.title);
      return fetch('/api/orders', { method: 'POST', body: fd }).then(function (r) { return r.json().then(function (j) { if (!r.ok) { if (/upload (expired|is missing)/i.test(j.error || '')) uploadIds = {}; throw new Error(j.error || 'Could not place the order.'); } location.href = j.redirect; }); });
    }).catch(function (x) { ui.busy = false; pay.disabled = false; paintPayLabel(); fail(x.message || 'Something went wrong. Please try again.'); });
  });

  // ---------- change tracking ----------
  function changed(scope, page) {
    save(); paintHeader();
    if (scope === 'all') { if (ui.view === 'pages') { paintStrip(); paintEditor(); } if (ui.view === 'cover') paintCover(); }
    else if (scope === 'page' && ui.view === 'pages') paintStripOne(page);
  }

  // ---------- start ----------
  B.sizesList = Object.keys(B.SIZES);
  function boot(saved) {
    P = saved && saved.v === 1 && Array.isArray(saved.pages) && saved.pages.length === B.PAGES ? saved : B.newProject(params.get('size'), params.get('cover'));
    if (!saved) { if (B.SIZES[params.get('size')]) P.size = params.get('size'); if (B.COVERS.indexOf(params.get('cover')) > -1) P.cover = params.get('cover'); }
    return idb('photos', 'readonly', function (st) { return st.getAll(); }).then(function (recs) {
      var have = {};
      (recs || []).forEach(function (r) { have[r.id] = 1; if (r.small) urls.small[r.id] = URL.createObjectURL(r.small); if (r.mid) urls.mid[r.id] = URL.createObjectURL(r.mid); });
      // a photo whose file is gone from this device is dropped from the book
      var lost = P.photos.filter(function (p) { return !have[p.id]; });
      if (lost.length && recs) { lost.forEach(function (p) { P.photos = P.photos.filter(function (x) { return x.id !== p.id; }); P.pages.forEach(function (pg) { pg.slots.forEach(function (s) { if (s.photo === p.id) s.photo = null; }); }); if (P.front.photo === p.id) P.front.photo = null; }); }
    });
  }
  var fontsReady = document.fonts && document.fonts.load ? Promise.all(B.FONTS.concat([B.BODY_FONT]).map(function (f) { return document.fonts.load(f.style + ' ' + f.weight + ' 20px "' + f.family + '"'); })).catch(function () {}) : Promise.resolve();
  idb('meta', 'readonly', function (st) { return st.get('project'); }).catch(function () { return null; }).then(boot).then(function () { return fontsReady; }).then(function () {
    paintHeader(); setSaved(P.photos.length ? 'Saved' : '');
    var h = (location.hash || '').slice(1);
    go(['photos', 'cover', 'pages', 'preview', 'order'].indexOf(h) > -1 ? h : 'photos');
    window.LumaBookBuilder = { project: function () { return P; }, state: function () { return P; }, go: go, ui: ui, ready: true, idle: function () { return addQueue; } };
    document.dispatchEvent(new Event('bookbuilder:ready'));
  });
})();

// Photo Book mode for the order form. One book per order: pick a size and cover, add up to
// about 60 photos, then pay and pick it up in West Point, UT. Photo books are pickup only.
// order.js still owns print orders; in book mode this file owns the book panels, the running
// total and the submit. The server prices the book from size and cover and never trusts this page.
(function () {
  const form = document.getElementById('f');
  const RP = window.LUMA_PRICING;
  if (!form || !RP || !RP.BOOK) return;
  const B = RP.BOOK;
  const $ = s => document.querySelector(s);
  const pretty = s => String(s).replace('x', '×');
  const covers = Object.keys(B.covers);
  const q = new URLSearchParams(location.search);
  const st = { active: q.get('type') === 'photobook', size: B.sizes[0], cover: covers[0], photos: [], busy: false, stripe: false };
  if (B.sizes.indexOf(q.get('size')) > -1) st.size = q.get('size');
  if (covers.indexOf(q.get('cover')) > -1) st.cover = q.get('cover');
  let seq = 1;
  const priceOf = (size, cover) => { const r = RP.priceBook(size, cover); return r.ok ? r.lineTotal : null; };
  const emit = name => document.dispatchEvent(new Event(name));
  const orig = {};

  fetch('/api/config').then(r => r.json()).then(c => { st.stripe = !!c.stripe; applyBar(); }).catch(() => {});

  // ---- size and cover pickers
  function paintSetup() {
    $('#bk-size-opts').innerHTML = B.sizes.map(s => `<label class="opt"><input type="radio" name="bk-size" value="${s}"${s === st.size ? ' checked' : ''}><span><b>${pretty(s)} in</b><small>Softcover ${RP.money(priceOf(s, 'Softcover'))} · Hardcover ${RP.money(priceOf(s, 'Hardcover'))}</small></span></label>`).join('');
    $('#bk-cover-opts').innerHTML = covers.map(c => `<label class="opt"><input type="radio" name="bk-cover" value="${c}"${c === st.cover ? ' checked' : ''}><span><b>${c}</b><small>${c === 'Softcover' ? '$10 less than hardcover' : 'A keepsake for the shelf'}</small></span></label>`).join('');
    $('#bk-size-opts').querySelectorAll('input').forEach(i => i.onchange = () => { st.size = i.value; paintSetup(); applyBar(); });
    $('#bk-cover-opts').querySelectorAll('input').forEach(i => i.onchange = () => { st.cover = i.value; paintSetup(); applyBar(); });
    $('#bk-sum').textContent = `${pretty(st.size)} · ${st.cover} · ${B.pages} pages`;
    $('#bk-sum-price').textContent = RP.money(priceOf(st.size, st.cover));
  }

  // ---- thumbnails: small JPEGs made one at a time so 60 big photos never sit decoded in memory
  let thumbQueue = Promise.resolve();
  function makeThumb(file) {
    return new Promise(resolve => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        try {
          const S = 200, c = document.createElement('canvas');
          c.width = c.height = S;
          const k = Math.max(S / img.naturalWidth, S / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
          c.getContext('2d').drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
          c.toBlob(b => { c.width = c.height = 0; URL.revokeObjectURL(url); resolve(b ? URL.createObjectURL(b) : ''); }, 'image/jpeg', 0.7);
        } catch (e) { URL.revokeObjectURL(url); resolve(''); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(''); };
      img.src = url;
    });
  }
  function paintPhotos() {
    const n = st.photos.length;
    $('#bk-thumbs').innerHTML = st.photos.map((p, i) => `<div class="bk-thumb" data-id="${p.id}">${p.thumb ? `<img src="${p.thumb}" alt="Photo ${i + 1}" decoding="async">` : `<span class="bk-nothumb" aria-hidden="true">Photo</span>`}<span class="bk-num">${i + 1}</span><button type="button" class="bk-rm" aria-label="Remove photo ${i + 1}">×</button></div>`).join('');
    let msg = n ? `${n} photo${n === 1 ? '' : 's'} added` : 'No photos yet';
    if (n > B.guidePhotos) msg += ` · that's more than 60. Use the note to tell us which ones matter most.`;
    $('#bk-count').textContent = msg;
    emit('lumabook:change');
    applyBar();
  }
  function addPhotos(fileList) {
    const err = $('#err');
    err.hidden = true;
    const have = new Set(st.photos.map(p => p.key));
    let skipped = 0;
    [...fileList].forEach(f => {
      const isImage = /^image\//i.test(f.type) || (!f.type && /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name));
      if (!isImage) return;
      const key = f.name + '|' + f.size + '|' + f.lastModified;
      if (have.has(key)) return;
      if (st.photos.length >= B.maxPhotos) { skipped++; return; }
      have.add(key);
      const p = { id: seq++, key, file: f, thumb: '', uploadId: '' };
      st.photos.push(p);
      thumbQueue = thumbQueue.then(() => makeThumb(f)).then(t => { p.thumb = t; if (st.photos.includes(p)) paintPhotos(); });
    });
    if (skipped) { err.textContent = `A photo book can have up to ${B.maxPhotos} photos, so ${skipped} ${skipped === 1 ? 'photo was' : 'photos were'} not added.`; err.hidden = false; }
    paintPhotos();
  }
  $('#bk-files').onchange = e => { addPhotos(e.target.files); e.target.value = ''; };
  const drop = $('#bk-drop');
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); addPhotos(e.dataTransfer.files); };
  $('#bk-thumbs').addEventListener('click', e => {
    const b = e.target.closest('.bk-rm');
    if (!b) return;
    const id = Number(b.closest('.bk-thumb').dataset.id);
    const i = st.photos.findIndex(p => p.id === id);
    if (i > -1) { const [p] = st.photos.splice(i, 1); if (p.thumb) URL.revokeObjectURL(p.thumb); paintPhotos(); }
  });

  // ---- bottom bar: total, count and the pay button
  const payMethod = () => ($('[name=payMethod]:checked') || {}).value || 'venmo';
  function setText(el, t) { if (el.textContent !== t) el.textContent = t; }
  let applying = false;
  function applyBar() {
    if (!st.active || applying) return;
    applying = true;
    try {
      const r = RP.priceBook(st.size, st.cover), n = st.photos.length;
      setText($('#count'), `${n} photo${n === 1 ? "" : "s"}`);
      setText($('#total'), r.ok ? RP.money(r.lineTotal) : '—');
      const pay = $('#pay'), m = payMethod();
      if (!st.busy) {
        setText(pay, (m === 'card' || m === 'applepay') && st.stripe ? 'Pay & place order' : 'Place order');
        pay.disabled = !n || !r.ok;
      }
      $('#bk-sum').textContent = `${pretty(st.size)} · ${st.cover} · ${B.pages} pages`;
      $('#bk-sum-price').textContent = r.ok ? RP.money(r.lineTotal) : '—';
    } finally { applying = false; }
  }
  // order.js repaints these for print orders; in book mode put the book totals back.
  const obs = new MutationObserver(() => { if (st.active && !applying) setTimeout(applyBar, 0); });
  ['#count', '#total', '#pay'].forEach(s => obs.observe($(s), { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['disabled'] }));
  document.querySelectorAll('[name=payMethod]').forEach(r => r.addEventListener('change', () => setTimeout(applyBar, 0)));

  // ---- switching between print orders and a photo book
  function setActive(on) {
    st.active = !!on;
    document.body.dataset.mode = st.active ? 'photobook' : '';
    const stepBtns = document.querySelectorAll('#stepper [data-go]');
    const h1 = $('#step1-h'), l1 = $('.step[data-step="1"] .step-lead'), h2 = $('#step2-h'), l2 = $('.step[data-step="2"] .step-lead');
    const ann = $('.ann');
    if (!orig.h1) { orig.h1 = h1.innerHTML; orig.l1 = l1.innerHTML; orig.h2 = h2.innerHTML; orig.l2 = l2.innerHTML; orig.steps = [...stepBtns].map(b => b.innerHTML); orig.ann = ann ? ann.innerHTML : ''; }
    const pickup = form.querySelector('[name=delivery][value=pickup]'), ship = form.querySelector('[name=delivery][value=shipping]');
    if (st.active) {
      h1.textContent = 'Your photo book'; l1.textContent = 'Every book has 60 pages. Pick a size and a cover, then add your photos.';
      h2.textContent = 'Add your photos'; l2.textContent = 'Upload up to about 60 photos. Add a note if the order matters.';
      ['1 · Your book', '2 · Photos', '3 · Pickup & pay'].forEach((t, i) => { if (stepBtns[i]) stepBtns[i].textContent = t; });
      if (ann) ann.textContent = 'Photo books are pickup only in West Point, UT';
      pickup.checked = true; pickup.dispatchEvent(new Event('change', { bubbles: true }));
      ship.disabled = true;
      paintSetup(); paintPhotos();
    } else {
      h1.innerHTML = orig.h1; l1.innerHTML = orig.l1; h2.innerHTML = orig.h2; l2.innerHTML = orig.l2;
      stepBtns.forEach((b, i) => { b.innerHTML = orig.steps[i]; });
      ship.disabled = false;
      if (ann) ann.innerHTML = orig.ann;
      // let order.js repaint the print totals
      if (typeof total === 'function') total();
    }
    emit('lumabook:mode'); emit('lumabook:change');
  }
  window.LumaBook = { active: () => st.active, count: () => st.photos.length, setActive, state: st };

  // ---- placing the order
  async function uploadOne(p) {
    let last;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const fd = new FormData();
        fd.append('photo', p.file, p.file.name);
        const r = await fetch('/api/uploads', { method: 'POST', body: fd });
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.id) { p.uploadId = j.id; return; }
        last = new Error(j.error || 'Upload failed.');
        if (r.status === 413 || r.status === 400) break;
      } catch (e) { last = e; }
      await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
    }
    throw new Error(`"${p.file.name}" didn't upload (${last && last.message ? last.message : 'network error'}). Your other photos are saved. Tap the button again to retry.`);
  }
  async function uploadAll() {
    const todo = st.photos.filter(p => !p.uploadId), total = st.photos.length;
    let done = 0, next = 0, failed = null;
    const show = () => { $('#pay').textContent = `Uploading ${Math.min(total - todo.length + done + 1, total)} of ${total}…`; };
    show();
    async function worker() {
      while (next < todo.length && !failed) {
        const p = todo[next++];
        try { await uploadOne(p); done++; show(); } catch (e) { failed = failed || e; }
      }
    }
    await Promise.all(Array.from({ length: Math.min(3, todo.length) }, worker));
    if (failed) throw failed;
  }
  form.addEventListener('submit', async e => {
    if (!st.active || !window.LumaSteps || LumaSteps.current() < 3) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (st.busy) return;
    const err = $('#err');
    err.hidden = true;
    if (!st.photos.length) { err.textContent = 'Please add the photos for your book.'; err.hidden = false; return; }
    st.busy = true;
    $('#pay').disabled = true;
    try {
      await uploadAll();
      $('#pay').textContent = 'Placing order…';
      const fd = new FormData(form);
      fd.set('delivery', 'pickup');
      fd.delete('address');
      fd.set('payMethod', payMethod());
      fd.set('uploads', JSON.stringify(st.photos.map(p => p.uploadId)));
      fd.set('items', JSON.stringify([{ finish: B.covers[st.cover], size: st.size, qty: 1 }]));
      const r = await fetch('/api/orders', { method: 'POST', body: fd }), j = await r.json();
      if (!r.ok) {
        if (/upload (expired|is missing)/i.test(j.error || '')) st.photos.forEach(p => { p.uploadId = ''; });
        throw new Error(j.error);
      }
      location.href = j.redirect;
    } catch (x) {
      err.textContent = x.message; err.hidden = false;
      st.busy = false; applyBar();
    }
  }, true);

  // initial state: ?type=photobook opens in book mode, otherwise it stays a print order
  if (st.active) {
    document.body.dataset.mode = 'photobook';
    const go = () => setActive(true);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }
})();

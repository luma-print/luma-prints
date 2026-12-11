// Photo book builder: layout data and validation, the print-ready PDFs, server orders built from
// a layout, and a browser run that builds a small book and orders it.
// No real orders or payments: a local server with no Stripe key and a temp data folder.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-builder-'));
process.env.DATA_DIR = dir;
process.env.PORT = '0';
process.env.SHIPPING_FEE = '5.00';
for (const k of ['STRIPE_SECRET_KEY', 'STRIPE_SECRET_KEY_ENC', 'BREVO_API_KEY', 'SMTP_HOST', 'SMTP_USER']) delete process.env[k];
process.env.ADMIN_PASSWORD = 'test-only-admin';

const { PDFDocument, PDFName } = require('pdf-lib');
const B = require('../public/book-layouts.js');
const RP = require('../public/pricing.js');
const { renderBook, orientMatrix } = require('../book-pdf.js');
const { app } = require('../server');

const FIX = path.join(__dirname, 'fixtures', 'book');
const fix = f => path.join(FIX, f);
const PHOTOS = ['photo1.jpg', 'photo2.jpg', 'photo3.jpg', 'photo4.jpg', 'photo5.jpg', 'photo6.jpg'];

let server, base;
test.before(async () => {
  server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => { if (server) await new Promise(r => server.close(r)); });

function project(size, cover, n, extra) {
  const P = B.newProject(size, cover);
  P.photos = Array.from({ length: n }, (_, i) => ({ id: 'ph' + i, name: `p${i}.jpg`, w: i % 3 ? 1200 : 900, h: i % 3 ? 900 : 1200, taken: null, added: i }));
  B.autoFill(P);
  return Object.assign(P, extra || {});
}
const ids = P => P.photos.map(p => p.id);
// every xref entry must point at its own "N 0 obj" (the JPEGs are streamed in after layout)
function assertXref(bytes) {
  const b = Buffer.from(bytes), sx = b.lastIndexOf('startxref');
  const x = Number(b.subarray(sx + 9, b.indexOf('%%EOF', sx)).toString('latin1').trim());
  assert.equal(b.subarray(x, x + 4).toString('latin1'), 'xref');
  const lines = b.subarray(x, b.indexOf('trailer', x)).toString('latin1').split('\n');
  const [start, n] = lines[1].split(' ').map(Number);
  for (let i = 0; i < n; i++) {
    const m = lines[2 + i].match(/^(\d{10}) (\d{5}) ([nf])/);
    if (m[3] === 'n') assert.equal(b.subarray(+m[1], +m[1] + 12).toString('latin1').split(' obj')[0], `${start + i} 0`, 'xref entry ' + (start + i));
  }
}
const boxOf = (page, name) => { const a = page.node.get(PDFName.of(name)); return a ? a.asArray().map(n => n.asNumber()) : null; };

// ---------- layout data ----------
test('every layout has the right number of slots, inside the page, and the text page has none', () => {
  const want = { one: 1, full: 1, 'two-cols': 2, 'two-rows': 2, 'three-left': 3, 'three-top': 3, four: 4, text: 0 };
  assert.deepEqual(Object.fromEntries(B.LAYOUTS.map(l => [l.id, l.slots])), want);
  for (const size of Object.keys(B.SIZES)) {
    const { w, h } = B.SIZES[size];
    for (const l of B.LAYOUTS) for (const cap of [false, true]) {
      const rects = B.slotRects(l.id, w, h, { caption: cap });
      assert.equal(rects.length, l.slots, l.id);
      for (const r of rects) {
        assert.ok(r.w > 0 && r.h > 0, l.id);
        if (l.id === 'full') { assert.ok(r.x <= -B.BLEED + 1e-9 && r.y <= -B.BLEED + 1e-9 && r.x + r.w >= w + B.BLEED - 1e-9, 'full bleed covers the bleed'); continue; }
        assert.ok(r.x >= B.SAFE - 1e-9 && r.y >= B.SAFE - 1e-9 && r.x + r.w <= w - B.SAFE + 1e-9 && r.y + r.h <= h - B.SAFE + 1e-9, `${size} ${l.id} stays inside the safe area`);
      }
    }
  }
});

test('a new book always has 60 pages and the spreads run cover, inside+1, 2-3 … 60+inside', () => {
  for (const size of Object.keys(B.SIZES)) assert.equal(B.newProject(size, 'Hardcover').pages.length, 60);
  const sp = B.spreads();
  assert.deepEqual(sp[0], { left: null, right: 'cover' });
  assert.deepEqual(sp[1], { left: 'inside', right: 1 });
  assert.deepEqual(sp[2], { left: 2, right: 3 });
  assert.deepEqual(sp[sp.length - 1], { left: 60, right: 'inside' });
  assert.equal(sp.length, 32);
});

test('auto-fill puts every photo in the book, at most 4 per page, and the first photo on the cover', () => {
  for (const n of [1, 24, 60, 72, 120]) {
    const P = project('7.5x8', 'Hardcover', n);
    const used = B.usage(P);
    assert.equal(Object.keys(used).length, n, n + ' photos all used');
    assert.equal(P.front.photo, 'ph0');
    assert.equal(P.pages.length, 60);
    for (const pg of P.pages) assert.ok(pg.slots.length <= 4);
    assert.equal(B.emptyPages(P).length, Math.max(0, 60 - n), n + ' photos');
    assert.equal(B.validateProject(P, { photoIds: ids(P) }).ok, true);
  }
});

test('sort by date taken uses EXIF dates; photos with no date keep their added order at the end', () => {
  const P = B.newProject('6x6', 'Hardcover');
  P.photos = [{ id: 'a', added: 0, taken: '2026-11-20T09:00:00' }, { id: 'b', added: 1, taken: null }, { id: 'c', added: 2, taken: '2026-11-02T09:00:00' }].map(p => Object.assign({ name: 'x', w: 10, h: 10 }, p));
  P.sort = 'added'; assert.deepEqual(B.sortedPhotos(P).map(p => p.id), ['a', 'b', 'c']);
  P.sort = 'date'; assert.deepEqual(B.sortedPhotos(P).map(p => p.id), ['c', 'a', 'b']);
  const exif = B.readExif(fs.readFileSync(fix('photo1.jpg')));
  assert.equal(exif.taken, '2026-11-20T09:00:00');
  assert.equal(B.readExif(fs.readFileSync(fix('rotated6.jpg'))).orientation, 6);
});

test('crop and DPI: a cropped area never leaves the photo, and small photos are flagged low-res', () => {
  for (const crop of [{ x: 0, y: 0, z: 1 }, { x: 1, y: 1, z: 4 }, { x: 0.5, y: 0.5, z: 2.5 }, { x: -5, y: 9, z: 99 }]) {
    const s = B.cropSource(4032, 3024, 3, 4, crop);
    assert.ok(s.sx >= 0 && s.sy >= 0 && s.sx + s.sw <= 4032 + 1e-6 && s.sy + s.sh <= 3024 + 1e-6, JSON.stringify(crop));
    assert.ok(Math.abs(s.sw / s.sh - 3 / 4) < 1e-6);
  }
  const rect = { x: 0, y: 0, w: 7, h: 7 };
  assert.ok(B.dpiFor({ w: 4032, h: 3024 }, rect, B.emptyCrop()) >= 300);
  assert.ok(B.dpiFor({ w: 800, h: 600 }, rect, B.emptyCrop()) < B.LOWRES_DPI);
  const P = project('10x10', 'Hardcover', 2); P.photos[1].w = 640; P.photos[1].h = 480;
  assert.ok(B.lowResList(P).length >= 1);
});

test('validation rejects bad layouts and cleans text', () => {
  const ok = project('6x6', 'Softcover', 5);
  const bad = (mut, re) => { const P = JSON.parse(JSON.stringify(ok)); mut(P); const v = B.validateProject(P, { photoIds: ids(ok) }); assert.equal(v.ok, false, String(re)); assert.match(v.errors.join(' '), re); };
  bad(P => P.pages.pop(), /60 pages/);
  bad(P => P.pages.push(B.blankPage()), /60 pages/);
  bad(P => { P.pages[3].layout = 'collage9'; }, /layout/i);
  bad(P => { P.pages[3].slots.push({ photo: null, crop: B.emptyCrop() }); }, /slot/i);
  bad(P => { P.pages[0].slots[0].photo = 'not-uploaded'; }, /photo/i);
  bad(P => { P.size = '8x8'; }, /size/i);
  bad(P => { P.pages.forEach(pg => pg.slots.forEach(s => { s.photo = null; })); P.front.photo = null; }, /photo/i);
  assert.equal(B.validateProject('nope', { photoIds: [] }).ok, false);
  const P = JSON.parse(JSON.stringify(ok));
  P.front.title = '<script>alert(1)</script> Our December 🎄';
  P.pages[2].caption = 'x'.repeat(500);
  P.pages[4].crop = 'x'; P.pages[4].slots[0].crop = { x: 9, y: -3, z: 50 };
  const v = B.validateProject(P, { photoIds: ids(ok) });
  assert.equal(v.ok, true, v.errors && v.errors.join(' '));
  assert.doesNotMatch(v.project.front.title, /[<>]/);
  assert.ok(v.project.front.title.length <= B.LIMITS.title);
  assert.ok(v.project.pages[2].caption.length <= B.LIMITS.caption);
  assert.deepEqual(v.project.pages[4].slots[0].crop, { x: 1, y: 0, z: B.MAX_ZOOM });
});

test('book prices are unchanged: hardcover 35/50/95, softcover $10 less, one book per order', () => {
  assert.deepEqual(Object.keys(B.SIZES), RP.BOOK.sizes);
  assert.deepEqual(B.COVERS, Object.keys(RP.BOOK.covers));
  const want = { '6x6': [35, 25], '7.5x8': [50, 40], '10x10': [95, 85] };
  for (const [size, [h, s]] of Object.entries(want)) {
    assert.equal(RP.priceBook(size, 'Hardcover').lineTotal, h);
    assert.equal(RP.priceBook(size, 'Softcover').lineTotal, s);
  }
});

// ---------- PDFs ----------
const photoFiles = P => Object.fromEntries(P.photos.map((p, i) => [p.id, fix(PHOTOS[i % PHOTOS.length])]));

test('the PDFs: 1-page cover + 60-page interior, trim + 0.125 in bleed for all three sizes', { timeout: 60000 }, async () => {
  for (const size of Object.keys(B.SIZES)) {
    const P = project(size, 'Hardcover', 9);
    P.front.title = 'Our December'; P.front.subtitle = '2026';
    P.pages[5].caption = 'First snow'; B.setLayout(P.pages[10], 'text'); P.pages[10].caption = 'A page of words.';
    const r = await renderBook(P, photoFiles(P), { orderId: 'LP-TEST' });
    assertXref(r.cover); assertXref(r.interior);
    const { w, h } = B.SIZES[size];
    assert.deepEqual(r.pageSize, { w: w + 0.25, h: h + 0.25 });
    const cover = await PDFDocument.load(r.cover, { updateMetadata: false }), inner = await PDFDocument.load(r.interior, { updateMetadata: false });
    assert.equal(cover.getPageCount(), 1);
    assert.equal(inner.getPageCount(), 60);
    for (const pg of [cover.getPage(0), inner.getPage(0), inner.getPage(59)]) {
      const s = pg.getSize();
      assert.ok(Math.abs(s.width - (w + 0.25) * 72) < 0.01 && Math.abs(s.height - (h + 0.25) * 72) < 0.01, `${size} page size`);
      assert.deepEqual(boxOf(pg, 'TrimBox').map(n => +n.toFixed(2)), [9, 9, +(9 + w * 72).toFixed(2), +(9 + h * 72).toFixed(2)]);
      assert.deepEqual(boxOf(pg, 'BleedBox').map(n => +n.toFixed(2)), [0, 0, +((w + 0.25) * 72).toFixed(2), +((h + 0.25) * 72).toFixed(2)]);
    }
    assert.equal(inner.getProducer(), 'Luma Prints');
    assert.ok(!inner.getAuthor());
  }
});

test('the PDF embeds the original photo bytes (full resolution, not a preview)', async () => {
  const P = project('6x6', 'Softcover', 1);
  const r = await renderBook(P, { ph0: fix('photo2.jpg') }, {});
  const orig = fs.readFileSync(fix('photo2.jpg'));
  // the JPEG data stream goes into the PDF unchanged
  const probe = orig.subarray(orig.length - 400, orig.length - 2);
  assert.ok(Buffer.from(r.interior).indexOf(probe) > -1, 'original JPEG bytes in the interior PDF');
});

test('EXIF orientation: a sideways phone photo prints upright', async t => {
  assert.deepEqual(orientMatrix(1, 10, 20, 30, 40), [30, 0, 0, 40, 10, 20]);
  assert.deepEqual(orientMatrix(6, 0, 0, 30, 40), [0, -40, 30, 0, 0, 40]);
  let hasPoppler = true; try { execFileSync('pdftoppm', ['-v'], { stdio: 'ignore' }); } catch { hasPoppler = false; }
  if (!hasPoppler) { t.skip('pdftoppm not installed; matrix checked only'); return; }
  // rotated6.jpg is stored 800x600 with a red band on its stored LEFT; shown upright, the band is on TOP
  const P = B.newProject('6x6', 'Hardcover');
  P.photos = [{ id: 'r', name: 'r.jpg', w: 600, h: 800, taken: null, added: 0 }];
  B.setLayout(P.pages[0], 'full'); P.pages[0].slots[0].photo = 'r'; P.front.photo = 'r';
  const r = await renderBook(P, { r: fix('rotated6.jpg') }, {});
  const pdf = path.join(dir, 'rot.pdf'); fs.writeFileSync(pdf, r.interior);
  const ppm = execFileSync('pdftoppm', ['-r', '20', '-f', '1', '-l', '1', pdf]);
  // parse the binary PPM header: P6\n<w> <h>\n255\n
  const head = ppm.subarray(0, 40).toString('latin1').match(/^P6\s+(\d+)\s+(\d+)\s+255\s/);
  const W = +head[1], off = head[0].length;
  const px = (x, y) => { const i = off + (y * W + x) * 3; return [ppm[i], ppm[i + 1], ppm[i + 2]]; };
  const H = +head[2], top = px(W >> 1, Math.round(H * 0.08)), bottom = px(W >> 1, Math.round(H * 0.9));
  assert.ok(top[0] > 150 && top[1] < 90, 'red band on top: ' + top);
  assert.ok(bottom[0] > 200 && bottom[1] > 200, 'white below: ' + bottom);
});

// ---------- server orders from a layout ----------
async function stage(file) {
  const fd = new FormData();
  fd.append('photo', new Blob([fs.readFileSync(fix(file))], { type: /png$/.test(file) ? 'image/png' : 'image/jpeg' }), file);
  const res = await fetch(base + '/api/uploads', { method: 'POST', body: fd });
  const j = await res.json(); assert.equal(res.status, 200, JSON.stringify(j));
  return j.id;
}
async function orderBook(P, files, extra = {}) {
  const ups = [];
  for (const f of files) ups.push(await stage(f));
  const fd = new FormData();
  fd.set('name', 'QA Builder'); fd.set('email', 'qa-builder@example.com');
  fd.set('delivery', extra.delivery || 'pickup'); if (extra.address) fd.set('address', extra.address);
  fd.set('payMethod', 'venmo');
  fd.set('uploads', JSON.stringify(ups));
  fd.set('items', JSON.stringify(extra.items || [{ finish: RP.BOOK.covers[P.cover], size: P.size, qty: 1 }]));
  fd.set('bookProject', JSON.stringify(P));
  const res = await fetch(base + '/api/orders', { method: 'POST', body: fd });
  return { status: res.status, json: await res.json() };
}
const saved = id => JSON.parse(fs.readFileSync(path.join(dir, 'orders', id + '.json'), 'utf8'));
const idFrom = json => decodeURIComponent(String(json.redirect).match(/order=([^&]+)/)[1]);

test('a builder order: server price, pickup forced, print-ready PDFs saved with the order files', { timeout: 60000 }, async () => {
  const P = project('7.5x8', 'Softcover', 6);
  P.front.title = 'Our December';
  const { status, json } = await orderBook(P, PHOTOS, { delivery: 'shipping', address: '1 Test St', items: [{ finish: 'photobook_soft', size: '7.5x8', qty: 4, unit: 0.01, lineTotal: 0.04 }] });
  assert.equal(status, 200, JSON.stringify(json));
  const o = saved(idFrom(json));
  assert.equal(o.total, 40);
  assert.equal(o.delivery, 'pickup');
  assert.equal(o.shipping, 0);
  const line = o.items[0];
  assert.equal(line.builder, true);
  assert.equal(line.qty, 1);
  assert.equal(line.bookTitle, 'Our December');
  assert.equal(line.layout.pages.length, 60);
  assert.equal(line.printFiles.length, 2);
  assert.deepEqual(line.printFiles.map(f => f.part), ['cover', 'interior']);
  for (const f of line.printFiles) {
    assert.match(f.originalName, /_7\.5x8_Softcover_60p_(cover|interior)_trim\+bleed\.pdf$/);
    assert.equal(f.pageWidthIn, 7.75); assert.equal(f.pageHeightIn, 8.25);
    const doc = await PDFDocument.load(fs.readFileSync(path.join(dir, 'uploads', f.file)));
    assert.equal(doc.getPageCount(), f.part === 'cover' ? 1 : 60);
  }
  // the PDFs are listed first in the order's files, marked print-ready
  assert.match(o.files[0].attachmentName, /^PRINT-READY_/);
  assert.match(o.files[1].attachmentName, /^PRINT-READY_/);
  assert.ok(o.files.length >= 2 + 6);
  // admin can download the layout and regenerate the PDFs
  const auth = { Authorization: 'Basic ' + Buffer.from('admin:test-only-admin').toString('base64') };
  const lay = await fetch(`${base}/admin/orders/${o.id}/layout.json`, { headers: auth });
  assert.equal(lay.status, 200);
  assert.equal((await lay.json()).pages.length, 60);
  const regen = await fetch(`${base}/admin/orders/${o.id}/book-pdf`, { method: 'POST', headers: auth, redirect: 'manual' });
  assert.ok([200, 302, 303].includes(regen.status), 'regenerate ' + regen.status);
  assert.equal((saved(o.id).items[0].printFiles || []).length, 2, saved(o.id).items[0].printError);
});

test('a builder order is rejected when the layout and the ordered size, cover or photos disagree', async () => {
  const P = project('6x6', 'Hardcover', 3);
  let r = await orderBook(P, PHOTOS.slice(0, 3), { items: [{ finish: 'photobook_hard', size: '10x10', qty: 1 }] });
  assert.equal(r.status, 400); assert.match(r.json.error, /size or cover/);
  r = await orderBook(P, PHOTOS.slice(0, 3), { items: [{ finish: 'photobook_soft', size: '6x6', qty: 1 }] });
  assert.equal(r.status, 400); assert.match(r.json.error, /size or cover/);
  r = await orderBook(P, PHOTOS.slice(0, 2));
  assert.equal(r.status, 400); assert.match(r.json.error, /do not match/);
  const Q = JSON.parse(JSON.stringify(P)); Q.pages.pop();
  r = await orderBook(Q, PHOTOS.slice(0, 3));
  assert.equal(r.status, 400); assert.match(r.json.error, /60 pages/);
});

test('the builder page is served, linked from Photo Books, and in the sitemap', async () => {
  const html = await (await fetch(base + '/book-builder.html')).text();
  assert.match(html, /id="bb-files"/);
  assert.match(html, /book-layouts\.js/);
  assert.doesNotMatch(html, /Guerrero/i);
  const pb = await (await fetch(base + '/photo-books.html')).text();
  assert.match(pb, /class="btn" href="book-builder\.html"/);
  assert.match(pb, /href="order\.html\?type=photobook"/, 'simple upload path kept');
  assert.match(await (await fetch(base + '/sitemap.xml')).text(), /book-builder\.html/);
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'public', 'fonts', 'book')).filter(f => f.endsWith('.ttf'))) {
    assert.equal((await fetch(base + '/fonts/book/' + f)).status, 200, f);
  }
});

// ---------- browser ----------
test('browser: build a small book (add photos, auto-fill, cover title, preview) and order it', { timeout: 180000 }, async t => {
  if (!process.env.CHROME_PATH) { t.skip('set CHROME_PATH to run the browser check'); return; }
  const puppeteer = require('puppeteer-core');
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const page = await browser.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => d.accept());
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await page.goto(`${base}/book-builder.html?size=6x6&cover=Softcover`, { waitUntil: 'networkidle0' });
    await page.waitForFunction(() => window.LumaBookBuilder && window.LumaBookBuilder.ready);
    assert.equal(await page.$eval('#bb-price', e => e.textContent), '$25.00');
    await page.click('#bb-sizes button[data-id="7.5x8"]');
    await page.click('#bb-covers button[data-id="Hardcover"]');
    assert.equal(await page.$eval('#bb-price', e => e.textContent), '$50.00');
    await (await page.$('#bb-files')).uploadFile(...PHOTOS.map(fix), fix('rotated6.jpg'));
    await page.waitForFunction(() => window.LumaBookBuilder.state().photos.length === 7, { timeout: 60000 });
    await page.evaluate(() => window.LumaBookBuilder.idle());
    // the rotated photo is measured upright (portrait)
    const rot = await page.evaluate(() => window.LumaBookBuilder.state().photos.find(p => /rotated6/.test(p.name)));
    assert.deepEqual([rot.w, rot.h], [600, 800]);
    await page.click('#bb-sort button[data-sort=date]');
    await page.click('#bb-autofill');
    await page.waitForSelector('[data-view=pages].on');
    assert.equal(await page.$$eval('#bb-strip .bb-thumb', a => a.length), 60);
    // change page 2 to the 2-photo layout and add a caption
    await page.click('#bb-strip .bb-thumb[data-page="1"]');
    await page.click('#bb-layouts button[data-id="two-cols"]');
    assert.equal(await page.$$eval('#bb-page-stage .bb-slot', a => a.length), 2);
    await page.type('#bb-caption', 'Snow day');
    // cover
    await page.click('#bb-tabs button[data-view=cover]');
    await page.type('#bb-title', 'Our December');
    await page.type('#bb-subtitle', '2026');
    assert.match(await page.$eval('#bb-cover-stage', e => e.textContent), /Our December/);
    // preview: cover first, then flip
    await page.click('#bb-tabs button[data-view=preview]');
    assert.match(await page.$eval('#bb-sp-label', e => e.textContent), /Cover/);
    await page.click('#bb-sp-next');
    assert.equal(await page.$$eval('#bb-spread .bb-page', a => a.length), 2);
    assert.match(await page.$eval('#bb-preview-warn', e => e.textContent), /empty/i);
    // autosave survives a reload
    await new Promise(r => setTimeout(r, 600));
    await page.reload({ waitUntil: 'networkidle0' });
    await page.waitForFunction(() => window.LumaBookBuilder && window.LumaBookBuilder.ready);
    const kept = await page.evaluate(() => { const P = window.LumaBookBuilder.state(); return { n: P.photos.length, title: P.front.title, cap: P.pages[1].caption, size: P.size }; });
    assert.deepEqual(kept, { n: 7, title: 'Our December', cap: 'Snow day', size: '7.5x8' });
    // order
    await page.evaluate(() => window.LumaBookBuilder.go('order'));
    assert.equal(await page.$eval('#bb-ord-price', e => e.textContent), '$50.00');
    await page.type('#bb-name', 'QA Builder Browser');
    await page.type('#bb-email', 'qa-builder-browser@example.com');
    await page.click('#bb-pay-venmo');
    // empty pages must be confirmed first
    await page.click('#bb-pay');
    await page.waitForFunction(() => !document.querySelector('#bb-err').hidden);
    await page.click('#bb-empty-ok');
    const before = fs.readdirSync(path.join(dir, 'orders'));
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 60000 }), page.click('#bb-pay')]);
    assert.match(page.url(), /success\.html\?order=/);
    const added = fs.readdirSync(path.join(dir, 'orders')).filter(f => !before.includes(f));
    assert.equal(added.length, 1);
    const o = JSON.parse(fs.readFileSync(path.join(dir, 'orders', added[0]), 'utf8'));
    assert.equal(o.total, 50); assert.equal(o.delivery, 'pickup');
    const line = o.items[0];
    assert.equal(line.builder, true); assert.equal(line.size, '7.5x8'); assert.equal(line.cover, 'Hardcover');
    assert.equal(line.photoCount, 7);
    assert.equal(line.layout.front.title, 'Our December');
    assert.equal(line.layout.pages[1].layout, 'two-cols');
    assert.equal(line.layout.pages[1].caption, 'Snow day');
    assert.equal(line.printFiles.length, 2);
    const inner = await PDFDocument.load(fs.readFileSync(path.join(dir, 'uploads', line.printFiles[1].file)));
    assert.equal(inner.getPageCount(), 60);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});

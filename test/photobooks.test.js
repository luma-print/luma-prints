// Photo books: prices, the one-book / pickup-only rules, and the order form.
// No real orders or payments: local demo server (no Stripe key) and a temp data folder.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-books-'));
process.env.DATA_DIR = dir;
process.env.SHIPPING_FEE = '5.00';
process.env.PORT = '0';
for (const k of ['STRIPE_SECRET_KEY', 'STRIPE_SECRET_KEY_ENC', 'BREVO_API_KEY', 'SMTP_HOST', 'SMTP_USER']) delete process.env[k];
process.env.FILES_CONFIRM_TOKEN = 'test-only-confirm-token';
process.env.ADMIN_PASSWORD = 'test-only-admin';

const PRICES = require('../public/prices.js');
const RP = require('../public/pricing.js');
const { app, stripeLineItems, photoGroups, summary, cleanupStaged } = require('../server');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

const HARD = { '6x6': 35, '7.5x8': 50, '10x10': 95 };
const SOFT = { '6x6': 25, '7.5x8': 40, '10x10': 85 };

let server, base;
test.before(async () => {
  server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => { if (server) await new Promise(r => server.close(r)); });

async function postBook({ photos = 3, items, extra = {}, names } = {}) {
  const fd = new FormData();
  fd.set('name', 'QA Book');
  fd.set('email', 'qa-book@example.com');
  fd.set('delivery', extra.delivery || 'pickup');
  if (extra.address) fd.set('address', extra.address);
  fd.set('payMethod', extra.payMethod || 'venmo');
  if (extra.bookTitle != null) fd.set('bookTitle', extra.bookTitle);
  if (extra.bookNote != null) fd.set('bookNote', extra.bookNote);
  for (let i = 0; i < photos; i++) fd.append('photos', new Blob([PNG], { type: 'image/png' }), (names && names[i]) || `p${String(i + 1).padStart(2, '0')}.png`);
  fd.set('items', JSON.stringify(items || [{ finish: 'photobook_hard', size: '6x6', qty: 1 }]));
  const res = await fetch(base + '/api/orders', { method: 'POST', body: fd });
  return { status: res.status, json: await res.json() };
}
const saved = id => JSON.parse(fs.readFileSync(path.join(dir, 'orders', id + '.json'), 'utf8'));
const idFrom = json => { const m = String(json.redirect || '').match(/order=([^&]+)/); assert.ok(m, 'order id in redirect'); return decodeURIComponent(m[1]); };

test('book prices are exactly Moroni\'s numbers: hardcover 35/50/95, softcover $10 less', () => {
  for (const size of Object.keys(HARD)) {
    const h = RP.priceBook(size, 'Hardcover'), s = RP.priceBook(size, 'Softcover');
    assert.equal(h.ok, true); assert.equal(s.ok, true);
    assert.equal(h.lineTotal, HARD[size]);
    assert.equal(s.lineTotal, SOFT[size]);
    assert.equal(h.lineTotal - s.lineTotal, 10);
    assert.equal(h.qty, 1);
  }
  assert.deepEqual(RP.BOOK.sizes, ['6x6', '7.5x8', '10x10']);
  assert.equal(RP.BOOK.pages, 60);
});

test('book pricing rejects unknown sizes and covers, and more than one book per line', () => {
  assert.equal(RP.priceBook('8x8', 'Hardcover').ok, false);
  assert.equal(RP.priceBook('6x6', 'Spiral').ok, false);
  assert.equal(RP.priceBook('6x6', '__proto__').ok, false);
  assert.equal(RP.priceOrderItem({ finish: 'photobook_hard', size: '6x6', qty: 2 }).ok, false);
  assert.equal(RP.priceOrderItem({ finish: 'photobook_soft', size: '6x6', qty: 0 }).ok, false);
});

test('adding books did not change any print, invitation or flyer price', () => {
  assert.equal(Object.keys(PRICES.standard.sizes).length, 21);
  assert.equal(RP.priceOrderItem({ finish: 'standard', size: '4x6', qty: 1 }).lineTotal, 0.69);
  assert.equal(RP.priceOrderItem({ finish: 'invitations_matte', size: '5x7 (Pack of 25)', qty: 1 }).lineTotal, 18);
});

test('the server prices a book from size and cover and ignores the client price and quantity', async () => {
  const { status, json } = await postBook({ items: [{ finish: 'photobook_hard', size: '7.5x8', qty: 5, unit: 0.01, lineTotal: 0.05 }] });
  assert.equal(status, 200, JSON.stringify(json));
  const o = saved(idFrom(json));
  assert.equal(o.items.length, 1);
  assert.equal(o.items[0].qty, 1);
  assert.equal(o.items[0].unit, 50);
  assert.equal(o.items[0].lineTotal, 50);
  assert.equal(o.items[0].cover, 'Hardcover');
  assert.equal(o.items[0].pages, 60);
  assert.equal(o.subtotal, 50);
  assert.equal(o.total, 50);
});

test('every size and cover charges the right total', async () => {
  for (const [size, price] of Object.entries(SOFT)) {
    const { status, json } = await postBook({ photos: 1, items: [{ finish: 'photobook_soft', size, qty: 1 }] });
    assert.equal(status, 200, JSON.stringify(json));
    const o = saved(idFrom(json));
    assert.equal(o.total, price);
    assert.equal(o.items[0].cover, 'Softcover');
  }
  for (const [size, price] of Object.entries(HARD)) {
    const { status, json } = await postBook({ photos: 1, items: [{ finish: 'photobook_hard', size, qty: 1 }] });
    assert.equal(status, 200, JSON.stringify(json));
    assert.equal(saved(idFrom(json)).total, price);
  }
});

test('photo books are pickup only: shipping is ignored, no address is kept, no shipping fee is charged', async () => {
  const { status, json } = await postBook({ extra: { delivery: 'shipping', address: '123 Example St, Somewhere' }, items: [{ finish: 'photobook_hard', size: '10x10', qty: 1 }] });
  assert.equal(status, 200, JSON.stringify(json));
  const o = saved(idFrom(json));
  assert.equal(o.delivery, 'pickup');
  assert.equal(o.address, '');
  assert.equal(o.shipping, 0);
  assert.equal(o.total, 95);
  assert.match(summary(o), /Delivery: PICKUP/);
  assert.doesNotMatch(summary(o), /SHIPPING/);
  const li = stripeLineItems(o.items, o.shipping);
  assert.equal(li.length, 1);
  assert.equal(li.some(x => /shipping/i.test(x.price_data.product_data.name)), false);
});

test('shipping with no address does not block a book order (it is pickup anyway)', async () => {
  const { status, json } = await postBook({ extra: { delivery: 'shipping' } });
  assert.equal(status, 200, JSON.stringify(json));
  assert.equal(saved(idFrom(json)).delivery, 'pickup');
});

test('print orders still ship for the flat fee (books did not change shipping)', async () => {
  const fd = new FormData();
  fd.set('name', 'QA'); fd.set('email', 'qa@example.com'); fd.set('delivery', 'shipping'); fd.set('address', '1 Test Way'); fd.set('payMethod', 'venmo');
  fd.append('photos', new Blob([PNG], { type: 'image/png' }), 'a.png');
  fd.set('items', JSON.stringify([{ finish: 'standard', size: '4x6', qty: 1 }]));
  const res = await fetch(base + '/api/orders', { method: 'POST', body: fd }), json = await res.json();
  const o = saved(idFrom(json));
  assert.equal(o.delivery, 'shipping');
  assert.equal(o.shipping, 5);
});

test('a book keeps all its photos in order, with title and note, and they show up in the file manifest', async () => {
  const { status, json } = await postBook({ photos: 60, extra: { bookTitle: '  December   2026 ', bookNote: 'Birthday photos first.\nCaption #3 "Day one"' } });
  assert.equal(status, 200, JSON.stringify(json));
  const o = saved(idFrom(json));
  const line = o.items[0];
  assert.equal(line.photoCount, 60);
  assert.equal(line.bookFiles.length, 59);
  assert.equal(line.bookTitle, 'December 2026');
  assert.match(line.bookNote, /Birthday photos first\./);
  assert.equal(o.files.length, 60);
  const groups = photoGroups(o.items);
  assert.equal(groups.length, 60);
  assert.deepEqual(groups.map(g => g.photo), Array.from({ length: 60 }, (_, i) => i + 1));
  assert.equal(groups[0].originalName, 'p01.png');
  assert.equal(groups[59].originalName, 'p60.png');
  assert.match(o.files[0].attachmentName, /^PHOTOBOOK_6x6_Hardcover_photo01_p01\.png$/);
  assert.match(summary(o), /PHOTO BOOK · 6×6 Hardcover · 60 pages · 60 photos/);
  assert.match(summary(o), /title: December 2026/);
});

test('uploaded book photos are kept by the abandoned-upload cleanup', async () => {
  const { json } = await postBook({ photos: 4 });
  const o = saved(idFrom(json));
  cleanupStaged();
  for (const f of o.files) assert.equal(fs.existsSync(path.join(dir, 'uploads', f.file)), true);
});

test('book orders reject: no photos, too many photos, PDFs, mixed carts, and bad sizes', async () => {
  const none = await postBook({ photos: 0 });
  assert.equal(none.status, 400);
  const many = await postBook({ photos: RP.BOOK.maxPhotos + 1 });
  assert.equal(many.status, 400);
  assert.match(many.json.error, /up to 80 photos/);
  const pdf = await postBook({ photos: 2, names: ['a.png', 'b.pdf'] });
  assert.equal(pdf.status, 400);
  const mixed = await postBook({ photos: 2, items: [{ finish: 'photobook_hard', size: '6x6', qty: 1, fileIndex: 0 }, { finish: 'standard', size: '4x6', qty: 1, fileIndex: 1 }] });
  assert.equal(mixed.status, 400);
  const twoBooks = await postBook({ photos: 2, items: [{ finish: 'photobook_hard', size: '6x6' }, { finish: 'photobook_soft', size: '6x6' }] });
  assert.equal(twoBooks.status, 400);
  const badSize = await postBook({ items: [{ finish: 'photobook_hard', size: '8x8', qty: 1 }] });
  assert.equal(badSize.status, 400);
  assert.match(badSize.json.error, /Invalid size/);
});

test('the Photo Books page, nav and sitemap are wired up, and the FAQ prices match prices.js', async () => {
  const page = await (await fetch(base + '/photo-books.html')).text();
  assert.match(page, /Photo Books/);
  const faq = page.slice(page.indexOf('id="faq"'));
  const stated = [...faq.matchAll(/\$(\d+)/g)].map(m => Number(m[1]));
  for (const p of [...Object.values(HARD), ...Object.values(SOFT)]) assert.ok(stated.includes(p), 'FAQ should state $' + p);
  assert.match(faq, /60 pages/);
  assert.match(faq, /pickup only/i);
  assert.doesNotMatch(page, /Guerrero/i);
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'public')).filter(f => /^(index|order|contact|photo-prints|holiday-cards|invitations|posters|flyers|templates|success|photo-books)\.html$/.test(f))) {
    assert.match(fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8'), /href="photo-books\.html">Photo Books</, f + ' nav');
  }
  const home = await (await fetch(base + '/')).text();
  assert.match(home, /class="tile" href="photo-books\.html"/);
  assert.match(await (await fetch(base + '/sitemap.xml')).text(), /lumaprintshop\.com\/photo-books\.html/);
});

test('the order form: Photo Book mode shows the price, forces pickup, and posts one book', { timeout: 120000 }, async t => {
  if (!process.env.CHROME_PATH) { t.skip('set CHROME_PATH to run the browser check'); return; }
  const puppeteer = require('puppeteer-core');
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const png = path.join(dir, 'tiny.png');
  fs.writeFileSync(png, PNG);
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await page.goto(`${base}/order.html?type=photobook&size=10x10&cover=Softcover`, { waitUntil: 'networkidle0' });
    await page.waitForFunction(() => document.body.dataset.mode === 'photobook');
    let s = await page.evaluate(() => ({ total: document.querySelector('#total').textContent, size: document.querySelector('[name=bk-size]:checked').value, cover: document.querySelector('[name=bk-cover]:checked').value, setup: document.querySelector('#book-setup').offsetParent !== null, drop: document.querySelector('#drop').offsetParent !== null }));
    assert.deepEqual(s, { total: '$85.00', size: '10x10', cover: 'Softcover', setup: true, drop: false });
    await page.click('[name=bk-cover][value=Hardcover]');
    assert.equal(await page.$eval('#total', e => e.textContent), '$95.00');
    await page.click('[name=bk-size][value="6x6"]');
    assert.equal(await page.$eval('#total', e => e.textContent), '$35.00');
    await page.type('#bk-title', 'December 2026');
    await page.evaluate(() => document.querySelector('#step-next').click());
    await (await page.$('#bk-files')).uploadFile(png, png);
    await page.waitForFunction(() => document.querySelector('#bk-count').textContent.startsWith('1 photo'));
    assert.equal(await page.$eval('#count', e => e.textContent), '1 photo');
    await page.type('#bk-note', 'Birthday first');
    await page.evaluate(() => document.querySelector('#step-next').click());
    s = await page.evaluate(() => ({ ship: !!document.querySelector('.ship-opt').offsetParent, shipDisabled: document.querySelector('[name=delivery][value=shipping]').disabled, pickup: document.querySelector('[name=delivery][value=pickup]').checked, total: document.querySelector('#total').textContent, note: !!document.querySelector('#book-pickup-note').offsetParent }));
    assert.deepEqual(s, { ship: false, shipDisabled: true, pickup: true, total: '$35.00', note: true });
    await page.type('#f-name', 'QA Browser');
    await page.type('#f-email', 'qa-browser@example.com');
    const before = fs.readdirSync(path.join(dir, 'orders')).filter(f => f.endsWith('.json'));
    await page.click('#pay-venmo');
    await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), page.evaluate(() => document.querySelector('#pay').click())]);
    const added = fs.readdirSync(path.join(dir, 'orders')).filter(f => f.endsWith('.json') && !before.includes(f));
    assert.equal(added.length, 1);
    const o = JSON.parse(fs.readFileSync(path.join(dir, 'orders', added[0]), 'utf8'));
    assert.equal(o.items.length, 1);
    assert.equal(o.items[0].photobook, true);
    assert.equal(o.items[0].size, '6x6');
    assert.equal(o.items[0].cover, 'Hardcover');
    assert.equal(o.items[0].bookTitle, 'December 2026');
    assert.equal(o.items[0].bookNote, 'Birthday first');
    assert.equal(o.total, 35);
    assert.equal(o.delivery, 'pickup');
    assert.equal(o.shipping, 0);
  } finally { await browser.close(); }
});

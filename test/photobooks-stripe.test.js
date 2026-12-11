// Stripe checkout for photo books, with Stripe mocked: nothing is sent to Stripe and no real
// payment is possible. Checks the exact amount and that no shipping line is ever added.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-books-stripe-'));
process.env.DATA_DIR = dir;
process.env.PORT = '0';
process.env.SHIPPING_FEE = '5.00';
process.env.STRIPE_SECRET_KEY = 'sk_test_mock_not_a_real_key';
delete process.env.STRIPE_SECRET_KEY_ENC;
for (const k of ['BREVO_API_KEY', 'SMTP_HOST', 'SMTP_USER']) delete process.env[k];
process.env.BASE_URL = 'http://localhost.test';

const created = [];
const stripePath = require.resolve('stripe');
require.cache[stripePath] = { id: stripePath, filename: stripePath, loaded: true, exports: function mockStripe(key) {
  assert.equal(key, 'sk_test_mock_not_a_real_key');
  return { checkout: { sessions: {
    create: async args => { created.push(args); return { id: 'cs_test_mock_' + created.length, url: 'https://checkout.stripe.test/c/pay/cs_test_mock_' + created.length }; },
    retrieve: async () => { throw new Error('not used'); }
  } } };
} };

const { app } = require('../server');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
let server, base;
test.before(async () => {
  server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => { if (server) await new Promise(r => server.close(r)); });

async function checkout(items, extra = {}) {
  const fd = new FormData();
  fd.set('name', 'QA Stripe'); fd.set('email', 'qa-stripe@example.com');
  fd.set('delivery', extra.delivery || 'pickup'); if (extra.address) fd.set('address', extra.address);
  fd.set('payMethod', extra.payMethod || 'card');
  for (let i = 0; i < (extra.photos || 3); i++) fd.append('photos', new Blob([PNG], { type: 'image/png' }), `p${i}.png`);
  fd.set('items', JSON.stringify(items));
  const res = await fetch(base + '/api/orders', { method: 'POST', body: fd });
  return { status: res.status, json: await res.json() };
}

test('card checkout for each book charges exactly the catalog price, with no shipping line', async () => {
  const cases = [['photobook_hard', '6x6', 3500], ['photobook_hard', '7.5x8', 5000], ['photobook_hard', '10x10', 9500], ['photobook_soft', '6x6', 2500], ['photobook_soft', '7.5x8', 4000], ['photobook_soft', '10x10', 8500]];
  for (const [finish, size, cents] of cases) {
    created.length = 0;
    // the client tries to lie about the price and quantity: both are ignored
    const { status, json } = await checkout([{ finish, size, qty: 3, unit: 0.01, lineTotal: 0.03 }]);
    assert.equal(status, 200, JSON.stringify(json));
    assert.match(json.redirect, /^https:\/\/checkout\.stripe\.test\//);
    assert.equal(created.length, 1);
    const s = created[0];
    assert.equal(s.mode, 'payment');
    assert.equal(s.line_items.length, 1);
    assert.equal(s.line_items[0].quantity, 1);
    assert.equal(s.line_items[0].price_data.currency, 'usd');
    assert.equal(s.line_items[0].price_data.unit_amount, cents);
    assert.match(s.line_items[0].price_data.product_data.name, /Photo Book \((Hardcover|Softcover), 60 pages\)/);
    assert.equal(s.line_items.reduce((t, i) => t + i.quantity * i.price_data.unit_amount, 0), cents);
    assert.ok(s.client_reference_id.startsWith('LP-'));
  }
});

test('asking for shipping on a book never adds a shipping charge to the Stripe session', async () => {
  created.length = 0;
  const { status } = await checkout([{ finish: 'photobook_hard', size: '10x10', qty: 1 }], { delivery: 'shipping', address: '1 Example Road' });
  assert.equal(status, 200);
  assert.equal(created[0].line_items.length, 1);
  assert.equal(created[0].line_items[0].price_data.unit_amount, 9500);
  assert.equal(created[0].line_items.some(i => /shipping/i.test(i.price_data.product_data.name)), false);
});

test('print orders still add the $5 shipping line when shipped (unchanged)', async () => {
  created.length = 0;
  const { status } = await checkout([{ finish: 'standard', size: '4x6', qty: 1 }], { delivery: 'shipping', address: '1 Example Road', photos: 1 });
  assert.equal(status, 200);
  assert.equal(created[0].line_items.length, 2);
  assert.equal(created[0].line_items[1].price_data.unit_amount, 500);
});

test('Venmo and X Money book orders are saved with the same book total', async () => {
  for (const payMethod of ['venmo', 'xmoney']) {
    created.length = 0;
    const { status, json } = await checkout([{ finish: 'photobook_soft', size: '7.5x8', qty: 1 }], { payMethod });
    assert.equal(status, 200, JSON.stringify(json));
    assert.equal(created.length, 0);
    const id = decodeURIComponent(String(json.redirect).match(/order=([^&]+)/)[1]);
    const o = JSON.parse(fs.readFileSync(path.join(dir, 'orders', id + '.json'), 'utf8'));
    assert.equal(o.total, 40);
    assert.equal(o.delivery, 'pickup');
  }
});

test('a book made in the builder is charged the catalog price by card, with no shipping line', async () => {
  const B = require('../public/book-layouts.js');
  const P = B.newProject('10x10', 'Softcover');
  P.photos = [0, 1].map(i => ({ id: 'b' + i, name: `b${i}.jpg`, w: 1200, h: 900, taken: null, added: i }));
  B.autoFill(P);
  const ups = [];
  for (const f of ['photo1.jpg', 'photo2.jpg']) {
    const fd = new FormData();
    fd.append('photo', new Blob([fs.readFileSync(path.join(__dirname, 'fixtures', 'book', f))], { type: 'image/jpeg' }), f);
    ups.push((await (await fetch(base + '/api/uploads', { method: 'POST', body: fd })).json()).id);
  }
  created.length = 0;
  const fd = new FormData();
  fd.set('name', 'QA Stripe'); fd.set('email', 'qa-stripe@example.com'); fd.set('delivery', 'shipping'); fd.set('address', '1 Example Road');
  fd.set('payMethod', 'card'); fd.set('uploads', JSON.stringify(ups));
  fd.set('items', JSON.stringify([{ finish: 'photobook_soft', size: '10x10', qty: 2, unit: 1, lineTotal: 2 }]));
  fd.set('bookProject', JSON.stringify(P));
  const res = await fetch(base + '/api/orders', { method: 'POST', body: fd });
  const json = await res.json();
  assert.equal(res.status, 200, JSON.stringify(json));
  assert.match(json.redirect, /^https:\/\/checkout\.stripe\.test\//);
  assert.equal(created.length, 1);
  assert.equal(created[0].line_items.length, 1);
  assert.equal(created[0].line_items[0].quantity, 1);
  assert.equal(created[0].line_items[0].price_data.unit_amount, 8500);
});

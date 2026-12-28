const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const puppeteer = require('puppeteer-core');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'luma-browser-'));
const shots = path.join(dir, 'shots');
fs.mkdirSync(shots);
const PORT = 3477;
const STATIC_PORT = 3478;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64');
const pngPath = path.join(dir, 'tiny.png');
fs.writeFileSync(pngPath, PNG);
const PHOTO = ['3x5','4x4','4x6','5x7','8x8','8x10','8x12','8x24','10x20','11x14','11x17','12x12','12x16','12x18','12x24','12x36','13x19','14x18','16x16','16x20','16x24'];

let browser, server, staticServer;
function start(cmd, args, cwd) {
  const env = { ...process.env, DATA_DIR: dir, PORT: String(PORT), SHIPPING_FEE: '5.00' };
  delete env.STRIPE_SECRET_KEY;
  delete env.STRIPE_SECRET_KEY_ENC;
  delete env.BREVO_API_KEY;
  delete env.SMTP_HOST;
  delete env.SMTP_USER;
  const child = spawn(cmd, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  child.stdout.on('data', d => { log += d; });
  child.stderr.on('data', d => { log += d; });
  child.log = () => log;
  return child;
}
async function waitFor(url) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try { const r = await fetch(url); if (r.ok || r.status === 304) return; } catch { /* retry */ }
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('server did not start: ' + url);
}
async function shot(page, name) {
  const file = path.join(shots, name + '.png');
  await page.screenshot({ path: file, fullPage: false });
  return file;
}
async function setQty(page, value) {
  await page.$eval('.item .qty', (el, v) => { el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }, value);
}

test.before(async () => {
  server = start(process.execPath, ['server.js'], path.join(__dirname, '..'));
  staticServer = start(process.execPath, ['test/serve-static.js', path.join(__dirname, '..', 'static-site'), String(STATIC_PORT)], path.join(__dirname, '..'));
  await waitFor(`http://127.0.0.1:${PORT}/order.html`);
  await waitFor(`http://127.0.0.1:${STATIC_PORT}/index.html`);
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || '/usr/local/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });
});
test.after(async () => {
  if (browser) await browser.close();
  if (server) server.kill();
  if (staticServer) staticServer.kill();
});


async function waitForStudio(page) {
  await page.waitForFunction(() => window.LumaStudio && document.querySelector('#luma-studio') && !document.querySelector('#luma-studio').hidden, { timeout: 45000 });
}

async function pageAt(width, height, url) {
  const page = await browser.newPage();
  page.on('pageerror', err => { page.__errors = (page.__errors || []).concat(String(err)); });
  await page.setViewport({ width, height, isMobile: width < 700, hasTouch: width < 700 });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  // The order form is split into 3 steps. Before a test touches a control,
  // bring up the step that holds it, like a shopper tapping the stepper.
  for (const m of ['click', 'type', 'select', 'tap', 'focus']) {
    const orig = page[m].bind(page);
    page[m] = async (sel, ...rest) => { await reveal(page, sel); return orig(sel, ...rest); };
  }
  return page;
}
async function reveal(page, sel) {
  if (typeof sel !== 'string') return;
  await page.evaluate(s => {
    try {
      if (window.LumaSteps) window.LumaSteps.reveal(s);
      const el = document.querySelector(s);
      // Keep the control clear of the fixed order bar, as a shopper would scroll.
      if (el && el.closest('.step') && !el.closest('#luma-studio')) el.scrollIntoView({ block: 'center', behavior: 'instant' });
    } catch (e) { /* not on this page */ }
  }, sel).catch(() => {});
}

test('homepage lists all 21 sizes once, grouped, with Show all and no portrait or landscape split', { timeout: 120000 }, async () => {
  for (const [label, width, height] of [['desktop', 1280, 900], ['mobile', 390, 844]]) {
    const page = await pageAt(width, height, `http://127.0.0.1:${PORT}/`);
    await page.waitForSelector('#size-list a');
    const info = await page.$eval('#sizes', root => ({
      text: root.innerText,
      hrefs: [...root.querySelectorAll('a.size-option')].map(a => a.getAttribute('href')),
      labels: [...root.querySelectorAll('a.size-option b')].map(b => b.textContent),
      groups: [...root.querySelectorAll('.size-group h3')].map(h => h.textContent),
      visible: [...root.querySelectorAll('a.size-option')].filter(a => a.offsetParent !== null).length
    }));
    assert.equal(info.hrefs.length, 21, label);
    assert.deepEqual([...info.hrefs.map(h => new URL(h, 'http://localhost').searchParams.get('size'))].sort(), [...PHOTO].sort());
    assert.deepEqual(info.groups, ['Everyday', 'Frame & gift', 'Wall & poster']);
    assert.equal(info.visible, 12, label + ' popular sizes first');
    assert.doesNotMatch(info.text, /Portrait|Landscape/);
    // Sizes and prices appear once on the homepage: no second size picker.
    const pageWide = await page.evaluate(() => ({
      options: document.querySelectorAll('a.size-option').length,
      oldPicker: !!document.querySelector('#home-sizes, #home-order, #home-frame')
    }));
    assert.equal(pageWide.options, 21);
    assert.equal(pageWide.oldPicker, false);
    await page.click('#size-list-all');
    const all = await page.$eval('#sizes', root => ({
      visible: [...root.querySelectorAll('a.size-option')].filter(a => a.offsetParent !== null).length,
      btn: document.querySelector('#size-list-all').textContent
    }));
    assert.equal(all.visible, 21);
    assert.match(all.btn, /fewer/i);
    await shot(page, 'home-sizes-' + label);
    await page.close();
  }
});

test('the header links every product page, and each product page loads its prices', { timeout: 120000 }, async () => {
  const page = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/`);
  const nav = await page.$$eval('header .links a', as => as.map(a => [a.textContent.trim(), a.getAttribute('href')]));
  for (const [name, href] of [['Photo Prints', 'photo-prints.html'], ['Holiday Cards', 'holiday-cards.html'], ['Invitations', 'invitations.html'], ['Posters', 'posters.html'], ['Flyers', 'flyers.html'], ['Design Studio', 'order.html?design=card']]) {
    assert.ok(nav.some(([n, h]) => n === name && h === href), 'nav missing ' + name);
  }
  const footer = await page.$$eval('footer a', as => as.map(a => { const r = a.getBoundingClientRect(); return { text: a.textContent.trim(), h: Math.round(r.height), top: Math.round(r.top) }; }));
  assert.ok(footer.length >= 8);
  // Footer links sit on their own lines instead of running together.
  const lists = await page.$$eval('footer ul', uls => uls.map(ul => [...ul.querySelectorAll('a')].map(a => Math.round(a.getBoundingClientRect().top))));
  for (const tops of lists) assert.equal(new Set(tops).size, tops.length);
  await page.close();
  for (const [file, sel] of [['photo-prints.html', '#size-list a.size-option'], ['holiday-cards.html', '#p-inv .price-table li'], ['invitations.html', '#p-inv .price-table li'], ['posters.html', '#p-poster .price-table li'], ['flyers.html', '#p-fly .price-table li']]) {
    const p = await pageAt(390, 844, `http://127.0.0.1:${PORT}/${file}`);
    await p.waitForSelector(sel);
    const info = await p.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      h1: document.querySelector('h1') && document.querySelector('h1').textContent,
      text: document.body.innerText
    }));
    assert.equal(info.overflow, false, file);
    assert.ok(info.h1, file + ' h1');
    assert.match(info.text, /West Point, UT/);
    assert.equal(p.__errors, undefined, file + ' ' + (p.__errors || []).join(','));
    await p.close();
  }
  const posters = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/posters.html`);
  const rows = await posters.$$eval('#p-poster .price-table li', lis => lis.map(li => li.innerText));
  assert.ok(rows.some(r => /16×20[\s\S]*\$18\.00/.test(r)), rows.join('|'));
  await posters.close();
});

test('business cards and brochures ask for a quote on the contact page', { timeout: 120000 }, async () => {
  const page = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/`);
  const href = await page.$eval('footer a[href*="topic=quote"]', a => a.getAttribute('href'));
  assert.equal(href, 'contact.html?topic=quote');
  await page.close();
  const contact = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/contact.html?topic=quote`);
  await contact.waitForSelector('form[name="contact"] textarea[name="message"]');
  assert.match(await contact.$eval('form[name="contact"] textarea[name="message"]', el => el.value), /quote for business cards or brochures/i);
  await contact.close();
});

test('ordering runs in 3 steps with a running total, grouped sizes and Back/Continue', { timeout: 180000 }, async () => {
  for (const [label, width, height] of [['desktop', 1280, 900], ['phone', 390, 844]]) {
    const page = await pageAt(width, height, `http://127.0.0.1:${PORT}/order.html`);
    await page.waitForSelector('#studio-size button[data-size="4x6"]');
    const stepState = () => page.evaluate(() => ({
      current: window.LumaSteps.current(),
      on: [...document.querySelectorAll('.step.on')].map(s => s.dataset.step),
      aria: document.querySelector('#stepper [aria-current="step"]').dataset.go,
      next: !document.querySelector('#step-next').hidden,
      nextDisabled: document.querySelector('#step-next').disabled,
      back: !document.querySelector('#step-back').hidden,
      pay: !document.querySelector('#pay').hidden,
      total: document.querySelector('#total').textContent
    }));
    let st = await stepState();
    assert.deepEqual(st.on, ['1']);
    assert.equal(st.aria, '1');
    assert.equal(st.next, true);
    assert.equal(st.back, false);
    assert.equal(st.pay, false);
    assert.equal(st.total, '$0.00');
    // Step 2 cannot continue without photos.
    await page.evaluate(() => document.querySelector('#step-next').click());
    st = await stepState();
    assert.equal(st.current, 2);
    assert.equal(st.nextDisabled, true);
    // Grouped sizes: Everyday / Frame & gift / Wall & poster, with Show all 21.
    const groups = await page.$$eval('#studio-size .size-group-label', ls => ls.map(l => l.textContent));
    assert.deepEqual(groups, ['Everyday', 'Frame & gift', 'Wall & poster']);
    const counts = await page.evaluate(() => ({
      all: document.querySelectorAll('#studio-size .size-opt').length,
      shown: [...document.querySelectorAll('#studio-size .size-opt')].filter(b => b.offsetParent !== null).length,
      toggle: document.querySelector('#studio-size .show-all-sizes').textContent
    }));
    assert.equal(counts.all, 21);
    assert.equal(counts.shown, 12);
    assert.equal(counts.toggle, 'Show all 21 sizes');
    await page.click('#studio-size .show-all-sizes');
    assert.equal(await page.$$eval('#studio-size .size-opt', bs => bs.filter(b => b.offsetParent !== null).length), 21);
    await page.click('#studio-size .show-all-sizes');
    // Back to step 1, upload, and the form moves on to sizes by itself.
    await page.evaluate(() => document.querySelector('#step-back').click());
    assert.equal((await stepState()).current, 1);
    const photoPath = path.join(dir, 'steps-' + label + '.png');
    writeSolidPng(photoPath, 1200, 1800, [80, 60, 40]);
    await (await page.$('#files')).uploadFile(photoPath);
    await page.waitForSelector('.item');
    await page.waitForFunction(() => window.LumaSteps.current() === 2 && !document.querySelector('#step-next').disabled);
    await page.waitForFunction(() => !document.querySelector('#step1-thumbs').hidden);
    st = await stepState();
    assert.equal(st.total, '$0.69');
    await shot(page, 'steps-2-' + label);
    // Running total follows quantity and size.
    await setQty(page, 3);
    await page.waitForFunction(() => document.querySelector('#total').textContent === '$2.07');
    await page.click('#studio-size button[data-size="5x7"]');
    await page.waitForFunction(() => document.querySelector('#total').textContent !== '$2.07');
    const after = await page.$eval('#total', el => el.textContent);
    assert.match(after, /^\$\d+\.\d\d$/);
    // Enter in a step-2 field never places the order early.
    const before = fs.readdirSync(path.join(dir, 'orders')).filter(f => f.endsWith('.json')).length;
    await page.focus('.item .qty');
    await page.keyboard.press('Enter');
    await delay(400);
    assert.equal(fs.readdirSync(path.join(dir, 'orders')).filter(f => f.endsWith('.json')).length, before);
    assert.ok((await stepState()).current >= 2);
    await page.evaluate(() => { if (window.LumaSteps.current() === 2) document.querySelector('#step-next').click(); });
    await page.waitForFunction(() => window.LumaSteps.current() === 3);
    st = await stepState();
    assert.deepEqual(st.on, ['3']);
    assert.equal(st.pay, true);
    assert.equal(st.next, false);
    assert.equal(st.total, after);
    // Card / Apple Pay is offered first; Venmo stays the fallback while online payment is off.
    const pays = await page.$$eval('input[name=payMethod]', is => is.map(i => [i.value, i.checked, i.disabled]));
    assert.deepEqual(pays.map(p => p[0]), ['card', 'applepay', 'venmo', 'xmoney']);
    assert.deepEqual(pays.find(p => p[1]).slice(0, 1), ['venmo']);
    // The stepper jumps straight back to an earlier step.
    await page.click('#stepper [data-go="1"]');
    assert.equal((await stepState()).current, 1);
    // The browser Back button walks back through steps.
    await page.click('#stepper [data-go="2"]');
    await page.click('#stepper [data-go="3"]');
    await page.goBack();
    await page.waitForFunction(() => window.LumaSteps.current() === 2);
    assert.equal(page.__errors, undefined, (page.__errors || []).join(','));
    await page.close();
  }
});

test('card payment is the default whenever online payment is connected', { timeout: 120000 }, async () => {
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (req.url().endsWith('/api/config')) {
      return req.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ shippingFee: 5, demo: false, stripe: true, venmoUsername: null, xMoneyHandle: null }) });
    }
    req.continue();
  });
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(`http://127.0.0.1:${PORT}/order.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('#pay-card') && !document.querySelector('#pay-card').disabled);
  const checked = await page.$eval('input[name=payMethod]:checked', i => i.value);
  assert.equal(checked, 'card');
  await page.close();
});

test('a size picked deep in the list opens the picker expanded', { timeout: 120000 }, async () => {
  const page = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html?type=photo&size=13x19`);
  await page.waitForSelector('#studio-size button[data-size="13x19"]');
  const info = await page.$eval('#studio-size .size-picker', el => ({ all: el.classList.contains('all'), pressed: el.querySelector('[data-size="13x19"]').getAttribute('aria-checked') }));
  assert.equal(info.all, true);
  assert.equal(info.pressed, 'true');
  await page.close();
});

test('direct order entry and homepage entry can change size before and after upload', { timeout: 120000 }, async () => {
  const desktop = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html`);
  await desktop.waitForSelector('#studio-size button[data-size="4x6"]');
  let state = await desktop.evaluate(() => ({
    aspect: document.getElementById('live-frame').dataset.aspect,
    size: document.getElementById('live-size').textContent,
    price: document.getElementById('studio-price').textContent,
    count: document.querySelectorAll('#studio-size button[data-size]').length
  }));
  assert.equal(state.count, 21);
  assert.equal(state.aspect, '4/6');
  assert.match(state.price, /\$0\.69/);
  await desktop.click('#studio-size button[data-size="5x7"]');
  state = await desktop.evaluate(() => ({
    aspect: document.getElementById('live-frame').dataset.aspect,
    price: document.getElementById('studio-price').textContent,
    pressed: document.querySelector('#studio-size button[data-size="5x7"]').getAttribute('aria-checked')
  }));
  assert.equal(state.aspect, '5/7');
  assert.match(state.price, /\$0\.75/);
  assert.equal(state.pressed, 'true');
  await shot(desktop, 'order-direct-size-desktop');
  await desktop.close();

  const fromHome = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html?type=photo&size=11x14&finish=Matte`);
  await fromHome.waitForSelector('#studio-size button[data-size="11x14"]');
  const arrived = await fromHome.evaluate(() => ({
    aspect: document.getElementById('live-frame').dataset.aspect,
    price: document.getElementById('studio-price').textContent,
    checked: document.querySelector('#studio-size button[data-size="11x14"]').getAttribute('aria-checked')
  }));
  assert.equal(arrived.aspect, '11/14');
  assert.match(arrived.price, /\$9\.00/);
  assert.equal(arrived.checked, 'true');

  const input = await fromHome.$('#files');
  await input.uploadFile(pngPath);
  await fromHome.waitForSelector('.item .nm');
  await fromHome.click('#studio-size button[data-size="16x20"]');
  await fromHome.waitForFunction(() => document.getElementById('live-frame').dataset.aspect === '16/20');
  let after = await fromHome.evaluate(() => ({
    name: document.querySelector('.item .nm').textContent,
    aspect: document.getElementById('live-frame').dataset.aspect,
    price: document.getElementById('studio-price').textContent,
    total: document.getElementById('total').textContent,
    line: document.querySelector('.lt').textContent,
    qty: document.querySelector('.qty').value,
    fin: document.querySelector('.fin').value,
    sizes: document.querySelectorAll('.item button[data-size]').length
  }));
  assert.equal(after.name, 'tiny.png');
  assert.equal(after.aspect, '16/20');
  assert.match(after.price, /\$18\.00/);
  assert.equal(after.total, '$18.00');
  assert.equal(after.line, '$18.00');
  assert.equal(after.qty, '1');
  assert.equal(after.fin, 'Matte');
  assert.equal(after.sizes, 21);
  await setQty(fromHome, 3);
  await fromHome.click('#studio-size .finish-tog button[data-fin="Glossy"]');
  await fromHome.waitForFunction(() => document.querySelector('.fin') && document.querySelector('.fin').value === 'Glossy');
  await fromHome.click('#studio-size button[data-size="8x10"]');
  await fromHome.waitForFunction(() => document.getElementById('total').textContent === '$12.00');
  after = await fromHome.evaluate(() => ({
    name: document.querySelector('.item .nm').textContent,
    aspect: document.getElementById('live-frame').dataset.aspect,
    total: document.getElementById('total').textContent,
    qty: document.querySelector('.qty').value,
    fin: document.querySelector('.fin').value,
    glossy: document.getElementById('live-frame').classList.contains('glossy')
  }));
  assert.equal(after.name, 'tiny.png');
  assert.equal(after.aspect, '8/10');
  assert.equal(after.total, '$12.00');
  assert.equal(after.qty, '3');
  assert.equal(after.fin, 'Glossy');
  assert.equal(after.glossy, true);
  await shot(fromHome, 'order-uploaded-size-desktop');

  const second = path.join(dir, 'second.png');
  fs.writeFileSync(second, PNG);
  const input2 = await fromHome.$('#files');
  await input2.uploadFile(second);
  await fromHome.waitForFunction(() => document.querySelectorAll('.item').length === 2);
  await fromHome.click('.item button[data-size="4x6"]');
  await fromHome.waitForFunction(() => document.querySelector('.lt').textContent === '$2.07');
  const both = await fromHome.evaluate(() => [...document.querySelectorAll('.item')].map(el => ({
    name: el.querySelector('.nm').textContent,
    size: el.querySelector('button[aria-checked="true"]').dataset.size,
    qty: el.querySelector('.qty').value
  })));
  assert.equal(both[0].name, 'tiny.png');
  assert.equal(both[0].size, '4x6');
  assert.equal(both[0].qty, '3');
  assert.equal(both[1].size, '8x10');
  assert.equal(both[1].qty, '1');

  await fromHome.click('.item.active button[data-size="8x10"]');
  await fromHome.type('input[name=name]', 'QA Size');
  await fromHome.type('input[name=email]', 'qa-size@example.com');
  await fromHome.click('#pay');
  await fromHome.waitForFunction(() => location.pathname.endsWith('/success.html'), { timeout: 10000 });
  const orders = fs.readdirSync(path.join(dir, 'orders')).filter(f => f.endsWith('.json'));
  assert.equal(orders.length, 1);
  const order = JSON.parse(fs.readFileSync(path.join(dir, 'orders', orders[0]), 'utf8'));
  assert.equal(order.items[0].size, '8x10');
  assert.equal(order.items[0].finish, 'glossy');
  assert.equal(order.items[0].qty, 3);
  assert.equal(order.items[0].unit, 4);
  assert.equal(order.items[0].lineTotal, 12);
  assert.equal(order.items[1].size, '8x10');
  assert.equal(order.items[1].unit, 4);
  assert.equal(order.items[1].qty, 1);
  assert.equal(order.total, 16);
  assert.equal(order.payment, 'awaiting Venmo');
  await fromHome.close();

  const mobile = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html?type=photo&size=4x6`);
  await mobile.waitForSelector('#studio-size button[data-size="12x36"]');
  await mobile.click('#studio-size button[data-size="12x36"]');
  const mobileState = await mobile.evaluate(() => ({
    aspect: document.getElementById('live-frame').dataset.aspect,
    price: document.getElementById('studio-price').textContent
  }));
  assert.equal(mobileState.aspect, '12/36');
  assert.match(mobileState.price, /\$24\.00/);
  const file = await mobile.$('#files');
  await file.uploadFile(pngPath);
  await mobile.waitForSelector('.item .nm');
  await mobile.click('.item button[data-size="16x24"]');
  await mobile.waitForFunction(() => document.getElementById('total').textContent === '$21.00');
  const kept = await mobile.$eval('.item .nm', el => el.textContent);
  assert.equal(kept, 'tiny.png');
  await shot(mobile, 'order-uploaded-size-mobile');
  await mobile.close();
});

test('flyer minimum and published ranges update immediately and block invalid quantities', { timeout: 120000 }, async () => {
  for (const [label, width, height] of [['desktop', 1280, 900], ['mobile', 390, 844]]) {
    const page = await pageAt(width, height, `http://127.0.0.1:${PORT}/order.html?type=flyers`);
    await page.waitForSelector('#pending-flyer-qty');
    const initial = await page.$eval('#flyer-quote', el => el.innerText);
    assert.match(initial, /\$0\.80–\$1\.12 per flyer/);
    assert.match(initial, /\$20\.00–\$28\.00/);
    assert.match(initial, /Quote required/);
    await page.$eval('#pending-flyer-qty', el => { el.value = '1'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.$eval('#pending-flyer-qty', el => { el.value = '100'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    const recovered = await page.$eval('#flyer-quote', el => el.innerText);
    assert.match(recovered, /\$0\.28–\$0\.65 per flyer/);
    assert.match(recovered, /\$28\.00–\$65\.00/);
    assert.match(recovered, /Quote required/);
    assert.doesNotMatch(recovered, /minimum of 25/i);
    await page.$eval('#pending-flyer-qty', el => { el.value = '24'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    const low = await page.$eval('#flyer-quote', el => el.innerText);
    assert.match(low, /minimum of 25/i);
    await page.$eval('#pending-flyer-qty', el => { el.value = '25'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    const file = await page.$('#files');
    await file.uploadFile(pngPath);
    await page.waitForSelector('.item .qty');
    async function qtyText(q) {
      await page.$eval('.item .qty', (el, v) => { el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }, q);
      return page.$eval('.item .flyer-card', el => el.innerText);
    }
    assert.match(await qtyText(50), /\$40\.00–\$56\.00/);
    const gap = await qtyText(51);
    assert.match(gap, /No published rate/);
    assert.match(gap, /Quote required/);
    assert.doesNotMatch(gap, /\$\d/);
    assert.match(await qtyText(100), /\$0\.28–\$0\.65 per flyer/);
    assert.match(await qtyText(500), /\$140\.00–\$325\.00/);
    const gap2 = await qtyText(501);
    assert.match(gap2, /No published rate/);
    assert.match(await qtyText(1000), /\$0\.04–\$0\.16 per flyer/);
    assert.match(await qtyText(1000), /\$40\.00–\$160\.00/);
    await qtyText(24);
    const blocked = await page.evaluate(() => ({
      disabled: document.getElementById('pay').disabled,
      err: document.getElementById('err').textContent
    }));
    assert.equal(blocked.disabled, true);
    assert.match(blocked.err, /minimum of 25/i);
    const back = await qtyText(100);
    assert.match(back, /\$28\.00–\$65\.00/);
    assert.match(back, /Quote required/);
    assert.doesNotMatch(back, /minimum of 25/i);
    const open = await page.$eval('#pay', el => el.disabled);
    assert.equal(open, false);
    const name = await page.$eval('.item .nm', el => el.textContent);
    assert.equal(name, 'tiny.png');
    await shot(page, 'flyer-price-' + label);
    await page.close();
  }
});

test('static site mirrors the unified size list and flyer quote', { timeout: 120000 }, async () => {
  const home = await pageAt(1280, 900, `http://127.0.0.1:${STATIC_PORT}/`);
  await home.waitForSelector('#size-list a');
  const n = await home.$$eval('#size-list a', as => as.length);
  const text = await home.$eval('#sizes', el => el.innerText);
  assert.equal(n, 21);
  assert.doesNotMatch(text, /Portrait|Landscape/);
  await home.close();
  const order = await pageAt(390, 844, `http://127.0.0.1:${STATIC_PORT}/order.html?type=photo&size=16x20`);
  await order.waitForSelector('#studio-size button[data-size="16x20"]');
  const aspect = await order.$eval('#live-frame', el => el.dataset.aspect);
  assert.equal(aspect, '16/20');
  await order.select('.prod', 'flyers');
  await order.waitForSelector('.flyer-unit');
  const flyer = await order.$eval('.flyer-card', el => el.innerText);
  assert.match(flyer, /\$0\.80–\$1\.12 per flyer/);
  assert.match(flyer, /minimum 25|Quote required|\$20\.00–\$28\.00/i);
  await order.close();
  const pub = ['index.html', 'prices.js', 'pricing.js', 'site.js', 'style.css'];
  for (const f of pub) {
    const a = fs.readFileSync(path.join(__dirname, '..', 'public', f));
    const b = fs.readFileSync(path.join(__dirname, '..', 'static-site', f));
    assert.equal(a.equals(b), true, f + ' drifted from public');
  }
});

async function tap(page, sel) {
  await reveal(page, sel);
  await page.$eval(sel, el => { el.scrollIntoView({ block: 'center', behavior: 'instant' }); el.click(); });
}
async function studioClick(page, sel) {
  await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) throw new Error('missing ' + s);
    const panel = el.closest('[data-panel]');
    if (panel && window.LumaStudio && LumaStudio.setMobileTab) LumaStudio.setMobileTab(panel.getAttribute('data-panel'));
    el.click();
  }, sel);
}
test('one photo can be ordered in two sizes with Add another size, uploaded once', { timeout: 120000 }, async () => {
  const before = fs.readdirSync(path.join(dir, 'orders')).filter(f => f.endsWith('.json'));
  for (const [label, width, height] of [['desktop', 1280, 900], ['mobile', 390, 844]]) {
    const page = await pageAt(width, height, `http://127.0.0.1:${PORT}/order.html?type=photo`);
    await page.waitForSelector('#studio-size button[data-size="4x6"]');
    await (await page.$('#files')).uploadFile(pngPath);
    await page.waitForSelector('.item .add-size');
    await tap(page, '.item button[data-size="4x6"]');
    await setQty(page, 2);
    await tap(page, '.item .add-size');
    await page.waitForFunction(() => document.querySelectorAll('.item').length === 2);
    await tap(page, '.item:nth-child(2) button[data-size="8x10"]');
    await page.waitForFunction(() => document.getElementById('total').textContent === '$5.38');
    const st = await page.evaluate(() => ({
      lines: [...document.querySelectorAll('.item')].map(el => ({
        name: el.querySelector('.nm').textContent,
        tag: (el.querySelector('.size-tag') || {}).textContent,
        size: el.querySelector('button[aria-checked="true"]').dataset.size,
        qty: el.querySelector('.qty').value,
        lt: el.querySelector('.lt').textContent
      })),
      count: document.getElementById('count').textContent,
      studio: document.getElementById('studio-price').textContent
    }));
    assert.deepEqual(st.lines, [
      { name: 'tiny.png', tag: 'Photo 1 · size 1 of 2', size: '4x6', qty: '2', lt: '$1.38' },
      { name: 'tiny.png', tag: 'Photo 1 · size 2 of 2', size: '8x10', qty: '1', lt: '$4.00' }
    ]);
    assert.equal(st.count, '1 file · 2 sizes · 3 items');
    assert.match(st.studio, /8×10 · \$4\.00 each/);
    // removing one size keeps the other line and the photo
    await page.$eval('#items', el => el.scrollIntoView({ block: 'start' }));
    await page.evaluate(() => window.scrollBy(0, -90));
    await shot(page, 'same-photo-two-sizes-' + label);
    assert.deepEqual(page.__errors || [], []);
    if (label === 'desktop') {
      await page.type('input[name=name]', 'QA Two Sizes');
      await page.type('input[name=email]', 'qa-two@example.com');
      const uploadsBefore = fs.readdirSync(path.join(dir, 'uploads')).length;
      await page.click('#pay');
      await page.waitForFunction(() => location.pathname.endsWith('/success.html'), { timeout: 15000 });
      assert.equal(fs.readdirSync(path.join(dir, 'uploads')).length, uploadsBefore + 1);
      const now = fs.readdirSync(path.join(dir, 'orders')).filter(f => f.endsWith('.json') && !before.includes(f));
      assert.equal(now.length, 1);
      const order = JSON.parse(fs.readFileSync(path.join(dir, 'orders', now[0]), 'utf8'));
      assert.deepEqual(order.items.map(i => [i.size, i.qty, i.lineTotal, i.originalName, i.photo]), [['4x6', 2, 1.38, 'tiny.png', 1], ['8x10', 1, 4, 'tiny.png', 1]]);
      assert.equal(order.items[0].file, order.items[1].file);
      assert.equal(order.total, 5.38);
    } else {
      await tap(page, '.item:nth-child(1) .rm');
      await page.waitForFunction(() => document.querySelectorAll('.item').length === 1);
      const left = await page.evaluate(() => ({ size: document.querySelector('.item button[aria-checked="true"]').dataset.size, total: document.getElementById('total').textContent, tag: !!document.querySelector('.size-tag') }));
      assert.deepEqual(left, { size: '8x10', total: '$4.00', tag: false });
    }
    await page.close();
  }
});



test('photo finish choices include Satin at the same price; invitations offer Matte and Satin', { timeout: 120000 }, async () => {
  const before = fs.readdirSync(path.join(dir, 'orders')).filter(f => f.endsWith('.json'));
  const page = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html?type=photo&size=4x6`);
  await page.waitForSelector('#studio-size .finish-tog button[data-fin="Satin"]');
  const fins = await page.$$eval('#studio-size .finish-tog button[data-fin]', bs => bs.map(b => [b.dataset.fin, b.getAttribute('aria-pressed')]));
  assert.deepEqual(fins, [['Matte', 'true'], ['Glossy', 'false'], ['Satin', 'false']]);
  await (await page.$('#files')).uploadFile(pngPath);
  await page.waitForSelector('.item .fin');
  const options = await page.$$eval('.item .fin option', os => os.map(o => o.value));
  assert.deepEqual(options, ['Matte', 'Glossy', 'Satin']);
  assert.equal(await page.$eval('#total', el => el.textContent), '$0.69');
  await page.click('#studio-size .finish-tog button[data-fin="Satin"]');
  await page.waitForFunction(() => document.querySelector('.fin') && document.querySelector('.fin').value === 'Satin');
  const after = await page.evaluate(() => ({
    fin: document.querySelector('.fin').value,
    total: document.getElementById('total').textContent,
    satin: document.getElementById('live-frame').classList.contains('satin'),
    glossy: document.getElementById('live-frame').classList.contains('glossy'),
    label: document.getElementById('live-fin').textContent
  }));
  assert.equal(after.fin, 'Satin');
  assert.equal(after.total, '$0.69');
  assert.equal(after.satin, true);
  assert.equal(after.glossy, false);
  assert.equal(after.label, 'Satin');
  await page.type('input[name=name]', 'QA Satin');
  await page.type('input[name=email]', 'qa-satin@example.com');
  await page.click('#pay');
  await page.waitForFunction(() => location.pathname.endsWith('/success.html'), { timeout: 15000 });
  const now = fs.readdirSync(path.join(dir, 'orders')).filter(f => f.endsWith('.json') && !before.includes(f));
  const order = JSON.parse(fs.readFileSync(path.join(dir, 'orders', now[0]), 'utf8'));
  assert.equal(order.items[0].finish, 'satin');
  assert.equal(order.items[0].unit, 0.69);
  assert.equal(order.items[0].lineTotal, 0.69);
  await page.close();

  const inv = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html?type=invitations`);
  await inv.waitForSelector('#studio-size .finish-tog button[data-fin="Matte"]');
  const invFins = await inv.$$eval('#studio-size .finish-tog button[data-fin]', bs => bs.map(b => b.dataset.fin));
  assert.deepEqual(invFins, ['Matte', 'Satin']);
  assert.equal(await inv.$('#studio-size .finish-tog button[data-fin="Glossy"]'), null);
  await inv.close();

  const home = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/photo-prints.html`);
  await home.waitForSelector('.finish-tog button[data-fin="Satin"]');
  const homeFins = await home.$$eval('.finish-tog button[data-fin]', bs => bs.map(b => b.dataset.fin));
  assert.deepEqual(homeFins, ['Matte', 'Glossy', 'Satin']);
  const photoIntro = await home.$eval('#p-photo .intro', el => el.innerText);
  assert.match(photoIntro, /Matte, Glossy and Satin are the same price/);
  await home.click('.finish-tog button[data-fin="Satin"]');
  const links = await home.$$eval('#size-list a.size-option', as => as.map(a => a.getAttribute('href')));
  assert.equal(links.length, 21);
  assert.ok(links.every(h => /finish=Satin/.test(h)), links[0]);
  await home.close();
});

test('invitation lines offer 100 lb or 120 lb card stock at the same pack price', { timeout: 120000 }, async () => {
  const before = fs.readdirSync(path.join(dir, 'orders')).filter(f => f.endsWith('.json'));
  const desktop = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html?type=invitations`);
  await desktop.waitForSelector('#studio-size button[data-paper="Card stock 100 lb"]');
  const pending = await desktop.evaluate(() => ({
    papers: [...document.querySelectorAll('#studio-size button[data-paper]')].map(b => [b.dataset.paper, b.getAttribute('aria-pressed')])
  }));
  assert.deepEqual(pending.papers, [['Card stock 100 lb', 'true'], ['Card stock 120 lb', 'false']]);
  await (await desktop.$('#files')).uploadFile(pngPath);
  await desktop.waitForSelector('.item .paper');
  const line = await desktop.evaluate(() => ({
    product: document.querySelector('.pt').value,
    fin: document.querySelector('.fin').value,
    paper: document.querySelector('.paper').value,
    options: [...document.querySelector('.paper').options].map(o => o.value),
    size: document.querySelector('.item button[aria-checked="true"]').dataset.size,
    total: document.getElementById('total').textContent,
    preview: document.getElementById('live-paper') && document.getElementById('live-paper').textContent,
    wrapHidden: document.getElementById('live-paper-wrap').hidden
  }));
  const invFins = await desktop.$$eval('.item .fin option', os => os.map(o => o.value));
  assert.deepEqual(invFins, ['Matte', 'Satin']);
  assert.equal(line.product, 'invitations');
  assert.equal(line.fin, 'Matte');
  assert.equal(line.paper, 'Card stock 100 lb');
  assert.deepEqual(line.options, ['Card stock 100 lb', 'Card stock 120 lb']);
  assert.equal(line.size, '4x6 (Pack of 25)');
  assert.equal(line.total, '$17.00');
  assert.equal(line.preview, 'Card stock 100 lb');
  assert.equal(line.wrapHidden, false);
  await desktop.select('.paper', 'Card stock 120 lb');
  await desktop.waitForFunction(() => document.querySelector('.paper') && document.querySelector('.paper').value === 'Card stock 120 lb');
  const afterPaper = await desktop.evaluate(() => ({
    paper: document.querySelector('.paper').value,
    total: document.getElementById('total').textContent,
    preview: document.getElementById('live-paper').textContent,
    studio: document.querySelector('#studio-size button[data-paper="Card stock 120 lb"]').getAttribute('aria-pressed')
  }));
  assert.equal(afterPaper.paper, 'Card stock 120 lb');
  assert.equal(afterPaper.total, '$17.00');
  assert.equal(afterPaper.preview, 'Card stock 120 lb');
  assert.equal(afterPaper.studio, 'true');
  await desktop.click('#studio-size .finish-tog button[data-fin="Satin"]');
  await desktop.waitForFunction(() => document.querySelector('.fin') && document.querySelector('.fin').value === 'Satin');
  const afterFin = await desktop.evaluate(() => ({
    fin: document.querySelector('.fin').value,
    total: document.getElementById('total').textContent,
    options: [...document.querySelector('.fin').options].map(o => o.value),
    glossyBtn: !!document.querySelector('#studio-size .finish-tog button[data-fin="Glossy"]')
  }));
  assert.equal(afterFin.fin, 'Satin');
  assert.equal(afterFin.total, '$17.00');
  assert.deepEqual(afterFin.options, ['Matte', 'Satin']);
  assert.equal(afterFin.glossyBtn, false);
  await desktop.select('.pt', 'photo');
  await desktop.waitForFunction(() => document.querySelector('.pt').value === 'photo');
  assert.equal(await desktop.$('.paper'), null);
  assert.equal(await desktop.$eval('#live-paper-wrap', el => el.hidden), true);
  await desktop.select('.pt', 'invitations');
  await desktop.waitForSelector('.item .paper');
  assert.equal(await desktop.$eval('.paper', el => el.value), 'Card stock 120 lb');
  await desktop.type('input[name=name]', 'QA Invite Paper');
  await desktop.type('input[name=email]', 'qa-invite-paper@example.com');
  await desktop.click('#pay');
  await desktop.waitForFunction(() => location.pathname.endsWith('/success.html'), { timeout: 15000 });
  const now = fs.readdirSync(path.join(dir, 'orders')).filter(f => f.endsWith('.json') && !before.includes(f));
  assert.equal(now.length, 1);
  const order = JSON.parse(fs.readFileSync(path.join(dir, 'orders', now[0]), 'utf8'));
  assert.equal(order.items[0].finish, 'invitations_satin');
  assert.equal(order.items[0].size, '4x6 (Pack of 25)');
  assert.equal(order.items[0].paper, 'Card stock 120 lb');
  assert.equal(order.items[0].unit, 17);
  assert.equal(order.items[0].lineTotal, 17);
  assert.equal(order.total, 17);
  await desktop.close();

  const menu = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/invitations.html`);
  await menu.waitForSelector('#p-inv .intro');
  const intro = await menu.$eval('#p-inv .intro', el => el.innerText);
  assert.match(intro, /100 lb or 120 lb card stock/i);
  assert.match(intro, /Matte or Satin/);
  assert.match(intro, /same price/i);
  await menu.close();
});

test('a 150-photo order uploads in small requests and is saved in full', { timeout: 180000 }, async () => {
  const bulk = path.join(dir, 'bulk');
  fs.mkdirSync(bulk, { recursive: true });
  const paths = Array.from({ length: 150 }, (_, i) => { const p = path.join(bulk, `img${String(i).padStart(3, '0')}.png`); fs.writeFileSync(p, PNG); return p; });
  const before = fs.readdirSync(path.join(dir, 'orders')).filter(f => f.endsWith('.json'));
  const page = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html?type=photo&size=4x6`);
  await page.waitForSelector('#studio-size button[data-size="4x6"]');
  await (await page.$('#files')).uploadFile(...paths);
  await page.waitForFunction(() => document.querySelectorAll('.item').length === 150);
  assert.equal(await page.$eval('#total', el => el.textContent), '$103.50');
  await page.type('input[name=name]', 'QA Bulk');
  await page.type('input[name=email]', 'qa-bulk@example.com');
  let uploadCalls = 0;
  page.on('request', r => { if (r.url().endsWith('/api/uploads')) uploadCalls++; });
  await page.click('#pay');
  await page.waitForFunction(() => location.pathname.endsWith('/success.html'), { timeout: 120000 });
  assert.equal(uploadCalls, 150);
  const now = fs.readdirSync(path.join(dir, 'orders')).filter(f => f.endsWith('.json') && !before.includes(f));
  const order = JSON.parse(fs.readFileSync(path.join(dir, 'orders', now[0]), 'utf8'));
  assert.equal(order.items.length, 150);
  assert.equal(new Set(order.items.map(i => i.file)).size, 150);
  assert.equal(order.total, 103.5);
  await page.close();
});

test('customers can message about a different paper type', { timeout: 120000 }, async () => {
  const photo = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html?type=photo`);
  await photo.waitForSelector('#studio-size .paper-note a');
  const photoNote = await photo.$eval('#studio-size .paper-note', el => ({ text: el.innerText, href: el.querySelector('a').getAttribute('href') }));
  assert.match(photoNote.text, /Want a different paper type/i);
  assert.match(photoNote.text, /we.?ll let you know what.?s possible/i);
  assert.equal(photoNote.href, 'contact.html?topic=paper');
  await photo.close();

  const inv = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html?type=invitations`);
  await inv.waitForSelector('#studio-size .paper-note a');
  assert.match(await inv.$eval('#studio-size .paper-note', el => el.innerText), /Want a different paper type/i);
  await (await inv.$('#files')).uploadFile(pngPath);
  await inv.waitForSelector('.item .paper-note a');
  const line = await inv.evaluate(() => ({
    text: document.querySelector('.item .paper-note').innerText,
    href: document.querySelector('.item .paper-note a').getAttribute('href'),
    afterPaper: !!(document.querySelector('.item .paper') && document.querySelector('.item .paper').closest('.ctl').nextElementSibling && document.querySelector('.item .paper').closest('.ctl').nextElementSibling.classList.contains('paper-note'))
  }));
  assert.match(line.text, /Want a different paper type/i);
  assert.equal(line.href, 'contact.html?topic=paper');
  assert.equal(line.afterPaper, true);
  await inv.select('.pt', 'photo');
  await inv.waitForFunction(() => document.querySelector('.pt') && document.querySelector('.pt').value === 'photo');
  assert.equal(await inv.$('.item .paper-note'), null);
  assert.ok(await inv.$('#studio-size .paper-note'));
  await inv.close();

  const fly = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html?type=flyers`);
  await fly.waitForSelector('#studio-size .flyer-card');
  assert.equal(await fly.$('#studio-size .paper-note'), null);
  await fly.close();

  const home = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/photo-prints.html`);
  await home.waitForSelector('#p-photo .paper-note a');
  const photoIntro = await home.$eval('#p-photo .paper-note', el => ({ text: el.innerText, href: el.querySelector('a').getAttribute('href') }));
  assert.match(photoIntro.text, /Want a different paper type/i);
  assert.match(photoIntro.text, /we.?ll let you know what.?s possible/i);
  assert.equal(photoIntro.href, 'contact.html?topic=paper');
  await home.close();
  const invPage = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/invitations.html`);
  await invPage.waitForSelector('#p-inv .paper-note a');
  assert.match(await invPage.$eval('#p-inv .paper-note', el => el.innerText), /Want a different paper type/i);
  await invPage.close();
  const flyPage = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/flyers.html`);
  await flyPage.waitForSelector('#p-fly .price-table');
  assert.equal(await flyPage.$('#p-fly .paper-note'), null);
  await flyPage.close();

  const contact = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/contact.html?topic=paper`);
  await contact.waitForSelector('form[name="contact"] textarea[name="message"]');
  const filled = await contact.$eval('form[name="contact"] textarea[name="message"]', el => el.value);
  assert.match(filled, /different paper type/i);
  assert.match(filled, /what.?s possible/i);
  await contact.close();

  const blank = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/contact.html`);
  await blank.waitForSelector('form[name="contact"] textarea[name="message"]');
  assert.equal(await blank.$eval('form[name="contact"] textarea[name="message"]', el => el.value), '');
  await blank.close();

  const staticContact = await pageAt(1280, 900, `http://127.0.0.1:${STATIC_PORT}/contact.html?topic=paper`);
  await staticContact.waitForSelector('form[name="contact"] textarea[name="message"]');
  assert.match(await staticContact.$eval('form[name="contact"] textarea[name="message"]', el => el.value), /different paper type/i);
  await staticContact.close();
});

test('phone order lines keep product, finish, paper and qty values readable', { timeout: 120000 }, async () => {
  function ctlInfo() {
    const ctl = document.querySelector('.item .ctl');
    const style = getComputedStyle(ctl);
    const fields = [...ctl.children].map(div => {
      const control = div.querySelector('select,input');
      const label = (div.querySelector('label') || {}).textContent || '';
      const text = control.tagName === 'SELECT' ? control.options[control.selectedIndex].text : String(control.value);
      return {
        label,
        text,
        width: Math.round(control.getBoundingClientRect().width),
        colSpan: getComputedStyle(div).gridColumnStart === '1' && getComputedStyle(div).gridColumnEnd === '-1'
      };
    });
    return {
      columns: style.gridTemplateColumns.split(' ').filter(Boolean).length,
      hasPaper: ctl.classList.contains('has-paper'),
      fields
    };
  }

  const desktop = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html?type=invitations`);
  await (await desktop.$('#files')).uploadFile(pngPath);
  await desktop.waitForSelector('.item .ctl.has-paper');
  const desk = await desktop.evaluate(ctlInfo);
  assert.equal(desk.columns, 4);
  assert.equal(desk.hasPaper, true);
  await desktop.close();

  const inv = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html?type=invitations`);
  await (await inv.$('#files')).uploadFile(pngPath);
  await inv.waitForSelector('.item .ctl.has-paper');
  await inv.select('.paper', 'Card stock 120 lb');
  await inv.waitForFunction(() => document.querySelector('.paper') && document.querySelector('.paper').value === 'Card stock 120 lb');
  const phoneInv = await inv.evaluate(ctlInfo);
  assert.equal(phoneInv.columns, 1);
  assert.equal(phoneInv.fields.length, 4);
  assert.equal(phoneInv.fields[0].text, 'Invitations & Announcements');
  assert.equal(phoneInv.fields[1].text, 'Matte');
  assert.equal(phoneInv.fields[2].text, 'Card stock 120 lb');
  for (const f of phoneInv.fields) assert.ok(f.width >= 280, f.label + ' too narrow: ' + f.width);
  await inv.close();

  const photo = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html?type=photo`);
  await (await photo.$('#files')).uploadFile(pngPath);
  await photo.waitForSelector('.item .ctl');
  const phonePhoto = await photo.evaluate(ctlInfo);
  assert.equal(phonePhoto.columns, 1);
  assert.equal(phonePhoto.hasPaper, false);
  assert.equal(phonePhoto.fields[0].text, 'Photo Prints');
  assert.equal(phonePhoto.fields[1].text, 'Matte');
  for (const f of phonePhoto.fields) assert.ok(f.width >= 280, f.label + ' too narrow: ' + f.width);
  await photo.close();

  const fly = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html?type=flyers`);
  await (await fly.$('#files')).uploadFile(pngPath);
  await fly.waitForSelector('.item .ctl');
  const phoneFly = await fly.evaluate(ctlInfo);
  assert.equal(phoneFly.columns, 1);
  assert.equal(phoneFly.fields[0].text, 'Flyers');
  for (const f of phoneFly.fields) assert.ok(f.width >= 280, f.label + ' too narrow: ' + f.width);
  await fly.close();
});

function writeSolidPng(file, w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    const row = y * (w * 3 + 1);
    raw[row] = 0;
    for (let x = 0; x < w; x++) {
      const i = row + 1 + x * 3;
      raw[i] = (rgb[0] + ((x + y) % 60)) & 255;
      raw[i + 1] = rgb[1];
      raw[i + 2] = (rgb[2] + (x % 40)) & 255;
    }
  }
  const crcTable = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c;
  }
  const crc = buf => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    const out = Buffer.alloc(4);
    out.writeUInt32BE((c ^ 0xffffffff) >>> 0);
    return out;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const typ = Buffer.from(type, 'ascii');
    const rec = Buffer.concat([typ, data]);
    return Buffer.concat([len, rec, crc(rec)]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  const deflate = require('zlib').deflateSync(raw);
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflate),
    chunk('IEND', Buffer.alloc(0))
  ]);
  fs.writeFileSync(file, png);
  return file;
}

test('the design studio opens from Customize and from Design your own card', { timeout: 180000 }, async () => {
  const photoPath = path.join(dir, 'portrait.png');
  writeSolidPng(photoPath, 900, 1350, [40, 90, 70]);

  const desktop = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html`);
  await desktop.waitForSelector('#open-studio-card');
  const launch = await desktop.evaluate(() => ({
    card: !!document.querySelector('#open-studio-card'),
    photo: !!document.querySelector('#open-studio-photo'),
    konva: typeof Konva !== 'undefined',
    studio: typeof LumaStudio !== 'undefined',
    eagerScripts: [...document.scripts].some(s => /konva|studio-stickers|studio-templates|design-studio/.test(s.getAttribute('src') || ''))
  }));
  assert.equal(launch.card, true);
  assert.equal(launch.photo, true);
  assert.equal(launch.konva, false, 'studio scripts must not load until the tools are opened');
  assert.equal(launch.studio, false, 'studio scripts must not load until the tools are opened');
  assert.equal(launch.eagerScripts, false);
  await (await desktop.$('#files')).uploadFile(photoPath);
  await desktop.waitForSelector('.customize-btn');
  await desktop.click('.customize-btn');
  await waitForStudio(desktop);
  await desktop.waitForSelector('#luma-studio:not([hidden])');
  await desktop.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  await desktop.waitForFunction(() => document.querySelectorAll('.ls-tray-item').length >= 1, { timeout: 30000 });
  const openPhoto = await desktop.evaluate(() => ({
    title: document.querySelector('.ls-title').textContent,
    tray: document.querySelectorAll('.ls-tray-item').length,
    warn: document.querySelector('.ls-warn').hidden
  }));
  assert.match(openPhoto.title, /Customize your print/);
  assert.equal(openPhoto.tray, 1);
  await desktop.click('[data-product="card"]');
  await desktop.waitForFunction(() => document.querySelector('.ls-title').textContent.includes('card'));
  const cardUi = await desktop.evaluate(() => ({
    title: document.querySelector('.ls-title').textContent,
    sides: !document.querySelector('.ls-sides').hidden,
    templates: [...document.querySelectorAll('.ls-tpl')].map(t => t.textContent)
  }));
  assert.match(cardUi.title, /Design your card/);
  assert.equal(cardUi.sides, true);
  assert.ok(cardUi.templates.includes('Classic one photo'));
  assert.ok(cardUi.templates.includes('Three-photo collage'));
  assert.ok(cardUi.templates.includes('Text on photo'));
  await desktop.click('[data-side="back"]');
  await desktop.waitForFunction(() => document.querySelector('.ls-side[data-side="back"]').classList.contains('is-on'));
  await desktop.click('[data-side="front"]');
  desktop.once('dialog', d => d.accept());
  await desktop.click('.ls-add');
  const confirm = await desktop.$('#ls-lowres-dialog:not([hidden])');
  if (confirm) await desktop.click('#ls-order-anyway');
  await desktop.waitForFunction(() => [...document.querySelectorAll('.item-flag')].some(el => /Designed in studio|Customized/.test(el.textContent)));
  const line = await desktop.evaluate(() => ({
    flag: [...document.querySelectorAll('.item-flag')].map(el => el.textContent).join(' | '),
    name: document.querySelector('.item .nm').textContent,
    product: document.querySelector('.item .pt').value
  }));
  assert.match(line.flag, /Designed in studio|Customized/);
  assert.equal(line.product, 'invitations');
  await desktop.close();

  const mobile = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html`);
  await mobile.waitForSelector('#open-studio-card');
  await mobile.click('#open-studio-card');
  await waitForStudio(mobile);
  await mobile.waitForSelector('#luma-studio:not([hidden])');
  const mobileUi = await mobile.evaluate(() => {
    const tools = document.querySelector('.ls-tools');
    const preview = document.querySelector('.ls-preview-col');
    return {
      title: document.querySelector('.ls-title').textContent,
      toolsAfterPreview: !!(preview.compareDocumentPosition(tools) & 4),
      add: !!document.querySelector('.ls-add')
    };
  });
  assert.match(mobileUi.title, /Design your card/);
  assert.equal(mobileUi.toolsAfterPreview, true);
  assert.equal(mobileUi.add, true);
  await mobile.click('.ls-close');
  await mobile.waitForSelector('#luma-studio[hidden]');
  await mobile.close();
});

test('a low-resolution photo shows a sharpness warning in the studio', { timeout: 120000 }, async () => {
  const page = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html`);
  await (await page.$('#files')).uploadFile(pngPath);
  await page.waitForSelector('.customize-btn');
  await page.click('.customize-btn');
  await waitForStudio(page);
  await page.waitForSelector('#luma-studio:not([hidden])');
  await page.waitForFunction(() => document.querySelector('#ls-stage-host canvas') && document.querySelectorAll('.ls-tray-item').length);
  await page.waitForFunction(() => {
    const w = document.querySelector('.ls-warn');
    return w && !w.hidden && /DPI/.test(w.textContent);
  });
  const msg = await page.$eval('.ls-warn', el => el.textContent);
  assert.match(msg, /may print a little soft|below print sharpness/i);
  await page.close();
});

test('PDFs cannot be customized and the homepage mentions designing your own card', { timeout: 120000 }, async () => {
  const pdfPath = path.join(dir, 'design.pdf');
  fs.writeFileSync(pdfPath, Buffer.from('%PDF-1.1\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n'));
  const page = await pageAt(1100, 900, `http://127.0.0.1:${PORT}/order.html`);
  await (await page.$('#files')).uploadFile(pdfPath);
  await page.waitForSelector('.item');
  const hasCustomize = await page.$('.customize-btn');
  assert.equal(hasCustomize, null);
  await page.close();

  const home = await pageAt(1100, 900, `http://127.0.0.1:${PORT}/holiday-cards.html`);
  await home.waitForSelector('#p-inv .intro p');
  const copy = await home.$eval('#p-inv .intro p', el => el.textContent);
  assert.match(copy, /design your own holiday card/);
  const homeLink = await (await pageAt(1100, 900, `http://127.0.0.1:${PORT}/`)).$eval('a[href*="design=card"]', a => a.textContent);
  assert.match(homeLink, /design/i);
  assert.doesNotMatch(copy, /we design/i);
  await home.close();
});

test('a ten-photo layout can auto-fill every slot on a print and a card', { timeout: 180000 }, async () => {
  const paths = [];
  for (let i = 0; i < 10; i++) {
    const f = path.join(dir, 'collage-' + i + '.png');
    writeSolidPng(f, 40 + i, 40 + i, [30 + i * 12, 80, 90]);
    paths.push(f);
  }
  const page = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html`);
  page.on('dialog', d => d.accept());
  await (await page.$('#files')).uploadFile(...paths);
  await page.waitForSelector('.customize-btn');
  await page.click('.customize-btn');
  await waitForStudio(page);
  await page.waitForSelector('#luma-studio:not([hidden])');
  await page.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  const clicked = await page.evaluate(() => {
    const b = [...document.querySelectorAll('.ls-tpl')].find(el => el.textContent === 'Ten-photo grid');
    if (b) b.click();
    return !!b;
  });
  assert.equal(clicked, true);
  await studioClick(page, '#ls-autofill');
  await page.waitForFunction(() => {
    const tpl = window.LumaStudio && LumaStudio.currentTemplate && LumaStudio.currentTemplate();
    const st = LumaStudio.getState && LumaStudio.getState();
    return tpl && tpl.id === 'grid-10' && tpl.slots.length === 10 && st && tpl.slots.every(s => st.slots[s.id] && st.slots[s.id].photoId);
  });
  const photoInfo = await page.evaluate(() => {
    const tpl = LumaStudio.currentTemplate();
    const st = LumaStudio.getState();
    return {
      id: tpl.id,
      slots: tpl.slots.length,
      filled: tpl.slots.filter(s => st.slots[s.id] && st.slots[s.id].photoId).length,
      warn: document.querySelector('.ls-warn') && !document.querySelector('.ls-warn').hidden,
      warnText: document.querySelector('.ls-warn') ? document.querySelector('.ls-warn').textContent : ''
    };
  });
  assert.equal(photoInfo.id, 'grid-10');
  assert.equal(photoInfo.slots, 10);
  assert.equal(photoInfo.filled, 10);
  assert.equal(photoInfo.warn, true);
  assert.match(photoInfo.warnText, /DPI|little soft|below print sharpness/i);
  await page.click('.ls-close');
  await page.waitForSelector('#luma-studio[hidden]');

  await page.click('#open-studio-card');
  await waitForStudio(page);
  await page.waitForSelector('#luma-studio:not([hidden])');
  await page.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  const cardClicked = await page.evaluate(() => {
    const b = [...document.querySelectorAll('.ls-tpl')].find(el => el.textContent === 'Ten-photo collage');
    if (b) b.click();
    return !!b;
  });
  assert.equal(cardClicked, true);
  await studioClick(page, '#ls-autofill');
  await page.waitForFunction(() => {
    const tpl = LumaStudio.currentTemplate();
    const st = LumaStudio.getState();
    return tpl && tpl.id === 'grid-10' && tpl.slots.length === 10 && st && tpl.slots.every(s => st.slots[s.id] && st.slots[s.id].photoId);
  });
  const cardInfo = await page.evaluate(() => {
    const names = LumaStudio.templatesFor('photo').map(t => t.name).concat(LumaStudio.templatesFor('card').map(t => t.name));
    const counts = [2, 4, 6, 8, 9, 10].map(n => ({
      photo: LumaStudio.templatesFor('photo').some(t => t.slots.length === n),
      card: LumaStudio.templatesFor('card').some(t => t.slots.length === n)
    }));
    return { names, counts, filled: LumaStudio.currentTemplate().slots.filter(s => LumaStudio.getState().slots[s.id].photoId).length };
  });
  assert.equal(cardInfo.filled, 10);
  for (const c of cardInfo.counts) {
    assert.equal(c.photo, true);
    assert.equal(c.card, true);
  }
  await page.close();
});

test('the font picker shows typefaces and export waits until fonts are loaded', { timeout: 180000 }, async () => {
  const page = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html`);
  await page.click('#open-studio-card');
  await waitForStudio(page);
  await page.waitForSelector('#luma-studio:not([hidden])');
  await page.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  await page.click('#ls-add-text');
  await page.waitForSelector('.ls-font-opt');
  const picker = await page.evaluate(() => {
    const opts = [...document.querySelectorAll('.ls-font-opt')];
    return {
      count: opts.length,
      labels: opts.map(o => o.textContent.trim()),
      faces: opts.map(o => ({ label: o.textContent.trim(), family: o.style.fontFamily })),
      expected: LumaStudio.fonts().map(f => ({ id: f.id, label: f.label, family: f.family }))
    };
  });
  assert.ok(picker.count >= 12 && picker.count <= 18, 'expected about 12-18 fonts, got ' + picker.count);
  assert.ok(picker.labels.includes('Inter'));
  assert.ok(picker.labels.includes('Lato'));
  assert.ok(picker.labels.includes('Great Vibes'));
  assert.ok(picker.labels.includes('Dancing Script'));
  assert.ok(picker.labels.includes('Playfair Display'));
  assert.ok(picker.labels.includes('Montserrat'));
  assert.ok(picker.labels.includes('Lora'));
  assert.ok(picker.labels.includes('Pacifico'));
  assert.ok(picker.labels.includes('Amatic SC'));
  assert.ok(picker.labels.includes('Cinzel'));
  assert.ok(picker.labels.includes('Mountains of Christmas'));
  for (const f of picker.expected) {
    const face = picker.faces.find(x => x.label === f.label);
    assert.ok(face, 'missing picker row for ' + f.label);
    const first = f.family.split(',')[0].replace(/['"]/g, '').trim().toLowerCase();
    assert.ok(face.family.toLowerCase().includes(first), f.label + ' should use its own typeface, got ' + face.family);
  }
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('.ls-font-opt')].find(el => el.textContent.trim() === 'Great Vibes');
    b.click();
  });
  await page.waitForFunction(() => (LumaStudio.getState().texts || []).some(t => t.fontId === 'great-vibes'));
  const fontExport = await page.evaluate(async () => {
    await LumaStudio.ensureFontsLoaded();
    const out = await LumaStudio.exportDesign();
    const checks = ['Great Vibes', 'Playfair Display', 'Mountains of Christmas', 'Dancing Script', 'Pacifico'].map(name => ({
      name,
      loaded: document.fonts.check('24px "' + name + '"')
    }));
    return {
      ready: LumaStudio.fontsReadyAtExport(),
      type: out && out.file && out.file.type,
      size: out && out.file && out.file.size,
      checks
    };
  });
  assert.equal(fontExport.ready, true);
  assert.equal(fontExport.type, 'image/jpeg');
  assert.ok(fontExport.size > 1000);
  for (const c of fontExport.checks) {
    assert.equal(c.loaded, true, c.name + ' was not loaded for export');
  }
  await page.close();
});


function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

test('crop mode opens on a photo with a visible frame, zoom, and fit/fill controls', { timeout: 180000 }, async () => {
  const photoPath = path.join(dir, 'crop-landscape.png');
  writeSolidPng(photoPath, 1350, 900, [40, 90, 110]);
  const page = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html`);
  page.on('dialog', d => d.dismiss());
  await (await page.$('#files')).uploadFile(photoPath);
  await page.waitForSelector('.customize-btn');
  await page.click('.customize-btn');
  await waitForStudio(page);
  await page.waitForSelector('#luma-studio:not([hidden])');
  await page.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  await page.waitForFunction(() => window.LumaStudio && LumaStudio.inCropMode && LumaStudio.inCropMode());
  const ui = await page.evaluate(() => {
    const bar = document.querySelector('#ls-crop-bar');
    const r = bar && bar.getBoundingClientRect();
    const konva = window.Konva && Konva.stages && Konva.stages[0];
    const bodyTouch = getComputedStyle(document.body).touchAction;
    const hostTouch = getComputedStyle(document.querySelector('#ls-stage-host')).touchAction;
    const toolsTouch = getComputedStyle(document.querySelector('.ls-tool-scroll')).touchAction;
    const add = document.querySelector('.ls-add');
    return {
      inCrop: LumaStudio.inCropMode(),
      cropSlot: LumaStudio.cropSlotId(),
      barHidden: !bar || bar.hidden,
      barInView: !!(r && r.bottom > 0 && r.top < innerHeight && r.height > 0),
      hasZoom: !!document.querySelector('#ls-crop-zoom'),
      hasMinus: !!document.querySelector('#ls-zoom-out'),
      hasPlus: !!document.querySelector('#ls-zoom-in'),
      hasFit: !!document.querySelector('#ls-fit'),
      hasFill: !!document.querySelector('#ls-fill'),
      hasRotL: !!document.querySelector('#ls-rot-left'),
      hasRotR: !!document.querySelector('#ls-rot-right'),
      hasDone: !!document.querySelector('#ls-crop-done'),
      hasReset: !!document.querySelector('#ls-crop-reset'),
      grid: !!(konva && konva.findOne('.crop-grid')),
      dim: !!(konva && konva.findOne('.crop-dim')),
      frame: !!(konva && konva.findOne('.crop-frame')),
      bodyTouch,
      hostTouch,
      toolsTouch,
      addDisabled: add ? add.disabled : true
    };
  });
  assert.equal(ui.inCrop, true);
  assert.equal(ui.barHidden, false);
  assert.equal(ui.barInView, true);
  assert.equal(ui.hasZoom, true);
  assert.equal(ui.hasMinus, true);
  assert.equal(ui.hasPlus, true);
  assert.equal(ui.hasFit, true);
  assert.equal(ui.hasFill, true);
  assert.equal(ui.hasRotL, true);
  assert.equal(ui.hasRotR, true);
  assert.equal(ui.hasDone, true);
  assert.equal(ui.hasReset, true);
  assert.equal(ui.grid, true);
  assert.equal(ui.dim, true);
  assert.equal(ui.frame, true);
  assert.equal(ui.hostTouch, 'none');
  assert.equal(ui.toolsTouch, 'pan-y');
  assert.equal(ui.addDisabled, false);

  const before = await page.evaluate(() => {
    const st = LumaStudio.getState();
    const slot = st.slots[Object.keys(st.slots)[0]];
    return { x: slot.x, y: slot.y, zoom: slot.zoom };
  });
  const box = await page.$eval('#ls-stage-host', el => el.getBoundingClientRect().toJSON());
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.touchscreen.touchStart(cx, cy);
  await page.touchscreen.touchMove(cx + 50, cy);
  await page.touchscreen.touchMove(cx + 90, cy);
  await page.touchscreen.touchEnd();
  await delay(300);
  const afterDrag = await page.evaluate(() => {
    const st = LumaStudio.getState();
    const slot = st.slots[Object.keys(st.slots)[0]];
    return { x: slot.x, y: slot.y, zoom: slot.zoom };
  });
  assert.ok(Math.abs(afterDrag.y - before.y) > 0.01 || Math.abs(afterDrag.x - before.x) > 0.01, 'drag should reposition the photo, got ' + JSON.stringify({ before, afterDrag }));

  await page.click('#ls-fit');
  const fitted = await page.evaluate(() => LumaStudio.getState().slots[Object.keys(LumaStudio.getState().slots)[0]].zoom);
  assert.ok(fitted < 0.99, 'Fit whole photo should zoom out below fill, got ' + fitted);
  await page.click('#ls-fill');
  const filled = await page.evaluate(() => LumaStudio.getState().slots[Object.keys(LumaStudio.getState().slots)[0]].zoom);
  assert.ok(Math.abs(filled - 1) < 0.02, 'Fill frame should restore cover zoom, got ' + filled);
  await page.click('#ls-rot-right');
  const rotated = await page.evaluate(() => LumaStudio.getState().slots[Object.keys(LumaStudio.getState().slots)[0]].rotation);
  assert.equal(rotated, 90);
  await page.click('#ls-crop-reset');
  const reset = await page.evaluate(() => LumaStudio.getState().slots[Object.keys(LumaStudio.getState().slots)[0]]);
  assert.equal(reset.zoom, 1);
  assert.equal(reset.rotation, 0);
  assert.equal(reset.x, 0.5);
  assert.equal(reset.y, 0.5);
  await page.click('#ls-crop-done');
  await page.waitForFunction(() => window.LumaStudio && !LumaStudio.inCropMode());
  const done = await page.$eval('#ls-crop-bar', el => el.hidden);
  assert.equal(done, true);
  await page.close();
});

test('a low-res photo can still be added to the cart after confirming Order anyway', { timeout: 180000 }, async () => {
  const page = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html`);
  page.on('dialog', d => d.dismiss());
  await (await page.$('#files')).uploadFile(pngPath);
  await page.waitForSelector('.customize-btn');
  await page.click('.customize-btn');
  await waitForStudio(page);
  await page.waitForSelector('#luma-studio:not([hidden])');
  await page.waitForFunction(() => {
    const w = document.querySelector('.ls-warn');
    return w && !w.hidden && /soft|DPI/i.test(w.textContent);
  });
  const warn = await page.$eval('.ls-warn', el => el.textContent);
  assert.match(warn, /may print a little soft/i);
  const addDisabled = await page.$eval('.ls-add', el => el.disabled);
  assert.equal(addDisabled, false);
  await page.click('.ls-add');
  await page.waitForSelector('#ls-lowres-dialog:not([hidden])');
  const dialog = await page.evaluate(() => ({
    title: document.querySelector('#ls-lowres-title').textContent,
    main: document.querySelector('#ls-order-anyway').textContent.trim(),
    mainIsBtn: document.querySelector('#ls-order-anyway').classList.contains('btn'),
    choose: document.querySelector('#ls-choose-photo').textContent.trim()
  }));
  assert.match(dialog.title, /may print a little soft/i);
  assert.match(dialog.title, /Order anyway/i);
  assert.equal(dialog.main, 'Order anyway');
  assert.equal(dialog.mainIsBtn, true);
  assert.equal(dialog.choose, 'Choose another photo');
  await page.click('#ls-choose-photo');
  await page.waitForSelector('#ls-lowres-dialog[hidden]');
  const stillOpen = await page.evaluate(() => LumaStudio.isOpen());
  assert.equal(stillOpen, true);
  await page.click('.ls-add');
  await page.waitForSelector('#ls-lowres-dialog:not([hidden])');
  await page.click('#ls-order-anyway');
  await page.waitForFunction(() => !window.LumaStudio || !LumaStudio.isOpen());
  await page.waitForSelector('.item-flag.soft, .item-flag');
  const flag = await page.evaluate(() => [...document.querySelectorAll('.item-flag')].map(el => el.textContent).join(' | '));
  assert.match(flag, /Customer accepted low resolution/i);
  await page.close();
});

test('the regular upload path accepts a small image and does not block the order form', { timeout: 120000 }, async () => {
  const page = await pageAt(1100, 900, `http://127.0.0.1:${PORT}/order.html`);
  await (await page.$('#files')).uploadFile(pngPath);
  await page.waitForSelector('.item');
  const info = await page.evaluate(() => ({
    items: document.querySelectorAll('.item').length,
    err: document.querySelector('#err') && !document.querySelector('#err').hidden ? document.querySelector('#err').textContent : '',
    payDisabled: document.querySelector('#pay').disabled,
    flags: [...document.querySelectorAll('.item-flag')].map(el => el.textContent)
  }));
  assert.equal(info.items, 1);
  assert.doesNotMatch(info.err || '', /small|resolution|quality|DPI/i);
  assert.equal(info.payDisabled, false);
  await page.waitForFunction(() => [...document.querySelectorAll('.item-flag')].some(el => /may print a little soft/i.test(el.textContent)));
  await page.close();
});

test('two-photo layouts auto-orient to the print, auto-fill, and support crop mode', { timeout: 180000 }, async () => {
  const a = path.join(dir, 'two-a.png');
  const b = path.join(dir, 'two-b.png');
  writeSolidPng(a, 800, 800, [180, 70, 70]);
  writeSolidPng(b, 800, 800, [40, 110, 80]);
  const page = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html`);
  page.on('dialog', d => d.dismiss());
  await (await page.$('#files')).uploadFile(a, b);
  await page.waitForSelector('.customize-btn');
  await page.click('.customize-btn');
  await waitForStudio(page);
  await page.waitForSelector('#luma-studio:not([hidden])');
  await page.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  const orient = await page.evaluate(() => ({
    portrait: LumaStudio.twoPhotoLayoutFor('4x6'),
    square: LumaStudio.twoPhotoLayoutFor('8x8'),
    landscape: LumaStudio.twoPhotoLayoutFor('6x4'),
    photoHasSide: LumaStudio.templatesFor('photo').some(t => t.id === 'grid-2-side' && t.slots.length === 2),
    photoHasStack: LumaStudio.templatesFor('photo').some(t => t.id === 'grid-2-stack' && t.slots.length === 2),
    cardHasSide: LumaStudio.templatesFor('card').some(t => t.id === 'grid-2-side' && t.slots.length === 2 && t.texts.some(x => x.role === 'greeting')),
    cardHasStack: LumaStudio.templatesFor('card').some(t => t.id === 'grid-2-stack' && t.slots.length === 2 && t.texts.some(x => x.role === 'greeting'))
  }));
  assert.equal(orient.portrait, 'grid-2-stack');
  assert.equal(orient.square, 'grid-2-side');
  assert.equal(orient.landscape, 'grid-2-side');
  assert.equal(orient.photoHasSide, true);
  assert.equal(orient.photoHasStack, true);
  assert.equal(orient.cardHasSide, true);
  assert.equal(orient.cardHasStack, true);

  const clicked = await page.evaluate(() => {
    const b = [...document.querySelectorAll('.ls-tpl')].find(el => el.textContent === 'Two photos stacked');
    if (b) b.click();
    return !!b;
  });
  assert.equal(clicked, true);
  await studioClick(page, '#ls-autofill');
  await page.waitForFunction(() => {
    const tpl = LumaStudio.currentTemplate();
    const st = LumaStudio.getState();
    return tpl && tpl.id === 'grid-2-stack' && tpl.slots.length === 2 && tpl.slots.every(s => st.slots[s.id] && st.slots[s.id].photoId);
  });

  const sizeChanged = await page.evaluate(() => {
    const sel = document.querySelector('#ls-size');
    const opt = [...sel.options].find(o => o.value === '8x8' || /8x8/.test(o.text));
    if (!opt) return false;
    sel.value = opt.value;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  });
  assert.equal(sizeChanged, true);
  await page.waitForFunction(() => LumaStudio.currentTemplate() && LumaStudio.currentTemplate().id === 'grid-2-side');
  const afterSquare = await page.evaluate(() => {
    const tpl = LumaStudio.currentTemplate();
    const st = LumaStudio.getState();
    return { id: tpl.id, filled: tpl.slots.filter(s => st.slots[s.id] && st.slots[s.id].photoId).length };
  });
  assert.equal(afterSquare.id, 'grid-2-side');
  assert.equal(afterSquare.filled, 2);

  const tapped = await page.evaluate(() => {
    const tpl = LumaStudio.currentTemplate();
    const id = tpl.slots[0].id;
    const node = (window.Konva && Konva.stages && Konva.stages[0] && Konva.stages[0].findOne('.slot-' + id));
    if (node) node.fire('mousedown');
    return id;
  });
  await page.waitForFunction(() => LumaStudio.inCropMode());
  const cropId = await page.evaluate(() => LumaStudio.cropSlotId());
  assert.equal(cropId, tapped);
  const cropBar = await page.$eval('#ls-crop-bar', el => !el.hidden);
  assert.equal(cropBar, true);

  await page.evaluate(() => {
    const b = document.querySelector('[data-product="card"]');
    if (b) b.click();
  });
  await page.waitForFunction(() => LumaStudio.getState() && LumaStudio.getState().product === 'card');
  const cardClick = await page.evaluate(() => {
    const b = [...document.querySelectorAll('.ls-tpl')].find(el => el.textContent === 'Two photos stacked');
    if (b) b.click();
    return !!b;
  });
  assert.equal(cardClick, true);
  await studioClick(page, '#ls-autofill');
  await page.waitForFunction(() => {
    const tpl = LumaStudio.currentTemplate();
    const st = LumaStudio.getState();
    return tpl && tpl.id === 'grid-2-stack' && tpl.slots.length === 2 && tpl.slots.every(s => st.slots[s.id] && st.slots[s.id].photoId) && tpl.texts.some(t => t.role === 'greeting');
  });
  await page.close();
});

test('pages do not side-scroll at iPhone SE width and form text stays at 16px', { timeout: 120000 }, async () => {
  const pages = [
    ['home', `http://127.0.0.1:${PORT}/`],
    ['order', `http://127.0.0.1:${PORT}/order.html`],
    ['contact', `http://127.0.0.1:${PORT}/contact.html`],
    ['success', `http://127.0.0.1:${PORT}/success.html`]
  ];
  for (const [label, url] of pages) {
    const page = await pageAt(375, 667, url);
    await page.waitForSelector('header');
    const info = await page.evaluate(() => {
      const inputs = [...document.querySelectorAll('input,select,textarea')].filter(el => {
        if (el.type === 'hidden' || el.type === 'checkbox' || el.type === 'radio' || el.type === 'file' || el.type === 'range' || el.type === 'color') return false;
        const st = getComputedStyle(el);
        return st.display !== 'none' && st.visibility !== 'hidden';
      }).map(el => ({ name: el.name || el.id, fontSize: parseFloat(getComputedStyle(el).fontSize) }));
      const menu = document.querySelector('.menu-t');
      const mb = menu && menu.getBoundingClientRect();
      return {
        overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
        inputs,
        menu: mb && { w: Math.round(mb.width), h: Math.round(mb.height) }
      };
    });
    assert.equal(info.overflowX, false, label + ' overflow ' + info.scrollW + ' > ' + info.clientW);
    for (const inp of info.inputs) {
      assert.ok(inp.fontSize >= 16, label + ' ' + inp.name + ' font-size ' + inp.fontSize);
    }
    assert.ok(info.menu.w >= 44 && info.menu.h >= 44, label + ' menu ' + JSON.stringify(info.menu));
    await page.close();
  }
});

test('main phone tap targets stay at least 44px and the cart bar stays on screen', { timeout: 120000 }, async () => {
  const page = await pageAt(375, 667, `http://127.0.0.1:${PORT}/order.html`);
  await page.waitForSelector('#open-studio-card');
  const measure = () => page.evaluate(() => {
    function box(sel) {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || el.hidden || !r.width) return null;
      return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom), right: Math.round(r.right) };
    }
    const summary = document.querySelector('.summary');
    const sr = summary && summary.getBoundingClientRect();
    return {
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      menu: box('.menu-t'),
      customize: box('.customize-btn'),
      rm: box('.item .rm'),
      studioCard: box('#open-studio-card'),
      studioPhoto: box('#open-studio-photo'),
      next: box('#step-next'),
      back: box('#step-back'),
      pay: box('#pay'),
      steps: [...document.querySelectorAll('#stepper button')].map(b => { const r = b.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; }),
      product: [...document.querySelectorAll('#prodpick button, .prodpick .btn')].map(el => {
        const r = el.getBoundingClientRect();
        return { text: el.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height) };
      }),
      summary: sr && { top: Math.round(sr.top), bottom: Math.round(sr.bottom), vh: innerHeight, fullyVisible: sr.top >= 0 && sr.bottom <= innerHeight + 1 }
    };
  });
  const big = (info, keys, label) => {
    for (const key of keys) {
      assert.ok(info[key], label + ': ' + key + ' missing');
      assert.ok(info[key].w >= 44 && info[key].h >= 44, label + ': ' + key + ' ' + JSON.stringify(info[key]));
    }
  };
  // Step 1 · Photos
  let info = await measure();
  assert.equal(info.overflowX, false);
  big(info, ['menu', 'studioCard', 'studioPhoto', 'next'], 'step 1');
  for (const b of info.product) assert.ok(b.h >= 44, 'product ' + b.text + ' ' + b.h);
  for (const b of info.steps) assert.ok(b.h >= 44, 'stepper ' + JSON.stringify(b));
  assert.equal(info.summary.fullyVisible, true, JSON.stringify(info.summary));
  // Step 2 · Size & finish (an upload moves the shopper here)
  const photoPath = path.join(dir, 'mobile-usability.png');
  writeSolidPng(photoPath, 900, 1350, [40, 90, 70]);
  await (await page.$('#files')).uploadFile(photoPath);
  await page.waitForSelector('.item .rm');
  await page.waitForFunction(() => window.LumaSteps.current() === 2);
  info = await measure();
  assert.equal(info.overflowX, false);
  big(info, ['customize', 'rm', 'next', 'back'], 'step 2');
  assert.equal(info.summary.fullyVisible, true, JSON.stringify(info.summary));
  // Step 3 · Pickup & pay
  await page.evaluate(() => document.querySelector('#step-next').click());
  info = await measure();
  big(info, ['pay', 'back'], 'step 3');
  assert.equal(info.next, null);
  assert.equal(info.summary.fullyVisible, true, JSON.stringify(info.summary));
  // Nothing in step 3 hides under the fixed bar once scrolled to the end.
  const covered = await page.evaluate(async () => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
    await new Promise(r => setTimeout(r, 100));
    const bar = document.querySelector('.summary').getBoundingClientRect();
    const last = [...document.querySelectorAll('.step.on fieldset')].pop().getBoundingClientRect();
    return last.bottom > bar.top + 1;
  });
  assert.equal(covered, false);
  await page.close();
});

test('the phone studio uses a bottom tab bar and keeps Add to cart on screen', { timeout: 180000 }, async () => {
  const photoPath = path.join(dir, 'studio-mobile-tab.png');
  writeSolidPng(photoPath, 900, 1350, [40, 90, 70]);
  const page = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html`);
  page.on('dialog', d => d.dismiss());
  await (await page.$('#files')).uploadFile(photoPath);
  await page.waitForSelector('.customize-btn');
  await page.click('.customize-btn');
  await waitForStudio(page);
  await page.waitForSelector('#luma-studio:not([hidden])');
  await page.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  await delay(300);
  const tabs = await page.$$eval('#ls-tabbar [data-tab]', btns => btns.map(b => ({ tab: b.getAttribute('data-tab'), text: b.innerText.replace(/\s+/g,'') })));
  assert.deepEqual(tabs.map(t => t.tab), ['templates', 'layout', 'photos', 'crop', 'text', 'stickers', 'bg', 'border']);
  assert.deepEqual(tabs.map(t => t.text), ['Templates', 'Layout', 'Photos', 'Crop', 'Text', 'Stickers', 'Background', 'Border']);

  async function layoutOf(tab) {
    if (tab) {
      await page.click('#ls-tabbar [data-tab="' + tab + '"]');
      await delay(200);
    }
    return page.evaluate(() => {
      const tabbar = document.querySelector('#ls-tabbar');
      const add = document.querySelector('.ls-add');
      const preview = document.querySelector('.ls-preview-col');
      const tools = document.querySelector('.ls-tools');
      const open = [...document.querySelectorAll('.ls-section[data-panel].is-open')].map(s => s.getAttribute('data-panel'));
      const hiddenPanels = [...document.querySelectorAll('.ls-section[data-panel]')].filter(s => getComputedStyle(s).display === 'none').map(s => s.getAttribute('data-panel'));
      const tr = tabbar.getBoundingClientRect();
      const ar = add.getBoundingClientRect();
      const pr = preview.getBoundingClientRect();
      const toolR = tools.getBoundingClientRect();
      return {
        tabDisplay: getComputedStyle(tabbar).display,
        tabLabels: [...tabbar.querySelectorAll('[data-tab]')].filter(b => b.classList.contains('is-on')).map(b => b.getAttribute('data-tab')),
        open,
        hiddenPanels,
        overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        previewH: Math.round(pr.height),
        toolsH: Math.round(toolR.height),
        add: { w: Math.round(ar.width), h: Math.round(ar.height), top: Math.round(ar.top), bottom: Math.round(ar.bottom), inBar: !!add.closest('.ls-cart-bar') },
        tabbar: { h: Math.round(tr.height), top: Math.round(tr.top), bottom: Math.round(tr.bottom), vh: innerHeight },
        tabSizes: [...tabbar.querySelectorAll('[data-tab]')].map(b => {
          const r = b.getBoundingClientRect();
          return { tab: b.getAttribute('data-tab'), w: Math.round(r.width), h: Math.round(r.height) };
        })
      };
    });
  }

  const crop = await layoutOf(null); // auto-enters crop on single photo
  assert.equal(crop.tabDisplay, 'flex');
  assert.equal(crop.overflowX, false);
  assert.ok(crop.previewH >= 200, 'preview too short ' + crop.previewH);
  assert.ok(crop.toolsH >= 80, 'tools crushed ' + crop.toolsH);
  assert.equal(crop.add.inBar, true);
  assert.ok(crop.add.h >= 44 && crop.add.w >= 200, JSON.stringify(crop.add));
  assert.ok(crop.add.top >= 0 && crop.add.bottom <= 844 + 1, 'Add to cart off screen ' + JSON.stringify(crop.add));
  assert.ok(crop.tabbar.top < 844 && crop.tabbar.bottom <= 844 + 1, 'tab bar off screen ' + JSON.stringify(crop.tabbar));
  for (const t of crop.tabSizes) {
    assert.ok(t.w >= 44 && t.h >= 44, JSON.stringify(t));
  }
  assert.ok(crop.open.includes('crop') || crop.tabLabels.includes('crop') || crop.tabLabels.includes('layout'), JSON.stringify(crop));

  for (const tab of ['templates', 'layout', 'photos', 'crop', 'text', 'stickers', 'bg', 'border']) {
    const st = await layoutOf(tab);
    assert.deepEqual(st.tabLabels, [tab], tab + ' not selected');
    assert.ok(st.open.every(p => p === tab), tab + ' open ' + JSON.stringify(st.open));
    assert.ok(!st.hiddenPanels.includes(tab), tab + ' hidden ' + JSON.stringify(st.hiddenPanels));
    assert.ok(st.previewH >= 200, tab + ' preview ' + st.previewH);
    assert.equal(st.overflowX, false, tab + ' overflow');
    assert.ok(st.add.top >= 0 && st.add.bottom <= 844 + 1, tab + ' add off screen');
  }

  const desktop = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html`);
  desktop.on('dialog', d => d.dismiss());
  await (await desktop.$('#files')).uploadFile(photoPath);
  await desktop.waitForSelector('.customize-btn');
  await desktop.click('.customize-btn');
  await waitForStudio(desktop);
  await desktop.waitForSelector('#luma-studio:not([hidden])');
  await desktop.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  await delay(200);
  const desk = await desktop.evaluate(() => {
    const tabbar = document.querySelector('#ls-tabbar');
    const add = document.querySelector('.ls-add');
    const sections = [...document.querySelectorAll('.ls-section[data-panel]')];
    return {
      tabDisplay: tabbar ? getComputedStyle(tabbar).display : 'missing',
      addInTop: !!(add && add.closest('.ls-top-actions')),
      visibleSections: sections.filter(s => getComputedStyle(s).display !== 'none').map(s => s.getAttribute('data-panel'))
    };
  });
  assert.equal(desk.tabDisplay, 'none');
  assert.equal(desk.addInTop, true);
  assert.ok(desk.visibleSections.includes('templates'));
  assert.ok(desk.visibleSections.includes('layout'));
  assert.ok(desk.visibleSections.includes('photos'));
  assert.ok(desk.visibleSections.includes('text'));
  assert.ok(desk.visibleSections.includes('bg'));
  assert.ok(desk.visibleSections.includes('border'));
  assert.ok(desk.visibleSections.includes('stickers'));
  await desktop.close();
  await page.close();
});

test('holiday cards can be designed on the back and export two print files', { timeout: 180000 }, async () => {
  fs.mkdirSync('/workspace/editor-shots', { recursive: true });
  const photoPath = path.join(dir, 'card-back.png');
  writeSolidPng(photoPath, 1200, 1800, [30, 90, 70]);

  const page = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html`);
  page.on('dialog', d => d.accept());
  await page.waitForSelector('#open-studio-card');
  await page.click('#open-studio-card');
  await waitForStudio(page);
  await page.waitForSelector('#luma-studio:not([hidden])');
  await page.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  const nav = await page.evaluate(() => {
    const bar = document.querySelector('.ls-card-nav');
    const front = document.querySelector('.ls-side[data-side="front"]');
    const back = document.querySelector('.ls-side[data-side="back"]');
    const br = bar && bar.getBoundingClientRect();
    return {
      hidden: !bar || bar.hidden,
      note: document.querySelector('.ls-side-note') ? document.querySelector('.ls-side-note').textContent : '',
      front: front && { text: front.textContent, h: Math.round(front.getBoundingClientRect().height), w: Math.round(front.getBoundingClientRect().width) },
      back: back && { text: back.textContent, h: Math.round(back.getBoundingClientRect().height) },
      navTop: br && Math.round(br.top),
      previewTop: Math.round(document.querySelector('.ls-preview-col').getBoundingClientRect().top)
    };
  });
  assert.equal(nav.hidden, false);
  assert.ok(nav.front && nav.front.h >= 44 && nav.front.w >= 44, JSON.stringify(nav.front));
  assert.ok(nav.back && nav.back.h >= 44, JSON.stringify(nav.back));
  assert.ok(nav.navTop < nav.previewTop, 'front/back should sit above the preview ' + JSON.stringify(nav));

  await page.click('.ls-side[data-side="back"]');
  await page.waitForFunction(() => document.querySelector('.ls-side[data-side="back"]').classList.contains('is-on'));
  const backUi = await page.evaluate(() => ({
    title: document.querySelector('.ls-title').textContent,
    heading: document.querySelector('#ls-layout-heading') && document.querySelector('#ls-layout-heading').textContent,
    templates: [...document.querySelectorAll('.ls-tpl')].map(t => t.textContent),
    designed: LumaStudio.isBackDesigned()
  }));
  assert.match(backUi.title, /back/i);
  assert.match(backUi.heading, /Back layout/);
  assert.ok(backUi.templates.includes('Blank back'));
  assert.ok(backUi.templates.includes('One photo'));
  assert.ok(backUi.templates.includes('Two photos side by side'));
  assert.ok(backUi.templates.includes('Two photos stacked'));
  assert.ok(backUi.templates.includes('Three photos'));
  assert.ok(backUi.templates.includes('Four photos'));
  assert.ok(backUi.templates.includes('Personal message'));
  assert.ok(backUi.templates.includes('Centered greeting'));
  assert.equal(backUi.designed, false);

  await page.evaluate(() => {
    const b = [...document.querySelectorAll('.ls-tpl')].find(el => el.textContent === 'One photo');
    if (b) b.click();
  });
  await page.waitForFunction(() => LumaStudio.currentTemplate() && LumaStudio.currentTemplate().id === 'back-photo');
  const fileInput = await page.$('#ls-file');
  await fileInput.uploadFile(photoPath);
  await studioClick(page, '#ls-autofill');
  await page.waitForFunction(() => {
    const st = LumaStudio.getState();
    return st && st.back && st.back.slots && Object.keys(st.back.slots).some(k => st.back.slots[k].photoId);
  });
  assert.equal(await page.evaluate(() => LumaStudio.isBackDesigned()), true);

  const exported = await page.evaluate(async () => {
    const out = await LumaStudio.exportDesign();
    return {
      frontName: out.file && out.file.name,
      backName: out.backFile && out.backFile.name,
      doubleSided: !!out.doubleSided,
      width: out.width,
      height: out.height,
      backWidth: out.backWidth,
      backHeight: out.backHeight,
      frontSize: out.file && out.file.size,
      backSize: out.backFile && out.backFile.size
    };
  });
  assert.equal(exported.doubleSided, true);
  assert.equal(exported.frontName, 'luma-card-5x7_front.jpg');
  assert.equal(exported.backName, 'luma-card-5x7_back.jpg');
  assert.equal(exported.width, exported.backWidth);
  assert.equal(exported.height, exported.backHeight);
  assert.equal(exported.width, 1500);
  assert.equal(exported.height, 2100);
  assert.ok(exported.frontSize > 1000 && exported.backSize > 1000);

  await page.screenshot({ path: '/workspace/editor-shots/desktop-card-back-photos.png', fullPage: false });

  await page.click('.ls-add');
  const confirm = await page.$('#ls-lowres-dialog:not([hidden])');
  if (confirm) await page.click('#ls-order-anyway');
  await page.waitForFunction(() => [...document.querySelectorAll('.item-flag')].some(el => /double-sided/.test(el.textContent)));
  const line = await page.evaluate(() => ({
    flag: [...document.querySelectorAll('.item-flag')].map(el => el.textContent).join(' | '),
    product: document.querySelector('.item .pt').value
  }));
  assert.match(line.flag, /Designed in studio · print as-is · double-sided/);
  assert.equal(line.product, 'invitations');
  await page.close();

  const phone = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html`);
  phone.on('dialog', d => d.dismiss());
  await phone.waitForSelector('#open-studio-card');
  await phone.click('#open-studio-card');
  await waitForStudio(phone);
  await phone.waitForSelector('#luma-studio:not([hidden])');
  await phone.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  await delay(300);
  const phoneNav = await phone.evaluate(() => {
    const bar = document.querySelector('.ls-card-nav');
    const front = document.querySelector('.ls-side[data-side="front"]');
    const back = document.querySelector('.ls-side[data-side="back"]');
    const tabbar = document.querySelector('#ls-tabbar');
    const br = bar.getBoundingClientRect();
    const tr = tabbar.getBoundingClientRect();
    return {
      hidden: bar.hidden,
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      frontH: Math.round(front.getBoundingClientRect().height),
      backH: Math.round(back.getBoundingClientRect().height),
      navBottom: Math.round(br.bottom),
      tabTop: Math.round(tr.top),
      navOnScreen: br.top >= 0 && br.bottom <= innerHeight + 1,
      tabOnScreen: tr.top < innerHeight && tr.bottom <= innerHeight + 1
    };
  });
  assert.equal(phoneNav.hidden, false);
  assert.equal(phoneNav.overflowX, false);
  assert.ok(phoneNav.frontH >= 44 && phoneNav.backH >= 44, JSON.stringify(phoneNav));
  assert.ok(phoneNav.navOnScreen, JSON.stringify(phoneNav));
  assert.ok(phoneNav.navBottom < phoneNav.tabTop, 'front/back should not sit under the tab bar');
  await phone.screenshot({ path: '/workspace/editor-shots/phone-card-front-back-toggle.png', fullPage: false });
  await phone.click('.ls-side[data-side="back"]');
  await phone.waitForFunction(() => document.querySelector('.ls-side[data-side="back"]').classList.contains('is-on'));
  await phone.evaluate(() => {
    const b = [...document.querySelectorAll('.ls-tpl')].find(el => el.textContent === 'One photo');
    if (b) b.click();
  });
  await delay(200);
  await phone.screenshot({ path: '/workspace/editor-shots/phone-card-back-photos.png', fullPage: false });
  await phone.close();
});

test('stickers can be added, moved, undone, and exported at print resolution', { timeout: 180000 }, async () => {
  fs.mkdirSync('/workspace/editor-shots', { recursive: true });
  const desktop = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html`);
  desktop.on('dialog', d => d.dismiss());
  await desktop.click('#open-studio-card');
  await waitForStudio(desktop);
  await desktop.waitForSelector('#luma-studio:not([hidden])');
  await desktop.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  const catalog = await desktop.evaluate(() => LumaStudio.stickers());
  const ids = catalog.map(s => s.id);
  for (const need of ['snowflake', 'ornament', 'tree', 'gift', 'star', 'holly', 'candy-cane', 'santa-hat', 'merry-christmas', 'happy-new-year', 'feliz-navidad', 'heart', 'balloon', 'confetti', 'congrats', 'cake', 'circle', 'square', 'diamond', 'badge']) {
    assert.ok(ids.includes(need), 'missing sticker ' + need);
  }
  assert.ok(catalog.length >= 50, 'expected a full sticker set, got ' + catalog.length);
  for (const group of ['holiday', 'winter', 'lettering', 'celebration', 'frames', 'cute']) {
    assert.ok(catalog.some(s => s.group === group), 'missing group ' + group);
  }

  await desktop.evaluate(() => {
    const g = document.querySelector('[data-sticker-group="winter"]');
    if (g) g.click();
  });
  await desktop.click('[data-sticker="snowflake"]');
  await desktop.waitForFunction(() => (LumaStudio.getState().stickers || []).some(s => s.type === 'snowflake'));
  const added = await desktop.evaluate(() => {
    const s = LumaStudio.getState().stickers[0];
    return { n: LumaStudio.getState().stickers.length, type: s.type, x: s.x, y: s.y };
  });
  assert.equal(added.n, 1);
  assert.equal(added.type, 'snowflake');

  const moved = await desktop.evaluate(() => {
    const stage = Konva.stages[0];
    const node = stage.findOne(n => n.name && String(n.name()).indexOf('sticker-') === 0);
    if (!node) return { ok: false };
    const start = { x: node.x(), y: node.y() };
    node.x(node.x() - 80);
    node.y(node.y() + 60);
    node.fire('dragend');
    const s = LumaStudio.getState().stickers[0];
    return { ok: true, start, next: { x: s.x, y: s.y } };
  });
  assert.equal(moved.ok, true);
  assert.ok(moved.next.x !== added.x || moved.next.y !== added.y, JSON.stringify(moved));

  await desktop.click('[data-act="undo"]');
  await delay(200);
  const afterUndo = await desktop.evaluate(() => (LumaStudio.getState().stickers || []).map(s => ({ type: s.type, x: s.x, y: s.y })));
  const undoWorked = afterUndo.length === 0 || (afterUndo.length === 1 && Math.abs(afterUndo[0].x - added.x) < 0.02 && Math.abs(afterUndo[0].y - added.y) < 0.02);
  assert.ok(undoWorked, 'undo did not revert sticker change ' + JSON.stringify(afterUndo));
  if (afterUndo.length === 0) {
    await desktop.click('[data-sticker="snowflake"]');
    await desktop.waitForFunction(() => (LumaStudio.getState().stickers || []).length === 1);
  }
  await desktop.evaluate(() => {
    const g = document.querySelector('[data-sticker-group="holiday"]');
    if (g) g.click();
  });
  await desktop.click('[data-sticker="tree"]');
  await desktop.waitForFunction(() => (LumaStudio.getState().stickers || []).length >= 1);
  await desktop.evaluate(() => {
    const b = document.querySelector('[data-sticker-group="celebration"]');
    if (b) b.click();
  });
  await desktop.click('[data-sticker="heart"]');
  await desktop.waitForFunction(() => (LumaStudio.getState().stickers || []).some(s => s.type === 'heart'));

  const exported = await desktop.evaluate(async () => {
    const out = await LumaStudio.exportDesign();
    const buf = await out.file.arrayBuffer();
    const blob = new Blob([buf], { type: 'image/jpeg' });
    const url = URL.createObjectURL(blob);
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    // Sample a grid and count pixels that are not near ivory/white page color.
    let ink = 0, total = 0;
    for (let y = 0; y < img.height; y += 8) {
      for (let x = 0; x < img.width; x += 8) {
        const p = ctx.getImageData(x, y, 1, 1).data;
        total++;
        if (p[0] < 200 || p[1] < 200 || p[2] < 200) ink++;
      }
    }
    URL.revokeObjectURL(url);
    return { width: out.width, height: out.height, size: out.file.size, ink, total, name: out.file.name };
  });
  assert.equal(exported.width, 1500);
  assert.equal(exported.height, 2100);
  assert.ok(exported.size > 1000);
  assert.ok(exported.ink > 20, 'sticker ink missing from export ' + JSON.stringify(exported));
  await desktop.screenshot({ path: '/workspace/editor-shots/desktop-stickers.png', fullPage: false });
  await desktop.screenshot({ path: '/workspace/editor-shots/desktop-stickers-v2.png', fullPage: false });
  await desktop.close();

  const phone = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html`);
  phone.on('dialog', d => d.dismiss());
  await phone.click('#open-studio-card');
  await waitForStudio(phone);
  await phone.waitForSelector('#luma-studio:not([hidden])');
  await phone.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  await delay(200);
  await phone.click('#ls-tabbar [data-tab="stickers"]');
  await delay(200);
  const phoneUi = await phone.evaluate(() => {
    const tab = document.querySelector('#ls-tabbar [data-tab="stickers"]');
    const panel = document.querySelector('.ls-section[data-panel="stickers"]');
    const tabbar = document.querySelector('#ls-tabbar');
    return {
      tabOn: tab.classList.contains('is-on'),
      panelOpen: panel.classList.contains('is-open'),
      panelDisplay: getComputedStyle(panel).display,
      lib: document.querySelectorAll('#ls-sticker-lib [data-sticker]').length,
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      tabH: Math.round(tab.getBoundingClientRect().height),
      tabW: Math.round(tab.getBoundingClientRect().width),
      tabbarOverflow: tabbar.scrollWidth > tabbar.clientWidth + 1
    };
  });
  assert.equal(phoneUi.tabOn, true);
  assert.equal(phoneUi.panelOpen, true);
  assert.notEqual(phoneUi.panelDisplay, 'none');
  assert.ok(phoneUi.lib >= 8, 'holiday library too small ' + phoneUi.lib);
  assert.equal(phoneUi.overflowX, false);
  assert.ok(phoneUi.tabH >= 44 && phoneUi.tabW >= 44, JSON.stringify(phoneUi));
  await phone.click('[data-sticker="tree"]');
  await phone.waitForFunction(() => (LumaStudio.getState().stickers || []).some(s => s.type === 'tree'));
  await delay(200);
  await phone.screenshot({ path: '/workspace/editor-shots/phone-stickers.png', fullPage: false });
  await phone.screenshot({ path: '/workspace/editor-shots/phone-stickers-v2.png', fullPage: false });
  await phone.close();
});


test('a design template loads, accepts photos and text edits, and exports', { timeout: 180000 }, async () => {
  fs.mkdirSync('/workspace/editor-shots', { recursive: true });
  const photoPath = path.join(dir, 'template-photo.png');
  writeSolidPng(photoPath, 1200, 1600, [40, 90, 70]);

  const desktop = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html`);
  desktop.on('dialog', d => d.dismiss());
  await desktop.click('#open-studio-card');
  await waitForStudio(desktop);
  await desktop.waitForSelector('#luma-studio:not([hidden])');
  await desktop.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  const catalog = await desktop.evaluate(() => LumaStudio.designTemplates());
  assert.ok(catalog.length >= 20, 'expected a full template set, got ' + catalog.length);
  for (const group of ['birthday', 'thank-you', 'baby', 'holiday', 'prints', 'celebration']) {
    assert.ok(catalog.some(t => t.category === group), 'missing category ' + group);
  }
  const classic = catalog.find(t => t.id === 'navy-winter');
  assert.ok(classic, 'missing navy-winter');
  assert.equal(classic.product, 'card');
  assert.ok(classic.hasBack);
  const dump = JSON.stringify(catalog);
  assert.equal(/Guerrero/i.test(dump), false);
  assert.equal(/Smith Family/i.test(dump), false);

  const filters = await desktop.$$eval('#ls-tpl-filters [data-tpl-filter]', btns => btns.map(b => b.getAttribute('data-tpl-filter')));
  assert.deepEqual(filters, ['all', 'birthday', 'thank-you', 'baby', 'holiday', 'celebration', 'prints']);
  await desktop.click('[data-tpl-filter="holiday"]');
  await desktop.waitForFunction(() => [...document.querySelectorAll('#ls-tpl-grid [data-design-template]')].every(b => {
    const id = b.getAttribute('data-design-template');
    const t = LumaStudio.designTemplates().find(x => x.id === id);
    return t && t.category === 'holiday';
  }));

  await desktop.click('[data-design-template="navy-winter"]');
  await desktop.waitForSelector('#ls-tpl-preview:not([hidden])');
  await desktop.click('#ls-tpl-use');
  await desktop.waitForFunction(() => LumaStudio.getState() && LumaStudio.getState().designTemplateId === 'navy-winter');
  const loaded = await desktop.evaluate(() => {
    const st = LumaStudio.getState();
    const slots = st.slots || {};
    const empty = Object.keys(slots).every(id => !slots[id].photoId);
    const texts = (st.texts || []).map(t => t.text);
    return {
      product: st.product,
      sizeKey: st.sizeKey,
      empty,
      greeting: texts.includes('Happy Holidays'),
      family: texts.includes('Your Family Name'),
      stickers: (st.stickers || []).length,
      backDesigned: LumaStudio.isBackDesigned(),
      forbidden: texts.some(t => /Guerrero|Smith Family/i.test(t || ''))
    };
  });
  assert.equal(loaded.product, 'card');
  assert.equal(loaded.sizeKey, '5x7 (Pack of 25)');
  assert.equal(loaded.empty, true);
  assert.equal(loaded.greeting, true);
  assert.equal(loaded.family, true);
  assert.equal(loaded.stickers, 0);
  assert.equal(loaded.backDesigned, true);
  assert.equal(loaded.forbidden, false);

  await (await desktop.$('#ls-file')).uploadFile(photoPath);
  await desktop.waitForFunction(() => {
    const slots = LumaStudio.getState().slots || {};
    return Object.keys(slots).some(id => slots[id].photoId);
  });
  await desktop.evaluate(() => {
    const done = document.querySelector('#ls-crop-done');
    const bar = document.querySelector('#ls-crop-bar');
    if (done && bar && !bar.hidden) done.click();
  });
  async function editText(role, value) {
    const pos = await desktop.evaluate((roleName) => {
      const t = (LumaStudio.getState().texts || []).find(x => x.role === roleName);
      if (!t) return null;
      const node = Konva.stages[0].findOne(n => n.name && String(n.name()) === 'text-' + t.id);
      if (!node) return null;
      const r = node.getClientRect();
      const c = Konva.stages[0].container().getBoundingClientRect();
      return { x: c.left + r.x + Math.min(40, r.width / 2), y: c.top + r.y + Math.min(12, Math.max(4, r.height / 2)) };
    }, role);
    assert.ok(pos, 'missing text ' + role);
    await desktop.mouse.click(pos.x, pos.y);
    await desktop.waitForSelector('#ls-text-controls:not([hidden])');
    await desktop.$eval('#ls-text', (el, v) => {
      el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
  }
  await editText('from', 'Your Family Name');
  await editText('greeting', 'Happy Holidays');
  const afterEdit = await desktop.evaluate(() => (LumaStudio.getState().texts || []).map(t => t.text));
  assert.ok(afterEdit.includes('Happy Holidays'));
  assert.ok(afterEdit.includes('Your Family Name'));

  const exported = await desktop.evaluate(async () => {
    const out = await LumaStudio.exportDesign();
    return {
      width: out.width,
      height: out.height,
      size: out.file && out.file.size,
      doubleSided: !!out.doubleSided,
      hasBack: !!(out.backFile && out.backFile.size)
    };
  });
  assert.equal(exported.width, 1500);
  assert.equal(exported.height, 2100);
  assert.ok(exported.size > 1000);
  assert.equal(exported.doubleSided, true);
  assert.equal(exported.hasBack, true);

  await desktop.waitForFunction(() => [...document.querySelectorAll('#ls-tpl-grid img')].filter(i => i.src && !i.hidden).length >= 4, { timeout: 30000 });
  await desktop.evaluate(() => {
    const grid = document.querySelector('#ls-tpl-grid');
    if (grid) grid.scrollTop = 0;
    const tools = document.querySelector('.ls-tool-scroll');
    if (tools) tools.scrollTop = 0;
  });
  await desktop.screenshot({ path: '/workspace/editor-shots/desktop-templates.png', fullPage: false });
  await desktop.close();

  const phone = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html`);
  phone.on('dialog', d => d.dismiss());
  await phone.click('#open-studio-card');
  await waitForStudio(phone);
  await phone.waitForSelector('#luma-studio:not([hidden])');
  await phone.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  await delay(200);
  const phoneUi = await phone.evaluate(() => {
    const tab = document.querySelector('#ls-tabbar [data-tab="templates"]');
    const panel = document.querySelector('.ls-section[data-panel="templates"]');
    return {
      tabOn: tab && tab.classList.contains('is-on'),
      panelOpen: panel && panel.classList.contains('is-open'),
      panelDisplay: panel ? getComputedStyle(panel).display : 'missing',
      cards: document.querySelectorAll('#ls-tpl-grid [data-design-template]').length,
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      tabH: tab ? Math.round(tab.getBoundingClientRect().height) : 0,
      tabW: tab ? Math.round(tab.getBoundingClientRect().width) : 0
    };
  });
  assert.equal(phoneUi.tabOn, true);
  assert.equal(phoneUi.panelOpen, true);
  assert.notEqual(phoneUi.panelDisplay, 'none');
  assert.ok(phoneUi.cards >= 8, 'template grid too small ' + phoneUi.cards);
  assert.equal(phoneUi.overflowX, false);
  assert.ok(phoneUi.tabH >= 44 && phoneUi.tabW >= 44, JSON.stringify(phoneUi));
  await phone.waitForFunction(() => [...document.querySelectorAll('#ls-tpl-grid img')].filter(i => i.src && !i.hidden).length >= 4, { timeout: 30000 });
  await delay(200);
  await phone.screenshot({ path: '/workspace/editor-shots/phone-templates.png', fullPage: false });
  await phone.close();
});


function writeLargeJpeg(file, w, h, seed) {
  const { spawnSync } = require('child_process');
  const r = spawnSync('python3', ['-c',
    'from PIL import Image; import sys\n'
    + 'w,h,s=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3])\n'
    + "im=Image.new('RGB',(w,h))\n"
    + 'pix=im.load()\n'
    + 'for y in range(0,h,8):\n'
    + '  for x in range(0,w,8):\n'
    + '    c=((x*17+s)%256,(y*11+s*3)%256,((x+y+s)*5)%256)\n'
    + '    for dy in range(8):\n'
    + '      if y+dy>=h: break\n'
    + '      for dx in range(8):\n'
    + '        if x+dx>=w: break\n'
    + '        pix[x+dx,y+dy]=c\n'
    + "im.save(sys.argv[4],'JPEG',quality=85)\n",
    String(w), String(h), String(seed), file], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('jpeg write failed: ' + (r.stderr || r.stdout));
}

function memInfo() {
  const m = performance.memory || {}
  const canvases = [...document.querySelectorAll('canvas')]
  const pixels = canvases.reduce((n, c) => n + (c.width * c.height), 0)
  return {
    used: m.usedJSHeapSize || 0,
    total: m.totalJSHeapSize || 0,
    limit: m.jsHeapSizeLimit || 0,
    canvases: canvases.length,
    canvasPixels: pixels
  }
}

const CARD_TEMPLATES = {
  'birthday': ['classic-blush-birthday', 'classic-navy-gold-birthday'],
  'thank-you': ['classic-sage-thank-you', 'classic-caramel-thank-you'],
  'baby': ['classic-powder-baby', 'classic-butter-baby']
};
const CARD_TEMPLATE_IDS = Object.values(CARD_TEMPLATES).flat();
const TWO_PHOTO_TEMPLATES = ['classic-butter-baby'];
const CHRISTMAS_TEMPLATE_IDS = ['classic-christmas', 'feliz-navidad', 'photo-overlay', 'classic-sage-gingham', 'classic-navy-tartan', 'classic-buffalo-check', 'classic-green-tartan', 'classic-candy-cane', 'classic-two-photo-plaid', 'holiday-style-1', 'holiday-style-2', 'holiday-style-3', 'holiday-style-4'];
const RETIRED_TEMPLATE_IDS = ['birthday-style-1', 'birthday-style-2', 'birthday-style-3', 'birthday-style-4', 'thank-you-modern', 'baby-announcement-modern', 'birthday-bash', 'thank-you'];

test('studio template artwork is original vector art with no copied design assets', { timeout: 60000 }, async () => {
  const art = fs.readFileSync(path.join(__dirname, '..', 'public', 'studio-art.js'), 'utf8');
  const tpl = fs.readFileSync(path.join(__dirname, '..', 'public', 'studio-templates.js'), 'utf8');
  for (const src of [art, tpl]) {
    assert.doesNotMatch(src, /\bcanva\b/i);
    assert.doesNotMatch(src, /data:image\/(png|jpe?g|webp)/i, 'no embedded bitmaps');
    assert.doesNotMatch(src, /templates\/personal|card-designs\//, 'studio never loads the sample previews');
  }
  // Only the SVG namespace URL appears; nothing is fetched from elsewhere.
  const urls = art.match(/https?:\/\/[^\s"'<>]+/g) || [];
  assert.deepEqual([...new Set(urls)], ['http://www.w3.org/2000/svg']);
  for (const motif of ['function check(', 'function tartan(', 'function stripes(', 'function holly(', 'function mistletoe(', 'function bow(', 'function pine(', 'function pinecone(']) {
    assert.ok(art.includes(motif), 'missing hand-drawn motif ' + motif);
  }
});

test('Luma card templates load in their groups with art, empty photo frames and editable words', { timeout: 240000 }, async () => {
  const page = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html`);
  page.on('dialog', d => d.dismiss());
  await page.click('#open-studio-card');
  await waitForStudio(page);
  await page.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  const catalog = await page.evaluate(() => LumaStudio.designTemplates());
  for (const [group, ids] of Object.entries(CARD_TEMPLATES)) {
    for (const id of ids) {
      const t = catalog.find(x => x.id === id);
      assert.ok(t, 'missing template ' + id);
      assert.equal(t.category, group, id);
      assert.equal(t.product, 'card');
      assert.equal(t.sizeKey, '5x7 (Pack of 25)');
      assert.ok(t.art, id + ' has artwork');
      assert.equal(t.photoCount, TWO_PHOTO_TEMPLATES.includes(id) ? 2 : 1, id + ' photo frames');
    }
  }
  // Each group filter shows exactly its templates (groups hold only Luma card designs).
  for (const [group, ids] of Object.entries(CARD_TEMPLATES)) {
    await page.click(`[data-tpl-filter="${group}"]`);
    await page.waitForFunction(g => [...document.querySelectorAll('#ls-tpl-grid [data-design-template]')].every(b => LumaStudio.designTemplates().find(x => x.id === b.getAttribute('data-design-template')).category === g), {}, group);
    const shown = await page.$$eval('#ls-tpl-grid [data-design-template]', bs => bs.map(b => b.getAttribute('data-design-template')));
    assert.deepEqual(shown, ids);
    const thumbs = await page.$$eval('#ls-tpl-grid img', is => is.map(i => i.getAttribute('src')));
    assert.ok(thumbs.every(s => /img\/template-thumbs\/.+-front\.jpg$/.test(s)));
  }
  for (const id of CARD_TEMPLATE_IDS) {
    for (const f of [id + '-front.jpg', id + '-front-lg.jpg']) assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', 'img', 'template-thumbs', f)), f);
    const info = await page.evaluate(tid => {
      LumaStudio.applyDesignTemplate(tid);
      const st = LumaStudio.getState();
      const slots = Object.values(st.slots || {});
      return {
        id: st.designTemplateId,
        art: st.art,
        slots: slots.length,
        empty: slots.every(s => !s.photoId),
        stickers: (st.stickers || []).length,
        roles: (st.texts || []).map(t => t.role),
        texts: (st.texts || []).map(t => t.text),
        artNodes: Konva.stages[0].find(n => /^art-/.test(String(n.name && n.name()))).length,
        artLayoutsShown: (() => {
          const names = (window.LUMA_ART_LAYOUTS || []).map(l => l.name || l.label || l.id);
          return [...document.querySelectorAll('#ls-templates .ls-tpl')].filter(b => names.some(n => n && b.textContent.includes(n))).length;
        })()
      };
    }, id);
    assert.equal(info.id, id);
    assert.ok(info.art && info.art.bg && info.art.decor, id + ' art on');
    assert.equal(info.slots, TWO_PHOTO_TEMPLATES.includes(id) ? 2 : 1);
    assert.equal(info.empty, true, id + ' frames start empty');
    assert.equal(info.stickers, 0, id + ' keeps the no-stickers-on-templates rule');
    assert.ok(info.roles.includes('greeting'), id + ' greeting');
    assert.ok(info.roles.includes('from') || info.roles.includes('name'), id + ' name');
    assert.equal(info.texts.some(t => /Guerrero/i.test(t)), false, id);
    // Art layouts are offered only while in use, so the Layout list stays short.
    assert.ok(info.artLayoutsShown <= 1, id + ' shows ' + info.artLayoutsShown + ' art layouts');
  }
  await page.waitForFunction(() => Konva.stages[0].find(n => /^art-/.test(String(n.name && n.name()))).length >= 2);

  // Blush Gingham Scallop: the photo area is an empty frame, not a stock photo.
  await page.evaluate(() => LumaStudio.applyDesignTemplate('classic-blush-birthday'));
  const h3 = await page.evaluate(() => { const st = LumaStudio.getState(); return { slot: Object.values(st.slots)[0], layout: LumaStudio.currentTemplate().slots[0] }; });
  assert.equal(h3.slot.photoId, null);
  assert.ok(h3.layout.w >= 0.78 && h3.layout.h >= 0.72, 'large photo frame');

  // Butter Sage Two-Photo fills both frames and exports at print size with the art.
  await page.evaluate(() => LumaStudio.applyDesignTemplate('classic-butter-baby'));
  const a = path.join(dir, 'plaid-a.png'); const b = path.join(dir, 'plaid-b.png');
  writeSolidPng(a, 1200, 900, [180, 40, 40]);
  writeSolidPng(b, 1400, 900, [40, 120, 60]);
  await (await page.$('#ls-file')).uploadFile(a, b);
  await page.waitForFunction(() => { const s = LumaStudio.getState().slots; return Object.values(s).filter(x => x.photoId).length === 2; }, { timeout: 30000 }).catch(async () => {
    await page.evaluate(() => { const b = document.querySelector('#ls-autofill'); if (b) b.click(); });
    await page.waitForFunction(() => Object.values(LumaStudio.getState().slots).filter(x => x.photoId).length === 2);
  });
  await page.evaluate(() => { const d = document.querySelector('#ls-crop-done'); const bar = document.querySelector('#ls-crop-bar'); if (d && bar && !bar.hidden) d.click(); });
  // Edit the greeting, name and year through the studio's own text box.
  for (const [role, value] of [['greeting', 'WELCOME HOME'], ['name', 'Baby Lee'], ['text', 'BORN 2027']]) {
    await page.evaluate(r => {
      const t = LumaStudio.getState().texts.find(x => x.role === r);
      const node = Konva.stages[0].findOne(n => n.name && String(n.name()) === 'text-' + t.id);
      node.fire('mousedown', { evt: new MouseEvent('mousedown') }, true);
    }, role);
    await page.waitForSelector('#ls-text-controls:not([hidden])');
    await page.$eval('#ls-text', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, value);
  }
  const texts = await page.evaluate(() => LumaStudio.getState().texts.map(t => t.text));
  for (const v of ['WELCOME HOME', 'Baby Lee', 'BORN 2027']) assert.ok(texts.includes(v), v);
  const out = await page.evaluate(async () => {
    const o = await LumaStudio.exportDesign();
    return { w: o.width, h: o.height, size: o.file && o.file.size, caps: LumaStudio.memoryCaps() };
  });
  assert.equal(out.w, 1500);
  assert.equal(out.h, 2100);
  assert.ok(out.size > 50000, 'export carries the patterned art, got ' + out.size);
  assert.ok(out.w * out.h <= out.caps.maxCanvasPixels);

  // Picking a plain background swaps out the pattern but keeps the label and ornaments.
  await page.evaluate(() => LumaStudio.applyDesignTemplate('classic-blush-birthday'));
  await page.evaluate(() => { if (LumaStudio.setMobileTab) LumaStudio.setMobileTab('bg'); document.querySelector('#ls-bgs .ls-swatch[aria-label="Navy"]').click(); });
  const art = await page.evaluate(() => LumaStudio.getState().art);
  assert.equal(art.bg, false);
  assert.equal(art.decor, true);
  assert.equal(page.__errors, undefined, (page.__errors || []).join(','));
  await page.close();
});

test('Christmas templates are removed from the studio and the Holiday Cards page', { timeout: 120000 }, async () => {
  const page = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html`);
  page.on('dialog', d => d.dismiss());
  await page.click('#open-studio-card');
  await waitForStudio(page);
  await page.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  const info = await page.evaluate(() => ({
    ids: LumaStudio.designTemplates().map(t => t.id),
    groups: [...document.querySelectorAll('#ls-tpl-filters [data-tpl-filter]')].map(b => b.getAttribute('data-tpl-filter'))
  }));
  assert.equal(info.ids.length, 23);
  for (const id of CHRISTMAS_TEMPLATE_IDS) {
    assert.equal(info.ids.includes(id), false, id + ' is removed from the studio');
    for (const f of [`img/template-thumbs/${id}-front.jpg`, `img/template-thumbs/${id}-front-lg.jpg`]) {
      assert.equal(fs.existsSync(path.join(__dirname, '..', 'public', f)), false, f + ' removed');
    }
  }
  for (const g of ['classic-holiday', 'modern-holiday']) assert.equal(info.groups.includes(g), false, g + ' filter removed');
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'img', 'template-thumbs', 'manifest.json'), 'utf8'));
  assert.deepEqual(manifest.map(m => m.id).sort(), [...info.ids].sort(), 'thumbnail manifest matches the studio catalog');
  for (const m of manifest) for (const k of ['front', 'frontLg', 'back', 'backLg']) if (m[k]) assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', m[k])), m[k]);
  // An old deep link to a removed template still opens the studio, just without that template.
  const old = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html?type=invitations&design=card&template=classic-christmas`);
  await waitForStudio(old);
  await old.waitForSelector('#luma-studio:not([hidden])');
  assert.notEqual(await old.evaluate(() => LumaStudio.getState() && LumaStudio.getState().designTemplateId), 'classic-christmas');
  assert.equal(old.__errors, undefined, (old.__errors || []).join(','));
  await old.close();
  for (const root of ['public', 'static-site']) {
    const html = fs.readFileSync(path.join(__dirname, '..', root, 'holiday-cards.html'), 'utf8');
    for (const id of CHRISTMAS_TEMPLATE_IDS) assert.equal(html.includes(id), false, root + ' holiday-cards ' + id);
    assert.doesNotMatch(html, /merry christmas|feliz navidad|classic holiday|modern holiday/i, root);
    assert.match(html, /23 templates/);
  }
  assert.equal(page.__errors, undefined, (page.__errors || []).join(','));
  await page.close();
});

function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xFF) { i++; continue; }
    const m = buf[i + 1];
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}

test('Classic occasion cards replace the modern birthday, thank-you and baby templates', { timeout: 180000 }, async () => {
  const page = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/order.html`);
  page.on('dialog', d => d.dismiss());
  await page.click('#open-studio-card');
  await waitForStudio(page);
  await page.waitForFunction(() => document.querySelector('#ls-stage-host canvas'));
  const ids = await page.evaluate(() => LumaStudio.designTemplates().map(t => t.id));
  for (const id of RETIRED_TEMPLATE_IDS) {
    assert.equal(ids.includes(id), false, id + ' is retired');
    for (const f of [`img/template-thumbs/${id}-front.jpg`, `img/card-designs/${id}-480.jpg`, `img/card-designs/${id}-960.webp`]) {
      assert.equal(fs.existsSync(path.join(__dirname, '..', 'public', f)), false, f + ' removed');
    }
  }
  const minFrame = { 'classic-blush-birthday': [0.78, 0.72], 'classic-navy-gold-birthday': [0.82, 0.6], 'classic-sage-thank-you': [0.78, 0.72], 'classic-caramel-thank-you': [0.72, 0.46], 'classic-powder-baby': [0.78, 0.72], 'classic-butter-baby': [0.42, 0.58] };
  for (const id of ['birthday', 'thank-you', 'baby'].flatMap(g => CARD_TEMPLATES[g])) {
    const info = await page.evaluate(tid => {
      LumaStudio.applyDesignTemplate(tid);
      const st = LumaStudio.getState();
      return { slots: LumaStudio.currentTemplate().slots, empty: Object.values(st.slots).every(s => !s.photoId), stickers: (st.stickers || []).length, texts: st.texts.map(t => ({ role: t.role, text: t.text, y: t.y })) };
    }, id);
    assert.equal(info.empty, true, id);
    assert.equal(info.stickers, 0, id);
    for (const sl of info.slots) {
      assert.equal(sl.shape, undefined, id + ' frames are plain rectangles');
      assert.ok(sl.w >= minFrame[id][0] && sl.h >= minFrame[id][1], id + ' frame too small ' + JSON.stringify(sl));
      for (const t of info.texts) assert.ok(t.y + 0.01 < sl.y || t.y >= sl.y + sl.h - 0.005, `${id} ${t.role} overlaps the photo`);
    }
    if (/thank-you/.test(id)) assert.ok(info.texts.some(t => t.role === 'from' && t.text === 'Your Family Name'), id);
    assert.equal(info.texts.some(t => /Guerrero|Smith/i.test(t.text)), false, id);
  }
  assert.equal(page.__errors, undefined, (page.__errors || []).join(','));
  await page.close();
});

const PRINT_TEMPLATES = {
  'business-cards': ['business-card-classic-elegant', 'business-card-bold-modern', 'business-card-photo-led'],
  'flyers': ['flyer-classic-elegant', 'flyer-bold-modern', 'flyer-photo-led'],
  'posters': ['poster-event-11x17', 'poster-sale-11x17'],
  'brochure': ['brochure-trifold']
};

test('print templates show on their pages with compressed previews and real order paths', { timeout: 180000 }, async () => {
  const want = { 'business-cards': 'contact.html?topic=quote', 'flyers': 'order.html?type=flyers', 'posters': 'order.html?type=photo&size=11x17', 'brochure': 'contact.html?topic=quote' };
  for (const [file, groups] of [['templates.html', Object.keys(PRINT_TEMPLATES)], ['flyers.html', ['flyers']], ['posters.html', ['posters']]]) {
    for (const [width, height] of [[1280, 900], [390, 844]]) {
      const page = await pageAt(width, height, `http://127.0.0.1:${PORT}/${file}`);
      await page.waitForSelector('#templates .print-grid');
      const shown = await page.$$eval('#templates .print-grid', gs => gs.map(g => ({
        group: g.getAttribute('data-group'),
        items: [...g.querySelectorAll('.design-card')].map(c => ({
          id: c.querySelector('[data-lightbox]').getAttribute('data-lightbox'),
          img: c.querySelector('img').getAttribute('src'),
          order: c.querySelector('a.btn').getAttribute('href'),
          canva: (c.querySelector('a[data-canva]') || {}).href || null,
          canvaText: c.querySelector('a[data-canva]') && c.querySelector('a[data-canva]').textContent,
          note: (c.querySelector('.design-note') || {}).textContent || '',
          links: [...c.querySelectorAll('a')].map(a => ({ href: a.getAttribute('href'), h: Math.round(a.getBoundingClientRect().height) }))
        }))
      })));
      assert.deepEqual(shown.map(g => g.group), groups, file);
      for (const g of shown) {
        assert.deepEqual(g.items.map(i => i.id), PRINT_TEMPLATES[g.group]);
        for (const it of g.items) {
          assert.equal(it.img, `img/print-templates/${it.id}-480.jpg`);
          assert.equal(it.order, want[g.group], it.id);
          assert.match(it.canva || '', /^https:\/\/canva\.link\/[a-z0-9]+$/, it.id + ' has a public Canva template link');
          assert.equal(it.canvaText, 'Edit in Canva');
          assert.match(it.note, /Sign in to Canva/);
          for (const l of it.links) {
            assert.ok(l.h >= 44, it.id + ' tap target ' + l.h);
            assert.doesNotMatch(l.href, /canva\.com\/design\/[^/]+\/edit/, 'never link to the owner\'s Canva edit page');
          }
          for (const f of [`${it.id}-480.jpg`, `${it.id}-480.webp`, `${it.id}-960.jpg`, `${it.id}-960.webp`]) {
            const buf = fs.readFileSync(path.join(__dirname, '..', 'public', 'img', 'print-templates', f));
            assert.ok(buf.length < (f.includes('960') ? 260000 : 90000), f + ' is compressed: ' + buf.length);
            assert.doesNotMatch(buf.toString('latin1'), /guerrero|moroni|canva/i, f + ' carries no author metadata');
          }
        }
      }
      const html = await page.content();
      assert.doesNotMatch(html, /guerrero/i);
      assert.doesNotMatch(html, /18\s*[x×]\s*24/i, 'only sizes we print');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1), false, file + ' fits ' + width);
      assert.equal(page.__errors, undefined, (page.__errors || []).join(','));
      await page.close();
    }
  }
  const page = await pageAt(390, 844, `http://127.0.0.1:${PORT}/templates.html`);
  // The poster sits further down now that the free templates are above it; let its lazy preview load first.
  await page.$eval('[data-lightbox="poster-sale-11x17"]', el => el.scrollIntoView({ block: 'center' }));
  await page.waitForFunction(() => { const i = document.querySelector('[data-lightbox="poster-sale-11x17"] img'); return i.complete && i.naturalWidth > 0; });
  await page.click('[data-lightbox="poster-sale-11x17"]');
  await page.waitForFunction(() => document.querySelector('#design-lightbox').open && document.querySelector('#lb-img').complete);
  const lb = await page.evaluate(() => ({ name: document.querySelector('#lb-name').textContent, src: document.querySelector('#lb-img').getAttribute('src'), cta: document.querySelector('#lb-link').textContent, w: document.querySelector('#lb-img').naturalWidth }));
  assert.deepEqual(lb, { name: 'Sale Poster · 11×17', src: 'img/print-templates/poster-sale-11x17-960.jpg', cta: 'Order an 11×17 print', w: 960 });
  await page.close();
  const contact = await pageAt(390, 844, `http://127.0.0.1:${PORT}/contact.html?topic=template&design=${encodeURIComponent('Bold Modern flyer')}`);
  assert.match(await contact.$eval('textarea[name=message]', t => t.value), /Bold Modern flyer template\. Please send me the Canva link/);
  await contact.close();
});

test('a phone opens a Luma card template from a deep link and stays within memory limits', { timeout: 180000 }, async () => {
  const page = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html?type=invitations&design=card&template=classic-blush-birthday`);
  await waitForStudio(page);
  await page.waitForFunction(() => LumaStudio.getState() && LumaStudio.getState().designTemplateId === 'classic-blush-birthday', { timeout: 30000 });
  await page.waitForFunction(() => Konva.stages[0] && Konva.stages[0].find(n => /^art-/.test(String(n.name && n.name()))).length >= 3, { timeout: 15000 });
  const info = await page.evaluate(() => ({
    caps: LumaStudio.memoryCaps(),
    stages: Konva.stages.length,
    canvasPx: [...document.querySelectorAll('canvas')].reduce((n, c) => n + c.width * c.height, 0),
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    slot: LumaStudio.currentTemplate().slots[0]
  }));
  assert.ok(info.stages <= 2);
  assert.ok(info.caps.pixelRatio <= 2);
  assert.ok(info.canvasPx < 4000000, 'live canvases stay small on a phone: ' + info.canvasPx);
  assert.equal(info.overflow, false);
  assert.equal(info.slot.shape, undefined, 'v2 uses a large rectangular frame');
  assert.ok(info.slot.w >= 0.78 && info.slot.h >= 0.66, JSON.stringify(info.slot));
  await shot(page, 'studio-template-phone');
  assert.equal(page.__errors, undefined, (page.__errors || []).join(','));
  await page.close();
});

test('Holiday Cards shows the sample designs with a lightbox and studio links', { timeout: 120000 }, async () => {
  for (const [label, width, height] of [['desktop', 1280, 900], ['phone', 390, 844]]) {
    const page = await pageAt(width, height, `http://127.0.0.1:${PORT}/holiday-cards.html`);
    await page.waitForSelector('#designs .design-card');
    const cards = await page.$$eval('#designs .design-card', els => els.map(el => ({
      id: el.querySelector('[data-lightbox]').getAttribute('data-lightbox'),
      name: el.querySelector('.design-name').textContent,
      webp: el.querySelector('source[type="image/webp"]').getAttribute('srcset'),
      jpg: el.querySelector('img').getAttribute('src'),
      lazy: el.querySelector('img').getAttribute('loading'),
      href: el.querySelector('a').getAttribute('href'),
      link: el.querySelector('a').textContent,
      linkH: Math.round(el.querySelector('a').getBoundingClientRect().height)
    })));
    assert.equal(cards.length, 6);
    assert.deepEqual([...cards.map(c => c.id)].sort(), [...CARD_TEMPLATE_IDS].sort());
    for (const c of cards) {
      assert.equal(c.href, `order.html?type=invitations&design=card&template=${c.id}`);
      assert.equal(c.link, 'Design this in studio');
      assert.equal(c.webp, `img/card-designs/${c.id}-480.webp`);
      assert.equal(c.jpg, `img/card-designs/${c.id}-480.jpg`);
      assert.equal(c.lazy, 'lazy');
      assert.ok(c.linkH >= 44, c.id + ' link ' + c.linkH);
      for (const f of [`${c.id}-480.webp`, `${c.id}-480.jpg`, `${c.id}-960.webp`, `${c.id}-960.jpg`]) {
        const st = fs.statSync(path.join(__dirname, '..', 'public', 'img', 'card-designs', f));
        assert.ok(st.size < (f.includes('960') ? 260000 : 90000), f + ' is compressed: ' + st.size);
      }
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1), false);
    await page.click('[data-lightbox="classic-blush-birthday"]');
    await page.waitForFunction(() => document.querySelector('#design-lightbox').open);
    let lb = await page.evaluate(() => ({ name: document.querySelector('#lb-name').textContent, src: document.querySelector('#lb-img').getAttribute('src'), href: document.querySelector('#lb-link').getAttribute('href') }));
    assert.equal(lb.name, 'Blush Gingham Scallop · Birthday');
    assert.equal(lb.src, 'img/card-designs/classic-blush-birthday-960.jpg');
    assert.match(lb.href, /template=classic-blush-birthday$/);
    await page.click('.lightbox-nav[data-dir="1"]');
    lb = await page.evaluate(() => document.querySelector('#lb-name').textContent);
    assert.equal(lb, 'Navy Gold Ticket · Birthday');
    await page.waitForFunction(() => document.querySelector('#lb-img').complete);
    await shot(page, 'holiday-lightbox-' + label);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#design-lightbox').open);
    assert.equal(page.__errors, undefined, (page.__errors || []).join(','));
    await page.close();
  }
  // "Design this in studio" opens that template in the studio.
  const go = await pageAt(1280, 900, `http://127.0.0.1:${PORT}/holiday-cards.html`);
  await go.click('#designs a[href$="template=classic-butter-baby"]');
  await go.waitForFunction(() => window.LumaStudio && LumaStudio.getState() && LumaStudio.getState().designTemplateId === 'classic-butter-baby', { timeout: 45000 });
  assert.equal(await go.evaluate(() => LumaStudio.getState().product), 'card');
  await go.close();
});

test('the order form stays usable without loading the design studio', { timeout: 120000 }, async () => {
  const page = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html`)
  const info = await page.evaluate(() => ({
    studio: typeof LumaStudio !== 'undefined',
    konva: typeof Konva !== 'undefined',
    upload: !!document.querySelector('#files'),
    pay: !!document.querySelector('#pay')
  }))
  assert.equal(info.studio, false)
  assert.equal(info.konva, false)
  assert.equal(info.upload, true)
  assert.equal(info.pay, true)
  await page.close()
})

test('template gallery uses static thumbnails and does not spawn a Konva stage per template', { timeout: 180000 }, async () => {
  const page = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html`)
  await page.waitForSelector('#open-studio-card')
  await page.click('#open-studio-card')
  await waitForStudio(page)
  await page.waitForSelector('#ls-tpl-grid img')
  const info = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll('#ls-tpl-grid img')]
    const thumbs = imgs.map(i => i.getAttribute('src') || '')
    const stages = (window.Konva && Konva.stages) ? Konva.stages.length : 0
    const crash = document.querySelector('#ls-crash')
    return {
      count: imgs.length,
      allStatic: thumbs.every(s => /img\/template-thumbs\/.+-front\.jpg/.test(s)),
      thumbs,
      stages,
      pixelRatio: LumaStudio.memoryCaps().pixelRatio,
      cap: LumaStudio.memoryCaps(),
      crashBanner: !!crash
    }
  })
  assert.equal(info.count, 23)
  assert.equal(info.allStatic, true, 'gallery should use pre-rendered thumbs, got ' + info.thumbs.slice(0, 3).join(','))
  assert.ok(info.stages <= 2, 'too many Konva stages: ' + info.stages)
  assert.ok(info.pixelRatio <= 2)
  assert.equal(info.cap.workMaxEdge, 2048)
  assert.equal(info.cap.maxLongEdge, 4096)
  assert.ok(info.cap.maxCanvasPixels <= 16000000)
  assert.equal(info.crashBanner, true)
  await page.click('#ls-tpl-grid [data-design-template="navy-winter"]')
  await page.waitForSelector('#ls-tpl-preview:not([hidden])')
  const previewSrc = await page.$eval('#ls-tpl-preview-img', el => el.getAttribute('src'))
  assert.match(previewSrc, /img\/template-thumbs\/navy-winter-front-lg\.jpg/)
  await page.close()
})

test('large phone-studio photos are downscaled for editing and export stays within iOS canvas limits', { timeout: 240000 }, async () => {
  const files = []
  for (let i = 0; i < 8; i++) {
    const f = path.join(dir, `large-${i}.jpg`)
    writeLargeJpeg(f, 4000, 3000, 40 + i * 17)
    files.push(f)
  }
  const page = await pageAt(390, 844, `http://127.0.0.1:${PORT}/order.html`)
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 3 })
  const client = await page.target().createCDPSession()
  await client.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await page.waitForSelector('#open-studio-card')
  const beforeOpen = await page.evaluate(memInfo)
  await page.click('#open-studio-card')
  await waitForStudio(page)
  await page.waitForSelector('#ls-tpl-grid img')
  const afterOpen = await page.evaluate(memInfo)
  await page.click('#ls-tpl-grid [data-design-template="family-collage"]')
  await page.waitForSelector('#ls-tpl-preview:not([hidden])')
  await page.click('#ls-tpl-use')
  await page.waitForFunction(() => LumaStudio.getState() && LumaStudio.getState().designTemplateId === 'family-collage')
  const fileInput = await page.$('#ls-file')
  assert.ok(fileInput, 'photo input missing')
  await fileInput.uploadFile(...files)
  await page.waitForFunction(() => (window.LumaStudio && LumaStudio.getState() && document.querySelectorAll('.ls-tray-item').length >= 8) || (window.LumaStudio && (LumaStudio.getState() || {}).product), { timeout: 60000 })
  await page.waitForFunction(() => {
    const tray = document.querySelectorAll('.ls-tray-item').length
    return tray >= 5
  }, { timeout: 60000 }).catch(() => {})
  const afterPhotos = await page.evaluate(() => {
    const st = LumaStudio.getState()
    const tray = document.querySelectorAll('.ls-tray-item').length
    const ids = Object.keys((st && st.slots) || {})
    const sizes = ids.map(id => {
      const pid = st.slots[id] && st.slots[id].photoId
      return pid ? LumaStudio.workingImageSize(pid) : null
    }).filter(Boolean)
    return { tray, sizes, caps: LumaStudio.memoryCaps(), exportPx: LumaStudio.exportPixelSize(), mem: (performance.memory ? { used: performance.memory.usedJSHeapSize, limit: performance.memory.jsHeapSizeLimit } : {}), canvases: [...document.querySelectorAll('canvas')].map(c => ({ w: c.width, h: c.height, px: c.width * c.height })) }
  })
  assert.ok(afterPhotos.sizes.length >= 1, 'expected working images, tray=' + afterPhotos.tray)
  for (const s of afterPhotos.sizes) {
    assert.ok(Math.max(s.width, s.height) <= 2048, 'working image too large ' + JSON.stringify(s))
  }
  const exportPx = afterPhotos.exportPx
  assert.ok(exportPx.w * exportPx.h <= 16000000, 'export canvas too large ' + JSON.stringify(exportPx))
  assert.ok(Math.max(exportPx.w, exportPx.h) <= 4096)
  const biggestCanvas = afterPhotos.canvases.reduce((m, c) => Math.max(m, c.px), 0)
  assert.ok(biggestCanvas <= 16000000, 'live canvas too large ' + biggestCanvas)

  // switch tools and sides without crashing
  for (const tab of ['photos', 'stickers', 'layout', 'crop', 'text']) {
    const btn = await page.$(`#ls-tabbar [data-tab="${tab}"]`)
    if (btn) await btn.click()
  }
  await page.click('.ls-side[data-side="back"]')
  await page.waitForFunction(() => LumaStudio.getState().side === 'back')
  await page.click('.ls-side[data-side="front"]')
  const errors = page.__errors || []
  assert.equal(errors.length, 0, 'page errors: ' + errors.join(' | '))
  const stillOpen = await page.evaluate(() => LumaStudio.isOpen() && !document.querySelector('#luma-studio').hidden)
  assert.equal(stillOpen, true)
  const crashHidden = await page.evaluate(() => document.querySelector('#ls-crash').hidden)
  assert.equal(crashHidden, true)

  const out = await page.evaluate(async () => {
    const r = await LumaStudio.exportDesign()
    return { w: r.width, h: r.height, hasFile: !!(r.file && r.file.size), pixels: r.width * r.height }
  })
  assert.equal(out.hasFile, true)
  assert.ok(out.pixels <= 16000000, 'exported pixels ' + out.pixels)
  const afterExport = await page.evaluate(memInfo)
  const report = { beforeOpen, afterOpen, afterPhotos: afterPhotos.mem, afterExport, export: out, working: afterPhotos.sizes }
  fs.writeFileSync('/workspace/editor-shots/ios-memory-after.json', JSON.stringify(report, null, 2))
  await page.screenshot({ path: '/workspace/editor-shots/phone-studio-stress.png', fullPage: false })
  await page.close()
})

const DEC28_TEMPLATES = [
  { slug: 'valentine-arch-card-5x7', pages: 2, pdfPages: 2, order: 'order.html?type=invitations' },
  { slug: 'birthday-citrus-riso-card-5x7', pages: 2, pdfPages: 2, order: 'order.html?type=invitations' },
  { slug: 'mini-photo-book-2026-year-in-review-5.5x8.5', pages: 8, pdfPages: 8, order: 'contact.html' }
];

test('Dec 28 free templates offer print-ready PDFs and editable .docx files with clean metadata', { timeout: 180000 }, async () => {
  for (const root of ['public', 'static-site']) {
    const base = path.join(__dirname, '..', root);
    const html = fs.readFileSync(path.join(base, 'templates.html'), 'utf8');
    assert.match(html, /id="free-templates"/);
    assert.doesNotMatch(html, /luma-social|PHOTO BOOKS FROM|guerrero/i, root + ' skips the internal social set and personal names');
    for (const t of DEC28_TEMPLATES) {
      for (const ext of ['proof.pdf', 'editable.docx']) {
        const rel = `templates/dec28/${t.slug}-${ext}`;
        assert.ok(html.includes(`href="${rel}" download`), root + ' links ' + rel);
        const buf = fs.readFileSync(path.join(base, rel));
        assert.doesNotMatch(buf.toString('latin1'), /guerrero|moroni/i, rel + ' carries no personal name');
        if (ext === 'proof.pdf') {
          assert.equal(buf.subarray(0, 5).toString(), '%PDF-');
          assert.equal(buf.includes(Buffer.from('DCTDecode')), false, rel + ' has no JPEG streams');
          const info = buf.toString('latin1').match(/\/(Title|Author|Creator|Producer|Subject|Keywords)\s*\(/g) || [];
          assert.deepEqual(info, [], rel + ' metadata stripped');
        } else {
          const core = buf.toString('latin1');
          assert.ok(core.startsWith('PK'), rel + ' is a docx zip');
        }
      }
    }
    for (const f of fs.readdirSync(path.join(base, 'templates', 'dec28'))) assert.equal(DEC28_TEMPLATES.some(t => f.startsWith(t.slug)), true, 'unexpected file ' + f);
  }
  for (const base of [`http://127.0.0.1:${PORT}`, `http://127.0.0.1:${STATIC_PORT}`]) {
    for (const t of DEC28_TEMPLATES) {
      for (const ext of ['proof.pdf', 'editable.docx']) {
        const res = await fetch(`${base}/templates/dec28/${t.slug}-${ext}`);
        assert.equal(res.status, 200, `${base} ${t.slug} ${ext}`);
      }
    }
  }
  for (const [width, height] of [[1280, 900], [390, 844]]) {
    const page = await pageAt(width, height, `http://127.0.0.1:${PORT}/templates.html`);
    await page.waitForSelector('#free-templates .free-card');
    const shown = await page.evaluate(() => ({
      cards: [...document.querySelectorAll('#free-templates .free-card')].map(c => ({
        name: c.querySelector('.design-name').textContent,
        meta: c.querySelector('.design-meta').textContent,
        links: [...c.querySelectorAll('a')].map(a => ({ href: a.getAttribute('href'), text: a.textContent, h: Math.round(a.getBoundingClientRect().height), download: a.hasAttribute('download') })),
        imgs: [...c.querySelectorAll('img')].map(i => ({ src: i.getAttribute('src'), ok: i.complete ? i.naturalWidth > 0 : true })),
        text: c.textContent
      })),
      bookPages: document.querySelectorAll('#free-templates .free-pages figure').length,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      christmas: /christmas|feliz navidad/i.test(document.body.innerText)
    }));
    assert.equal(shown.cards.length, 3);
    assert.deepEqual(shown.cards.map(c => c.meta), ['5×7 in · front and back', '5×7 in · front and back', '5.5×8.5 in · 8 pages']);
    assert.equal(shown.bookPages, 8);
    shown.cards.forEach((c, i) => {
      const t = DEC28_TEMPLATES[i];
      assert.deepEqual(c.links.map(l => l.href), [`templates/dec28/${t.slug}-proof.pdf`, `templates/dec28/${t.slug}-editable.docx`, t.order]);
      assert.deepEqual(c.links.map(l => l.download), [true, true, false]);
      for (const l of c.links) assert.ok(l.h >= 44, c.name + ' tap target ' + l.h);
      assert.doesNotMatch(c.text, /\$\d/, c.name + ' shows no invented price');
      for (const im of c.imgs) {
        assert.match(im.src, /^img\/templates\/dec28\//);
        assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', im.src)), im.src);
      }
    });
    assert.equal(shown.overflow, false, 'templates page fits ' + width);
    assert.equal(shown.christmas, false);
    // Lightbox opens the larger preview for a new template.
    await page.click('[data-lightbox="valentine-arch-card-5x7-front"]');
    await page.waitForFunction(() => document.querySelector('#design-lightbox').open && document.querySelector('#lb-img').complete);
    const lb = await page.evaluate(() => ({ src: document.querySelector('#lb-img').getAttribute('src'), w: document.querySelector('#lb-img').naturalWidth, cta: document.querySelector('#lb-link').textContent }));
    assert.deepEqual(lb, { src: 'img/templates/dec28/valentine-arch-card-5x7-front-960.jpg', w: 960, cta: 'Download print-ready PDF' });
    assert.equal(page.__errors, undefined, (page.__errors || []).join(','));
    await page.close();
  }
});

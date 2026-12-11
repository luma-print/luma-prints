// Three-step order flow on top of the single order form (order.js):
//   1 Photos  →  2 Size & finish  →  3 Pickup & pay
// order.js keeps owning the cart, prices and checkout; this file only decides
// which step is on screen, what the bottom bar button does, and the photo strip.
(function () {
  const form = document.getElementById('f');
  if (!form) return;
  const steps = [...form.querySelectorAll('.step[data-step]')];
  const stepper = document.getElementById('stepper');
  const items = document.getElementById('items');
  const next = document.getElementById('step-next');
  const back = document.getElementById('step-back');
  const pay = document.getElementById('pay');
  const strip = document.getElementById('step1-thumbs');
  const LAST = steps.length;
  const printLabels = { 1: 'Continue to size & finish', 2: 'Continue to pickup & pay' };
  const bookLabels = { 1: 'Continue to photos', 2: 'Continue to pickup & pay' };
  const bookOn = () => !!(window.LumaBook && window.LumaBook.active());
  const nextLabels = () => (bookOn() ? bookLabels : printLabels);
  const shortLabels = { 1: 'Continue', 2: 'Continue' };
  let current = 1;
  let lastCount = 0;

  const itemCount = () => items ? items.querySelectorAll('.item').length : 0;
  const narrow = () => window.matchMedia('(max-width: 520px)').matches;

  function paint() {
    steps.forEach(s => s.classList.toggle('on', Number(s.dataset.step) === current));
    if (stepper) stepper.querySelectorAll('[data-go]').forEach(b => {
      const n = Number(b.dataset.go);
      if (n === current) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.classList.toggle('done', n < current);
    });
    back.hidden = current === 1;
    next.hidden = current === LAST;
    pay.hidden = current !== LAST;
    next.textContent = narrow() ? shortLabels[current] || 'Continue' : nextLabels()[current] || 'Continue';
    // Size & finish needs at least one photo before checkout details make sense.
    next.disabled = current === 2 && (bookOn() ? window.LumaBook.count() === 0 : itemCount() === 0);
    // order.js reports upload progress on the Place order button; mirror it
    // while that button is hidden so shoppers still see "Uploading 2 of 5…".
    const busy = /^(Uploading|Updating)/.test(pay.textContent.trim());
    if (busy && current !== LAST) { next.textContent = pay.textContent; next.disabled = true; }
    document.body.dataset.orderStep = String(current);
  }

  function go(n, opts) {
    const o = opts || {};
    n = Math.max(1, Math.min(LAST, Number(n) || 1));
    if (n === current && !o.force) return;
    current = n;
    paint();
    if (o.push !== false) {
      try { history.pushState({ lumaStep: n }, '', '#step-' + n); } catch (e) { /* file:// or sandboxed */ }
    }
    if (o.scroll !== false && stepper) {
      const top = stepper.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
    }
  }

  // Show whichever step holds an element (and open "Show all sizes" if the
  // element is one of the less common sizes). Used by links into the flow.
  function reveal(target) {
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return false;
    const step = el.closest('.step[data-step]');
    if (step) go(Number(step.dataset.step), { scroll: false, push: false });
    const picker = el.closest('.size-picker.grouped');
    if (picker && el.hasAttribute('data-more') && !picker.classList.contains('all')) {
      const toggle = picker.querySelector('.show-all-sizes');
      if (toggle) toggle.click(); else picker.classList.add('all');
    }
    return true;
  }

  function renderStrip() {
    if (!strip) return;
    const seen = new Set();
    const thumbs = [];
    items.querySelectorAll('.item').forEach(el => {
      const img = el.querySelector('img.th');
      if (!img || seen.has(el.dataset.photo)) return;
      seen.add(el.dataset.photo);
      thumbs.push(`<img src="${img.getAttribute('src')}" alt="" loading="lazy" decoding="async">`);
    });
    strip.innerHTML = thumbs.join('');
    strip.hidden = !thumbs.length;
  }

  next.addEventListener('click', () => go(current + 1));
  back.addEventListener('click', () => go(current - 1));
  if (stepper) stepper.addEventListener('click', e => {
    const b = e.target.closest('[data-go]');
    if (b) go(Number(b.dataset.go));
  });
  // Enter in a field on steps 1–2 moves forward instead of placing the order.
  form.addEventListener('submit', e => {
    if (current < LAST) { e.preventDefault(); e.stopImmediatePropagation(); if (!next.disabled) go(current + 1); }
  }, true);
  window.addEventListener('popstate', e => {
    const n = e.state && e.state.lumaStep ? e.state.lumaStep : (Number((location.hash.match(/step-(\d)/) || [])[1]) || 1);
    go(n, { push: false });
  });
  window.addEventListener('resize', paint);
  document.addEventListener('lumabook:change', paint);

  if (items) new MutationObserver(() => {
    const n = itemCount();
    renderStrip();
    // New photos (upload or studio "Add to cart") move a step-1 shopper on to sizes.
    if (n > lastCount && current === 1) go(2);
    lastCount = n;
    paint();
  }).observe(items, { childList: true });

  new MutationObserver(paint).observe(pay, { childList: true, characterData: true, subtree: true });

  try { history.replaceState({ lumaStep: 1 }, '', location.pathname + location.search); } catch (e) { /* ignore */ }
  paint();
  window.LumaSteps = { go, reveal, current: () => current };
})();

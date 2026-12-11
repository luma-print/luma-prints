// Photo Books page: the size and cover picker with a live price. Every price comes
// from LUMA_PRICING.priceBook (prices.js), the same rule the order form and server use.
(function () {
  var RP = window.LUMA_PRICING, B = RP && RP.BOOK;
  var sizesEl = document.getElementById('bk-sizes');
  if (!B || !sizesEl) return;
  var coversEl = document.getElementById('bk-covers');
  var pretty = function (s) { return String(s).replace('x', '×'); };
  var covers = Object.keys(B.covers);
  var state = { size: B.sizes[0], cover: covers[0] };
  var q = new URLSearchParams(location.search);
  if (B.sizes.indexOf(q.get('size')) > -1) state.size = q.get('size');
  if (covers.indexOf(q.get('cover')) > -1) state.cover = q.get('cover');
  var price = function (size, cover) { var r = RP.priceBook(size, cover); return r.ok ? r.lineTotal : null; };
  var money = RP.money;

  function paint() {
    sizesEl.innerHTML = B.sizes.map(function (s) {
      return '<label class="opt"><input type="radio" name="bk-size" value="' + s + '"' + (s === state.size ? ' checked' : '') + '><span><b>' + pretty(s) + ' in</b><small>Softcover ' + money(price(s, 'Softcover')) + ' · Hardcover ' + money(price(s, 'Hardcover')) + '</small></span></label>';
    }).join('');
    coversEl.innerHTML = covers.map(function (c) {
      return '<label class="opt"><input type="radio" name="bk-cover" value="' + c + '"' + (c === state.cover ? ' checked' : '') + '><span><b>' + c + '</b><small>' + (c === 'Softcover' ? '$10 less than hardcover' : 'A keepsake for the shelf') + '</small></span></label>';
    }).join('');
    document.getElementById('bk-price').textContent = money(price(state.size, state.cover));
    document.getElementById('bk-summary').textContent = pretty(state.size) + ' · ' + state.cover + ' · ' + B.pages + ' pages';
    document.getElementById('bk-go').href = 'order.html?type=photobook&size=' + encodeURIComponent(state.size) + '&cover=' + encodeURIComponent(state.cover);
    sizesEl.querySelectorAll('input').forEach(function (i) { i.onchange = function () { state.size = i.value; paint(); }; });
    coversEl.querySelectorAll('input').forEach(function (i) { i.onchange = function () { state.cover = i.value; paint(); }; });
  }
  paint();

  var tb = document.querySelector('#bk-table tbody');
  if (tb) tb.innerHTML = B.sizes.map(function (s) {
    return '<tr><th scope="row">' + pretty(s) + '</th><td>' + money(price(s, 'Hardcover')) + '</td><td>' + money(price(s, 'Softcover')) + '</td></tr>';
  }).join('');
})();

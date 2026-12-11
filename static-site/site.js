// Shared page behavior: mobile menu, the grouped print-size list, and the
// product price panels. Every price comes from prices.js (LUMA_PRICES).
(function(){
var t=document.querySelector('.menu-t'),l=document.querySelector('.links');
if(t&&l){function closeMenu(){l.classList.remove('open');t.setAttribute('aria-expanded','false')}t.onclick=function(){var o=l.classList.toggle('open');t.setAttribute('aria-expanded',o)};l.addEventListener('click',function(e){if(e.target.tagName==='A')closeMenu()});document.addEventListener('click',function(e){if(l.classList.contains('open')&&!l.contains(e.target)&&!t.contains(e.target))closeMenu()});document.addEventListener('keydown',function(e){if(e.key==='Escape')closeMenu()})}
if(l){var here=(location.pathname.split('/').pop()||'index.html');l.querySelectorAll('a[href]').forEach(function(a){var h=a.getAttribute('href');if(h===here)a.setAttribute('aria-current','page')})}
var P=typeof LUMA_PRICES!=='undefined'?LUMA_PRICES:null;if(!P)return;
function f(v){return '$'+v.toFixed(2)}
function x(s){return s.replace(/(\d)x(\d)/g,'$1×$2')}
function groupsOf(sizes){
  if(typeof LUMA_PRICING!=='undefined'&&LUMA_PRICING.sizeGroups)return LUMA_PRICING.sizeGroups(sizes);
  return [{label:'Print sizes',sizes:sizes.map(function(s){return {size:s,popular:true}})}];
}
// Homepage + Photo Prints page: all 21 sizes, listed once, grouped.
var sizeList=document.getElementById('size-list');
if(sizeList){
  var sizes=Object.keys(P.standard.sizes);
  sizeList.innerHTML=groupsOf(sizes).map(function(g){
    return '<div class="size-group"><h3>'+g.label.replace('&','&amp;')+'</h3><div class="size-list" role="list">'+g.sizes.map(function(o){
      var s=o.size,parts=s.split('x'),ratio=parts.length===2?(+parts[0])+' / '+(+parts[1]):'1 / 1';
      return '<a class="size-option" role="listitem"'+(o.popular?'':' data-more')+' href="order.html?type=photo&amp;size='+encodeURIComponent(s)+'"><span class="size-swatch" style="aspect-ratio:'+ratio+'" aria-hidden="true"></span><span class="size-option-copy"><b>'+x(s)+'</b><small>'+f(P.standard.sizes[s])+'</small></span></a>';
    }).join('')+'</div></div>';
  }).join('');
  sizeList.classList.add('size-groups');
  var more=sizeList.querySelectorAll('[data-more]').length,btn=document.getElementById('size-list-all');
  if(btn){
    if(!more)btn.hidden=true;
    btn.textContent='Show all '+sizes.length+' sizes';
    btn.onclick=function(){var on=sizeList.classList.toggle('all');btn.setAttribute('aria-expanded',on);btn.textContent=on?'Show fewer sizes':'Show all '+sizes.length+' sizes'};
  }
}
var paperNote='<p class="paper-note">Want a different paper type? <a href="contact.html?topic=paper">Message us</a> and we\'ll let you know what\'s possible.</p>';
// Product pages: price panels rendered from prices.js
var pPhoto=document.getElementById('p-photo');
if(pPhoto){
  pPhoto.innerHTML='<div class="intro"><p>21 sizes from wallet-friendly 3×5s to statement 16×24s. <b>Matte, Glossy and Satin are the same price</b> — just pick your finish.</p>'+paperNote+'</div>'+
    '<div class="finish-pick"><span class="finish-pick-label">Finish</span><div class="finish-tog" role="group" aria-label="Finish">'+['Matte','Glossy','Satin'].map(function(n,i){return '<button type="button" data-fin="'+n+'" aria-pressed="'+(i===0)+'">'+n+'</button>'}).join('')+'</div></div>';
  // The chosen finish rides along on every size link into the order form.
  pPhoto.querySelectorAll('.finish-tog button').forEach(function(b){b.onclick=function(){
    var fin=b.getAttribute('data-fin');
    pPhoto.querySelectorAll('.finish-tog button').forEach(function(o){o.setAttribute('aria-pressed',String(o===b))});
    document.querySelectorAll('#size-list a.size-option').forEach(function(a){var u=new URL(a.getAttribute('href'),location.href);u.searchParams.set('finish',fin);a.setAttribute('href','order.html'+u.search)});
  }});
}
var pPoster=document.getElementById('p-poster');
if(pPoster){
  var wall=groupsOf(Object.keys(P.standard.sizes)).filter(function(g){return g.id==='wall'})[0];
  var ws=wall?wall.sizes.map(function(o){return o.size}):[];
  ws.sort(function(a,b){return P.standard.sizes[a]-P.standard.sizes[b]});
  pPoster.innerHTML='<ul class="price-table">'+ws.map(function(s){return '<li><b>'+x(s)+'</b><span>Matte, Glossy or Satin</span><span class="p">'+f(P.standard.sizes[s])+'</span><a class="btn sm ghost" style="margin-top:10px" href="order.html?type=photo&amp;size='+encodeURIComponent(s)+'">Order '+x(s)+'</a></li>'}).join('')+'</ul>';
}
var pInv=document.getElementById('p-inv');
if(pInv){
  var inv=Object.keys(P.invitations_matte.sizes).map(function(s){var mm=s.match(/^(\S+) \(Pack of (\d+)\)/),v=P.invitations_matte.sizes[s];return '<li><b>'+x(mm[1])+' · pack of '+mm[2]+'</b><span class="p">'+f(v)+'</span><span>$'+(v/+mm[2]).toFixed(2)+' each</span></li>'}).join('');
  pInv.innerHTML='<div class="intro"><p>Weddings, graduations, birth announcements, parties and holiday cards. Printed in packs on 100 lb or 120 lb card stock, Matte or Satin — same price for both paper weights and both finishes. Upload your finished design as JPG, PNG or PDF, or design your own holiday card in our free design studio.</p>'+paperNote+'</div><ul class="price-table wide">'+inv+'</ul>';
}
var pFly=document.getElementById('p-fly');
if(pFly){
  var fl=(P.flyers.tiers||[]).map(function(t){return '<li><b>'+t.size+' · '+t.rangeLabel+' flyers</b><span class="p">$'+t.unitLow.toFixed(2)+' – $'+t.unitHigh.toFixed(2)+'</span><span>per flyer · quote</span></li>'}).join('');
  pFly.innerHTML='<div class="intro"><p>Events, menus, promotions and business handouts. Minimum 25. The published rate is a range, so we confirm the exact total by email before you pay.</p></div><ul class="price-table wide">'+fl+'</ul><p class="note">These ranges are not charged online. Quantities 51–99 and 501–999 have no published rate and stay quote-only too.</p>';
}
// "From" prices on tiles and product heroes, e.g. <span data-from="photo">
document.querySelectorAll('[data-from]').forEach(function(el){
  var k=el.getAttribute('data-from'),v=null;
  if(k==='photo')v=Math.min.apply(null,Object.keys(P.standard.sizes).map(function(s){return P.standard.sizes[s]}));
  if(k==='poster'){var w=groupsOf(Object.keys(P.standard.sizes)).filter(function(g){return g.id==='wall'})[0];if(w)v=Math.min.apply(null,w.sizes.map(function(o){return P.standard.sizes[o.size]}))}
  if(k==='invitations')v=Math.min.apply(null,Object.keys(P.invitations_matte.sizes).map(function(s){return P.invitations_matte.sizes[s]}));
  if(k==='photobook')v=Math.min.apply(null,Object.keys(P.photobook_soft.sizes).map(function(s){return P.photobook_soft.sizes[s]}));
  if(v!=null&&isFinite(v))el.textContent=f(v);
});
})();

// Sample design gallery (Holiday Cards page): tap to see a design larger.
(function(){
var box=document.getElementById('design-lightbox');
var thumbs=[].slice.call(document.querySelectorAll('[data-lightbox]'));
if(!box||!thumbs.length)return;
var img=document.getElementById('lb-img'),webp=document.getElementById('lb-webp'),nm=document.getElementById('lb-name'),link=document.getElementById('lb-link'),at=0,opener=null;
function show(i){
  at=(i+thumbs.length)%thumbs.length;
  var b=thumbs[at],id=b.getAttribute('data-lightbox'),name=b.getAttribute('data-name');
  // Card designs live in img/card-designs; print templates pass their own image path.
  var base=b.getAttribute('data-img')||('img/card-designs/'+id);
  webp.srcset=base+'-960.webp';
  img.src=base+'-960.jpg';
  img.alt=b.getAttribute('data-alt')||(name+' 5×7 card design');
  nm.textContent=name;
  link.href=b.getAttribute('data-href');
  link.textContent=b.getAttribute('data-cta')||'Design this in studio';
}
function open(i){opener=thumbs[i];show(i);if(box.showModal)box.showModal();else box.setAttribute('open','');}
function close(){if(box.close)box.close();else box.removeAttribute('open');if(opener)opener.focus();}
thumbs.forEach(function(b,i){b.addEventListener('click',function(){open(i)})});
box.querySelector('.lightbox-close').addEventListener('click',close);
box.querySelectorAll('.lightbox-nav').forEach(function(n){n.addEventListener('click',function(){show(at+Number(n.getAttribute('data-dir')))})});
box.addEventListener('click',function(e){if(e.target===box||e.target.classList.contains('lightbox-inner'))close()});
box.addEventListener('keydown',function(e){if(e.key==='ArrowRight')show(at+1);if(e.key==='ArrowLeft')show(at-1)});
var x0=null;box.addEventListener('touchstart',function(e){x0=e.touches[0].clientX},{passive:true});
box.addEventListener('touchend',function(e){if(x0==null)return;var dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>50)show(at+(dx<0?1:-1));x0=null});
})();

(function(){
var form=document.querySelector('form[name="contact"]');
if(!form)return;
var topic=new URLSearchParams(location.search).get('topic');
var ta=form.querySelector('textarea[name="message"]');
if(!ta||ta.value)return;
if(topic==='paper')ta.value="Hi, I'd like to request a different paper type. Please let me know what's possible.";
if(topic==='quote')ta.value="Hi, I'd like a quote for business cards or brochures. Here's what I need (quantity, size, paper): ";
if(topic==='template'){var d=(new URLSearchParams(location.search).get('design')||'').replace(/[^\w ×.\-]/g,'').slice(0,60);ta.value="Hi, I'd like to fill in the "+(d||'print')+" template. Please send me the Canva link.";}
})();

(function(){
document.addEventListener('focusin',function(e){
var el=e.target;
if(!el||!/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))return;
if(el.type==='hidden'||el.type==='file'||el.type==='checkbox'||el.type==='radio'||el.type==='range'||el.type==='color')return;
setTimeout(function(){try{el.scrollIntoView({block:'center',inline:'nearest'})}catch(err){}},350);
});
})();

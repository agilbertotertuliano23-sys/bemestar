function readList(key) {
  try {
    const value=JSON.parse(localStorage.getItem('bem-estar.'+key));
    return Array.isArray(value)?value:[];
  } catch { return []; }
}
let favorites=readList('favoritos').filter(productById);
let cart=readList('sacola').filter(item=>item && productById(item.id)?.sizes.includes(item.size) && Number.isInteger(item.qty) && item.qty>0);
function persist() {
  try {
    localStorage.setItem('bem-estar.favoritos',JSON.stringify(favorites));
    localStorage.setItem('bem-estar.sacola',JSON.stringify(cart));
  } catch { /* O estado da sessão continua disponível. */ }
  updateCount();
}
function updateCount() {
  $('#count').textContent=cart.reduce((total,item)=>total+item.qty,0);
}
let timer;
function announce(message) {
  $('#notice').textContent=message;
  clearTimeout(timer);
  timer=setTimeout(()=>$('#notice').textContent='',2300);
}
function openSheet(title,content) {
  $('#sheet-title').textContent=title;
  $('#sheet-body').onclick=null;
  $('#sheet-body').innerHTML=content;
  if(!$('#sheet').open) $('#sheet').showModal();
}
function openPanel(panel) {
  if(panel==='favoritos') {
    openSheet('Favoritos',favorites.length?favorites.map(id=>productRow(productById(id))).join(''):'<p>Suas peças favoritas aparecem aqui. Use o coração na página da peça para salvar.</p>');
    return;
  }
  const total=cart.reduce((sum,item)=>sum+productById(item.id).price*item.qty,0);
  openSheet('Sacola',cart.length?cart.map((item,i)=>{
    const p=productById(item.id);
    return `<div class="cart-row"><img src="${photo(p.photo)}" alt=""><div><strong>${p.name}</strong><small>Tam. ${item.size} · ${item.qty} un. · ${money(p.price*item.qty)}</small></div><button class="round" data-remove="${i}" aria-label="Remover uma unidade de ${p.name}">${icon('close')}</button></div>`;
  }).join('')+`<p class="total"><b>Subtotal</b><b>${money(total)}</b></p>`:'<p>Sua sacola está vazia.</p>');
}
let catalogTrigger;
let catalogScroll=0;
function syncRoute(focus=false) {
  const route=location.hash.slice(1);
  const p=productById(route);
  const app=embeddedApps.has(route);
  const catalog=$('#catalog');
  const detail=$('#detail');
  if((p || app) && !catalog.hidden) {
    catalogScroll=window.scrollY;
    if(app) catalogTrigger=catalog.querySelector('a[href="#'+route+'"]');
  }
  catalog.hidden=Boolean(p || app);
  detail.hidden=!p;
  displayApp(route);
  if(p) {
    if(p!==selected) { selected=p; size=''; }
    drawDetail();
  }
  if(focus) {
    const target=app ? $('#app-back') : p ? detail : (catalogTrigger?.isConnected ? catalogTrigger : $('#catalog-title'));
    target.focus({preventScroll:true});
    window.scrollTo(0,(p || app) ? 0 : catalogScroll);
  }
}
function showProduct(id) {
  if($('#sheet').open) $('#sheet').close();
  if(location.hash==='#'+id) syncRoute(true);
  else location.hash=id;
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
document.addEventListener('click',event=>{
  const b=event.target.closest('button');
  if(!b) return;
  if(b.dataset.panel) return openPanel(b.dataset.panel);
  if(b.dataset.product) {
    if(b.closest('#catalog')) catalogTrigger=b;
    return showProduct(b.dataset.product);
  }
  if(b.dataset.cat) { category=b.dataset.cat; expanded=false; return drawCatalog(); }
  if('remove' in b.dataset) {
    const i=Number(b.dataset.remove);
    if(--cart[i].qty===0) cart.splice(i,1);
    persist(); return openPanel('sacola');
  }
  if(b.hasAttribute('data-options')) return openOptions('select');
  switch(b.id) {
    case 'add':
    case 'buy': return size?addItem(b.id==='buy'):openOptions(b.id);
    case 'save':
      favorites=favorites.includes(selected.id)?favorites.filter(id=>id!==selected.id):[...favorites,selected.id];
      persist(); drawDetail(); $('#save').focus(); break;
    case 'close': $('#sheet').close(); break;
    case 'home': location.hash=''; resetCatalog(); break;
    case 'reset': resetCatalog(); break;
    case 'all': expanded=true; drawCatalog(); break;
    case 'back': location.hash=''; break;
  }
});
$('#sheet').addEventListener('click',event=>{ if(event.target===$('#sheet')) $('#sheet').close(); });
$('#search').addEventListener('input',drawCatalog);
window.addEventListener('hashchange',()=>syncRoute(true));
updateCount();
drawCatalog();
syncRoute();

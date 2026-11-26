let category = 'Todas';
let expanded = false;
const categories = {Todas:'grid', Moletons:'hoodie', Camisetas:'tee', Jaquetas:'coat', Acessórios:'cap'};
function normalizeText(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
}
function productRow(p) {
  return `<button class="product-row" data-product="${p.id}"><img src="${photo(p.photo)}" alt=""><span><strong>${p.name}</strong><small>${p.color} · ${money(p.price)}</small></span><span class="row-arrow">${icon('arrow')}</span></button>`;
}
function drawCatalog() {
  $('#categories').innerHTML = Object.entries(categories).map(([name,key]) => `<button data-cat="${name}" aria-pressed="${category===name}"><span>${icon(key)}</span>${name}</button>`).join('');
  const query = normalizeText($('#search').value);
  if (category!=='Todas' || query || expanded) {
    const found=products.filter(p => (category==='Todas' || p.group===category) && normalizeText([p.name,p.color,p.group].join(' ')).includes(query));
    $('#showcase').innerHTML=`<div class="section-title"><h2>${category==='Todas'?'Todas as peças':category}</h2><button id="reset">Limpar filtro</button></div><div class="rows">${found.map(productRow).join('') || '<p>Nenhuma peça encontrada.</p>'}</div>`;
    return;
  }
  $('#showcase').innerHTML=`
    <div class="mosaic">
      <button class="pullover tile" data-product="pulover"><span class="tile-type">Tricô</span><strong>Pulôver<br>Nuvem</strong><img src="${photo('pulover')}" alt="Pulôver marfim com gola e zíper"><span class="corner">${icon('plus')}</span></button>
      <button class="hoodie tile" data-product="moletom"><img src="${photo('moletom-peca')}" alt=""><span class="tile-type">Moletom</span><strong>Essencial</strong><span class="tile-link">Ver peça ${icon('arrow')}</span></button>
      <button class="all" id="all">Ver coleção ${icon('arrow')}</button>
    </div>
    <div class="strip" aria-label="Mais peças da coleção">${['camiseta','jaqueta','bone'].map(id => {
      const p=productById(id);
      return `<button class="strip-card" data-product="${id}"><img src="${photo(p.model)}" alt=""><span class="strip-copy"><small>${p.group}</small><strong>${p.name}</strong><span>${money(p.price)}</span></span></button>`;
    }).join('')}</div>`;
}
function resetCatalog() {
  category='Todas';
  expanded=false;
  $('#search').value='';
  drawCatalog();
}

let selected = products[0];
let size = '';
function drawDetail() {
  const p=selected;
  const words=p.name.split(' ');
  const isSaved=favorites.includes(p.id);
  const related=products.filter(other => other!==p).slice(0,2);
  $('#detail').innerHTML=`
    <div class="hero ${p.hero?'wide':''}">
      <img class="hero-image" src="${photo(p.hero || p.model)}" alt="Modelo usando ${p.name}">
      <div class="hero-shade"></div>
      <button class="return" id="back">${icon('back')} Catálogo</button>
      <button class="save round" id="save" aria-label="${isSaved?'Remover dos favoritos':'Salvar nos favoritos'}" aria-pressed="${isSaved}">${icon('heart')}</button>
      <div class="hero-copy"><div class="brand-mark" aria-hidden="true">be.</div><h2>${words[0]}<br>${words.slice(1).join(' ')}</h2><p>${money(p.price)}<span>,00</span></p></div>
      <button class="hero-cta" data-options>Escolher tamanho</button>
    </div>
    <div class="detail-inner">
      <div class="specs">
        <div class="spec dark"><span><i class="swatch" style="--tint:${p.hex}"></i>Cor</span><strong>${p.color}</strong></div>
        <button class="spec" data-options><span>${icon('sizes')}Tamanho</span><strong>${size || p.sizes.join(' · ')}</strong></button>
        <div class="spec"><span>${icon('style')}Estilo</span><strong>${p.style}</strong></div>
      </div>
      <div class="section-title"><h3>Você também pode gostar</h3></div>
      <div class="related">${related.map(other=>`<button data-product="${other.id}"><img src="${photo(other.photo)}" alt=""><span>${other.name}</span></button>`).join('')}</div>
      <div class="actions"><button id="add" class="outline">Adicionar à sacola</button><button id="buy" class="black">Comprar agora</button></div>
    </div>`;
}
function openOptions(action) {
  const p=selected;
  openSheet(p.name,`<p>Escolha o tamanho</p><div class="sizes">${p.sizes.map(s=>`<button data-size="${s}" aria-pressed="${size===s}">${s}</button>`).join('')}</div><button id="confirm-size" class="black full" ${size?'':'disabled'}>${action==='select'?'Confirmar tamanho':'Adicionar à sacola'}</button>`);
  $('#sheet-body').onclick=event=>{
    const option=event.target.closest('[data-size]');
    if(option) {
      size=option.dataset.size;
      document.querySelectorAll('[data-size]').forEach(b=>b.setAttribute('aria-pressed',b===option));
      $('#confirm-size').disabled=false;
      drawDetail();
    }
    if(event.target.closest('#confirm-size') && size) {
      $('#sheet').close();
      if(action!=='select') addItem(action==='buy');
    }
  };
}
function addItem(showBag) {
  const entry=cart.find(item=>item.id===selected.id && item.size===size);
  if(entry) entry.qty++;
  else cart.push({id:selected.id,size,qty:1});
  persist();
  if(showBag) openPanel('sacola');
  else announce('Peça adicionada à sacola.');
}

/* Ícones finos usados nos cards do carrossel. */
const deckIcons={
  pulse:'<path d="M2 12h5l3-7 4 14 3-7h5"/>', bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  heart:'<path d="M20.8 4.8a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8l8.8 8.5 8.8-8.5a5.5 5.5 0 0 0 0-7.8Z"/>',
  pill:'<rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-35 12 12)"/><path d="m9 8.5 6 7"/>',
  shield:'<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>', check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  run:'<circle cx="14" cy="4.5" r="2"/><path d="m7 21 3-6 3 2v5m-6-11 3-3 4 2 2 4h3"/>',
  people:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6m1-14a3 3 0 0 1 0 6m2 8c0-2.5-1-4.5-3-5.5"/>',
  tap:'<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1a1.5 1.5 0 0 1 3 0v2m0-1a1.5 1.5 0 0 1 3 0v4c0 4-2.5 6-6 6-2.5 0-4-1-5.5-3L4 13.5a1.5 1.5 0 0 1 2.3-1.9L9 14"/>'
};
const deckIcon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+deckIcons[k]+'</svg>';

/* Logo abaixo do hero: carrossel de cards altos (o do centro maior, com brilho),
   setas nas laterais, troca sozinho; ícone + categoria no topo e título grande. */
const videoCards=[
  {id:'celular', icon:'tap', tag:'Check-in', title:'Seu dia em<br>um toque', action:'check'},
  {id:'dados', icon:'shield', tag:'Privacidade', title:'Dados que<br>ficam com você', href:'#diario'},
  {id:'hub', icon:'heart', tag:'Agente', title:'Seu caso<br>num só lugar', href:'#bmx/app'},
  {id:'comunidade', icon:'people', tag:'Família', title:'Cuide de<br>quem você ama', href:'#alive'}
];
const VideoRow=(()=>{
  let built=false;
  const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  function cardHTML(c,i) {
    const media=c.image
      ?`<img class="cf-img" src="${c.image}" alt="" loading="lazy" decoding="async">`
      :`<video muted loop playsinline preload="none" poster="assets/video/card-${c.id}.jpg"><source src="assets/video/card-${c.id}.mp4" type="video/mp4"></video>`;
    return `<button type="button" class="cf-card vc-${c.id}" data-i="${i}" aria-label="${c.tag}: ${c.title.replace('<br>',' ')}">
      <span class="cf-media">${media}</span>
      <span class="cf-head">${deckIcon(c.icon)}<small>${c.tag}</small></span>
      <strong class="cf-title">${c.title}</strong>
    </button>`;
  }
  function build() {
    const root=$('#vrow');
    if(!root) return false;
    const n=videoCards.length;
    root.innerHTML=`<button type="button" class="cf-nav cf-prev" aria-label="Card anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button>
      <div class="cf-track">${videoCards.map(cardHTML).join('')}</div>
      <button type="button" class="cf-nav cf-next" aria-label="Próximo card"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>`;
    const cards=[...root.querySelectorAll('.cf-card')];
    let active=1, timer=0, hold=false, visible=false;

    function place() {
      cards.forEach((card,i)=>{
        let d=i-active;
        if(d>n/2) d-=n; if(d<-n/2) d+=n;           // carrossel circular
        card.style.setProperty('--d',d);
        card.style.setProperty('--ad',Math.abs(d));
        card.classList.toggle('is-on',d===0);
        card.classList.toggle('is-far',n%2===0 && Math.abs(d)===n/2);
        card.setAttribute('aria-current',d===0?'true':'false');
        card.tabIndex=d===0?0:-1;
        const v=card.querySelector('video');
        if(!v) return;
        if(d===0 && visible && !reduce()) { v.preload='auto'; v.play().catch(()=>{}); }
        else v.pause();
      });
    }
    const go=k=>{ active=(k+n)%n; place(); schedule(); };
    function schedule() {
      clearTimeout(timer);
      if(!hold && visible && !reduce() && !document.hidden) timer=setTimeout(()=>go(active+1),5200);
    }
    root.querySelector('.cf-prev').addEventListener('click',()=>go(active-1));
    root.querySelector('.cf-next').addEventListener('click',()=>go(active+1));
    root.querySelector('.cf-track').addEventListener('click',e=>{
      if(swiped){ swiped=false; return; }
      const card=e.target.closest('.cf-card'); if(!card) return;
      const i=+card.dataset.i;
      if(i!==active) return go(i);
      const c=videoCards[i];
      if(c.action==='check') document.querySelector('.pano-cta')?.click();
      else location.hash=c.href.slice(1);
    });
    root.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'){e.preventDefault();go(active-1);}
      if(e.key==='ArrowRight'){e.preventDefault();go(active+1);}
    });
    let sx=null, swiped=false;
    root.addEventListener('pointerdown',e=>{sx=e.clientX;},{passive:true});
    root.addEventListener('pointerup',e=>{
      if(sx===null) return;
      const dx=e.clientX-sx; sx=null;
      if(Math.abs(dx)>48){ swiped=true; go(active+(dx<0?1:-1)); }
    });
    for(const ev of ['pointerenter','focusin']) root.addEventListener(ev,()=>{hold=true;schedule();});
    for(const ev of ['pointerleave','focusout']) root.addEventListener(ev,()=>{hold=false;schedule();});
    new IntersectionObserver(([en])=>{visible=en.isIntersecting;place();schedule();},{threshold:.3}).observe(root);
    document.addEventListener('visibilitychange',schedule);
    place();
    return true;
  }
  return {update(){ if(!built) built=build(); }};
})();

/* Campo "Pergunte ao BMX" do hero: guarda a pergunta e abre o BMX. */
document.getElementById('pano-ask')?.addEventListener('submit',e=>{
  e.preventDefault();
  const q=e.target.elements.q.value.trim();
  try{ if(q) sessionStorage.setItem('bmx-pergunta',q); }catch{}
  location.hash='bmx/app';
});

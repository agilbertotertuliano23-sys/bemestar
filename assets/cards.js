/* Ícones finos usados nos cards (fileira de vídeos e baralho do painel). */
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

/* "Cuide com a BemEstar": grade 2x2 de vídeos; na linha só o ícone, título e legenda juntos abaixo. */
const videoCards=[
  {id:'celular', icon:'tap', title:'Acesso rápido', text:'Faça o check-in do dia em um toque e acompanhe sono, energia e humor.', action:'check'},
  {id:'dados', icon:'shield', title:'Dados protegidos', text:'Seu diário fica salvo neste aparelho. Nada sai sem você pedir.', href:'#diario'},
  {id:'hub', icon:'heart', title:'Hub de saúde', text:'O BMX liga o atlas 3D, os remédios e o seu caso numa conversa só.', href:'#bmx/app'},
  {id:'comunidade', icon:'people', title:'Para toda a família', text:'Treinos e ritmo de quem você cuida, no Alive e no Traço.', href:'#alive'}
];
const VideoRow=(()=>{
  let built=false;
  const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  function cardHTML(c) {
    const inner=`<span class="vmedia"><video muted loop playsinline preload="none" poster="assets/video/card-${c.id}.jpg"><source src="assets/video/card-${c.id}.mp4" type="video/mp4"></video></span>
      <span class="vline">${deckIcon(c.icon)}</span>
      <span class="vcopy"><strong>${c.title}</strong><span class="vtext">${c.text}</span></span>`;
    return c.href?`<a class="vtile vc-${c.id}" href="${c.href}">${inner}</a>`:`<button class="vtile vc-${c.id}" data-action="${c.action}">${inner}</button>`;
  }
  function build() {
    const row=$('#vrow');
    if(!row) return false;
    row.innerHTML=videoCards.map(cardHTML).join('');
    const watch=new IntersectionObserver(list=>list.forEach(e=>{
      const v=e.target.querySelector('video');
      if(e.isIntersecting && !reduce()) { v.preload='auto'; v.play().catch(()=>{}); } else v.pause();
    }),{threshold:.5});
    row.querySelectorAll('.vtile').forEach(c=>watch.observe(c));
    return true;
  }
  return {update(){ if(!built) built=build(); }};
})();

const glyphs={
  moon:'<path d="M20 15a8.5 8.5 0 0 1-11-11A8.5 8.5 0 1 0 20 15Z"/>',
  run:'<path d="m2 18 5-1 4-5 4 3 6 1v3H2zM8 8h4m-7 3h4"/>',
  sliders:'<path d="M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2"/><circle cx="13" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
  pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',
  open:'<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>'
};
const glyph=k=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+glyphs[k]+'</svg>';

/* A família: cada app é uma tela, representada pela imagem dele. */
const mates=[
  {id:'home',hash:'',name:'Painel',kind:'bem',role:'Seu dia em um olhar',img:'secoes/painel.webp',icon:'bemestar'},
  {id:'diario',hash:'diario',name:'Diário',kind:'diario',role:'Sono, energia e humor',img:'secoes/diario.webp',icon:'paragrafo'},
  {id:'alive',hash:'alive',name:'Alive',kind:'alive',role:'Corrida e longevidade',img:'secoes/alive.webp',icon:'alive'},
  {id:'bmx',hash:'bmx',name:'BMX',kind:'bmx',role:'Agente de saúde',app:true,img:'secoes/bmx.webp',icon:'bmx'},
  {id:'biomecanica',hash:'biomecanica',name:'Traço',kind:'traco',role:'Biomecânica esportiva',app:true,img:'secoes/traco.webp',icon:'traco'}
];
const mateById=id=>mates.find(m=>m.id===id);
const pageHeading=()=>'';

function mateLink(m,current,big) {
  return `<a class="mate${current?' is-on':''}" href="#${m.app?m.hash+'/app':m.hash}" ${current?'aria-current="page"':''}><span class="mate-ico"><img src="assets/img/secoes/${big?'plano':'icone'}-${m.icon}.webp" alt="" loading="lazy"></span><span class="mate-name">${m.name}</span>${big?`<small>${esc(m.role)}</small>`:''}</a>`;
}

function homeScreen() {
  const week=weekOf(day);
  const checkins=week.filter(hasEntry).length;
  const summary=planSummary();
  const future=day>todayKey();
  return `<div class="sheet-grid">
    <section class="sheet week-sheet"><h2>Ritmo da semana</h2>${weekPicker()}
      <div class="meter"><span>Dias com check-in</span><strong>${checkins}/7</strong><i style="--v:${checkins/7}"></i></div>
      <div class="meter"><a href="#alive">Sessões no Alive</a><strong>${summary.done}/${summary.total}</strong><i style="--v:${summary.total?summary.done/summary.total:0}"></i></div>
    </section>
    <section class="sheet"><div class="sheet-head"><h2>Resumo do dia</h2><small>${shortDate(day)}</small></div>${daySummary(day)}
      <div class="quick">${[['sleep','moon','Registrar sono'],['training','run',tasks(day).length?'Calibrar atividade':'Planejar atividade'],['phase','sliders','Calibrar fase']].map(([action,ico,name])=>`<button data-action="${action}" ${future&&action==='sleep'?'disabled':''}>${glyph(ico)}${name}</button>`).join('')}</div>
    </section>
  </div>`;
}

/* Antes do app aparecer, a imagem dele abre como um portal e cobre a tela. */
function appIntro(m) {
  $('#app-view .app-intro')?.remove();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const intro=document.createElement('div');
  intro.className='app-intro';
  intro.setAttribute('aria-hidden','true');
  intro.innerHTML=`<img src="assets/img/${m.img}" alt=""><strong class="display">${m.name}</strong>`;
  intro.addEventListener('animationend',e=>{if(e.target===intro) intro.remove();});
  $('#app-view').append(intro);
}

let previousRoute=null;
function render() {
  const key=decodeURIComponent(location.hash.slice(1));
  const appKey=key.endsWith('/app')?key.slice(0,-4):'';
  const embedded=embeddedApps.has(appKey);
  const route=embedded?key:mateById(key)?key:'home';
  const changed=route!==previousRoute;
  if(changed) {
    displayApp(embedded?appKey:null);
    if(embedded) appIntro(mateById(appKey));
    if($('#editor').open) $('#editor').close();
  }
  $('#shell').hidden=embedded;
  if(!embedded) {
    const m=mateById(route);
    const md=$('#mast-date'); if(md) md.textContent=longDate(todayKey());
    $('#lineup').innerHTML=mates.filter(x=>x.id!=='home').map(x=>mateLink(x,x.id===route,true)).join('');
    $('#dock').innerHTML=mates.map(x=>mateLink(x,x.id===route)).join('');
    $('#main-screen').innerHTML=route==='diario'?diaryScreen():route==='alive'?planScreen():m.app?'':homeScreen();
    if(changed && previousRoute!==null) {
      $('#lineup .is-on .mate-ico')?.classList.add('pop');
    }
    document.title=(route==='home'?'Hub de saúde':m.name)+' · BemEstar';
    VideoRow.update();
  } else {
    document.title=mateById(appKey).name+' · BemEstar';
  }
  if(changed && previousRoute!==null) {
    if(embedded) $('#app-back').focus({preventScroll:true});
    else if(route==='diario' || route==='alive') {
      const head=$('#main-screen h2');
      if(head) {head.tabIndex=-1;head.focus({preventScroll:true});}
      $('#main-screen').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    }
  }
  previousRoute=route;
}

/* O dock aparece depois do panorama, quando a fileira não está na tela. */
const seen={pano:true,lineup:false};
const dockWatch=new IntersectionObserver(list=>{
  list.forEach(e=>{seen[e.target.id]=e.isIntersecting;});
  document.body.classList.toggle('dock-on',!seen.pano && !seen.lineup);
},{threshold:.15});
dockWatch.observe($('#pano'));dockWatch.observe($('#lineup'));

document.addEventListener('click',event=>{
  const b=event.target.closest('button');
  if(!b) return;
  const d=b.dataset;
  if(d.scroll) return $('#'+d.scroll)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  if(d.edit) {if($('#editor').open) $('#editor').close(); return planEditor(d.key,d.edit);}
  if(d.finish) return planEditor(d.key,d.finish,true);
  if(d.remove) return removeTask(d.key,d.remove);
  if(d.day || d.shift || d.action==='today') {
    day=d.day || (d.shift?shiftDay(day,Number(d.shift)):todayKey());
    render();
    const next=$('[data-day="'+day+'"]');next?.focus({preventScroll:true});
    return;
  }
  if(b.id==='close-editor') return $('#editor').close();
  switch(d.action) {
    case 'check': return diaryEditor();
    case 'sleep': return diaryEditor(true);
    case 'training': return calibrateDay();
    case 'plan': return planEditor();
    case 'phase': return phaseEditor();
  }
});
window.addEventListener('hashchange',render);
window.addEventListener('storage',e=>{if((!e.key || e.key.startsWith(storagePrefix)) && !$('#editor').open) render();});
render();

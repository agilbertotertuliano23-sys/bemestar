const sports=['Corrida','Caminhada','Ciclismo','Força','Mobilidade','Recuperação','Outro esporte'];
const phaseNames=['Base','Desenvolvimento','Manutenção','Recuperação'];
function calibrateDay() {
  const list=tasks(day);
  if(list.length<2) return planEditor(day,list[0]?.id);
  openEditor('Calibrar atividade',list.map(t=>
    `<button class="history-row" data-edit="${t.id}" data-key="${day}"><strong>${esc(t.title)}</strong><span>${describeMeasures(t,t.type)}</span></button>`
  ).join(''));
}
function planEditor(key=day,id=null,complete=false) {
  const old=tasks(key).find(t=>t.id===id);
  if(id && !old) {render(); return;}
  const values=complete ? (old.actual || old) : (old || {});
  const mode=complete?'Registrar sessão realizada':id?'Calibrar atividade':'Planejar atividade';
  openEditor(mode,`<p class="context">${longDate(key)}</p><form id="plan-form">
    ${complete?`<p><strong>${esc(old.title)}</strong></p>`:`<label>Modalidade<select name="type">${sports.map(v=>`<option ${v===old?.type?'selected':''}>${v}</option>`).join('')}</select></label><label>Nome da atividade <span>(opcional)</span><input name="title" maxlength="80" value="${esc(old?.title||'')}" placeholder="Ex.: corrida no parque"></label>`}
    ${!id?formDate(true):''}
    <div class="field-pair"><label>Duração (min)<input name="minutes" type="number" min="1" max="1440" step="1" value="${values.minutes??''}" placeholder="30" required></label><label>Distância (km, opcional)<input name="km" type="number" step="0.01" min="0" max="2000" value="${values.km??''}" placeholder="5"></label></div>
    <label>Esforço ${complete?'percebido':'previsto'}<select name="effort"><option value="">Sem avaliação</option>${Array.from({length:10},(_,i)=>`<option value="${i+1}" ${Number(values.effort)===i+1?'selected':''}>${i+1}${[' · muito leve','','','',' · moderado','','','','',' · máximo'][i]}</option>`).join('')}</select></label>
    <button type="submit" class="primary">${complete?'Salvar realização':id?'Salvar ajustes':'Adicionar ao plano'}</button></form>`);
  $('#plan-form').onsubmit=e=>{
    e.preventDefault();
    const f=new FormData(e.target);
    const date=f.get('date')||key;
    const measures={minutes:Number(f.get('minutes')),km:f.get('km')===''?null:Number(f.get('km')),effort:f.get('effort')};
    const list=tasks(date);
    const updated=complete ? list.map(t=>t.id===id?{...t,done:true,actual:{...measures,type:old.type}}:t) :
      id ? list.map(t=>t.id===id?{...t,...measures,type:f.get('type'),title:f.get('title').trim()||f.get('type')}:t) :
      [...list,{id:crypto.randomUUID(),type:f.get('type'),title:f.get('title').trim()||f.get('type'),...measures,done:false}];
    if(write('plano',date,updated)) {day=date;saved(complete?'Sessão realizada registrada.':'Plano de atividade salvo.');}
  };
}
function phaseEditor() {
  openEditor('Calibrar fase da semana',`<p class="context">Semana de ${shortDate(weekOf(day)[0])}</p><form id="phase-form"><label>Fase escolhida<select name="phase"><option value="">Sem fase definida</option>${phaseNames.map(v=>`<option ${phase(day)===v?'selected':''}>${v}</option>`).join('')}</select></label><button type="submit" class="primary">Salvar fase</button></form>`);
  $('#phase-form').onsubmit=e=>{e.preventDefault();if(write('fase',weekOf(day)[0],new FormData(e.target).get('phase'))) saved('Fase da semana atualizada.');};
}
function planSummary(key=day) {
  const all=weekOf(key).flatMap(tasks);
  const finished=all.filter(t=>t.done);
  return {total:all.length,done:finished.length,minutes:finished.reduce((n,t)=>n+(t.actual?.minutes||0),0),km:finished.filter(t=>(t.actual?.type||t.type)==='Corrida').reduce((n,t)=>n+(t.actual?.km||0),0)};
}
function describeMeasures(v,type) {
  const parts=[v.minutes+' min'];
  if(v.km!=null) parts.push(Number(v.km).toLocaleString('pt-BR')+' km');
  if(type==='Corrida' && v.km>0 && v.minutes>0) {
    const seconds=Math.round(v.minutes*60/v.km);
    parts.push(Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' min/km');
  }
  if(v.effort) parts.push('esforço '+v.effort+'/10');
  return parts.join(' · ');
}
function planScreen() {
  const days=weekOf(day);
  const rows=days.flatMap(key=>tasks(key).map(t=>`<article class="task"><div><small>${shortDate(key)} · ${esc(t.type)}</small><h3>${esc(t.title)}</h3><p>Planejado · ${describeMeasures(t,t.type)}</p>${t.done?`<p class="accent">Realizado · ${describeMeasures(t.actual,t.actual.type||t.type)}</p>`:''}</div><div class="task-actions"><button data-edit="${t.id}" data-key="${key}">Calibrar</button>${key<=todayKey()?`<button data-finish="${t.id}" data-key="${key}">${t.done?'Editar realização':'Registrar realização'}</button>`:''}<button data-remove="${t.id}" data-key="${key}">Excluir</button></div></article>`));
  const weeks=Array.from({length:4},(_,i)=>({key:shiftDay(days[0],(i-3)*7),...planSummary(shiftDay(days[0],(i-3)*7))}));
  const active=weeks.filter(w=>w.done).length;
  return `${pageHeading('Alive','Corrida e longevidade esportiva')}
    <div class="two-col"><section class="panel"><h2>Calendário de atividades</h2>${weekPicker()}<button class="primary" data-action="plan">Planejar atividade</button></section>
    <section class="panel alive-cover"><h2>Fase da semana</h2><p class="big-value">${esc(phase(day)||'A definir')}</p><button class="secondary" data-action="phase">Calibrar fase</button></section></div>
    <section class="panel records"><div class="section-heading"><h2>Atividades da semana</h2><span class="muted">${planSummary().done} de ${rows.length} realizadas</span></div>${rows.join('')||'<p class="empty">Planeje a primeira atividade. Depois da sessão, registre o que você realizou.</p>'}</section>
    <section class="panel records"><h2>Continuidade no esporte</h2><p class="context">${active} de 4 semanas com atividade registrada até a semana selecionada.</p><div class="history-grid">${weeks.map(w=>`<div><small>Semana de ${shortDate(w.key)}</small><strong>${w.minutes} min</strong><span>${Number(w.km.toFixed(2)).toLocaleString('pt-BR')} km de corrida</span></div>`).join('')}</div></section>`;
}
function removeTask(key,id) {
  if(write('plano',key,tasks(key).filter(t=>t.id!==id))) {render();notify('Atividade excluída.');}
}

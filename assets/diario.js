function numberOptions(labels,current) {
  return '<option value="">Sem registro</option>'+labels.map((label,i)=>`<option value="${i+1}" ${Number(current)===i+1?'selected':''}>${label}</option>`).join('');
}
function diaryEditor(sleepOnly=false) {
  if(day>todayKey()) { notify('Selecione hoje ou uma data anterior para registrar como você se sentiu.'); return; }
  const previous=entry(day);
  const minutes=previous.sleep==null ? null : Math.round(previous.sleep*60);
  openEditor(sleepOnly?'Registrar sono':'Check-in do dia',`<p class="context">${longDate(day)}</p>
    <form id="diary-form"><fieldset><legend>Quanto tempo você dormiu?</legend><div class="field-pair">
    <label>Horas<input name="hours" type="number" step="1" min="0" max="24" placeholder="0" value="${minutes===null?'':Math.floor(minutes/60)}"></label>
    <label>Minutos<input name="minutes" type="number" step="1" min="0" max="59" placeholder="0" value="${minutes===null?'':minutes%60}"></label></div></fieldset>
    ${sleepOnly?'':`<div class="field-pair"><label>Energia<select name="energy">${numberOptions(levels,previous.energy)}</select></label><label>Humor<select name="mood">${numberOptions(moods,previous.mood)}</select></label></div><label>Nota do dia <span>(opcional)</span><textarea name="note" maxlength="400" rows="3" placeholder="O que vale lembrar de hoje?">${esc(previous.note)}</textarea></label>`}
    <p class="form-error" role="alert"></p><button class="primary" type="submit">Salvar registro</button></form>`);
  $('#diary-form').onsubmit=e=>{
    e.preventDefault();
    const data=new FormData(e.target);
    const hours=data.get('hours'), mins=data.get('minutes');
    const updated={...entry(day)};
    const sleep=Number(hours)+Number(mins)/60;
    const error=e.target.querySelector('.form-error');
    if(sleep>24) { error.textContent='O total de sono deve caber em 24 horas.'; return; }
    if(hours!=='' || mins!=='') updated.sleep=sleep;
    else delete updated.sleep;
    if(!sleepOnly) {
      for(const field of ['energy','mood','note']) {
        const value=data.get(field).trim();
        if(value) updated[field]=value;
        else delete updated[field];
      }
    }
    if((sleepOnly && updated.sleep===undefined) || !Object.keys(updated).length) {
      error.textContent=sleepOnly?'Informe a duração do sono.':'Preencha ao menos um campo do registro.'; return;
    }
    if(write('diario',day,updated)) saved('Registro salvo para '+shortDate(day)+'.');
  };
}
function diaryScreen() {
  const list=weekOf(day).filter(hasEntry).reverse();
  return `${pageHeading('Diário de saúde','Sono, energia e humor ao longo da semana.')}
    <div class="two-col"><section class="panel"><h2>Semana do diário</h2>${weekPicker()}<button class="primary" data-action="check" ${day>todayKey()?'disabled':''}>${hasEntry(day)?'Editar check-in':'Fazer check-in'}</button></section>
    <section class="panel"><h2>Registro de ${shortDate(day)}</h2>${daySummary(day)}${entry(day).note?`<p class="note">${esc(entry(day).note)}</p>`:''}</section></div>
    <section class="panel records"><h2>Histórico da semana</h2>${list.length?list.map(key=>{
      const r=entry(key);
      const parts=[r.sleep!==undefined?'Sono '+sleepText(r.sleep):'', r.energy?'Energia '+levels[r.energy-1].toLowerCase():'', r.mood?'Humor '+moods[r.mood-1].toLowerCase():''].filter(Boolean);
      return `<button class="history-row" data-day="${key}"><strong>${shortDate(key)}</strong><span>${esc(parts.join(' · ') || r.note)}</span></button>`;
    }).join(''):'<p class="empty">Os check-ins desta semana aparecerão aqui.</p>'}</section>`;
}
function daySummary(key) {
  const r=entry(key);
  return `<dl class="stats"><div><dt>Sono</dt><dd>${sleepText(r.sleep)}</dd></div><div><dt>Energia</dt><dd>${levels[r.energy-1]||'Sem registro'}</dd></div><div><dt>Humor</dt><dd>${moods[r.mood-1]||'Sem registro'}</dd></div></dl>`;
}
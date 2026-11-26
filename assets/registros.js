const $ = selector => document.querySelector(selector);
const todayKey = () => localKey(new Date());
function localKey(date) {
  const pad = n => String(n).padStart(2, '0');
  return [date.getFullYear(), pad(date.getMonth()+1), pad(date.getDate())].join('-');
}
const dateOf = key => new Date(key+'T12:00:00');
function shiftDay(key, delta) {
  const d = dateOf(key);
  d.setDate(d.getDate()+delta);
  return localKey(d);
}
function weekOf(key) {
  const monday = shiftDay(key, -(dateOf(key).getDay()+6)%7);
  return Array.from({length:7}, (_,i)=>shiftDay(monday,i));
}
const formatDay = (key, options) => dateOf(key).toLocaleDateString('pt-BR',options);
const shortDate = key => formatDay(key,{day:'2-digit',month:'short'}).replace(' de ',' ').replace('.','');
const longDate = key => formatDay(key,{weekday:'long',day:'numeric',month:'long'});
const esc = text => String(text ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let day = todayKey();
const storagePrefix = 'bem-estar.saude.v1.';
function read(type,key,fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(storagePrefix+type+'.'+key));
    return value ?? fallback;
  } catch { return fallback; }
}
function write(type,key,value) {
  try { localStorage.setItem(storagePrefix+type+'.'+key,JSON.stringify(value)); return true; }
  catch { notify('O navegador não conseguiu salvar. Verifique o armazenamento e tente novamente.'); return false; }
}
const entry = key => read('diario',key,{});
const tasks = key => read('plano',key,[]);
const phase = key => read('fase',weekOf(key)[0],'');
const hasEntry = key => Object.keys(entry(key)).length>0;
const levels = ['Muito baixa','Baixa','Moderada','Alta','Muito alta'];
const moods = ['Muito baixo','Baixo','Neutro','Bom','Muito bom'];
function sleepText(value) {
  if (value===undefined || value==='') return 'Sem registro';
  const minutes=Math.round(Number(value)*60);
  return Math.floor(minutes/60)+'h'+(minutes%60 ? ' '+String(minutes%60).padStart(2,'0')+'min' : '');
}
let noticeTimer;
function notify(message) {
  $('#status').textContent=message;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>$('#status').textContent='',4200);
}
function openEditor(title,content) {
  $('#editor-title').textContent=title;
  $('#editor-body').innerHTML=content;
  $('#editor').showModal();
}
function saved(message) {
  $('#editor').close();
  render();
  notify(message);
}
function weekPicker() {
  const days=weekOf(day);
  const labels=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
  return `<div class="week-heading"><strong>${shortDate(days[0])} — ${shortDate(days[6])}</strong><div class="week-controls"><button data-shift="-7" aria-label="Semana anterior">‹</button><button data-action="today">Hoje</button><button data-shift="7" aria-label="Próxima semana">›</button></div></div><div class="week-days">${days.map((key,i)=>`<button data-day="${key}" aria-pressed="${key===day}" aria-label="${longDate(key)}${hasEntry(key)?', com registro':''}"><small>${labels[i]}</small><b>${key.slice(-2)}</b><i class="${hasEntry(key)?'logged':''}"></i></button>`).join('')}</div>`;
}
function formDate(futureAllowed=false) {
  return `<label>Data<input name="date" type="date" value="${day}" ${futureAllowed?'':'max="'+todayKey()+'"'} required></label>`;
}
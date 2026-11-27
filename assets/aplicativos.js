/* BMX e Traço rodam como servidores locais (iniciar.py). Na versão publicada, o endereço
   de cada um pode ser informado em <html data-bmx-url="..." data-traco-url="...">;
   sem isso, o app mostra um aviso em vez de um quadro quebrado. */
const isLocal = /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
const appHost = location.hostname === 'localhost' ? 'localhost' : '127.0.0.1';
// No computador abre o servidor local (ligado ao cofre); online usa o endereço publicado, numa aba própria.
const appUrl = (attr, port) => isLocal ? 'http://' + appHost + ':' + port + '/' : (document.documentElement.dataset[attr] || '');
const embeddedApps = new Map([
  ['bmx', { name: 'BMX', url: appUrl('bmxUrl', 8740), online: document.documentElement.dataset.bmxUrl || '' }],
  ['biomecanica', { name: 'Traço', url: appUrl('tracoUrl', 18925), online: document.documentElement.dataset.tracoUrl || '' }]
]);
function displayApp(key) {
  const app = embeddedApps.get(key);
  const view = $('#app-view');
  const content = $('#app-content');
  content.replaceChildren();
  view.hidden = !app;
  document.body.classList.toggle('app-open', Boolean(app));
  if (!app) return;
  $('#app-title').textContent = app.name;
  // Referência do endereço publicado (ex.: o BMX no Render) sempre visível na barra do app.
  const ref = $('#app-view .app-bar > span');
  const host = app.online ? new URL(app.online).host : '';
  if (ref) ref.innerHTML = host ? `<a class="app-ref" href="${app.online}" target="_blank" rel="noopener">Versão online ↗ <small>${host}</small></a>` : '';
  if (document.getElementById('stage')) $('#app-back').href = '#' + key;
  if (app.url && !isLocal) {
    const note = document.createElement('div');
    note.className = 'app-offline';
    note.innerHTML = `<p><strong>${app.name}</strong> abre em uma aba própria, com login por senha.</p><p>No plano gratuito, o primeiro acesso pode levar alguns segundos para acordar o servidor.</p><a class="app-go" href="${app.url}" target="_blank" rel="noopener">Abrir o ${app.name} ↗</a><p class="app-url">${new URL(app.url).host}</p><a href="#">Voltar ao início</a>`;
    content.append(note);
    return;
  }
  if (!app.url) {
    const note = document.createElement('div');
    note.className = 'app-offline';
    note.innerHTML = `<p><strong>${app.name}</strong> roda na instalação local do BemEstar.</p><p>Nesta versão online você vê o hub, o Diário e o Alive.</p><a href="#">Voltar ao início</a>`;
    content.append(note);
    return;
  }
  const frame = document.createElement('iframe');
  frame.title = app.name;
  if (key === 'bmx') frame.allow = 'microphone';
  frame.src = app.url;
  content.append(frame);
}

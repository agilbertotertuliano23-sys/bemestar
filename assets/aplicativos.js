/* BMX e Traço rodam como servidores locais (iniciar.py). Na versão publicada, o endereço
   de cada um pode ser informado em <html data-bmx-url="..." data-traco-url="...">;
   sem isso, o app mostra um aviso em vez de um quadro quebrado. */
const isLocal = /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
const appHost = location.hostname === 'localhost' ? 'localhost' : '127.0.0.1';
const appUrl = (attr, port) => document.documentElement.dataset[attr] || (isLocal ? 'http://' + appHost + ':' + port + '/' : '');
const embeddedApps = new Map([
  ['bmx', { name: 'BMX', url: appUrl('bmxUrl', 8740) }],
  ['biomecanica', { name: 'Traço', url: appUrl('tracoUrl', 18925) }]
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
  if (document.getElementById('stage')) $('#app-back').href = '#' + key;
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

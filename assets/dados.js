const products = [
  {id:'moletom', name:'Moletom Essencial', group:'Moletons', price:189, color:'Preto', hex:'#252524', sizes:['P','M','G','GG'], style:'Relaxado', photo:'moletom-peca', model:'moletom-look', hero:'moletom-editorial'},
  {id:'pulover', name:'Pulôver Nuvem', group:'Moletons', price:169, color:'Marfim', hex:'#e9e3d3', sizes:['P','M','G'], style:'Gola com zíper', photo:'pulover', model:'pulover-look'},
  {id:'camiseta', name:'Camiseta Brisa', group:'Camisetas', price:89, color:'Off-white', hex:'#eae7da', sizes:['P','M','G','GG'], style:'Corte reto', photo:'camiseta', model:'camiseta-look'},
  {id:'jaqueta', name:'Jaqueta Névoa', group:'Jaquetas', price:249, color:'Cinza', hex:'#a1a09e', sizes:['P','M','G'], style:'Matelassê', photo:'jaqueta', model:'jaqueta-look'},
  {id:'bone', name:'Boné Sombra', group:'Acessórios', price:79, color:'Preto', hex:'#252524', sizes:['Único'], style:'Ajustável', photo:'bone', model:'bone-look'}
];
const icons={
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
 heart:'<path d="M20.8 4.8a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8l8.8 8.5 8.8-8.5a5.5 5.5 0 0 0 0-7.8Z"/>',
 bag:'<path d="M4.5 8h15l1 13h-17zM8.5 9V6a3.5 3.5 0 0 1 7 0v3"/>',
 home:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 hoodie:'<path d="M8 7c0-6 8-6 8 0l3 2 3 10-3 1-2-6v7H7v-7l-2 6-3-1L5 9zM8 7l4 4 4-4m-6 5v2m4-2v2m-5 4h6"/>',
 tee:'<path d="m8 4-6 4 3 5 3-2v10h8V11l3 2 3-5-6-4c-1 3-7 3-8 0Z"/>',
 coat:'<path d="m8 5 2-2h4l2 2 3 3 3 12-4 1-2-8v8H8v-8l-2 8-4-1L5 8zM12 6v15m-4-8h8m-8 4h8"/>',
 cap:'<path d="M3 16v-3a8 8 0 0 1 16-1l3 3c-1 2-3 2-6 1-4-1-8 2-13 0ZM12 5c3 3 3 7 3 9"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>', back:'<path d="m14 5-7 7 7 7"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>', plus:'<path d="M12 5v14M5 12h14"/>',
 sizes:'<path d="m3 16 13-13 5 5L8 21zM13 6l2 2m-5 1 2 2m-5 1 2 2"/>',
 style:'<path d="m3 12 9-9h8v8l-9 10z"/><circle cx="16.5" cy="6.5" r="1"/>'
};
const icon = key => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+icons[key]+'</svg>';
const photo = key => 'assets/img/'+key+'.webp';
const money = value => 'R$ '+value.toLocaleString('pt-BR');
const productById = id => products.find(p => p.id === id);
const $ = selector => document.querySelector(selector);

/* Títulos das seções no estilo da referência (gravação de 26/11): letra fina em linhas
   escalonadas, palavra de destaque em serifa itálica com degradê, pílula com ícone entre as
   palavras, e as palavras acendendo uma a uma conforme a rolagem.
   Também faz os blocos das seções subirem e crescerem ao entrar na tela. */
(function titulos() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const heads = [...document.querySelectorAll('.headline')];

  heads.forEach(h => {
    let i = 0;
    const word = (text, cls = '') => text.split(/(\s+)/).map(part => {
      if (!part) return '';
      if (/^\s+$/.test(part)) return ' ';
      return `<span class="hl-w${cls}" style="--i:${i++}">${esc(part)}</span>`;
    }).join('');
    const walk = node => [...node.childNodes].map(n => {
      if (n.nodeType === 3) return word(n.textContent);
      if (n.nodeName === 'EM') return word(n.textContent, ' hl-em');
      if (n.classList?.contains('hl-pill'))
        return `<span class="hl-w hl-pill" style="--i:${i++}"><img src="assets/img/secoes/plano-${n.dataset.icon}.webp" alt=""></span>`;
      if (n.classList?.contains('hl-line')) return `<span class="hl-line" style="${n.getAttribute('style') || ''}">${walk(n)}</span>`;
      return word(n.textContent);
    }).join('');
    const lines = h.querySelectorAll('.hl-line');
    const label = lines.length ? [...lines].map(l => l.textContent).join(' ') : h.textContent;
    h.setAttribute('aria-label', label.replace(/\s+/g, ' ').trim());
    h.innerHTML = `<span class="hl-in" aria-hidden="true">${walk(h)}</span>`;
    h.style.setProperty('--n', i);
    h._words = [...h.querySelectorAll('.hl-w')];
  });

  /* Acende as palavras pela rolagem: começa quando o título entra por baixo e
     termina quando ele chega perto do meio da tela. */
  function paint() {
    raf = 0;
    const vh = innerHeight;
    for (const h of heads) {
      const r = h.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const start = vh * .95, end = vh * .42;
      const p = still ? 1 : Math.min(1, Math.max(0, (start - r.top) / (start - end)));
      const n = h._words.length;
      h._words.forEach((w, i) => {
        const k = Math.min(1, Math.max(0, p * (n + 1.2) - i));
        w.style.setProperty('--k', (k * k * (3 - 2 * k)).toFixed(3));
      });
      h.classList.toggle('is-lit', p >= 1);
    }
  }
  let raf = 0;
  const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  paint();

  /* Blocos que sobem e crescem ao entrar na tela (cards em sequência). */
  const groups = [['.vtile', 1], ['.lineup', 0], ['.app-row', 0], ['.card-swap', 0], ['.pipe-note', 0]];
  const io = new IntersectionObserver(list => list.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    io.unobserve(e.target);
  }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  if (!still) for (const [sel, stagger] of groups) {
    document.querySelectorAll(sel).forEach((el, i) => {
      el.classList.add('rv');
      if (stagger) el.style.setProperty('--d', i % 2 + Math.floor(i / 2) * .5);
      io.observe(el);
    });
  }
})();

/* Seção "Saúde não é um número solto": pilha de cards dos apps (port em JS puro do
   CardSwap em React): cards inclinados em perspectiva, troca sozinha a cada 4 s com
   física de mola, arrastar e arremessar o da frente, abrir ao clicar nele, trazer
   para a frente ao clicar num de trás, setas do teclado, paralaxe e leque no hover. */
(function cardSwap() {
  const root = document.querySelector('#pipe .card-swap');
  if (!root) return;

  // Só a imagem: os ícones inclinados dos apps (os mesmos da pilha anterior), sem moldura.
  const ITEMS = [
    { title: 'Painel', icon: 'bemestar', href: '#' },
    { title: 'Diário', icon: 'paragrafo', href: '#diario' },
    { title: 'Alive', icon: 'alive', href: '#alive' },
    { title: 'Traço', icon: 'traco', href: '#biomecanica/app' },
    { title: 'BMX', icon: 'bmx', href: '#bmx/app' }
  ];
  const S = {
    width: 340, height: 340, dx: 54, dy: 62, dz: 90, skew: 0, visible: 4, delay: 4000,
    autoplay: true, pauseOnHover: true, draggable: true, speed: 1, bounce: .35,
    parallax: .5, hoverSpread: .12, dim: .5, radius: 20, intro: true
  };
  const PERSPECTIVE = 900, TAU = Math.PI * 2, STEP = 1 / 240, PAD = 32;
  const AXES = ['x', 'y', 'z', 'r', 'p'], DOWN = { x: 0, y: 1 };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const count = ITEMS.length;
  S.visible = clamp(S.visible, 1, count);

  /* Caixa que contém a pilha inteira (com o leque do hover), para o palco caber. */
  S.bounds = (() => {
    const slope = Math.tan(S.skew * Math.PI / 180), spread = 1 + S.hoverSpread;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < S.visible; i++) {
      const scale = PERSPECTIVE / (PERSPECTIVE + i * S.dz);
      for (const u of [-S.width / 2, S.width / 2]) for (const v of [-S.height / 2, S.height / 2]) {
        const x = (i * S.dx * spread + u) * scale, y = (-i * S.dy * spread + v + u * slope) * scale;
        minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      }
    }
    return { width: Math.ceil(maxX - minX + PAD * 2), height: Math.ceil(maxY - minY + PAD * 2), originX: PAD - minX, originY: PAD - minY };
  })();

  const vars = {
    '--swap-w': S.width + 'px', '--swap-h': S.height + 'px', '--swap-ox': S.bounds.originX + 'px', '--swap-oy': S.bounds.originY + 'px',
    '--swap-stage-w': S.bounds.width + 'px', '--swap-stage-h': S.bounds.height + 'px',
    '--swap-ratio': S.bounds.width + ' / ' + S.bounds.height, '--swap-radius': S.radius + 'px'
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  root.innerHTML = `<div class="card-swap-sizer" aria-hidden="true"></div><div class="card-swap-stage">${ITEMS.map((it, i) => `
    <div class="card-swap-slot" data-swap-index="${i}">
      <img class="card-swap-img" src="assets/img/secoes/icone-${it.icon}.webp" alt="" draggable="false">
    </div>`).join('')}</div>`;
  const stage = root.querySelector('.card-swap-stage');
  const slots = [...root.querySelectorAll('.card-swap-slot')];

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const now = performance.now();
  const deck = ITEMS.map((_, index) => ({
    el: slots[index], index, pos: index, from: index, hold: 0, nudge: 0, phase: 'rest',
    dir: { x: 0, y: 1 }, tilt: 0, top: 0, under: false, x: 0, y: 0, z: 0, r: 0, p: 0, v: { x: 0, y: 0, z: 0, r: 0, p: 0 }
  }));
  const state = {
    order: deck.map(c => c.index), raf: 0, last: 0, timer: 0, queue: [], layers: 0, scale: 1, hovered: false,
    overCard: false, inView: true, drag: null, spread: 0, spreadV: 0, px: 0, py: 0, pvx: 0, pvy: 0, tx: 0, ty: 0, dragged: false
  };

  const slot = position => {
    const q = Math.min(position, S.visible), spread = 1 + state.spread;
    return { x: q * S.dx * spread, y: -q * S.dy * spread, z: -q * S.dz, r: 0, p: q };
  };
  const clearance = dir => Math.abs(dir.x) * S.width + Math.abs(dir.y) * S.height + 12;
  const targetOf = (card, time) => {
    if (card.phase === 'exit') {
      const base = slot(0), reach = clearance(card.dir) * 1.3;
      return { x: base.x + card.dir.x * reach, y: base.y + card.dir.y * reach, z: base.z, r: card.tilt, p: 0 };
    }
    if (card.phase === 'enter') {
      const base = slot(0);
      return { x: base.x, y: base.y + clearance(DOWN) * 1.3, z: base.z, r: 0, p: card.p };
    }
    return slot(Math.max(0, (time < card.hold ? card.from : card.pos) + card.nudge));
  };
  const layerOf = card => card.top ? 1000 + card.top : card.under ? 1 : 10 + (count - card.pos) * 2;

  function write(card) {
    const { el } = card;
    el.style.transform = `translate3d(${card.x.toFixed(2)}px, ${card.y.toFixed(2)}px, ${card.z.toFixed(2)}px) rotate(${card.r.toFixed(3)}deg) skewY(${S.skew}deg)`;
    el.style.zIndex = String(layerOf(card));
    const fade = clamp(S.visible - card.p, 0, 1);
    el.style.opacity = fade < 1 ? fade.toFixed(3) : '';
    el.style.visibility = fade <= .001 ? 'hidden' : '';
    el.style.setProperty('--depth', (S.dim * clamp(card.p / Math.max(1, S.visible - 1), 0, 1)).toFixed(3));
    el.style.cursor = card.phase === 'drag' ? 'grabbing' : card.pos > 0 ? 'pointer' : S.draggable ? 'grab' : '';
    if (card.pos === 0) el.setAttribute('data-front', ''); else el.removeAttribute('data-front');
  }
  const writeStage = () => {
    stage.style.perspectiveOrigin = `${(S.bounds.originX + state.px).toFixed(2)}px ${(S.bounds.originY + state.py).toFixed(2)}px`;
  };
  function integrate(card, target, omega, zeta, dt) {
    const k = omega * omega, d = 2 * zeta * omega, steps = Math.max(1, Math.ceil(dt / STEP)), h = dt / steps;
    for (let i = 0; i < steps; i++) for (const a of AXES) {
      card.v[a] += (k * (target[a] - card[a]) - d * card.v[a]) * h;
      card[a] += card.v[a] * h;
    }
  }
  function scalar(x, v, target, omega, zeta, dt) {
    const k = omega * omega, d = 2 * zeta * omega, steps = Math.max(1, Math.ceil(dt / STEP)), h = dt / steps;
    for (let i = 0; i < steps; i++) { v += (k * (target - x) - d * v) * h; x += v * h; }
    return [x, v];
  }

  function frame(time) {
    state.raf = 0;
    const dt = state.last ? Math.min(.05, (time - state.last) / 1000) : 1 / 60;
    state.last = time;
    const restOmega = TAU * 1.7 * S.speed, restZeta = reduce ? 1 : 1 - .72 * S.bounce, exitOmega = TAU * 1.9 * S.speed;
    let busy = false;
    const spreadTarget = state.hovered && !reduce ? S.hoverSpread : 0;
    [state.spread, state.spreadV] = scalar(state.spread, state.spreadV, spreadTarget, TAU * 1.4, .9, dt);
    [state.px, state.pvx] = scalar(state.px, state.pvx, reduce ? 0 : state.tx, TAU * 1.1, 1, dt);
    [state.py, state.pvy] = scalar(state.py, state.pvy, reduce ? 0 : state.ty, TAU * 1.1, 1, dt);
    if (Math.abs(state.spread - spreadTarget) > .0005 || Math.abs(state.spreadV) > .0005 || Math.abs(state.px - state.tx) > .05 ||
        Math.abs(state.py - state.ty) > .05 || Math.abs(state.pvx) + Math.abs(state.pvy) > .05) busy = true;
    writeStage();
    for (const card of deck) {
      if (card.phase === 'drag') { busy = true; write(card); continue; }
      const target = targetOf(card, time);
      const moving = card.phase === 'exit' || card.phase === 'enter';
      integrate(card, target, moving ? exitOmega : restOmega, moving ? 1 : restZeta, dt);
      if (card.phase === 'exit') {
        const base = slot(0);
        if ((card.x - base.x) * card.dir.x + (card.y - base.y) * card.dir.y >= clearance(card.dir)) { card.phase = 'rest'; card.top = 0; card.hold = 0; }
      } else if (card.phase === 'enter') {
        if (card.y - slot(0).y >= clearance(DOWN)) { card.phase = 'rest'; card.under = false; card.hold = 0; }
      }
      if (card.hold > time || card.phase !== 'rest') busy = true;
      for (const a of AXES) {
        const limit = a === 'p' ? .001 : .02;
        if (Math.abs(target[a] - card[a]) > limit || Math.abs(card.v[a]) > limit) busy = true;
      }
      write(card);
    }
    if (busy) state.raf = requestAnimationFrame(frame);
    else { state.last = 0; for (const c of deck) if (c.top && c.phase === 'rest') c.top = 0; }
  }
  const wake = () => { if (!state.raf) state.raf = requestAnimationFrame(frame); };
  const paused = () => !S.autoplay || count < 2 || (S.pauseOnHover && state.overCard) || state.drag || !state.inView || document.visibilityState === 'hidden';
  function schedule() {
    clearTimeout(state.timer); state.timer = 0;
    if (paused()) return;
    state.timer = setTimeout(() => { state.timer = 0; shift(1); }, Math.max(400, S.delay));
  }
  function settleOrder(time, stagger) {
    state.order.forEach((index, position) => {
      const card = deck[index];
      if (card.pos === position) return;
      card.from = card.pos; card.pos = position; card.hold = time + position * stagger;
    });
  }
  function shift(direction, options = {}) {
    if (count < 2) return;
    const time = performance.now(), stagger = .05 / S.speed * 1000;
    if (direction > 0) {
      const front = deck[state.order[0]];
      state.order = [...state.order.slice(1), front.index];
      settleOrder(time, stagger);
      Object.assign(front, { phase: 'exit', dir: options.dir ?? DOWN, tilt: options.tilt ?? 0, top: ++state.layers, under: false, nudge: 0, hold: 0 });
      if (options.velocity) { front.v.x = options.velocity.x; front.v.y = options.velocity.y; }
    } else {
      const back = deck[state.order[count - 1]];
      state.order = [back.index, ...state.order.slice(0, count - 1)];
      settleOrder(time, stagger);
      Object.assign(back, { phase: 'enter', top: 0, under: true, nudge: 0, hold: 0 });
    }
    deck.forEach(c => { if (c.phase === 'rest') c.nudge = 0; });
    wake(); schedule();
  }
  function goTo(position) {
    state.queue.forEach(clearTimeout); state.queue = [];
    for (let i = 0; i < position; i++) state.queue.push(setTimeout(() => shift(1), i * 110 / S.speed));
  }
  function fit() {
    const w = root.clientWidth, h = root.clientHeight;
    const scale = Math.min(1, w / S.bounds.width, h > 0 ? h / S.bounds.height : 1);
    state.scale = scale > 0 ? scale : 1;
    stage.style.transform = `translate(-50%, -50%) scale(${state.scale.toFixed(4)})`;
  }
  const local = e => { const b = root.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top, w: b.width, h: b.height }; };

  root.addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch') {
      const p = local(e);
      state.tx = clamp(p.x / Math.max(1, p.w) * 2 - 1, -1, 1) * S.parallax * .35 * S.bounds.width;
      state.ty = clamp(p.y / Math.max(1, p.h) * 2 - 1, -1, 1) * S.parallax * .35 * S.bounds.height;
      state.hovered = true;
      const over = Boolean(e.target.closest('[data-swap-index]'));
      if (over !== state.overCard) { state.overCard = over; schedule(); }
      wake();
    }
    const drag = state.drag;
    if (!drag || drag.id !== e.pointerId) return;
    const dx = (e.clientX - drag.startX) / state.scale, dy = (e.clientY - drag.startY) / state.scale;
    if (!drag.active) {
      if (Math.hypot(dx, dy) < 5) return;
      drag.active = true; state.dragged = true;
      const card = deck[drag.index];
      card.phase = 'drag'; card.v = { x: 0, y: 0, z: 0, r: 0, p: 0 };
      root.setPointerCapture?.(e.pointerId);
      root.style.cursor = 'grabbing';
    }
    const card = deck[drag.index], base = slot(0);
    card.x = base.x + dx; card.y = base.y + dy; card.z = base.z; card.r = clamp(dx * .035, -9, 9); card.p = 0;
    const time = performance.now();
    drag.samples.push({ x: card.x, y: card.y, t: time });
    while (drag.samples.length > 2 && time - drag.samples[0].t > 90) drag.samples.shift();
    const progress = clamp(Math.hypot(dx, dy) / (Math.min(S.width, S.height) * .3), 0, 1);
    const next = deck[state.order[1]];
    if (next && next.phase === 'rest') next.nudge = -.22 * progress;
    wake();
  });
  root.addEventListener('pointerleave', e => {
    if (e.pointerType === 'touch' || state.drag?.active) return;
    state.hovered = false; state.overCard = false; state.tx = 0; state.ty = 0;
    schedule(); wake();
  });
  root.addEventListener('pointerdown', e => {
    state.dragged = false;
    if (!S.draggable || e.button > 0 || count < 2) return;
    const t = e.target.closest('[data-swap-index]');
    if (!t) return;
    const index = Number(t.dataset.swapIndex);
    if (index !== state.order[0] || deck[index].phase !== 'rest') return;
    state.drag = { id: e.pointerId, index, startX: e.clientX, startY: e.clientY, active: false, samples: [] };
    schedule();
  });
  function onUp(e) {
    const drag = state.drag;
    if (!drag || drag.id !== e.pointerId) return;
    state.drag = null; root.style.cursor = '';
    if (!drag.active) { schedule(); return; }
    root.releasePointerCapture?.(e.pointerId);
    const card = deck[drag.index], base = slot(0);
    const first = drag.samples[0], last = drag.samples[drag.samples.length - 1];
    const span = first && last ? Math.max(.016, (last.t - first.t) / 1000) : 1;
    const velocity = first && last && last !== first ? { x: (last.x - first.x) / span, y: (last.y - first.y) / span } : { x: 0, y: 0 };
    const offset = { x: card.x - base.x, y: card.y - base.y };
    const next = deck[state.order[1]];
    if (next) next.nudge = 0;
    if (e.type !== 'pointercancel' && (Math.hypot(offset.x, offset.y) > Math.min(S.width, S.height) * .3 || Math.hypot(velocity.x, velocity.y) > 700)) {
      const aim = { x: offset.x + velocity.x * .12, y: offset.y + velocity.y * .12 }, len = Math.hypot(aim.x, aim.y) || 1;
      card.phase = 'rest';
      shift(1, { dir: { x: aim.x / len, y: aim.y / len }, tilt: card.r, velocity });
    } else {
      card.phase = 'rest'; card.v.x = velocity.x; card.v.y = velocity.y;
      wake(); schedule();
    }
  }
  root.addEventListener('pointerup', onUp);
  root.addEventListener('pointercancel', onUp);
  // Clique: o da frente abre o app; um de trás vem para a frente.
  root.addEventListener('click', e => {
    if (state.dragged) { state.dragged = false; return; }
    const t = e.target.closest('[data-swap-index]');
    if (!t) return;
    const index = Number(t.dataset.swapIndex), position = state.order.indexOf(index);
    if (position > 0) goTo(position); else location.hash = ITEMS[index].href.slice(1);
  });
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); shift(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); shift(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); location.hash = ITEMS[state.order[0]].href.slice(1); }
  });
  document.addEventListener('visibilitychange', schedule);

  if (S.intro && !reduce) {
    deck.forEach(c => { c.from = 0; c.hold = now + c.pos * 70 / S.speed; });
    stage.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
  } else deck.forEach(c => Object.assign(c, slot(c.pos)));
  fit(); writeStage(); deck.forEach(write); wake();
  new ResizeObserver(fit).observe(root);
  new IntersectionObserver(list => { state.inView = list[list.length - 1]?.isIntersecting ?? true; schedule(); }).observe(root);
  schedule();
})();

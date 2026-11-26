/* Hero: coração (esquerda) e frasco de remédio (direita) como holograma em rede,
   no efeito da referência "Medicine website banner": arestas ciano brilhando,
   pontos nos vértices, preenchimento translúcido e poeira de luz.
   Entre os dois corre uma trilha de luz do frasco até o coração.
   Passar o mouse acende a peça; clicar faz o coração bater forte e girar,
   e o frasco tremer e soltar os comprimidos.
   Os dados vêm de assets/modelos/holograma.json (gerado por tools/holograma.py). */
import * as THREE from './vendor/three/three.module.min.js';

const canvas = document.querySelector('.pano-holo');
const hero = document.getElementById('pano');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const CYAN = new THREE.Color('#38d4ff'), BLUE = new THREE.Color('#2f6bff'), GREEN = new THREE.Color('#7cf58a');

const vert = `
  attribute float aRand;
  uniform float uSize, uPR, uBoost;
  varying vec3 vN; varying vec3 vV; varying float vY; varying float vRand;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position,1.0);
    vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
    vY = position.y; vRand = aRand;
    gl_PointSize = uSize * uPR * (1.0 + uBoost * 0.5) * (0.35 + aRand * aRand * 1.6) * (10.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
  }`;
const head = `
  uniform vec3 uA, uB; uniform float uGrad, uFade, uTime, uBoost;
  varying vec3 vN; varying vec3 vV; varying float vY; varying float vRand;
  float fres(){ return pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2); }
  vec3 tint(){ return mix(uA, uB, smoothstep(-1.0, 1.0, vY * uGrad)); }`;
const frag = {
  fill: head + `void main(){ float a=(0.035+0.42*fres())*uFade*(1.0+uBoost); gl_FragColor=vec4(tint(),a); }`,
  line: head + `void main(){ float a=(0.16+0.85*fres())*uFade*(1.0+uBoost*0.8); gl_FragColor=vec4(tint()*1.15,a); }`,
  point: head + `void main(){
    float d = length(gl_PointCoord - 0.5); float g = smoothstep(0.5, 0.0, d);
    float tw = 0.45 + 0.55 * sin(uTime * (1.2 + vRand * 2.5) + vRand * 40.0);
    gl_FragColor = vec4(mix(tint(), vec3(1.0), 0.35 * g), g * g * tw * uFade * (1.0 + uBoost)); }`
};

function material(kind, u) {
  return new THREE.ShaderMaterial({
    uniforms: u, vertexShader: vert, fragmentShader: frag[kind],
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  });
}
const uniforms = (look, fade = 1) => ({
  uA: { value: look.a }, uB: { value: look.b }, uGrad: { value: look.grad ?? .8 }, uFade: { value: fade },
  uTime: look.time, uSize: { value: look.size ?? 3.2 }, uPR: look.pr, uBoost: look.boost
});

/* Uma peça do JSON vira um grupo com preenchimento, arestas e pontos. */
function piece(data, look) {
  const g = new THREE.BufferGeometry();
  const n = data.p.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(data.p, 3));
  g.setAttribute('aRand', new THREE.Float32BufferAttribute(new Float32Array(n).map(() => Math.random()), 1));
  g.setIndex(data.t);
  g.computeVertexNormals();
  const lines = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'aRand']) lines.setAttribute(k, g.getAttribute(k));
  lines.setIndex(data.e);
  const u = uniforms(look);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(g, material('fill', u)), new THREE.LineSegments(lines, material('line', u)), new THREE.Points(g, material('point', u)));
  group.position.fromArray(data.c);
  group.userData.u = u;
  return group;
}

/* Nuvem de pontos soltos (poeira ou trilha); as posições podem ser trocadas a cada quadro. */
function cloud(count, look, spread) {
  const pos = new Float32Array(count * 3), nrm = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    if (spread) pos.set([(Math.random() - .5) * spread[0], (Math.random() - .5) * spread[1], (Math.random() - .5) * spread[2] - 1], i * 3);
    nrm[i * 3 + 2] = 1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('aRand', new THREE.BufferAttribute(new Float32Array(count).map(() => Math.random()), 1));
  const pts = new THREE.Points(g, material('point', uniforms(look, .8)));
  pts.frustumCulled = false;
  pts.userData.u = pts.material.uniforms;
  return pts;
}

async function start() {
  if (!canvas || !hero) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); }
  catch { canvas.remove(); return; }
  const data = await fetch('assets/modelos/holograma.json').then(r => r.json());

  const time = { value: 0 }, pr = { value: 1 };
  const heartBoost = { value: 0 }, bottleBoost = { value: 0 }, calm = { value: 0 }, flowBoost = { value: 0 };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 60);
  camera.position.set(0, 0, 10);

  // Coração à esquerda: ciano embaixo, verde no alto, gira e bate.
  const heart = new THREE.Group();
  const heartBody = piece(data.heart, { a: CYAN, b: GREEN, grad: .9, time, pr, size: 3.0, boost: heartBoost });
  heart.add(heartBody);

  // Frasco à direita, inclinado com a boca para cima e para a esquerda,
  // tampa solta e comprimidos saindo em leque (como na referência).
  const rig = new THREE.Group();
  const vial = piece(data.bottle.vial, { a: BLUE, b: CYAN, grad: .8, time, pr, boost: bottleBoost });
  const cap = piece(data.bottle.cap, { a: CYAN, b: GREEN, grad: 1, time, pr, boost: bottleBoost });
  cap.position.set(.55, 1.45, .2); cap.rotation.set(1.1, .2, -.5);
  rig.add(vial, cap);
  const pills = data.bottle.pills.map((p, i, all) => {
    const m = piece(p, { a: CYAN, b: i % 3 ? CYAN : GREEN, grad: 1, time, pr, size: 2.6, boost: bottleBoost });
    const f = i / Math.max(1, all.length - 1);
    m.scale.setScalar(p.p.length / 3 > 105 ? 1.8 : 2.1);   // cápsulas um pouco menores que os comprimidos
    m.userData.base = new THREE.Vector3(Math.sin(i * 2.4) * .95, 1.5 + f * 1.75, Math.cos(i * 1.7) * .5);
    m.userData.out = m.userData.base.clone().sub(new THREE.Vector3(0, 1, 0)).normalize();
    m.userData.spin = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(.9);
    m.userData.phase = i * 1.3;
    m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    m.position.copy(m.userData.base);
    rig.add(m);
    return m;
  });
  rig.rotation.z = .62;
  const bottle = new THREE.Group();
  bottle.add(rig);

  const sparks = cloud(still ? 140 : 280, { a: CYAN, b: GREEN, grad: .3, time, pr, size: 4.2, boost: calm }, [17, 8, 4]);
  // Trilha de luz: do gargalo do frasco, passando pelos comprimidos, até o coração.
  const FLOW = 120;
  const flow = cloud(FLOW, { a: CYAN, b: GREEN, grad: .5, time, pr, size: 7.5, boost: flowBoost });
  const flowSeed = Array.from({ length: FLOW }, () => [Math.random(), Math.random() - .5, Math.random() - .5, .6 + Math.random() * .8]);
  scene.add(heart, bottle, sparks, flow);

  // Teto de pixels: menor em aparelho fraco; baixa sozinho se a animação engasgar.
  const weak = (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency || 8) <= 4;
  let maxPR = weak ? 1.25 : 1.75;
  const perf = { sum: 0, n: 0 };
  // Posição conforme a largura do hero: grandes e nas laterais no computador, nos cantos no celular.
  let baseHeartY = 0, narrow = false;
  function layout() {
    const w = hero.clientWidth, h = hero.clientHeight;
    if (!w || !h) return;
    pr.value = Math.min(devicePixelRatio || 1, maxPR);
    renderer.setPixelRatio(pr.value);
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const visW = visH * camera.aspect;
    narrow = camera.aspect < .95;
    const fit = Math.min(1.15, visW / 8.5);
    if (narrow) {
      baseHeartY = visH * .28;
      heart.position.set(-visW * .3, baseHeartY, -.6); heart.scale.setScalar(1.12);
      bottle.position.set(visW * .28, -visH * .33, -.6); bottle.scale.setScalar(.72);
    } else {
      baseHeartY = -.2;
      heart.position.set(-visW * .31, baseHeartY, 0); heart.scale.setScalar(1.62 * fit);
      bottle.position.set(visW * .3, -1.35 * fit, 0); bottle.scale.setScalar(1.08 * fit);
    }
    const fade = narrow ? .55 : 1;
    for (const o of [...heart.children, vial, cap, ...pills]) o.userData.u.uFade.value = fade;
    if (!running) frame();
  }

  // Interação: mouse em cima acende a peça; clique dispara a animação dela.
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const state = { hover: null, heartKick: 0, bottleKick: 0, spin: 0 };
  const box = new THREE.Box3(), sphere = new THREE.Sphere(), v = new THREE.Vector3();
  function hit(e) {
    const r = hero.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, bestD = Infinity;
    for (const [name, obj] of [['heart', heart], ['bottle', bottle]]) {
      box.setFromObject(obj).getBoundingSphere(sphere);
      v.copy(sphere.center).project(camera);
      const cx = (v.x + 1) / 2 * r.width, cy = (1 - v.y) / 2 * r.height;
      const edge = v.copy(sphere.center).add(new THREE.Vector3(sphere.radius * .62, 0, 0)).project(camera);
      const rad = Math.abs((edge.x + 1) / 2 * r.width - cx);
      const d = Math.hypot(x - cx, y - cy);
      if (d < rad && d / rad < bestD) { best = name; bestD = d / rad; }
    }
    return best;
  }
  const onContent = e => e.target.closest('a,button,input,h1,p');
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    look.tx = ((e.clientX - r.left) / r.width - .5) * .5;
    look.ty = ((e.clientY - r.top) / r.height - .5) * .3;
    state.hover = onContent(e) ? null : hit(e);
    hero.classList.toggle('holo-hover', !!state.hover);
  });
  hero.addEventListener('pointerleave', () => { look.tx = look.ty = 0; state.hover = null; hero.classList.remove('holo-hover'); });
  hero.addEventListener('click', e => {
    if (onContent(e)) return;
    const which = hit(e);
    if (which === 'heart') { state.heartKick = 1; state.spin += Math.PI * 2; }
    if (which === 'bottle') state.bottleKick = 1;
    if (which) flowBoost.value = 1.6;
    if (which && !running) frame();
  });

  const clock = new THREE.Clock();
  const A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3(), P = new THREE.Vector3();
  let spun = 0, last = 0;
  function frame() {
    const t = clock.getElapsedTime(), dt = Math.min(.05, t - last); last = t;
    time.value = t;
    look.x += (look.tx - look.x) * .05; look.y += (look.ty - look.y) * .05;
    state.heartKick = Math.max(0, state.heartKick - dt * .55);
    state.bottleKick = Math.max(0, state.bottleKick - dt * .6);
    heartBoost.value += (((state.hover === 'heart') ? .7 : 0) + state.heartKick * 1.6 - heartBoost.value) * .12;
    bottleBoost.value += (((state.hover === 'bottle') ? .7 : 0) + state.bottleKick * 1.6 - bottleBoost.value) * .12;
    flowBoost.value += (0 - flowBoost.value) * .02;

    // Coração: batida dupla (~66 bpm); ao clicar acelera, bate mais forte e dá uma volta.
    const bpm = 1.1 + state.heartKick * 1.4;
    const ph = (t * bpm) % 1;
    const beat = Math.exp(-Math.pow((ph - .1) / .045, 2)) + .55 * Math.exp(-Math.pow((ph - .3) / .05, 2));
    const hov = state.hover === 'heart' ? .06 : 0;
    heartBody.scale.setScalar(1 + hov + beat * (.045 + state.heartKick * .09));
    spun += (state.spin - spun) * .06;
    heart.rotation.y = t * .28 + spun + look.x;
    heart.rotation.x = .12 + look.y;
    heart.position.y = baseHeartY + Math.sin(t * .7) * .08;

    // Frasco: gira devagar; ao clicar treme e os comprimidos se espalham e voltam.
    const k = state.bottleKick;
    vial.rotation.y = t * .35;
    cap.rotation.z = -.5 + Math.sin(t * .6) * .25 + k * Math.sin(t * 30) * .3;
    cap.position.y = 1.45 + Math.sin(t * .9) * .06 + k * .5;
    rig.rotation.y = Math.sin(t * .25) * .35 + look.x;
    rig.rotation.x = look.y;
    rig.rotation.z = .62 + k * Math.sin(t * 38) * .06;
    rig.scale.setScalar(1 + (state.hover === 'bottle' ? .05 : 0));
    pills.forEach(m => {
      const d = m.userData, burst = Math.sin(k * Math.PI) * 1.5;   // sai e volta suave
      m.position.set(d.base.x + Math.sin(t * .5 + d.phase) * .08, d.base.y + Math.sin(t * .8 + d.phase) * .12, d.base.z)
        .addScaledVector(d.out, burst);
      const sp = .01 * (1 + k * 6);
      m.rotation.x += d.spin.x * sp; m.rotation.y += d.spin.y * sp; m.rotation.z += d.spin.z * sp;
    });

    // Trilha entre os dois: curva do gargalo até o coração, com os pontos correndo por ela.
    scene.updateMatrixWorld();
    rig.localToWorld(A.set(0, 1.3, 0));
    heart.getWorldPosition(B);
    Cc.addVectors(A, B).multiplyScalar(.5);
    Cc.y += narrow ? 1.2 : 2.2;
    const pos = flow.geometry.getAttribute('position');
    const speed = .09 + flowBoost.value * .18;
    for (let i = 0; i < FLOW; i++) {
      const s = flowSeed[i];
      const u = (s[0] + t * speed * s[3]) % 1, w = 1 - u;
      P.set(0, 0, 0).addScaledVector(A, w * w).addScaledVector(Cc, 2 * w * u).addScaledVector(B, u * u);
      const wob = Math.sin(u * Math.PI) * (.35 + flowBoost.value * .4);
      P.x += s[1] * wob; P.y += s[2] * wob + Math.sin(t * 2 + i) * .03; P.z += s[2] * wob * .6;
      pos.setXYZ(i, P.x, P.y, P.z);
    }
    pos.needsUpdate = true;

    sparks.rotation.y = Math.sin(t * .05) * .2;
    sparks.position.y = Math.sin(t * .2) * .15;
    renderer.render(scene, camera);
    if (dt > 0) { perf.sum += dt; perf.n++; }
    if (perf.n >= 90) {
      if (perf.sum / perf.n > .024 && maxPR > 1) { maxPR = Math.max(1, maxPR - .25); layout(); }
      perf.sum = 0; perf.n = 0;
    }
  }

  let running = false, visible = true;
  const loop = () => { if (!running) return; frame(); requestAnimationFrame(loop); };
  const update = () => {
    const go = visible && !document.hidden && !still;
    if (go && !running) { running = true; requestAnimationFrame(loop); }
    if (!go) running = false;
  };
  new ResizeObserver(layout).observe(hero);
  layout();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(hero);
  document.addEventListener('visibilitychange', update);
  update();
  canvas.classList.add('is-on');
}

start().catch(err => { console.warn('holograma:', err); canvas?.remove(); });

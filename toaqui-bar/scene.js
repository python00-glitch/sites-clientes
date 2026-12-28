import * as THREE from './vendor/three.module.min.js';

// Placa de neon 3D "TÔ AQUI" pendurada por correntes na viga do topo (o header).
// Ao abrir a página ela desce, quica e balança; depois o neon liga piscando.
// Depois fica balançando devagar, com peso, e as correntes acompanham.

const canvas = document.getElementById('sign');
const holder = canvas.parentElement;
const header = document.getElementById('top');
// Com "reduzir animações" ligado no sistema, a placa ainda se move, mas com
// um pouco menos de força e sem as piscadas do neon.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CALM = reduceMotion ? 0.7 : 1;

const PINK = 0xff4fd8;
const VIOLET = 0x9b6bff;
const AMBER = 0xffb43a;

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Letreiro cursivo de neon (traço fino e brilhante). A fonte é reduzida até
// caber com sobra, para nem as letras nem o brilho encostarem na borda da textura.
function scriptText(text, { family, color, w = 1280, h = 320, pad = 90 }) {
  return canvasTex(w, h, (x) => {
    let size = 150;
    x.font = `400 ${size}px ${family}`;
    const maxW = w - pad * 2;
    const tw = x.measureText(text).width;
    if (tw > maxW) { size = Math.floor(size * maxW / tw); x.font = `400 ${size}px ${family}`; }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.lineCap = 'round';
    const cx = w / 2, cy = h / 2 + 6;
    for (const [bl, al] of [[30, 0.65], [14, 1]]) { x.shadowColor = color; x.shadowBlur = bl; x.globalAlpha = al; x.strokeStyle = color; x.lineWidth = 6; x.strokeText(text, cx, cy); }
    x.globalAlpha = 1; x.shadowBlur = 6; x.fillStyle = '#fff6e2'; x.fillText(text, cx, cy);
    x.shadowBlur = 0; x.strokeStyle = '#fff6e2'; x.lineWidth = 1.2; x.strokeText(text, cx, cy);
  });
}

function roundedRectPath(w, h, r, z = 0, seg = 10) {
  const pts = [];
  const corners = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 90], [-w / 2 + r, -h / 2 + r, 180], [w / 2 - r, -h / 2 + r, 270]];
  for (const [cx, cy, a0] of corners) {
    for (let i = 0; i <= seg; i++) {
      const a = THREE.MathUtils.degToRad(a0 + (90 * i) / seg);
      pts.push(new THREE.Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z));
    }
  }
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal');
}

// Tubo de neon: núcleo claro + duas camadas de brilho aditivo
function tube(curve, color, radius, segs = 220) {
  const g = new THREE.Group();
  const closed = !!curve.closed;
  const core = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius, 10, closed), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const mid = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius * 2, 10, closed),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  const halo = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius * 4.4, 10, closed),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false }));
  core.material.color.set(color).lerp(new THREE.Color(0xffffff), 0.42);
  g.add(core, mid, halo);
  g.userData.mats = [core.material, mid.material, halo.material];
  g.userData.base = [1, 0.5, 0.13];
  return g;
}

// Linha quebrada com cantos levemente arredondados (como vidro dobrado)
function bentPath(pts, r = 0.06) {
  const P = pts.map(([x, y]) => new THREE.Vector2(x, y));
  const out = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i].clone().sub(P[i - 1]).normalize(), b = P[i + 1].clone().sub(P[i]).normalize();
    const la = P[i].distanceTo(P[i - 1]) / 2, lb = P[i].distanceTo(P[i + 1]) / 2;
    const p0 = P[i].clone().sub(a.clone().multiplyScalar(Math.min(r, la)));
    const p1 = P[i].clone().add(b.clone().multiplyScalar(Math.min(r, lb)));
    for (let t = 0; t <= 1.001; t += 0.25) {
      out.push(new THREE.Vector2().addScaledVector(p0, (1 - t) * (1 - t)).addScaledVector(P[i], 2 * t * (1 - t)).addScaledVector(p1, t * t));
    }
  }
  out.push(P[P.length - 1]);
  return out.map((v) => [v.x, v.y]);
}
const arc = (cx, cy, rx, ry, a0, a1, n = 24) =>
  Array.from({ length: n + 1 }, (_, i) => { const a = THREE.MathUtils.degToRad(a0 + ((a1 - a0) * i) / n); return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });

// Desenho das letras numa célula de altura 1 (traço único, como neon de verdade)
const OVAL = arc(0.42, 0.5, 0.42, 0.5, 90, 450, 48).slice(0, -1);
const GLYPHS = {
  T: { w: 0.8, s: [[[0, 1], [0.8, 1]], [[0.4, 1], [0.4, 0]]] },
  Ô: { w: 0.84, s: [OVAL, [[0.2, 1.13], [0.42, 1.32], [0.64, 1.13]]], closed: [0] },
  A: { w: 0.82, s: [[[0, 0], [0.41, 1], [0.82, 0]], [[0.17, 0.38], [0.65, 0.38]]] },
  Q: { w: 0.84, s: [OVAL, [[0.5, 0.24], [0.92, -0.12]]], closed: [0] },
  U: { w: 0.8, s: [[[0, 1], ...arc(0.4, 0.4, 0.4, 0.4, 180, 360, 20), [0.8, 1]]], smooth: [0] },
  I: { w: 0.16, s: [[[0.08, 1], [0.08, 0]]] },
  ' ': { w: 0.34, s: [] },
};

function neonWord(word, { height, color, radius, gap = 0.2 }) {
  const g = new THREE.Group();
  const parts = [];
  let x = 0;
  for (const ch of word) {
    const gl = GLYPHS[ch];
    gl.s.forEach((stroke, i) => {
      const closed = !!(gl.closed && gl.closed.includes(i));
      const smooth = closed || !!(gl.smooth && gl.smooth.includes(i));
      const src = smooth ? stroke : bentPath(stroke, 0.07);
      const pts = src.map(([px, py]) => new THREE.Vector3((x + px) * height, py * height, 0));
      const curve = new THREE.CatmullRomCurve3(pts, closed, 'centripetal');
      const t = tube(curve, color, radius, Math.max(40, Math.round(curve.getLength() * 110)));
      parts.push(t);
      g.add(t);
    });
    x += gl.w + gap;
  }
  const totalW = (x - gap) * height;
  g.children.forEach((c) => { c.position.x -= totalW / 2; });
  g.userData.parts = parts;
  g.userData.width = totalW;
  return g;
}

async function start() {
  try { await document.fonts.load('400 120px Neonderthaw'); } catch { /* usa fonte reserva */ }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);

  scene.add(new THREE.AmbientLight(0xffffff, 0.14));
  const key = new THREE.DirectionalLight(0xffe6c8, 0.6);
  key.position.set(-4, 6, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9b6bff, 0.4);
  rim.position.set(5, -2, -3);
  scene.add(rim);

  // ---------- Pivô = ponto de onde a placa pende (base do header) ----------
  const W = 4.6, H = 2.7, D = 0.34, CHAIN = 1.25;
  const pivot = new THREE.Group();
  scene.add(pivot);
  const sign = new THREE.Group();
  sign.position.y = -CHAIN - H / 2;
  pivot.add(sign);

  const neonLight = new THREE.PointLight(PINK, 0, 12, 1.4);
  neonLight.position.set(0, 0.4, 1.6);
  sign.add(neonLight);
  const amberLight = new THREE.PointLight(AMBER, 0, 8, 2);
  amberLight.position.set(2.4, -0.6, 1.2);
  sign.add(amberLight);

  // Caixa metálica grossa do letreiro
  const plateShape = new THREE.Shape();
  {
    const r = 0.3, w = W / 2, h = H / 2;
    plateShape.moveTo(-w + r, -h); plateShape.lineTo(w - r, -h); plateShape.quadraticCurveTo(w, -h, w, -h + r);
    plateShape.lineTo(w, h - r); plateShape.quadraticCurveTo(w, h, w - r, h); plateShape.lineTo(-w + r, h);
    plateShape.quadraticCurveTo(-w, h, -w, h - r); plateShape.lineTo(-w, -h + r); plateShape.quadraticCurveTo(-w, -h, -w + r, -h);
  }
  const plate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(plateShape, { depth: D, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 10 }),
    [new THREE.MeshStandardMaterial({ color: 0x121318, roughness: 0.55, metalness: 0.6 }), new THREE.MeshStandardMaterial({ color: 0x40444c, roughness: 0.3, metalness: 1 })]
  );
  plate.position.z = -D - 0.05;
  sign.add(plate);

  // Parafusos
  const boltGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.06, 18);
  const boltMat = new THREE.MeshStandardMaterial({ color: 0xa7afb8, roughness: 0.25, metalness: 1 });
  for (const [bx, by] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const b = new THREE.Mesh(boltGeo, boltMat);
    b.rotation.x = Math.PI / 2;
    b.position.set(bx * (W / 2 - 0.2), by * (H / 2 - 0.2), 0.03);
    sign.add(b);
  }

  // Argolas na chapa (as correntes ficam soltas e acompanham a placa)
  const metal = new THREE.MeshStandardMaterial({ color: 0x9098a1, roughness: 0.3, metalness: 1 });
  const EYES = [-1.55, 1.55].map((cx) => new THREE.Vector3(cx, H / 2 + 0.02, -D / 2));
  for (const e of EYES) {
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 10, 20), metal);
    eye.position.copy(e);
    sign.add(eye);
  }

  // Suportes de vidro: os tubos ficam afastados da chapa (profundidade real)
  const standGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10);
  const standMat = new THREE.MeshStandardMaterial({ color: 0xbfc6cf, roughness: 0.2, metalness: 0.2, transparent: true, opacity: 0.55 });
  const addStand = (x, y) => { const s = new THREE.Mesh(standGeo, standMat); s.rotation.x = Math.PI / 2; s.position.set(x, y, 0.05); sign.add(s); };

  // Moldura dupla de neon
  const frame = new THREE.Group();
  frame.add(tube(roundedRectPath(W - 0.22, H - 0.22, 0.26, 0.16), AMBER, 0.03));
  frame.add(tube(roundedRectPath(W - 0.56, H - 0.56, 0.18, 0.16), VIOLET, 0.028));
  sign.add(frame);
  for (const [x, y] of [[-1.9, 1.19], [1.9, 1.19], [-1.9, -1.19], [1.9, -1.19]]) addStand(x, y);

  // "TÔ AQUI" em tubos 3D
  const word = neonWord('TÔ AQUI', { height: 0.78, color: PINK, radius: 0.036, gap: 0.22 });
  word.scale.setScalar(Math.min(1, 3.1 / word.userData.width));
  word.position.set(0, -0.02, 0.18);
  sign.add(word);
  for (const x of [-1.5, -0.2, 0.9, 1.6]) addStand(x, 0.36);

  // "Bar & Conveniência" cursivo
  const sub = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 0.975),
    new THREE.MeshBasicMaterial({ map: scriptText('Bar & Conveniência', { family: 'Neonderthaw, cursive', color: '#ffb43a' }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sub.position.set(0, -0.74, 0.17);
  sign.add(sub);

  // Seta âmbar saindo do canto e apontando para baixo
  const arrow = new THREE.Group();
  arrow.add(tube(new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.6, 1.8, 0.16), new THREE.Vector3(2.6, 1.65, 0.16), new THREE.Vector3(2.82, 0.8, 0.16), new THREE.Vector3(2.78, -1.15, 0.16),
  ]), AMBER, 0.036, 90));
  arrow.add(tube(new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.44, -0.78, 0.16), new THREE.Vector3(2.78, -1.2, 0.16), new THREE.Vector3(3.12, -0.78, 0.16),
  ], false, 'catmullrom', 0), AMBER, 0.036, 30));
  sign.add(arrow);

  const setTube = (g, k) => g.userData.mats.forEach((m, i) => {
    if (m.transparent) m.opacity = g.userData.base[i] * k;
    else m.color.copy(m.userData.on || (m.userData.on = m.color.clone())).multiplyScalar(0.18 + 0.82 * k);
  });

  // ---------- Luz ----------
  let power = 0;
  let titleK = 1, arrowK = 1;
  const applyLight = () => {
    const tk = power * titleK;
    word.userData.parts.forEach((p) => setTube(p, tk));
    sub.material.opacity = power * (0.85 + 0.15 * titleK);
    frame.children.forEach((g) => setTube(g, power));
    arrow.children.forEach((g) => setTube(g, power * arrowK));
    neonLight.intensity = 16 * tk;
    amberLight.intensity = 6 * power * arrowK;
  };
  applyLight();

  // ---------- Enquadramento: pivô na base do header, placa grande ----------
  let needsRender = true;
  function resize() {
    const w = holder.clientWidth, h = holder.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const hp = header ? header.offsetHeight : 0;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const narrow = w < 700;
    pivot.position.x = narrow ? -0.42 : 0;           // compensa a seta à direita
    const needW = narrow ? 6.25 : 7.1;               // placa + seta
    const needH = CHAIN + H + 0.4;                    // corrente + placa + folga
    const V = Math.max((needH * h) / Math.max(h - hp, 1), needW / camera.aspect);
    camera.position.set(0, -(V / 2) * (1 - (2 * (hp - 4)) / h), V / 2 / tan);
    camera.lookAt(0, camera.position.y, 0);
    camera.updateProjectionMatrix();
    needsRender = true;
  }

  // ---------- Correntes: elos que seguem a placa a cada quadro ----------
  const LINK = 0.125, HIDDEN = 1.3;                 // trecho escondido atrás do header
  const linkGeo = new THREE.TorusGeometry(0.075, 0.024, 8, 18);
  const chains = EYES.map((e) => {
    const n = Math.ceil((CHAIN + HIDDEN) / LINK) + 2;
    const links = Array.from({ length: n }, () => { const m = new THREE.Mesh(linkGeo, metal); pivot.add(m); return m; });
    return { anchor: new THREE.Vector3(e.x, 0, -D / 2), links, lag: new THREE.Vector3(), prevEye: null };
  });
  const UP = new THREE.Vector3(0, 1, 0), qa = new THREE.Quaternion(), qt = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2);
  const vEye = new THREE.Vector3(), vTop = new THREE.Vector3(), vCtl = new THREE.Vector3(), vDir = new THREE.Vector3(), tan = new THREE.Vector3();
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());

  function updateChains(dt) {
    sign.updateMatrix();
    for (const c of chains) {
      vEye.copy(EYES[chains.indexOf(c)]).applyMatrix4(sign.matrix);
      // atraso suave: o meio da corrente "arrasta" um pouco atrás do movimento
      if (c.prevEye) {
        const vel = vDir.copy(vEye).sub(c.prevEye).divideScalar(Math.max(dt, 1e-3));
        c.lag.lerp(vel.multiplyScalar(-0.09), Math.min(1, dt * 5));
      }
      c.prevEye = (c.prevEye || new THREE.Vector3()).copy(vEye);
      vDir.copy(vEye).sub(c.anchor).normalize();
      vTop.copy(c.anchor).addScaledVector(vDir, -HIDDEN);
      vCtl.copy(c.anchor).add(vEye).multiplyScalar(0.5).add(c.lag);
      curve.v0.copy(vTop); curve.v1.copy(vCtl); curve.v2.copy(vEye);
      const len = curve.getLength();
      const n = c.links.length;
      c.links.forEach((m, i) => {
        const u = curve.getUtoTmapping(0, Math.max(0, len - (i + 0.5) * LINK));   // de baixo para cima
        curve.getPoint(u, m.position);
        curve.getTangent(u, tan);
        qa.setFromUnitVectors(UP, tan.normalize());
        m.quaternion.copy(qa);
        if (i % 2) m.quaternion.multiply(qt);
        m.rotateZ(Math.PI / 2);
        m.visible = i < n;
      });
    }
  }

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.01 }).observe(canvas);

  // Entrada: desce de dentro do header e assenta com o peso
  let drop = reduceMotion ? 2.5 : 6, dropV = 0;
  const t0 = performance.now();
  const boot = [[0, 0], [120, 1], [190, 0], [360, 1], [410, 0.2], [540, 1]];
  let bootAt = null;
  let nextGlitch = t0 + 5000;
  const TAU = Math.PI * 2;

  const clock = new THREE.Clock();
  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible || document.hidden) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = (now - t0) / 1000;

    dropV += (-drop * 38 - dropV * 9.5) * dt;
    drop += dropV * dt;
    pivot.position.y = drop;
    if (bootAt === null && now - t0 > 700) bootAt = now;
    if (bootAt !== null) {
      const tb = now - bootAt;
      if (reduceMotion) power = Math.min(1, tb / 500);
      else if (tb < 700) { let p = 0; for (const [ms, v] of boot) if (tb >= ms) p = v; power = p; } else power = 1;
    }
    if (!reduceMotion && now > nextGlitch) {
      const which = Math.random() < 0.65 ? 'title' : 'arrow';
      let n = 0;
      const iv = setInterval(() => {
        if (which === 'title') titleK = Math.random() < 0.5 ? 0.12 : 1; else arrowK = Math.random() < 0.5 ? 0.1 : 1;
        if (++n > 5) { clearInterval(iv); titleK = arrowK = 1; }
      }, 60);
      nextGlitch = now + 4000 + Math.random() * 6000;
    }

    // Balanço contínuo de objeto pesado: período longo, amplitude pequena,
    // duas frequências que não se repetem igual (parece natural).
    const settle = 1 + 1.6 * Math.exp(-t / 2.2);           // balança mais logo após descer
    const sw = (a) => (0.034 * Math.sin(TAU * a / 3.8) + 0.011 * Math.sin(TAU * a / 6.3 + 1.1)) * settle * CALM;
    const th = sw(t);                                      // ângulo das correntes
    const rock = sw(t - 0.35) * 0.35;                      // a chapa gira um pouco, com atraso
    const twist = (0.06 * Math.sin(TAU * t / 7.4 + 0.6) + 0.02 * Math.sin(TAU * t / 4.1)) * CALM;
    const topX = CHAIN * Math.sin(th), topY = -CHAIN * Math.cos(th);
    sign.position.set(topX + (H / 2) * Math.sin(rock), topY - (H / 2) * Math.cos(rock), 0);
    sign.rotation.set(0.035, twist, rock);
    updateChains(dt);

    applyLight();
    renderer.render(scene, camera);
  }

  new ResizeObserver(resize).observe(holder);
  addEventListener('resize', resize);
  resize();
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

try {
  const test = document.createElement('canvas');
  if (!(test.getContext('webgl2') || test.getContext('webgl'))) throw new Error('sem webgl');
  start().catch((e) => { console.error(e); holder.classList.add('is-fallback'); });
} catch {
  holder.classList.add('is-fallback');
}

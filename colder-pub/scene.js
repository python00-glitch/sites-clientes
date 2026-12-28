import * as THREE from './vendor/three.module.min.js';

const canvas = document.getElementById('mug');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 760 ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0d0d0f, 0.05);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);

  let needsRender = true;
  const set = new THREE.Group();
  scene.add(set);

  // ---------- Balcão de madeira ----------
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(9, 0.25, 4),
    new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 0.55, metalness: 0.05 })
  );
  counter.position.y = -0.125;
  counter.receiveShadow = true;
  scene.add(counter);

  // ---------- Porta-copos com a marca ----------
  const coasterTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const x = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const draw = () => {
      x.clearRect(0, 0, 512, 512);
      x.fillStyle = '#141416';
      x.beginPath(); x.arc(256, 256, 256, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#f26a1b'; x.lineWidth = 10;
      x.beginPath(); x.arc(256, 256, 226, 0, Math.PI * 2); x.stroke();
      x.strokeStyle = 'rgba(246,241,231,.35)'; x.lineWidth = 3;
      x.beginPath(); x.arc(256, 256, 205, 0, Math.PI * 2); x.stroke();
      x.textAlign = 'center';
      x.fillStyle = '#f6f1e7';
      x.font = '800 104px "Big Shoulders Display", Impact, sans-serif';
      x.fillText('COLDER', 256, 250);
      x.fillStyle = '#f26a1b';
      x.font = '92px "Yellowtail", cursive';
      x.fillText('pub', 290, 340);
      x.fillStyle = 'rgba(246,241,231,.6)';
      x.font = '500 26px "JetBrains Mono", monospace';
      x.fillText('SARZEDO', 256, 400);
      tex.needsUpdate = true;
      needsRender = true;
    };
    draw();
    if (document.fonts?.ready) document.fonts.ready.then(draw);
    return tex;
  })();
  const coasterSide = new THREE.MeshStandardMaterial({ color: 0x1c1c1f, roughness: 0.9 });
  const coaster = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 0.03, 64),
    [coasterSide, new THREE.MeshStandardMaterial({ map: coasterTex, roughness: 0.85 }), coasterSide]
  );
  coaster.position.y = 0.015;
  coaster.receiveShadow = true;
  set.add(coaster);

  // ---------- Caneca de chopp ----------
  const mug = new THREE.Group();
  mug.position.y = 0.03;
  set.add(mug);

  const H = 1.5;
  const BASE = 0.14;
  const outer = [
    [0, 0], [0.46, 0], [0.5, 0.02], [0.515, 0.08], [0.52, 0.4], [0.535, 1.1], [0.55, H - 0.02], [0.545, H],
    [0.505, H], [0.49, H - 0.04], [0.475, 1.1], [0.46, 0.4], [0.455, BASE + 0.02], [0.42, BASE], [0, BASE],
  ].map(([px, py]) => new THREE.Vector2(px, py));
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf6ff, roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.15,
    transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false,
  });
  const glass = new THREE.Mesh(new THREE.LatheGeometry(outer, 64), glassMat);
  glass.renderOrder = 3;
  glass.castShadow = true;
  mug.add(glass);

  // Fundo grosso de vidro (brilho gelado)
  const bottom = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.48, BASE - 0.01, 48),
    new THREE.MeshPhysicalMaterial({ color: 0xbfe6f7, roughness: 0.3, transparent: true, opacity: 0.45, clearcoat: 1 })
  );
  bottom.position.y = BASE / 2;
  bottom.renderOrder = 2;
  mug.add(bottom);

  // Alça
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.075, 18, 48, Math.PI), glassMat);
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.5, 0.78, 0);
  handle.renderOrder = 3;
  handle.castShadow = true;
  mug.add(handle);

  // Chopp (sobe ao carregar)
  const FILL_TOP = 1.26;
  const liquidH = FILL_TOP - BASE;
  const liquidGeo = new THREE.LatheGeometry(
    [[0, 0], [0.418, 0], [0.452, 0.03], [0.46, 0.26], [0.474, liquidH * 0.85], [0.478, liquidH], [0, liquidH]]
      .map(([px, py]) => new THREE.Vector2(px, py)), 48
  );
  const beerMat = new THREE.MeshPhysicalMaterial({
    color: 0xd97806, emissive: 0x7a3600, emissiveIntensity: 0.8, roughness: 0.12,
    transparent: true, opacity: 0.96, clearcoat: 0.6,
  });
  const liquid = new THREE.Mesh(liquidGeo, beerMat);
  const liquidWrap = new THREE.Group();
  liquidWrap.position.y = BASE;
  liquidWrap.add(liquid);
  liquid.renderOrder = 1;
  mug.add(liquidWrap);

  // Colarinho de espuma
  const foam = new THREE.Group();
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xf7ecd6, roughness: 0.95, emissive: 0x3a2a14, emissiveIntensity: 0.35 });
  const foamBody = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.478, 0.26, 48), foamMat);
  foamBody.position.y = 0.13;
  foam.add(foamBody);
  const foamTop = new THREE.Group();
  for (let i = 0; i < 120; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 0.45;
    const s = 0.045 + Math.random() * 0.05;
    const b = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), foamMat);
    b.position.set(Math.cos(a) * r, 0.25 + (1 - r / 0.45) * 0.06 + Math.random() * 0.03, Math.sin(a) * r);
    b.scale.y = 0.6;
    foamTop.add(b);
  }
  // Espuma escorrendo pela borda
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + Math.random() * 0.2;
    const s = 0.045 + Math.random() * 0.04;
    const b = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 10), foamMat);
    b.position.set(Math.cos(a) * 0.52, 0.27 + Math.random() * 0.03, Math.sin(a) * 0.52);
    b.scale.y = 0.7;
    foamTop.add(b);
  }
  foam.add(foamTop);
  foam.position.y = FILL_TOP;
  mug.add(foam);

  // Gotas de condensação (caneca suando de gelada)
  const DROPS = 420;
  const dropMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 10, 8),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, clearcoat: 1, transparent: true, opacity: 0.4 }),
    DROPS
  );
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < DROPS; i++) {
    let a = Math.random() * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.25) a += 0.5; // evita a alça
    const y = 0.12 + Math.random() * 1.3;
    const r = 0.52 + (y / H) * 0.03 + 0.008;
    const s = 0.004 + Math.random() * 0.009;
    q.setFromAxisAngle(up, -a);
    m4.compose(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), q, new THREE.Vector3(s * 0.6, s * 1.25, s));
    dropMesh.setMatrixAt(i, m4);
  }
  dropMesh.renderOrder = 4;
  mug.add(dropMesh);

  // Bolhas subindo
  const BUBBLES = 110;
  const bPos = new Float32Array(BUBBLES * 3);
  const bSpeed = new Float32Array(BUBBLES);
  const bubbleTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,250,230,1)');
    g.addColorStop(0.35, 'rgba(255,230,170,.7)');
    g.addColorStop(1, 'rgba(255,220,150,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const resetBubble = (i, anywhere) => {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 0.4;
    bPos[i * 3] = Math.cos(a) * r;
    bPos[i * 3 + 1] = BASE + 0.03 + (anywhere ? Math.random() * (liquidH - 0.1) : 0);
    bPos[i * 3 + 2] = Math.sin(a) * r;
    bSpeed[i] = 0.25 + Math.random() * 0.45;
  };
  for (let i = 0; i < BUBBLES; i++) resetBubble(i, true);
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  const bubbles = new THREE.Points(bubbleGeo, new THREE.PointsMaterial({
    size: 0.055, map: bubbleTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  bubbles.renderOrder = 2;
  mug.add(bubbles);

  // ---------- Luzes ----------
  scene.add(new THREE.HemisphereLight(0xffe2b8, 0x140c06, 0.9));
  const key = new THREE.DirectionalLight(0xffd29a, 2.2);
  key.position.set(-3.5, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -2.5; key.shadow.camera.right = 2.5;
  key.shadow.camera.top = 3; key.shadow.camera.bottom = -1.5;
  key.shadow.normalBias = 0.02;
  scene.add(key);
  const cold = new THREE.DirectionalLight(0xa9dcf2, 2.4);
  cold.position.set(4, 3, -4);
  scene.add(cold);
  const glow = new THREE.PointLight(0xffa531, 6, 3.5, 2);
  glow.position.set(0, 0.7, 0);
  mug.add(glow);
  const front = new THREE.PointLight(0xfff0dc, 3, 6, 2);
  front.position.set(1.5, 1.6, 3);
  set.add(front);

  // ---------- Bokeh de bar ao fundo ----------
  const COUNT = 120;
  const pos = new Float32Array(COUNT * 3);
  const seed = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 10;
    pos[i * 3 + 1] = Math.random() * 4.5 + 0.3;
    pos[i * 3 + 2] = -1.5 - Math.random() * 4;
    seed[i] = Math.random() * Math.PI * 2;
  }
  const bokehGeo = new THREE.BufferGeometry();
  bokehGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const bokeh = new THREE.Points(bokehGeo, new THREE.PointsMaterial({
    size: 0.16, map: bubbleTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffb35a, opacity: 0.7,
  }));
  scene.add(bokeh);
  const basePos = pos.slice();

  // ---------- Layout responsivo ----------
  needsRender = true;
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (camera.aspect > 1.05) {
      camera.position.set(0, 2.1, 6.4);
      camera.lookAt(0.2, 1.05, 0);
      set.position.set(0.85, 0, 0);
      set.scale.setScalar(1.05);
    } else {
      const portrait = camera.aspect < 0.75;
      camera.position.set(0, 2.2, portrait ? 11.5 : 8.5);
      camera.lookAt(0, portrait ? -0.6 : -0.2, 0);
      set.position.set(0, 0, 0);
      set.scale.setScalar(1.15);
    }
    counter.position.x = set.position.x;
    counter.visible = camera.aspect > 1.05;
    camera.updateProjectionMatrix();
    needsRender = true;
  }

  // ---------- Interação: arrastar, setas, botões ----------
  const HOME = -0.9;
  let rotY = HOME;
  let targetY = HOME;
  let velocity = 0;
  let dragging = false;
  let lastX = 0;
  let idleSince = performance.now();
  let tiltX = 0;
  let tiltTarget = 0;

  canvas.tabIndex = 0;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) {
      tiltTarget = ((e.clientY / window.innerHeight) - 0.5) * 0.1;
      return;
    }
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    targetY += dx * 0.008;
    velocity = dx * 0.008;
    idleSince = performance.now();
  });
  const endDrag = () => { dragging = false; idleSince = performance.now(); };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') targetY -= Math.PI / 6;
    else if (e.key === 'ArrowRight') targetY += Math.PI / 6;
    else if (e.key === 'Home') targetY = HOME;
    else return;
    e.preventDefault();
    idleSince = performance.now();
  });
  document.querySelectorAll('.js-rot').forEach((b) => b.addEventListener('click', () => {
    targetY += Number(b.dataset.dir) * (Math.PI / 4);
    idleSince = performance.now();
  }));

  // ---------- Chopp sendo servido (momento de abertura) ----------
  const FILL_MS = 2000;
  const t0 = performance.now() + 300;
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  function setFill(k) {
    const kl = Math.min(1, k / 0.8);
    liquidWrap.scale.y = Math.max(0.001, kl);
    const kf = Math.max(0, (k - 0.55) / 0.45);
    foam.position.y = BASE + liquidH * kl;
    foam.scale.set(1, Math.max(0.001, kf), 1);
    foamTop.visible = kf > 0.6;
    bubbles.visible = kl > 0.2;
  }
  setFill(reduceMotion ? 1 : 0);

  // ---------- Loop (só renderiza quando visível) ----------
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.01 }).observe(canvas);

  const clock = new THREE.Clock();
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;

    if (!reduceMotion) {
      const k = Math.min(1, Math.max(0, (now - t0) / FILL_MS));
      setFill(ease(k));
      if (!dragging) {
        targetY += velocity;
        velocity *= 0.92;
        if (now - idleSince > 2500) targetY += dt * 0.2;
      }
      const top = BASE + liquidH * Math.min(1, liquidWrap.scale.y) - 0.04;
      const b = bubbleGeo.attributes.position.array;
      for (let i = 0; i < BUBBLES; i++) {
        b[i * 3 + 1] += bSpeed[i] * dt;
        b[i * 3] += Math.sin(time * 3 + i) * 0.0006;
        if (b[i * 3 + 1] > top) resetBubble(i, false);
      }
      bubbleGeo.attributes.position.needsUpdate = true;
      const arr = bokehGeo.attributes.position.array;
      for (let i = 0; i < COUNT; i++) {
        arr[i * 3] = basePos[i * 3] + Math.sin(time * 0.25 + seed[i]) * 0.2;
        arr[i * 3 + 1] = basePos[i * 3 + 1] + Math.sin(time * 0.35 + seed[i] * 2) * 0.15;
      }
      bokehGeo.attributes.position.needsUpdate = true;
      glow.intensity = 6 + Math.sin(time * 1.7) * 0.6;
      needsRender = true;
    }
    rotY += (targetY - rotY) * 0.08;
    tiltX += (tiltTarget - tiltX) * 0.05;
    set.rotation.y = rotY;
    set.rotation.x = tiltX;
    if (Math.abs(targetY - rotY) > 0.0005) needsRender = true;

    if (needsRender) {
      renderer.render(scene, camera);
      needsRender = false;
    }
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
}

try {
  if (!canvas) throw new Error('no canvas');
  start();
} catch (err) {
  // Sem WebGL: a foto de fundo continua como hero estático
  canvas?.remove();
  document.querySelector('.hero__control')?.remove();
}

import * as THREE from './vendor/three.module.min.js';

const canvas = document.getElementById('umbrella');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 760 ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b1d16, 0.045);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);

  // ---------- Materiais ----------
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5631, roughness: 0.62, metalness: 0.05 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x5b3820, roughness: 0.7 });
  const canvasMat = new THREE.MeshStandardMaterial({ color: 0xe8763c, emissive: 0x2a0e04, roughness: 0.8, side: THREE.DoubleSide, flatShading: true });
  const valanceMat = new THREE.MeshStandardMaterial({ color: 0x1f6b45, roughness: 0.85, side: THREE.DoubleSide });
  const brass = new THREE.MeshStandardMaterial({ color: 0xe2bf7b, roughness: 0.3, metalness: 0.9 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x2b3530, roughness: 0.95, flatShading: true });
  const moss = new THREE.MeshStandardMaterial({ color: 0x2f5a35, roughness: 1 });

  const set = new THREE.Group();
  scene.add(set);

  // Base de pedra com musgo
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.8, 0.38, 14), stone);
  base.position.y = 0.19;
  base.receiveShadow = true;
  set.add(base);
  const mossTop = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.55, 0.04, 40), moss);
  mossTop.position.y = 0.39;
  mossTop.receiveShadow = true;
  set.add(mossTop);

  // Mesa redonda de madeira (deslocada para o lado)
  const table = new THREE.Group();
  table.position.set(0.55, 0.41, 0.35);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 48), wood);
  top.position.y = 0.78;
  top.castShadow = top.receiveShadow = true;
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.76, 16), woodDark);
  leg.position.y = 0.38;
  leg.castShadow = true;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.035, 32), woodDark);
  foot.position.y = 0.02;
  table.add(top, leg, foot);
  set.add(table);

  // Taças com bebida que brilha
  function cocktail(liquidColor, x, z, scale = 1) {
    const g = new THREE.Group();
    const profile = [
      [0.0, 0], [0.11, 0], [0.11, 0.01], [0.02, 0.02], [0.016, 0.18], [0.03, 0.2],
      [0.12, 0.27], [0.15, 0.36], [0.152, 0.37],
    ].map(([px, py]) => new THREE.Vector2(px, py));
    const glass = new THREE.Mesh(
      new THREE.LatheGeometry(profile, 40),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.95, thickness: 0.05, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    const liquidProfile = [[0, 0.205], [0.03, 0.205], [0.115, 0.27], [0.14, 0.33], [0, 0.33]].map(([px, py]) => new THREE.Vector2(px, py));
    const liquid = new THREE.Mesh(
      new THREE.LatheGeometry(liquidProfile, 40),
      new THREE.MeshStandardMaterial({ color: liquidColor, emissive: liquidColor, emissiveIntensity: 0.9, roughness: 0.2 })
    );
    g.add(glass, liquid);
    g.position.set(x, 0.805, z);
    g.scale.setScalar(scale);
    glass.castShadow = true;
    table.add(g);
    const glow = new THREE.PointLight(liquidColor, 0.5, 1.4, 2);
    glow.position.set(x, 1.1, z);
    table.add(glow);
  }
  cocktail(0xf08a2c, -0.18, 0.12);
  cocktail(0x6fe39a, 0.2, -0.1, 0.9);

  // ---------- Guarda-sol ----------
  const umbrella = new THREE.Group();
  set.add(umbrella);
  const POLE_TOP = 3.15;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, POLE_TOP - 0.4, 16), wood);
  pole.position.y = 0.4 + (POLE_TOP - 0.4) / 2;
  pole.castShadow = true;
  umbrella.add(pole);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 16), brass);
  collar.position.y = 2.45;
  umbrella.add(collar);

  // Copa que abre (raio animado)
  const canopy = new THREE.Group();
  canopy.position.y = POLE_TOP - 0.05;
  umbrella.add(canopy);
  const R = 2.05;
  const H = 0.62;
  const SEG = 8;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(R, H, SEG, 1, true), canvasMat);
  cone.position.y = -H / 2 + 0.02;
  cone.castShadow = true;
  canopy.add(cone);
  const valance = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.01, 0.2, SEG, 1, true), valanceMat);
  valance.position.y = -H + 0.02 - 0.1;
  valance.castShadow = true;
  canopy.add(valance);

  // Varetas
  const ribMat = woodDark;
  for (let i = 0; i < SEG; i++) {
    const a = (i / SEG) * Math.PI * 2;
    const rim = new THREE.Vector3(Math.sin(a) * R, -H + 0.02, Math.cos(a) * R);
    const topP = new THREE.Vector3(0, 0, 0);
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, rim.distanceTo(topP), 6), ribMat);
    rib.position.copy(rim.clone().add(topP).multiplyScalar(0.5)).add(new THREE.Vector3(0, -0.015, 0));
    rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), rim.clone().sub(topP).normalize());
    canopy.add(rib);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), brass);
    tip.position.copy(rim);
    canopy.add(tip);
  }
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 20), brass);
  finial.position.y = 0.1;
  canopy.add(finial);

  // Cordão de luzes sob a copa
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffd49a, emissive: 0xffb86b, emissiveIntensity: 2.2 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), bulbMat);
    b.position.set(Math.sin(a) * R * 0.92, -H - 0.12, Math.cos(a) * R * 0.92);
    canopy.add(b);
  }

  // ---------- Luzes ----------
  scene.add(new THREE.HemisphereLight(0xbfe8cf, 0x0b1d16, 1.0));
  const moon = new THREE.DirectionalLight(0xdcecff, 1.8);
  moon.position.set(-4, 8, 5);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.left = -3; moon.shadow.camera.right = 3;
  moon.shadow.camera.top = 4; moon.shadow.camera.bottom = -2;
  moon.shadow.normalBias = 0.02;
  scene.add(moon);
  const warm = new THREE.PointLight(0xffb36b, 9, 6, 2);
  warm.position.set(0, 2.25, 0);
  set.add(warm);
  const rim = new THREE.DirectionalLight(0x6fe39a, 1.4);
  rim.position.set(3, 3, -5);
  scene.add(rim);

  // ---------- Vaga-lumes ----------
  const COUNT = 140;
  const pos = new Float32Array(COUNT * 3);
  const seed = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 9;
    pos[i * 3 + 1] = Math.random() * 4.5 + 0.2;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 6;
    seed[i] = Math.random() * Math.PI * 2;
  }
  const fireGeo = new THREE.BufferGeometry();
  fireGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dotTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,230,170,1)');
    g.addColorStop(0.3, 'rgba(255,190,110,.6)');
    g.addColorStop(1, 'rgba(255,190,110,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const fireflies = new THREE.Points(fireGeo, new THREE.PointsMaterial({
    size: 0.12, map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd9a0,
  }));
  scene.add(fireflies);
  const basePos = pos.slice();

  // ---------- Layout responsivo ----------
  let wide = true;
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    wide = camera.aspect > 1.05;
    if (wide) {
      camera.position.set(0, 2.4, 8.4);
      camera.lookAt(0.2, 1.7, 0);
      set.position.set(1.25, 0, 0);
    } else {
      const portrait = camera.aspect < 0.75;
      camera.position.set(0, 2.4, portrait ? 17 : 12);
      camera.lookAt(0, portrait ? 0.2 : 0.1, 0);
      set.position.set(0, 0.9, 0);
    }
    camera.updateProjectionMatrix();
    needsRender = true;
  }

  // ---------- Interação: arrastar, setas, botões ----------
  let rotY = -0.5;
  let targetY = -0.5;
  let velocity = 0;
  let dragging = false;
  let lastX = 0;
  let idleSince = performance.now();
  let tiltX = 0;
  let tiltTarget = 0;
  let needsRender = true;

  canvas.tabIndex = 0;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) {
      tiltTarget = ((e.clientY / window.innerHeight) - 0.5) * 0.12;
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
    else if (e.key === 'Home') targetY = -0.5;
    else return;
    e.preventDefault();
    idleSince = performance.now();
  });
  document.querySelectorAll('.js-rot').forEach((b) => b.addEventListener('click', () => {
    targetY += Number(b.dataset.dir) * (Math.PI / 4);
    idleSince = performance.now();
  }));

  // ---------- Abertura do guarda-sol (único momento orquestrado) ----------
  const OPEN_MS = 1800;
  const t0 = performance.now() + 250;
  const ease = (t) => 1 - Math.pow(1 - t, 4);
  function setOpen(k) {
    const r = 0.12 + 0.88 * k;
    canopy.scale.set(r, 0.55 + 0.45 * k, r);
    canopy.position.y = POLE_TOP - 0.05 - (1 - k) * 0.9;
  }
  setOpen(reduceMotion ? 1 : 0);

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
      const k = Math.min(1, Math.max(0, (now - t0) / OPEN_MS));
      setOpen(ease(k));
      if (!dragging) {
        targetY += velocity;
        velocity *= 0.92;
        if (now - idleSince > 2500) targetY += dt * 0.18;
      }
      const arr = fireGeo.attributes.position.array;
      for (let i = 0; i < COUNT; i++) {
        arr[i * 3] = basePos[i * 3] + Math.sin(time * 0.4 + seed[i]) * 0.25;
        arr[i * 3 + 1] = basePos[i * 3 + 1] + Math.sin(time * 0.6 + seed[i] * 2) * 0.18;
      }
      fireGeo.attributes.position.needsUpdate = true;
      fireflies.material.opacity = 0.75 + Math.sin(time * 2) * 0.15;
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

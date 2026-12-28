// Poste de barbeiro 3D, pequeno, na barra do topo. As listras giram conforme a rolagem.
import * as THREE from './vendor/three.module.min.js';

export function mountPole(canvas) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    canvas.classList.add('pole--fallback');
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 3));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
  camera.position.set(0, 0.15, 7.2);
  camera.lookAt(0, 0, 0);

  // Textura das listras (vermelho, branco, azul em diagonal)
  const tc = document.createElement('canvas');
  tc.width = 256; tc.height = 256;
  const x = tc.getContext('2d');
  x.fillStyle = '#f7f3ea'; x.fillRect(0, 0, 256, 256);
  const stripe = (color, off) => {
    x.fillStyle = color;
    for (let k = -2; k < 4; k++) {
      x.beginPath();
      const o = k * 128 + off;
      x.moveTo(o, 256); x.lineTo(o + 42, 256); x.lineTo(o + 42 + 256, 0); x.lineTo(o + 256, 0); x.closePath(); x.fill();
    }
  };
  stripe('#c8272f', 0);
  stripe('#1f4fa3', 64);
  const tex = new THREE.CanvasTexture(tc);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1.4);
  tex.anisotropy = 4;

  const chrome = new THREE.MeshStandardMaterial({ color: 0xd9d9de, metalness: 1, roughness: 0.22 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.6, roughness: 0.35 });
  const pole = new THREE.Group();
  scene.add(pole);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.2, 48, 1, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }));
  pole.add(body);
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 2.2, 48, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.18, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })
  );
  pole.add(glass);
  for (const s of [1, -1]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.16, 40), chrome);
    ring.position.y = s * 1.18;
    pole.add(ring);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(s > 0 ? 0.36 : 0.44, s > 0 ? 0.5 : 0.36, 0.22, 40), dark);
    cap.position.y = s * 1.37;
    pole.add(cap);
  }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24), chrome);
  ball.position.y = 1.62;
  pole.add(ball);
  pole.rotation.z = 0.08;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(3, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbcd2ff, 1.2);
  rim.position.set(-4, 1, -3);
  scene.add(rim);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  let target = 0, current = 0, raf = 0;
  const draw = () => {
    current += (target - current) * (reduce ? 1 : 0.14);
    tex.offset.y = -current * 0.0016;
    pole.rotation.y = current * 0.004;
    renderer.render(scene, camera);
    raf = Math.abs(target - current) > 0.5 ? requestAnimationFrame(draw) : 0;
  };
  const kick = () => { target = scrollY; if (!raf) raf = requestAnimationFrame(draw); };

  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', () => { resize(); kick(); });
  resize();
  target = current = scrollY;
  renderer.render(scene, camera);
  draw();
}

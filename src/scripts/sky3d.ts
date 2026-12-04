// The sky's clay in real 3D: one full-screen transparent WebGL canvas behind the page's text. Each
// clay follows its slot on screen (a planet in the sky, or the big stage of its own galaxy page), so
// opening a planet flies it from the constellation to the stage. Every planet spins its own way; the
// open one gets its own kind of glowing orbit (src/scripts/orbits.ts).
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Box3, Vector3, Group, Mesh,
  MeshStandardMaterial, SRGBColorSpace, ACESFilmicToneMapping,
} from 'three';
import type { Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { orbitFor, type Orbit } from './orbits';

const canvas = document.querySelector<HTMLCanvasElement>('[data-gl]')!;
const main = document.querySelector('main')!;
const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = SRGBColorSpace;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x000000, 0);

const scene = new Scene();
scene.add(new HemisphereLight(0xfff8ee, 0x58607a, 2.1));
const key = new DirectionalLight(0xffffff, 1.5);
key.position.set(-2, 3, 2.5); // studio light from the top-left, like the rest of the clay
scene.add(key);
const rim = new DirectionalLight(0xa8bcff, 0.9); // cool light from behind, so dark clay doesn't sink into the sky
rim.position.set(2, 1, -2);
scene.add(rim);

// perspective camera where one world unit is one css pixel at z = 0
const camera = new PerspectiveCamera(30, 1, 10, 6000);
const D = 1600;
let W = 0, H = 0;
function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.fov = (2 * Math.atan(H / 2 / D) * 180) / Math.PI;
  camera.position.set(0, 0, D);
  camera.updateProjectionMatrix();
}
resize();
addEventListener('resize', resize);

type Spring = { x: number; v: number };
const step = (s: Spring, to: number, dt: number, k = 60, z = 0.85) => { s.v += (k * (to - s.x) - 2 * Math.sqrt(k) * z * s.v) * dt; s.x += s.v * dt; };

type Body = {
  key: string; slot: HTMLElement; stage: HTMLElement | null; link: HTMLElement | null;
  root: Group; tilt: Group; spin: Group;
  x: Spring; y: Spring; s: Spring; vis: Spring; hot: Spring;
  speed: number; angle: number; wob: number; phase: number; placed: boolean;
  at: HTMLElement | null; landed: boolean;
};
const bodies: Body[] = [];
const FRONT = -Math.PI / 2; // Tripo's align_image puts the picture's view on the side axis
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

function matte(root: Object3D) {
  root.traverse((o) => {
    const m = (o as Mesh).material as MeshStandardMaterial | undefined;
    if (m && 'roughness' in m) { m.roughness = 1; m.metalness = 0; }
  });
}

let n = 0;
async function load(slot: HTMLElement) {
  const i = n++;
  const k = slot.dataset.key!;
  const gltf = await loader.loadAsync(`/clay3d/${slot.dataset.model}.glb`);
  const model = gltf.scene;
  matte(model);
  model.rotation.y = FRONT;
  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  model.position.sub(box.getCenter(new Vector3()));
  const spin = new Group(); spin.add(model);
  spin.scale.setScalar(1 / Math.max(size.x, size.y, size.z));
  const tilt = new Group(); tilt.add(spin);
  const root = new Group(); root.add(tilt);
  // each planet its own way: speed, direction, axis tilt and wobble from its index
  const r = (m: number) => ((Math.sin(i * 12.9898 + m * 78.233) * 43758.5453) % 1 + 1) % 1;
  const still = k === 'about' || k === 'say-hi'; // you on the moon and the envelope only sway
  tilt.rotation.z = still ? 0 : (r(1) - 0.5) * 0.7;
  scene.add(root);
  const stage = document.querySelector<HTMLElement>(`[data-stage="${k}"]`);
  bodies.push({
    key: k, slot, stage, link: slot.closest('[data-go]'), root, tilt, spin,
    x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, s: { x: 0, v: 0 }, vis: { x: 0, v: 0 }, hot: { x: 0, v: 0 },
    speed: still ? 0 : (0.25 + r(2) * 0.5) * (r(3) > 0.35 ? 1 : -1), angle: (r(4) - 0.5) * 0.8,
    wob: still ? 0.03 : 0.06 + r(5) * 0.12, phase: r(6) * Math.PI * 2, placed: false, at: null, landed: false,
  });
  // the pictures step aside once the model is in
  slot.querySelector('.clay')?.classList.add('is-3d');
  stage?.querySelector('.clay')?.classList.add('is-3d');
  const link = slot.closest<HTMLElement>('[data-go]');
  const b = bodies[bodies.length - 1];
  link?.addEventListener('pointerenter', () => { b.link = link; link.dataset.hot = '1'; });
  link?.addEventListener('pointerleave', () => { delete link.dataset.hot; });
  wake();
}

// what circles the open planet (src/scripts/orbits.ts): built the first time it opens, then kept
const orbits = new Map<string, { o: Orbit; fade: Spring }>();

// one loop at a time: waking cancels any frame still queued (a hidden page may never deliver it)
let raf = 0, last = 0, t = 0;
function wake() { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }

function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now; t += dt;
  const view = main.dataset.view ?? 'sky';
  let open: Body | null = null;

  for (const b of bodies) {
    const mine = view === b.key && b.stage;
    const el = mine ? b.stage! : b.slot;
    const r = el.getBoundingClientRect();
    const shown = view === 'sky' || mine;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, size = r.width;
    if (!b.placed && size > 0) { b.x.x = cx; b.y.x = cy; b.s.x = size; b.placed = true; }
    // spring only while flying to a new place; once there it sticks to its slot, so scrolling a
    // galaxy page (or resizing) moves it in step with the text instead of trailing behind
    if (b.at !== el) b.landed = false;
    b.at = el;
    if (b.landed) { b.x.x = cx; b.y.x = cy; b.s.x = size; }
    else {
      step(b.x, cx, dt); step(b.y, cy, dt); step(b.s, size, dt);
      if (Math.abs(cx - b.x.x) + Math.abs(cy - b.y.x) + Math.abs(size - b.s.x) < 1.5 && Math.abs(b.x.v) + Math.abs(b.y.v) < 20) b.landed = true;
    }
    step(b.vis, shown ? 1 : 0, dt, 90, 0.9);
    step(b.hot, b.link?.dataset.hot ? 1 : 0, dt, 120, 0.6);
    if (mine) open = b;

    b.root.visible = b.vis.x > 0.01;
    if (!b.root.visible) continue;
    const bob = Math.sin(t * 0.8 + b.phase) * (mine ? 5 : 1.5);
    b.root.position.set(b.x.x - W / 2, H / 2 - b.y.x + bob, 0);
    b.root.scale.setScalar(b.s.x * 0.92 * (0.4 + 0.6 * b.vis.x) * (1 + 0.1 * b.hot.x));
    b.angle += dt * b.speed * (1 + 2.5 * b.hot.x) * (mine ? 0.6 : 1);
    b.spin.rotation.y = b.angle;
    b.tilt.rotation.x = 0.12 + Math.sin(t * 0.6 + b.phase) * b.wob;
    if (b.speed === 0) b.tilt.rotation.y = Math.sin(t * 0.5 + b.phase) * 0.12; // a gentle sway, face kept toward you
  }

  // each planet's orbit follows its clay, fading in while its galaxy is open
  if (open && !orbits.has(open.key)) {
    const o = orbitFor(open.key);
    if (o) { scene.add(o.group); orbits.set(open.key, { o, fade: { x: 0, v: 0 } }); }
  }
  for (const [k, { o, fade }] of orbits) {
    const b = bodies.find((x) => x.key === k)!;
    step(fade, open === b ? 1 : 0, dt, 40, 1);
    o.group.visible = fade.x > 0.01;
    if (!o.group.visible) continue;
    o.group.position.copy(b.root.position);
    o.group.scale.setScalar(b.s.x * 0.78 * (0.85 + 0.15 * fade.x));
    o.update(dt, t, fade.x);
  }

  renderer.render(scene, camera);
  if (!document.hidden) raf = requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', wake);
// if the GPU drops the context, bring the pictures back
canvas.addEventListener('webglcontextlost', () => {
  document.querySelectorAll('.clay.is-3d').forEach((c) => c.classList.remove('is-3d'));
  canvas.remove();
});

document.querySelectorAll<HTMLElement>('[data-model]').forEach((slot) => load(slot).catch(() => { /* keep its picture */ }));

// Real-3D clay objects: one offscreen WebGL renderer draws each object, then copies it into a small
// 2D canvas inside that object's own slot. The canvases are part of the page, so they scroll with it
// exactly (a fixed overlay canvas lagged behind fast scrolls and flickered). The static clay image
// stays in the DOM as the fallback and only fades out once its slot has drawn in 3D.
import {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, Box3, Vector3,
  Group, Mesh, MeshStandardMaterial, SRGBColorSpace, ACESFilmicToneMapping,
} from 'three';
import type { Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

type Spring = { x: number; v: number; to: number };
type Slot = {
  el: HTMLElement; scene: Scene; camera: PerspectiveCamera; pivot: Group;
  spin: Spring; lift: Spring; tx: number; ty: number; visible: boolean; base: number;
  out: HTMLCanvasElement; ctx: CanvasRenderingContext2D; drawn: boolean;
};

const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
renderer.setPixelRatio(1); // sizes below are in device pixels already
const DPR = Math.min(devicePixelRatio, 2);
renderer.outputColorSpace = SRGBColorSpace;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.setClearColor(0x000000, 0);

const FRONT = -Math.PI / 2;
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const slots: Slot[] = [];
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
let pointer = { x: 0.5, y: 0.5 };

// damped spring, ~0.75 damping ratio: a little overshoot, then settles
const step = (s: Spring, dt: number, k = 70) => {
  const c = 2 * Math.sqrt(k) * 0.75;
  s.v += (k * (s.to - s.x) - c * s.v) * dt;
  s.x += s.v * dt;
};

function lights(scene: Scene) {
  scene.add(new HemisphereLight(0xfff8ee, 0xb9b2a6, 2.2));
  const key = new DirectionalLight(0xffffff, 1.4);
  key.position.set(-2, 3, 2.5); // studio light from the top-left
  scene.add(key);
}

function matte(root: Object3D) {
  root.traverse((o) => {
    const m = (o as Mesh).material as MeshStandardMaterial | undefined;
    if (m && 'roughness' in m) { m.roughness = 1; m.metalness = 0; } // clay, no shine
  });
}

async function mount(el: HTMLElement) {
  const name = el.dataset.clay!;
  const gltf = await loader.loadAsync(`/clay3d/${name}.glb`);
  const model = gltf.scene;
  matte(model);
  model.rotation.y = FRONT; // Tripo's align_image puts the picture's view on the side axis
  // normalise: centre at origin, fit the largest side to 1 unit
  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  model.position.sub(box.getCenter(new Vector3()));
  const pivot = new Group();
  pivot.add(model);
  const base = 1 / Math.max(size.x, size.y, size.z);
  pivot.scale.setScalar(base);

  const scene = new Scene();
  lights(scene);
  scene.add(pivot);
  const camera = new PerspectiveCamera(26, 1, 0.1, 20);
  camera.position.set(0, 0.32, 2.5);
  camera.lookAt(0, 0, 0);

  const out = document.createElement('canvas');
  out.className = 'clay-gl';
  out.setAttribute('aria-hidden', 'true');
  el.append(out);
  const slot: Slot = {
    el, scene, camera, pivot, spin: { x: 0, v: 0, to: 0 }, lift: { x: 0, v: 0, to: 0 }, tx: 0, ty: 0, visible: false, base,
    out, ctx: out.getContext('2d')!, drawn: false,
  };
  slots.push(slot);

  // hovering the whole card (or section) spins its object once, like picking it up
  const host = el.closest<HTMLElement>('[data-clay-host]') ?? el.parentElement!;
  if (fine) {
    host.addEventListener('pointerenter', () => { slot.spin.to += Math.PI * 2; slot.lift.to = 1; wake(); });
    host.addEventListener('pointerleave', () => { slot.lift.to = 0; wake(); });
  } else {
    slot.spin.to += Math.PI * 2; // touch: one turn as it arrives
  }
  io.observe(el);
  wake();
}

const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const s = slots.find((x) => x.el === e.target);
    if (s) s.visible = e.isIntersecting;
  }
  wake();
}, { rootMargin: '10% 0px' });

let running = false;
let dirty = true;
let last = 0;
function wake() { dirty = true; if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now;
  const w = innerWidth, h = innerHeight;

  let drew = false;
  let moving = false;
  for (const s of slots) {
    if (!s.visible || s.el.closest("[data-active='false']")) continue; // hidden branch cards keep their 3D off
    const r = s.el.getBoundingClientRect();
    if (r.bottom < -r.height || r.top > h + r.height || r.width === 0) continue;
    drew = true;

    // tilt toward the cursor on desktop (max ~8°); on touch the objects only turn as they arrive
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const tx = fine ? Math.max(-1, Math.min(1, ((pointer.x * w) - cx) / w * 2)) : 0;
    const ty = fine ? Math.max(-1, Math.min(1, ((pointer.y * h) - cy) / h * 2)) : 0;
    s.tx += (tx - s.tx) * Math.min(1, dt * 6);
    s.ty += (ty - s.ty) * Math.min(1, dt * 6);
    step(s.spin, dt, 40);
    step(s.lift, dt, 120);

    s.pivot.rotation.set(s.ty * 0.14, s.spin.x + s.tx * 0.14, 0);
    s.pivot.position.y = s.lift.x * 0.06;
    const k = 1 + s.lift.x * 0.06;
    s.pivot.scale.setScalar(s.base * k);

    if (Math.abs(s.spin.to - s.spin.x) > 1e-3 || Math.abs(s.spin.v) > 1e-3 || Math.abs(s.lift.to - s.lift.x) > 1e-3 ||
        Math.abs(tx - s.tx) > 1e-3 || Math.abs(ty - s.ty) > 1e-3) moving = true;
    // draw offscreen at the slot's device-pixel size, then copy into the slot's own canvas
    const pw = Math.round(r.width * DPR), ph = Math.round(r.height * DPR);
    const gl = renderer.domElement;
    if (gl.width < pw || gl.height < ph) renderer.setSize(Math.max(gl.width, pw), Math.max(gl.height, ph), false);
    if (s.out.width !== pw || s.out.height !== ph) { s.out.width = pw; s.out.height = ph; }
    s.camera.aspect = r.width / r.height;
    s.camera.updateProjectionMatrix();
    renderer.setViewport(0, 0, pw, ph);
    renderer.clear();
    renderer.render(s.scene, s.camera);
    s.ctx.clearRect(0, 0, pw, ph);
    s.ctx.drawImage(gl, 0, gl.height - ph, pw, ph, 0, 0, pw, ph); // GL draws from the bottom-left
    if (!s.drawn) { s.drawn = true; s.el.classList.add('is-3d'); } // swap the picture out only now
  }
  // redraw only while something moves (spring, tilt easing) or after pointer/resize
  const again = drew && (moving || dirty) && !document.hidden;
  dirty = false;
  if (again) requestAnimationFrame(frame);
  else running = false;
}

addEventListener('pointermove', (e) => { pointer = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }; wake(); }, { passive: true });
if (fine) addEventListener('scroll', wake, { passive: true }); // the tilt depends on where each object sits
addEventListener('resize', wake);
document.addEventListener('visibilitychange', wake);

// clay inside <dialog> sheets (the films list) has no model: it stays a picture
const pending = [...document.querySelectorAll<HTMLElement>('[data-clay]')].filter((el) => !el.closest('dialog'));
const near = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    near.unobserve(e.target);
    mount(e.target as HTMLElement).catch(() => { /* keep the static image */ });
  }
}, { rootMargin: '150% 0px' }); // well ahead, so the swap to 3D happens off screen
pending.forEach((el) => near.observe(el));

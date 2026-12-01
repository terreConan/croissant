// A real 3D clay cursor: a small transparent WebGL canvas pinned to the pointer, drawing a clay arrow
// (a pointing hand over anything clickable) that swings around its tip as you move, squishes when you
// press, and pops when it changes. Loaded only for a mouse, with motion allowed and WebGL; until it is
// ready, and whenever it steps aside (text fields, leaving the window), the clay image cursors from
// global.css show instead. It lives in the top layer (a manual popover) so popups never cover it.
import {
  WebGLRenderer, Scene, OrthographicCamera, HemisphereLight, DirectionalLight, Box3, Vector3,
  Group, Mesh, MeshStandardMaterial, SRGBColorSpace, ACESFilmicToneMapping,
} from 'three';
import type { Object3D, BufferGeometry } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const W = 96, H = 96;   // canvas, css px
const OX = 20, OY = 16; // where the hotspot sits inside it
const SIZE = { arrow: 32, hand: 35 }; // on-screen height, css px
// Tripo's align_image puts the hand's picture view on the side axis, and laid the arrow flat on its back
const ORIENT = { arrow: [Math.PI / 2, 0, -Math.PI / 2], hand: [0, -Math.PI / 2, 0] } as const;

const canvas = document.createElement('canvas');
canvas.className = 'cursor-3d';
canvas.setAttribute('aria-hidden', 'true');
const layered = 'showPopover' in canvas;
if (layered) canvas.popover = 'manual';
// any popup that opens goes on top of the top layer, so lift the cursor back above it
const raise = () => { if (layered && canvas.isConnected) { canvas.hidePopover(); canvas.showPopover(); } };
const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(W, H, false);
renderer.outputColorSpace = SRGBColorSpace;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.setClearColor(0x000000, 0);

// orthographic, one world unit = one css px, origin at the hotspot
const camera = new OrthographicCamera(-OX, W - OX, OY, OY - H, 0.1, 1000);
camera.position.set(0, 0, 200);
const scene = new Scene();
scene.add(new HemisphereLight(0xfff8ee, 0x9d9488, 2.1));
const key = new DirectionalLight(0xffffff, 1.7);
key.position.set(-2, 3, 2.5); // studio light from the top-left, like the other clay
scene.add(key);

type Kind = 'arrow' | 'hand';
const pivot = new Group(); // rotates and scales around the hotspot
scene.add(pivot);
const models: Partial<Record<Kind, Group>> = {};

// the hotspot: the arrow's top-left point, the hand's fingertip
function tip(root: Object3D, kind: Kind) {
  root.updateMatrixWorld(true);
  const v = new Vector3();
  let best: Vector3 | null = null, score = -Infinity;
  root.traverse((o) => {
    const g = (o as Mesh).geometry as BufferGeometry | undefined;
    const pos = g?.attributes.position;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      const s = kind === 'arrow' ? v.y - v.x : v.y; // furthest up-left / furthest up
      if (s > score) { score = s; best = v.clone(); }
    }
  });
  return best!;
}

async function load(kind: Kind) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/clay3d/cursor-${kind}-teal.glb`);
  const model = gltf.scene;
  model.traverse((o) => {
    const m = (o as Mesh).material as MeshStandardMaterial | undefined;
    if (m && 'roughness' in m) { m.roughness = 1; m.metalness = 0; } // clay, no shine
  });
  model.rotation.set(...ORIENT[kind], 'ZYX');
  const box = new Box3().setFromObject(model);
  model.scale.setScalar(SIZE[kind] / box.getSize(new Vector3()).y);
  const p = tip(model, kind);
  model.position.sub(p); // hotspot to the origin, so every swing and squish turns around it
  const g = new Group();
  g.add(model);
  g.visible = false;
  pivot.add(g);
  models[kind] = g;
}

// damped springs (same feel as the clay objects: a little overshoot, then settle)
type Spring = { x: number; v: number; to: number };
const spring = (x = 0): Spring => ({ x, v: 0, to: x });
const step = (s: Spring, dt: number, k: number, z = 0.6) => { s.v += (k * (s.to - s.x) - 2 * Math.sqrt(k) * z * s.v) * dt; s.x += s.v * dt; };
const rx = spring(), ry = spring(), rz = spring(), scale = spring(1);

let kind: Kind = 'arrow';
let shown = false;
let px = -100, py = -100, vx = 0, vy = 0, lastMove = 0;

const CLICKABLE = 'a[href], button:not(:disabled), [role="button"], summary, select, label[for]';
// players draw their own controls and cursor (a YouTube frame takes the pointer's events outright),
// so over them the 3D cursor steps aside instead of freezing at the edge or doubling up
const MEDIA = 'video, iframe';
const TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]), textarea, [contenteditable="true"]';

// the native cursor is only ever hidden while the 3D one is loaded, alive and on screen
let ready = false, dead = false;
function show(on: boolean) {
  if (on && layered && ready && !canvas.matches(':popover-open')) canvas.showPopover();
  on = on && ready && !dead && (!layered || canvas.matches(':popover-open'));
  if (on === shown) return;
  shown = on;
  canvas.style.opacity = on ? '1' : '0';
  // the 3D cursor replaces the image cursors only while it is the one being drawn
  document.documentElement.classList.toggle('has-cursor-3d', on);
}

function setKind(k: Kind) {
  if (k === kind || !models[k]) return;
  models[kind]!.visible = false;
  kind = k;
  models[kind]!.visible = true;
  scale.x = 0.7; // pop
  wake();
}

addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const now = performance.now();
  const dt = Math.max(8, now - lastMove);
  vx = (e.clientX - px) / dt; vy = (e.clientY - py) / dt;
  if (now - lastMove > 200) vx = vy = 0; // first move after a pause: no fling
  lastMove = now;
  px = e.clientX; py = e.clientY;
  canvas.style.transform = `translate3d(${px - OX}px, ${py - OY}px, 0)`;
  const t = e.target as Element;
  show(!t.closest?.(TEXT) && !t.closest?.(MEDIA) && (layered || !document.querySelector(':popover-open')));
  setKind(t.closest?.(CLICKABLE) ? 'hand' : 'arrow');
  // swing with the motion: lean into horizontal moves, nod with vertical ones
  const clamp = (n: number, m: number) => Math.max(-m, Math.min(m, n));
  ry.to = clamp(vx * 0.45, 0.55); // capped so it never turns edge-on
  rx.to = clamp(vy * 0.35, 0.45);
  rz.to = clamp(-vx * 0.1, 0.2);
  wake();
}, { passive: true });

// gone when the pointer leaves the page (or moves onto an embedded frame) or the tab is hidden;
// it comes back on the next move, when the pointer's position is known again
document.addEventListener('pointerout', (e) => { if (!e.relatedTarget) show(false); });
document.addEventListener('visibilitychange', () => { if (document.hidden) show(false); });
document.addEventListener('pointerover', (e) => { if ((e.target as Element).closest?.(MEDIA)) show(false); });
addEventListener('blur', () => show(false)); // focus went into an embedded frame (or another window)
// if the GPU drops the context the canvas goes blank: hand back to the image cursors for good
canvas.addEventListener('webglcontextlost', () => { dead = true; show(false); });
addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { scale.to = 0.82; wake(); } });
addEventListener('pointerup', () => { scale.to = 1; wake(); });
document.addEventListener('toggle', (e) => {
  if (e.target === canvas) return;
  if (layered) { if ((e as ToggleEvent).newState === 'open') raise(); }
  else if (document.querySelector(':popover-open')) show(false); // no top layer: step aside instead
}, true);
// scrolling moves the page under a still pointer: re-check what it is over
addEventListener('scroll', () => {
  if (!shown) return;
  const t = document.elementFromPoint(px, py);
  if (t) setKind(t.closest(CLICKABLE) ? 'hand' : 'arrow');
}, { passive: true });

let running = false, last = 0;
function wake() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
function frame(now: number) {
  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now;
  // the lean relaxes back to rest once the pointer stops
  if (now - lastMove > 60) { rx.to = 0; ry.to = 0; rz.to = 0; }
  step(rx, dt, 90); step(ry, dt, 90); step(rz, dt, 90); step(scale, dt, 260, 0.45);
  // rest pose turned a touch toward the light so the clay's thickness shows
  pivot.rotation.set(-0.12 + rx.x, 0.22 + ry.x, rz.x);
  pivot.scale.setScalar(scale.x);
  renderer.render(scene, camera);
  const moving = [rx, ry, rz, scale].some((s) => Math.abs(s.to - s.x) > 1e-3 || Math.abs(s.v) > 1e-3);
  if (moving || now - lastMove < 80) requestAnimationFrame(frame);
  else running = false;
}

// dev only (stripped from the build): a still of either model in its resting pose, so the image
// fallbacks in public/cursor can be made from the real 3D render and look identical to it
if (import.meta.env.DEV) {
  (window as unknown as Record<string, unknown>).cursorStill = (k: Kind) => {
    (['arrow', 'hand'] as Kind[]).forEach((m) => { models[m]!.visible = m === k; });
    pivot.rotation.set(-0.12, 0.22, 0);
    pivot.scale.setScalar(1);
    renderer.render(scene, camera);
    const url = canvas.toDataURL('image/png');
    (['arrow', 'hand'] as Kind[]).forEach((m) => { models[m]!.visible = m === kind; });
    return { url, ox: OX, oy: OY, dpr: renderer.getPixelRatio() };
  };
}

Promise.all([load('arrow'), load('hand')]).then(() => {
  models.arrow!.visible = true;
  document.body.append(canvas);
  canvas.style.opacity = '0';
  if (layered) canvas.showPopover();
  ready = true;
  wake();
}).catch(() => { /* keep the image cursors */ });

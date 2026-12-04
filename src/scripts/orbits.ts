// What circles each open planet: its own kind of orbit, glowing (additive points, no clay balls).
// Every orbit is built in a unit space (1 = about the clay's radius) and scaled by the caller.
import {
  Group, Points, PointsMaterial, BufferGeometry, BufferAttribute, LineLoop, LineBasicMaterial, Vector3, Color,
  Sprite, SpriteMaterial,
  CanvasTexture, AdditiveBlending, SRGBColorSpace,
} from 'three';
import type { Material } from 'three';

export type Orbit = { group: Group; update: (dt: number, t: number, a: number) => void };

// sprites drawn once on a canvas: a soft glow, a five-pointed star, a rounded tile
function sprite(draw: (c: CanvasRenderingContext2D, s: number) => void) {
  const s = 64, el = document.createElement('canvas');
  el.width = el.height = s;
  draw(el.getContext('2d')!, s);
  const tex = new CanvasTexture(el);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}
const glow = sprite((c, s) => {
  const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, s, s);
});
const star = sprite((c, s) => {
  c.shadowColor = '#fff'; c.shadowBlur = 10; c.fillStyle = '#fff'; c.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? s * 0.16 : s * 0.38, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    c.lineTo(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r);
  }
  c.fill();
});
const tile = sprite((c, s) => {
  c.shadowColor = '#fff'; c.shadowBlur = 8; c.fillStyle = '#fff';
  c.beginPath(); c.roundRect(s * 0.24, s * 0.24, s * 0.52, s * 0.52, s * 0.1); c.fill();
});
// crisp marks with no glow, for orbits that should read as drawn rather than lit
const dot = sprite((c, s) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(s / 2, s / 2, s * 0.42, 0, Math.PI * 2); c.fill(); });
const block = sprite((c, s) => { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(s * 0.14, s * 0.14, s * 0.72, s * 0.72, s * 0.12); c.fill(); });

const pts = (n: number) => {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(n * 3), 3));
  return g;
};
const pmat = (size: number, map = glow, lit = true) => new PointsMaterial({
  size, map, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0,
  depthWrite: false, ...(lit ? { blending: AdditiveBlending } : { alphaTest: 0.05 }),
});
const lmat = () => new LineBasicMaterial({ color: 0xdfe6ff, transparent: true, opacity: 0, depthWrite: false });
const circle = (r = 1) => new BufferGeometry().setFromPoints(Array.from({ length: 128 }, (_, i) => new Vector3(Math.cos((i / 128) * Math.PI * 2) * r, 0, Math.sin((i / 128) * Math.PI * 2) * r)));
const hex = (h: number) => new Color(h);
const fadeAll = (mats: Material[], a: number, k = 1) => mats.forEach((m) => { m.opacity = a * k; });

// sprites riding tilted rings, each with a short fading tail
function rings(opts: { rings: { rx: number; rz: number; r?: number; speed: number; n: number; color: number }[]; map?: typeof glow; size: number; tail?: number; line?: number; crisp?: boolean }): Orbit {
  const group = new Group(), tail = opts.tail ?? 0;
  const lines: Material[] = [], mats: Material[] = [];
  const parts = opts.rings.map((o) => {
    const plane = new Group();
    plane.rotation.set(o.rx, 0, o.rz);
    const lm = lmat(); lines.push(lm);
    plane.add(new LineLoop(circle(o.r ?? 1), lm));
    const per = 1 + tail, g = pts(o.n * per), m = pmat(opts.size, opts.map, !opts.crisp); mats.push(m);
    const c = hex(o.color), col = g.getAttribute('color') as BufferAttribute;
    for (let i = 0; i < o.n; i++) for (let k = 0; k < per; k++) {
      const f = k === 0 ? 1 : 0.55 * (1 - k / per);
      col.setXYZ(i * per + k, c.r * f, c.g * f, c.b * f);
    }
    plane.add(new Points(g, m));
    group.add(plane);
    return { o, g, per, angle: Math.random() * Math.PI * 2 };
  });
  return {
    group,
    update(dt, _t, a) {
      fadeAll(lines, a, opts.line ?? 0.16); fadeAll(mats, a);
      for (const p of parts) {
        p.angle += dt * p.o.speed;
        const pos = p.g.getAttribute('position') as BufferAttribute, r = p.o.r ?? 1;
        for (let i = 0; i < p.o.n; i++) for (let k = 0; k < p.per; k++) {
          const ang = p.angle + (i / p.o.n) * Math.PI * 2 - k * 0.05 * Math.sign(p.o.speed);
          pos.setXYZ(i * p.per + k, Math.cos(ang) * r, 0, Math.sin(ang) * r);
        }
        pos.needsUpdate = true;
      }
    },
  };
}

// a flat disc of dust, like a ringed planet's
function disc(opts: { inner: number; outer: number; n: number; colors: number[]; tilt: number; size?: number; arms?: number }): Orbit {
  const group = new Group(), g = pts(opts.n), m = pmat(opts.size ?? 2.4);
  const pos = g.getAttribute('position') as BufferAttribute, col = g.getAttribute('color') as BufferAttribute;
  for (let i = 0; i < opts.n; i++) {
    const u = Math.random(), r = opts.inner + (opts.outer - opts.inner) * u;
    // with arms, the dust winds into a spiral
    const a = opts.arms ? (Math.floor(Math.random() * opts.arms) / opts.arms) * Math.PI * 2 + u * 3.2 + (Math.random() - 0.5) * 0.5 : Math.random() * Math.PI * 2;
    pos.setXYZ(i, Math.cos(a) * r, (Math.random() - 0.5) * 0.04, Math.sin(a) * r);
    const c = hex(opts.colors[i % opts.colors.length]), f = 0.4 + Math.random() * 0.6;
    col.setXYZ(i, c.r * f, c.g * f, c.b * f);
  }
  group.add(new Points(g, m));
  group.rotation.set(opts.tilt, 0, opts.tilt * 0.4);
  return { group, update(dt, _t, a) { m.opacity = a; group.rotation.y += dt * 0.12; } };
}

// sonar: rings of sound spreading out and fading (EchoLens)
function pulse(opts: { n: number; color: number }): Orbit {
  const group = new Group();
  const list = Array.from({ length: opts.n }, (_, i) => {
    const m = new LineBasicMaterial({ color: opts.color, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending });
    const l = new LineLoop(circle(1), m);
    l.rotation.x = Math.PI / 2 - 0.35; // nearly facing you
    group.add(l);
    return { l, m, off: i / opts.n };
  });
  return {
    group,
    update(_dt, t, a) {
      for (const p of list) {
        const ph = (t * 0.32 + p.off) % 1;
        p.l.scale.setScalar(0.55 + ph * 0.95);
        p.m.opacity = a * (1 - ph) * 0.75;
      }
    },
  };
}

// two points tracing tangled, never-repeating paths with long tails (double pendulums)
function chaos(opts: { colors: number[]; len: number }): Orbit {
  const group = new Group(), mats: Material[] = [];
  const list = opts.colors.map((color, i) => {
    const g = pts(opts.len), m = pmat(5); mats.push(m);
    const c = hex(color), col = g.getAttribute('color') as BufferAttribute;
    for (let k = 0; k < opts.len; k++) { const f = (1 - k / opts.len) ** 1.3; col.setXYZ(k, c.r * f, c.g * f, c.b * f); }
    group.add(new Points(g, m));
    const at = (t: number) => new Vector3(
      Math.sin(t * 1.1 + i) * 0.85 + Math.sin(t * 2.9 + i * 2) * 0.35,
      Math.cos(t * 1.3 + i * 3) * 0.5 + Math.cos(t * 3.7) * 0.25,
      Math.sin(t * 1.7 + i) * 0.6,
    );
    return { g, at };
  });
  return {
    group,
    update(_dt, t, a) {
      fadeAll(mats, a);
      for (const p of list) {
        const pos = p.g.getAttribute('position') as BufferAttribute;
        for (let k = 0; k < opts.len; k++) { const v = p.at(t * 0.9 - k * 0.025); pos.setXYZ(k, v.x * 1.1, v.y * 1.1, v.z * 1.1); }
        pos.needsUpdate = true;
      }
    },
  };
}

// one small rocket (Space Initiative) going round a faint orbit, nose first, leaving a real smoke
// trail: soft lumpy puffs let go behind the flame that stay put, swell, drift and thin out
const smokeTex = sprite((c, s) => {
  for (const [x, y, r] of [[0.5, 0.5, 0.34], [0.36, 0.56, 0.22], [0.64, 0.46, 0.24], [0.5, 0.36, 0.2]]) {
    const g = c.createRadialGradient(x * s, y * s, 0, x * s, y * s, r * s);
    g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(0.6, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, s, s);
  }
});
const rocketTex = sprite((c, s) => {
  const u = s / 64;
  c.fillStyle = '#f3efe4';
  c.beginPath(); // body with a pointed nose
  c.moveTo(32 * u, 6 * u);
  c.bezierCurveTo(42 * u, 16 * u, 42 * u, 32 * u, 39 * u, 44 * u);
  c.lineTo(25 * u, 44 * u);
  c.bezierCurveTo(22 * u, 32 * u, 22 * u, 16 * u, 32 * u, 6 * u);
  c.fill();
  c.beginPath(); c.moveTo(25 * u, 34 * u); c.lineTo(17 * u, 47 * u); c.lineTo(26 * u, 44 * u); c.fill(); // fins
  c.beginPath(); c.moveTo(39 * u, 34 * u); c.lineTo(47 * u, 47 * u); c.lineTo(38 * u, 44 * u); c.fill();
  c.fillStyle = '#1f2c66'; c.beginPath(); c.arc(32 * u, 24 * u, 3.6 * u, 0, Math.PI * 2); c.fill(); // porthole
  c.fillStyle = '#f3c75a'; c.beginPath(); c.moveTo(27 * u, 46 * u); c.lineTo(32 * u, 58 * u); c.lineTo(37 * u, 46 * u); c.fill(); // flame
});
function rocket(opts: { r: number; rx: number; rz: number; speed: number; trail: number }): Orbit {
  const group = new Group(), plane = new Group();
  plane.rotation.set(opts.rx, 0, opts.rz);
  group.add(plane);
  const lm = lmat();
  plane.add(new LineLoop(circle(opts.r), lm));
  const LIFE = 2.2; // seconds a puff lasts
  const puffs = Array.from({ length: opts.trail }, () => {
    const m = new SpriteMaterial({ map: smokeTex, color: 0xe6e0d4, transparent: true, opacity: 0, depthWrite: false });
    const p = new Sprite(m);
    p.visible = false;
    plane.add(p);
    return { p, m, age: LIFE, vx: 0, vy: 0, vz: 0, spin: 0 };
  });
  let next = 0, emit = 0;
  const sm = new SpriteMaterial({ map: rocketTex, transparent: true, opacity: 0, depthWrite: false });
  const ship = new Sprite(sm);
  ship.scale.setScalar(0.17);
  plane.add(ship);
  let th = 0;
  const here = new Vector3(), ahead = new Vector3();
  return {
    group,
    update(dt, _t, a) {
      lm.opacity = a * 0.18; sm.opacity = a;
      th += dt * opts.speed;
      // let a new puff go from just behind the flame every few hundredths of a second
      emit += dt;
      while (emit > LIFE / opts.trail) {
        emit -= LIFE / opts.trail;
        const q = puffs[next]; next = (next + 1) % puffs.length;
        const b = th - 0.12;
        q.p.position.set(Math.cos(b) * opts.r, 0, Math.sin(b) * opts.r);
        q.age = 0; q.p.visible = true;
        q.vx = (Math.random() - 0.5) * 0.05; q.vy = 0.02 + Math.random() * 0.04; q.vz = (Math.random() - 0.5) * 0.05;
        q.spin = (Math.random() - 0.5) * 1.2;
      }
      // each puff swells, drifts a little up and out, turns, and thins away
      for (const q of puffs) {
        if (q.age >= LIFE) { q.p.visible = false; continue; }
        q.age += dt;
        const k = Math.min(1, q.age / LIFE);
        q.p.position.x += q.vx * dt; q.p.position.y += q.vy * dt; q.p.position.z += q.vz * dt;
        q.p.scale.setScalar(0.05 + k * 0.17);
        q.m.rotation += q.spin * dt;
        q.m.opacity = a * 0.7 * (1 - k) ** 1.4 * Math.min(1, q.age * 12);
      }
      ship.position.set(Math.cos(th) * opts.r, 0, Math.sin(th) * opts.r);
      // point the nose along its path as seen on screen
      group.updateMatrixWorld(true);
      here.copy(ship.position).applyMatrix4(plane.matrixWorld);
      ahead.set(Math.cos(th + 0.05) * opts.r, 0, Math.sin(th + 0.05) * opts.r).applyMatrix4(plane.matrixWorld);
      sm.rotation = Math.atan2(ahead.y - here.y, ahead.x - here.x) - Math.PI / 2;
    },
  };
}

// a ring of price bars (CUTC): little candles of glowing dots standing round the clay, each wandering
// up or down on its own and turning green while it rises, red while it falls
function ticker(opts: { n: number; r: number; tilt: number }): Orbit {
  const K = 4; // dots per candle
  const group = new Group(), g = pts(opts.n * K), m = pmat(11);
  group.add(new Points(g, m));
  group.rotation.set(opts.tilt, 0, opts.tilt * 0.3);
  const up = hex(0x7ee0a6), down = hex(0xf0705f);
  const bars = Array.from({ length: opts.n }, (_, i) => ({ a: (i / opts.n) * Math.PI * 2, mid: (Math.random() - 0.5) * 0.08, h: 0.035 + Math.random() * 0.06, f: 0.6 + Math.random() * 1.4, p: Math.random() * 9 }));
  return {
    group,
    update(dt, t, a) {
      m.opacity = a;
      group.rotation.y += dt * 0.1;
      const pos = g.getAttribute('position') as BufferAttribute, col = g.getAttribute('color') as BufferAttribute;
      bars.forEach((b, i) => {
        const rising = Math.cos(t * b.f + b.p) >= 0; // the price's direction right now
        const mid = b.mid + Math.sin(t * b.f + b.p) * 0.08;
        const x = Math.cos(b.a) * opts.r, z = Math.sin(b.a) * opts.r, c = rising ? up : down;
        for (let k = 0; k < K; k++) {
          pos.setXYZ(i * K + k, x, mid - b.h + (2 * b.h * k) / (K - 1), z);
          col.setXYZ(i * K + k, c.r, c.g, c.b);
        }
      });
      pos.needsUpdate = true; col.needsUpdate = true;
    },
  };
}

// one kind of orbit per galaxy; anything unlisted gets plain glowing rings
const GOLD = 0xf2d38c, CREAM = 0xfff1dc, TEAL = 0x5cc8c0, ICE = 0xbcd6ff, ROSE = 0xf0a9b6, ORANGE = 0xee7a4a, BLUE = 0x5aa0d0, RED = 0xd9544a, GREEN = 0x8fd4a0;
const kinds: Record<string, () => Orbit> = {
  columbia: () => rings({ map: star, size: 13, line: 0.12, rings: [
    { rx: 0.35, rz: 0.2, speed: 0.35, n: 5, color: GOLD }, { rx: 1.2, rz: -0.7, r: 1.15, speed: -0.25, n: 4, color: CREAM },
  ] }),
  inpho: () => disc({ inner: 0.95, outer: 1.45, n: 1400, colors: [CREAM, GOLD, ROSE], tilt: 0.42 }),
  brown: () => rings({ map: dot, size: 16, crisp: true, line: 0.3, rings: [
    { rx: 0.2, rz: 0, speed: 1.1, n: 1, color: TEAL }, { rx: 1.25, rz: 1.05, speed: -0.85, n: 1, color: GOLD }, { rx: 1.15, rz: -1.05, speed: 0.7, n: 1, color: ROSE },
  ] }),
  csi: () => rocket({ r: 1.0, rx: 0.42, rz: 0.18, speed: 0.6, trail: 34 }),
  stanford: () => disc({ inner: 0.7, outer: 1.6, n: 1600, colors: [GREEN, CREAM, 0x5f9f74], tilt: 0.55, arms: 2, size: 2.2 }),
  'gpt-plus': () => disc({ inner: 1.0, outer: 1.35, n: 1100, colors: [ROSE, ICE, CREAM], tilt: -0.5 }),
  'logic-olympiad': () => rings({ map: tile, size: 12, line: 0.1, rings: [
    { rx: 0.3, rz: 0.15, speed: 0.45, n: 6, color: ORANGE }, { rx: 1.0, rz: -0.9, r: 1.12, speed: -0.35, n: 5, color: BLUE }, { rx: 1.4, rz: 0.9, r: 0.92, speed: 0.3, n: 3, color: RED },
  ] }),
  acsl: () => rings({ map: block, size: 13, crisp: true, line: 0.22, rings: [
    { rx: 0.5, rz: 0.4, speed: 0.8, n: 3, color: RED }, { rx: 1.3, rz: -0.6, r: 1.1, speed: -0.6, n: 3, color: CREAM },
  ] }),
  conrad: () => pulse({ n: 4, color: TEAL }),
  'double-pendulums': () => chaos({ colors: [GOLD, TEAL], len: 140 }),
  cutc: () => ticker({ n: 34, r: 1.1, tilt: 0.5 }),
};
export const orbitFor = (key: string): Orbit | null => (key === 'about' || key === 'say-hi' ? null : (kinds[key] ?? kinds.brown)());

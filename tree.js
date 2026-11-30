// ASCII tree: a 3D point cloud projected onto a grid of character cells.
(() => {
  'use strict';
  document.documentElement.classList.add('js');

  const TAU = Math.PI * 2;
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d');
  const glowCanvas = document.getElementById('glow');
  const glowCtx = glowCanvas.getContext('2d');
  const tip = document.getElementById('tip');

  // ---------------------------------------------------------------- rng
  function mulberry32(a) {
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rnd = mulberry32(7);
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.732;
  const uni = (a, b) => a + (b - a) * rnd();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ------------------------------------------------------------- scene
  const OCC = 0, NEEDLE = 1, SOLID = 2, LIGHT = 3, STAR = 4, CARD = 5, SUN = 6, RAY = 7;
  const RAMPS = [
    [' '],
    ['.', ':', 'i', 'r', 's', 'n', 'e', 'a', 'h', 'd', 'w'],
    [':', '=', '+', 'x', '%', '#', '@'],
    ['o', 'o', '0', '*'],
    ['o', '0', '@'],
    ['.', ':', '=', '+', 'x', '%', '#', '@'],
    ['o', '0', '@', '@'],
    ['.', '\'', '*', '+'],
  ];
  const BULBS = [[1, 0.27, 0.2], [1, 0.68, 0.2], [0.35, 0.9, 0.42], [0.32, 0.55, 1], [1, 0.45, 0.72], [1, 0.94, 0.8], [0.78, 1, 0.42]];
  const STRAND = 6, FIREFLY = 6, CANDLE = 1;
  const FLASH = 0.38;
  const GROW = 0.6;
  const BIAS = [0, 0, 0.02, 0.07, 0.1, 0.12, 0.1, 0.1];

  const Y0 = 0.45, Y1 = 2.45;
  const GROUND_R = 1.7;
  const STAR_Y = Y1 + 0.09;

  const T_TRUNK = 0.3, T_TREE = 0.6, TREE_DUR = 3.3;
  const T_GARLAND = 4.9, GARLAND_DUR = 1.4, T_LIGHTS_END = 6.9;
  const aboutEl = document.getElementById('about');
  const slots = new Map();
  let T_DONE = T_LIGHTS_END;
  for (const el of document.querySelectorAll('[data-tree]')) {
    const len = el.dataset.tree === 'star' ? 1.2 : 0.8;
    slots.set(el, { a: T_DONE, b: T_DONE + len });
    T_DONE += len;
  }
  const birthOf = (el) => slots.get(el).a + 0.05;
  let T_STAR = T_DONE;

  const env = (h) => {
    const tier = 1 - ((h * 6) % 1);
    return 0.9 * Math.pow(1 - h, 0.8) * (0.72 + 0.28 * tier) + 0.02;
  };

  // x y z | nx ny nz | r g b | birth kind seed object
  const STRIDE = 13;
  const pts = [];
  let curObj = 0;
  const add = (x, y, z, nx, ny, nz, r, g, b, birth, kind) => {
    pts.push(x, y, z, nx, ny, nz, r, g, b, birth, kind, rnd(), curObj);
  };
  const unit = (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  };
  const fib = (n) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n;
      const r = Math.sqrt(1 - y * y);
      const th = Math.PI * (3 - Math.sqrt(5)) * i;
      out.push([r * Math.cos(th), y, r * Math.sin(th)]);
    }
    return out;
  };
  const treeH = () => (rnd() < 0.78 ? 1 - Math.sqrt(rnd()) : rnd());

  let objects = [];
  // tooltips use the section's own heading word, so the tree and the column share one vocabulary
  const sectionName = (el) => {
    const h2 = el.closest('section') && el.closest('section').querySelector('h2');
    return h2 ? h2.firstChild.textContent.trim() : '';
  };
  const link = (el, type, color, pos, azimuth, birth) => {
    const heading = el.querySelector('h3, h2');
    const label = el.dataset.label || (heading ? heading.textContent.replace(/\s+/g, ' ').trim() : '');
    const accent = `rgb(${color.map((c) => Math.round(Math.min(1, c * 1.1) * 255)).join(',')})`;
    objects.push({ el, type, label, section: sectionName(el), accent, pos, azimuth, birth, soft: type !== 'present', fixed: false });
    curObj = objects.length;
  };
  const photosOf = (el) => [
    ...[...el.querySelectorAll('.photos [data-src]')].map((li) => ({ src: li.dataset.src, w: li.dataset.w, h: li.dataset.h })),
    ...(el.dataset.photo || '').split('|').map((p) => ({ src: p.trim() })).filter((p) => p.src),
  ];
  const linked = (type) => [...document.querySelectorAll(`[data-tree="${type}"]`)];

  let lightTimes = [];
  let photoJobs = [];
  const starEl = linked('star')[0];
  if (starEl) T_STAR = birthOf(starEl); else T_DONE += 1.2;

  const bulb = (x, y, z, birth, pal) => {
    lightTimes.push(birth);
    const c = BULBS[pal];
    add(x, y, z, pal, 1, 0, c[0], c[1], c[2], birth, LIGHT);
  };
  const ornaments = (blue, red, gold) => {
    const sets = [['ornament-blue', blue], ['ornament-red', red], ['ornament-gold', gold]]
      .map(([type, col]) => linked(type).map((el) => ({ el, type, col, birth: birthOf(el) })));
    const out = [];
    for (let i = 0; i < Math.max(...sets.map((set) => set.length)); i++) {
      for (const set of sets) if (set[i]) out.push(set[i]);
    }
    return out;
  };
  const card = (el, cx, cy, cz, face, lean, roll, azimuth) => {
    const w = 0.34, edge = 0.028, foot = 0.085, side = w - 2 * edge, ht = edge + side + foot;
    const cr = Math.cos(roll), sr = Math.sin(roll), cl = Math.cos(lean), sl = Math.sin(lean);
    const ox = Math.cos(face), oz = Math.sin(face), tx = -oz, tz = ox;
    const nrm = unit(ox * cl, sl + 0.25, oz * cl);
    const t0 = birthOf(el);
    link(el, 'polaroid', [0.93, 0.9, 0.84], [cx, cy, cz], azimuth, t0);
    const job = { src: (photosOf(el)[0] || {}).src, from: pts.length / STRIDE, uv: [] };
    const count = Math.round(36000 * w * ht);
    for (let k = 0; k < count; k++) {
      const u = rnd(), v = rnd();
      const lx = (u - 0.5) * w, ly = (0.5 - v) * ht;
      const pu = (u * w - edge) / side, pv = (v * ht - edge) / side;
      const inPhoto = pu >= 0 && pu <= 1 && pv >= 0 && pv <= 1;
      if (inPhoto !== k < count * 0.62) continue;
      const ax = lx * cr - ly * sr, ay = lx * sr + ly * cr;
      const col = inPhoto ? [0.2, 0.19, 0.18] : [0.93, 0.9, 0.84];
      if (inPhoto) job.uv.push(pu, pv);
      add(cx + tx * ax - ox * sl * ay, cy + cl * ay, cz + tz * ax - oz * sl * ay, nrm[0], nrm[1], nrm[2], col[0], col[1], col[2], t0, CARD);
    }
    photoJobs.push(job);
    curObj = 0;
  };
  const val = (v, ...args) => (typeof v === 'function' ? v(...args) : v);
  // a cylinder from p to q; col and birth may be functions of (s along, angle)
  const seg = (p, q, r, n, col, birth, kind = SOLID) => {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], ax = unit(...d);
    const ref = Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = unit(ax[1] * ref[2] - ax[2] * ref[1], ax[2] * ref[0] - ax[0] * ref[2], ax[0] * ref[1] - ax[1] * ref[0]);
    const v = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
    for (let i = 0; i < n; i++) {
      const s = rnd(), a = rnd() * TAU, c = Math.cos(a), sn = Math.sin(a), rr = val(r, s);
      const nx = u[0] * c + v[0] * sn, ny = u[1] * c + v[1] * sn, nz = u[2] * c + v[2] * sn;
      const k = val(col, s, a);
      add(p[0] + d[0] * s + nx * rr, p[1] + d[1] * s + ny * rr, p[2] + d[2] * s + nz * rr, nx, ny, nz, k[0], k[1], k[2], val(birth, s, a), kind);
    }
  };
  // an ellipsoid shell; col and birth may be functions of the unit direction
  const blob = (c, r, n, col, birth, kind = SOLID) => {
    for (const d of fib(n)) {
      const k = val(col, d);
      add(c[0] + d[0] * r[0], c[1] + d[1] * r[1], c[2] + d[2] * r[2], d[0], d[1], d[2], k[0], k[1], k[2], val(birth, d), kind);
    }
  };
  const fanCards = (snaps, bx, by, bz, ba) => snaps.forEach((el, i) => {
    const fan = i - (snaps.length - 1) / 2;
    // splayed like a hand of cards: bottoms together, tops apart, the middle one in front
    const cx = bx - Math.sin(ba) * fan * 0.2 - Math.cos(ba) * Math.abs(fan) * 0.08;
    const cz = bz + Math.cos(ba) * fan * 0.2 - Math.sin(ba) * Math.abs(fan) * 0.08;
    card(el, cx, by - 0.03 * Math.abs(fan), cz, ba + fan * 0.25, 0.2, -fan * 0.45, ba);
  });
  const basket = (ba, bd) => {
    const snaps = linked('polaroid');
    if (!snaps.length) return;
    const BH = 0.2, bx = bd * Math.cos(ba), bz = bd * Math.sin(ba);
    for (let i = 0; i < 6200; i++) {
      const v = rnd(), a = rnd() * TAU, rr = 0.2 + 0.08 * v;
      const weave = (Math.floor(v * 6) + Math.floor((a / TAU) * 30)) % 2 ? 1 : 0.7;
      const lip = v > 0.93 ? 1.25 : 1;
      add(bx + rr * Math.cos(a), v * BH, bz + rr * Math.sin(a), Math.cos(a), 0.25, Math.sin(a),
        0.62 * weave * lip, 0.44 * weave * lip, 0.24 * weave * lip, T_TRUNK + 0.5 + v * 0.5, SOLID);
    }
    fanCards(snaps, bx, BH + 0.1, bz, ba);
  };

  // ------------------------------------------------------------ winter
  function buildWinter() {
    // trunk
    for (let i = 0; i < 1400; i++) {
      const a = rnd() * TAU, y = rnd() * (Y0 + 0.15);
      const bark = 0.75 + 0.25 * Math.sin(y * 90 + a * 3);
      add(0.075 * Math.cos(a), y, 0.075 * Math.sin(a), Math.cos(a), 0, Math.sin(a),
        0.36 * bark, 0.22 * bark, 0.12 * bark, T_TRUNK + y * 0.8, SOLID);
    }

    // needles
    for (let br = 0; br < 520; br++) {
      const h = treeH();
      const a = rnd() * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const L = env(h), yb = Y0 + h * (Y1 - Y0);
      const n = Math.round(26 + 95 * L);
      for (let i = 0; i < n; i++) {
        const s = Math.pow(rnd(), 0.6);
        const side = gauss() * 0.05 * (0.35 + s) * (0.4 + L);
        const rad = s * L + gauss() * 0.02;
        const y = yb + 0.1 * L * s - 0.3 * L * s * s + gauss() * 0.025;
        const x = rad * ca - side * sa, z = rad * sa + side * ca;
        const nrm = unit(ca * 0.75 + gauss() * 0.3, 0.55 + gauss() * 0.3, sa * 0.75 + gauss() * 0.3);
        const birth = T_TREE + TREE_DUR * h + gauss() * 0.05;
        if (s > 0.5 && rnd() < 0.035 * s) {
          add(x, y, z, 0, 1, 0, 0.96, 0.93, 0.88, birth, NEEDLE);
          continue;
        }
        const ao = 0.35 + 0.65 * Math.pow(s, 1.3);
        const tone = ao * uni(0.75, 1.1);
        const tip = Math.pow(rnd(), 3) * 0.6;
        add(x, y, z, nrm[0], nrm[1], nrm[2],
          (0.09 + 0.3 * tip) * tone, (0.46 + 0.3 * tip) * tone, (0.31 + 0.12 * tip) * tone,
          birth, NEEDLE);
      }
    }

    // inner cone (occluder)
    for (let i = 0; i < 16000; i++) {
      const h = treeH(), a = rnd() * TAU, rad = 0.6 * env(h) * Math.sqrt(uni(0.5, 1));
      add(rad * Math.cos(a), Y0 + h * (Y1 - Y0) - 0.06, rad * Math.sin(a), 0, 1, 0,
        0, 0, 0, T_TREE + TREE_DUR * h, OCC);
    }

    // lights
    for (let strand = 0; strand < 2; strand++) {
      const dir = strand ? -1 : 1;
      for (let i = 0; i < 75; i++) {
        const u = (i + 0.5) / 75, h = 0.05 + 0.82 * u, L = env(h);
        const ag = dir * TAU * 2.7 * u + strand * 2.1;
        const sag = -0.05 * Math.abs(Math.sin(ag * 2.5));
        bulb(0.96 * L * Math.cos(ag), Y0 + h * (Y1 - Y0) - 0.17 * L + sag, 0.96 * L * Math.sin(ag),
          T_GARLAND + GARLAND_DUR * (0.5 * strand + 0.5 * u), (i + strand * 3) % STRAND);
      }
    }
    for (let i = 0; i < 20; i++) {
      const h = uni(0.05, 0.9), a = rnd() * TAU, L = env(h) * 0.9;
      bulb(L * Math.cos(a), Y0 + h * (Y1 - Y0) - 0.15 * L, L * Math.sin(a), T_GARLAND + rnd() * GARLAND_DUR, 5);
    }
    // ornaments
    const orns = ornaments([0.3, 0.52, 0.95], [0.86, 0.1, 0.12], [0.95, 0.68, 0.18]);
    const taken = [];
    orns.forEach((orn, k) => {
      const h = 0.78 - 0.68 * ((k + 0.5) / orns.length), a = k * 2.39996 + 0.4;
      const L = env(h), rad = 0.072 + 0.04 * (1 - h);
      const cx = 0.97 * L * Math.cos(a), cz = 0.97 * L * Math.sin(a);
      const cy = Y0 + h * (Y1 - Y0) - 0.2 * L - rad * 0.6;
      taken.push([h, a]);
      link(orn.el, orn.type, orn.col, [cx, cy, cz], a, orn.birth);
      for (const d of fib(Math.round(260 + 5200 * rad))) {
        add(cx + d[0] * rad, cy + d[1] * rad, cz + d[2] * rad, d[0], d[1], d[2],
          orn.col[0], orn.col[1], orn.col[2], orn.birth, SOLID);
      }
      curObj = 0;
    });

    // polaroids
    linked('polaroid').forEach((el, i) => {
      const hung = linked('polaroid').length;
      const level = hung > 1 ? 0.58 - (0.34 * i) / (hung - 1) : 0.45;
      let h = level, a = 0, room = -1;
      for (let hh = level - 0.03; hh <= level + 0.031; hh += 0.03) {
        for (let aa = 0; aa < TAU; aa += 0.1) {
          let near = Infinity;
          for (const [th, ta] of taken) {
            const da = Math.abs(((aa - ta) % TAU + TAU * 1.5) % TAU - Math.PI);
            near = Math.min(near, Math.hypot((hh - th) * (Y1 - Y0), da * env((hh + th) / 2)));
          }
          if (near > room) { room = near; h = hh; a = aa; }
        }
      }
      taken.push([h, a]);
      const rad = 0.97 * env(h) + 0.05;
      card(el, rad * Math.cos(a), Y0 + h * (Y1 - Y0) - 0.12, rad * Math.sin(a), a, 0.44, i % 2 ? -0.2 : 0.17, a);
    });

    // star
    if (starEl) link(starEl, 'star', [1.0, 0.82, 0.3], [0, STAR_Y, 0], null, T_STAR);
    for (const d of fib(420)) {
      const r = 0.075;
      add(d[0] * r, STAR_Y + d[1] * r, d[2] * r, d[0], d[1], d[2], 1.0, 0.82, 0.3, T_STAR, STAR);
    }
    curObj = 0;

    // presents
    const WRAP = [
      { w: 0.38, h: 0.29, d: 0.32, c: [0.82, 0.1, 0.1], rb: [0.95, 0.75, 0.25] },
      { w: 0.34, h: 0.22, d: 0.28, c: [0.14, 0.3, 0.85], rb: [0.95, 0.78, 0.3] },
      { w: 0.28, h: 0.19, d: 0.28, c: [0.9, 0.9, 0.94], rb: [0.85, 0.1, 0.12] },
      { w: 0.26, h: 0.24, d: 0.26, c: [0.9, 0.66, 0.16], rb: [0.8, 0.1, 0.1] },
      { w: 0.28, h: 0.34, d: 0.26, c: [0.5, 0.06, 0.4], rb: [0.92, 0.92, 0.95] },
      { w: 0.24, h: 0.17, d: 0.24, c: [0.1, 0.55, 0.3], rb: [0.9, 0.2, 0.2] },
    ];
    const presents = linked('present');
    presents.forEach((el, gi) => {
      const gf = WRAP[gi % WRAP.length];
      const a = 3.9 + (gi * TAU) / presents.length + uni(-0.15, 0.15);
      const dist = 1.02 + uni(-0.04, 0.06);
      const px = dist * Math.cos(a), pz = dist * Math.sin(a);
      const rot = a + uni(-0.5, 0.5), cr = Math.cos(rot), sr = Math.sin(rot);
      const t0 = birthOf(el);
      link(el, 'present', gf.c, [px, gf.h / 2, pz], a, t0);
      const put = (lx, ly, lz, nx, ny, nz, col) => {
        add(px + lx * cr - lz * sr, ly, pz + lx * sr + lz * cr,
          nx * cr - nz * sr, ny, nx * sr + nz * cr, col[0], col[1], col[2],
          t0 + 0.35 * (ly / gf.h), SOLID);
      };
      const ribbon = (u, v) => (Math.abs(u - 0.5) < 0.085 || Math.abs(v - 0.5) < 0.085 ? gf.rb : gf.c);
      const dens = 9000;
      for (let i = 0; i < dens * gf.w * gf.d; i++) {
        const u = rnd(), v = rnd();
        put((u - 0.5) * gf.w, gf.h, (v - 0.5) * gf.d, 0, 1, 0, ribbon(u, v));
      }
      for (let s = 0; s < 4; s++) {
        const alongX = s < 2, sign = s % 2 ? 1 : -1;
        const span = alongX ? gf.w : gf.d;
        for (let i = 0; i < dens * span * gf.h; i++) {
          const u = rnd(), v = rnd();
          const col = Math.abs(u - 0.5) < 0.085 ? gf.rb : gf.c;
          if (alongX) put((u - 0.5) * gf.w, v * gf.h, sign * gf.d / 2, 0, 0, sign, col);
          else put(sign * gf.w / 2, v * gf.h, (u - 0.5) * gf.d, sign, 0, 0, col);
        }
      }
      for (const side of [-1, 1]) {
        for (const d of fib(90)) {
          put(side * 0.035 + d[0] * 0.035, gf.h + 0.02 + d[1] * 0.022, d[2] * 0.03, d[0], d[1], d[2], gf.rb);
        }
      }
      curObj = 0;
    });
  }

  // ------------------------------------------------------------ summer
  function buildSummer() {
    const TOP = 2.08, RIM_Y = 1.62, RIM_R = 1.15, PANELS = 8;
    const dome = (u, a) => TOP - (TOP - RIM_Y) * Math.pow(u, 1.6)
      - 0.05 * u * u * u * Math.abs(Math.sin((PANELS / 2) * a));

    // pole
    for (let i = 0; i < 1500; i++) {
      const a = rnd() * TAU, y = rnd() * TOP;
      add(0.035 * Math.cos(a), y, 0.035 * Math.sin(a), Math.cos(a), 0, Math.sin(a),
        0.8, 0.74, 0.62, T_TRUNK + (y / TOP) * 1.3, SOLID);
    }

    // canopy
    for (let i = 0; i < 34000; i++) {
      const u = Math.sqrt(rnd()), a = rnd() * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const stripe = Math.floor((a / TAU) * PANELS) % 2;
      const tone = uni(0.82, 1.05) * (0.8 + 0.2 * u);
      const col = stripe ? [0.58, 0.2, 0.15] : [0.58, 0.55, 0.48];
      const nrm = unit(ca * (0.25 + 0.5 * u) + gauss() * 0.12, 0.85 + gauss() * 0.12, sa * (0.25 + 0.5 * u) + gauss() * 0.12);
      add(RIM_R * u * ca, dome(u, a) + gauss() * 0.004, RIM_R * u * sa, nrm[0], nrm[1], nrm[2],
        col[0] * tone, col[1] * tone, col[2] * tone, T_TREE + 1.1 + (TREE_DUR - 1.1) * u + gauss() * 0.04, NEEDLE);
    }
    for (let i = 0; i < 14000; i++) {
      const u = Math.sqrt(rnd()), a = rnd() * TAU;
      add(RIM_R * 0.98 * u * Math.cos(a), dome(u, a) - 0.035, RIM_R * 0.98 * u * Math.sin(a), 0, 1, 0,
        0, 0, 0, T_TREE + 1.1 + (TREE_DUR - 1.1) * u, OCC);
    }

    // lights
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * TAU;
      bulb(RIM_R * Math.cos(a), dome(1, a) - 0.035, RIM_R * Math.sin(a), T_GARLAND + GARLAND_DUR * 0.6 * (i / 56), i % STRAND);
    }
    for (let rib = 0; rib < PANELS; rib++) {
      for (let j = 1; j <= 4; j++) {
        const a = (rib * TAU) / PANELS, u = j / 5;
        bulb(RIM_R * u * Math.cos(a), dome(u, a) + 0.03, RIM_R * u * Math.sin(a),
          T_GARLAND + GARLAND_DUR * (0.4 + 0.6 * rnd()), (rib + j) % STRAND);
      }
    }

    // bunting
    const orns = ornaments([0.5, 0.8, 1.0], [0.95, 0.25, 0.22], [1.0, 0.8, 0.25]);
    orns.forEach((orn, k) => {
      const a = ((k + 0.5) / orns.length) * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const wide = 0.24, tall = 0.3;
      const top = dome(1, a) - 0.03, cx = RIM_R * ca, cz = RIM_R * sa;
      link(orn.el, orn.type, orn.col, [cx, top - tall * 0.38, cz], a, orn.birth);
      for (let i = 0; i < 1500; i++) {
        const v = rnd(), u = (rnd() - 0.5) * (1 - v);
        const flare = 0.05 * v;
        const hem = v < 0.09 ? 1.25 : 1;
        add(cx - sa * u * wide + ca * flare, top - v * tall, cz + ca * u * wide + sa * flare, ca, 0.35, sa,
          Math.min(1, orn.col[0] * hem), Math.min(1, orn.col[1] * hem), Math.min(1, orn.col[2] * hem), orn.birth, SOLID);
      }
      curObj = 0;
    });

    // beach balls
    const BALLS = [[0.95, 0.3, 0.24], [0.35, 0.75, 1.0], [1.0, 0.78, 0.2], [0.3, 0.8, 0.55]];
    const white = [0.96, 0.95, 0.92];
    const balls = linked('present');
    balls.forEach((el, gi) => {
      const a = 3.9 + (gi * TAU) / balls.length + uni(-0.15, 0.15);
      const dist = 1.2 + uni(-0.05, 0.08), r = 0.2 - 0.025 * (gi % 3);
      const px = dist * Math.cos(a), pz = dist * Math.sin(a), turn = rnd() * TAU;
      const col = BALLS[gi % BALLS.length], t0 = birthOf(el);
      link(el, 'present', col, [px, r, pz], a, t0);
      for (const d of fib(2600)) {
        const wedge = Math.floor(((Math.atan2(d[2], d[0]) + turn + TAU * 2) % TAU) / (TAU / 6)) % 2;
        const c = Math.abs(d[1]) > 0.94 || wedge ? white : col;
        add(px + d[0] * r, r + d[1] * r, pz + d[2] * r, d[0], d[1], d[2], c[0], c[1], c[2],
          t0 + 0.35 * ((d[1] + 1) / 2), SOLID);
      }
      curObj = 0;
    });

    // basket
    basket(3.9 + TAU / (2 * Math.max(1, balls.length)), 0.8);

    // sun
    const sunAt = [-1.02, 2.42, 0], core = 0.15;
    if (starEl) {
      link(starEl, 'star', [1.0, 0.8, 0.3], sunAt, null, T_STAR);
      objects[objects.length - 1].fixed = true;
    }
    for (const d of fib(900)) {
      add(sunAt[0] + d[0] * core, sunAt[1] + d[1] * core, sunAt[2] + d[2] * core, d[0], d[1], d[2], 1.0, 0.82, 0.3, T_STAR, SUN);
    }
    for (let ray = 0; ray < 12; ray++) {
      const a = (ray / 12) * TAU, reach = ray % 2 ? 0.1 : 0.17;
      for (let i = 0; i < 46; i++) {
        const r = core + 0.06 + reach * rnd(), off = gauss() * 0.008;
        add(sunAt[0] + r * Math.cos(a) - off * Math.sin(a), sunAt[1] + r * Math.sin(a) + off * Math.cos(a), sunAt[2],
          0, 0, -1, 1.0, 0.74, 0.26, T_STAR + 0.25, RAY);
      }
    }
    curObj = 0;
  }

  // ------------------------------------------------------------ spring
  function buildSpring() {
    const C = [0, 1.66, 0], RX = 1.0, RY = 0.62;
    const lumps = Array.from({ length: 12 }, () => unit(gauss(), gauss() * 0.6 + 0.25, gauss()));
    const shell = (d) => 0.84 + 0.2 * Math.max(...lumps.map((L) => Math.pow(Math.max(0, d[0] * L[0] + d[1] * L[1] + d[2] * L[2]), 8)));
    const at = (d, k) => [C[0] + d[0] * RX * k, C[1] + d[1] * RY * k, C[2] + d[2] * RX * k];
    const bloomAt = (y) => T_TREE + 0.5 + (TREE_DUR - 0.5) * clamp((y - 1.0) / (C[1] + RY - 1.0), 0, 1);
    const dir = () => unit(gauss(), gauss(), gauss());
    const bark = (s, a) => { const b = 0.75 + 0.25 * Math.sin(s * 70 + a * 3); return [0.3 * b, 0.19 * b, 0.13 * b]; };

    // trunk and limbs
    seg([0, 0, 0], [0.04, 1.1, 0], (s) => 0.095 - 0.03 * s, 1800, bark, (s) => T_TRUNK + s * 0.9);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.39996 + 0.3, from = [0.03, 0.85 + 0.05 * i, 0];
      const d = unit(Math.cos(a), 0.9, Math.sin(a)), to = at(d, shell(d) * 0.75);
      seg(from, to, (s) => 0.045 - 0.02 * s, 700, bark, (s) => T_TREE + 0.5 * s);
    }

    // blossom
    for (let i = 0; i < 30000; i++) {
      const d = dir(), s = Math.pow(rnd(), 0.35), p = at(d, shell(d) * s);
      const nrm = unit(d[0] + gauss() * 0.35, d[1] + 0.3 + gauss() * 0.35, d[2] + gauss() * 0.35);
      const ao = (0.45 + 0.55 * Math.pow(s, 1.5)) * uni(0.85, 1.05), pick = rnd();
      const col = pick < 0.08 ? [1, 0.93, 0.95] : pick < 0.35 ? [0.86, 0.3, 0.52] : [1, 0.56, 0.72];
      add(p[0], p[1], p[2], nrm[0], nrm[1], nrm[2], col[0] * ao, col[1] * ao, col[2] * ao, bloomAt(p[1]) + gauss() * 0.06, NEEDLE);
    }
    for (let i = 0; i < 12000; i++) {
      const d = dir(), p = at(d, shell(d) * uni(0.45, 0.78));
      add(p[0], p[1], p[2], 0, 1, 0, 0, 0, 0, bloomAt(p[1]), OCC);
    }

    // fireflies
    for (let i = 0; i < 44; i++) {
      const d = dir(), p = i < 30 ? at(d, shell(d) * uni(1.04, 1.25)) : [uni(-1.2, 1.2), uni(0.25, 1.05), uni(-1.2, 1.2)];
      bulb(p[0], p[1], p[2], T_GARLAND + rnd() * GARLAND_DUR, FIREFLY);
    }

    // tanzaku: paper wish strips tied to the branches
    const PAPER = [[1, 0.62, 0.7], [0.98, 0.88, 0.5], [0.62, 0.8, 1], [0.7, 0.92, 0.7], [0.98, 0.95, 0.9]];
    const orns = ornaments();
    orns.forEach((orn, k) => {
      const a = k * 2.39996 + 0.4, d = unit(Math.cos(a), -0.15 - 0.45 * ((k + 0.5) / orns.length), Math.sin(a));
      const top = at(d, shell(d) * 0.98), paper = PAPER[k % PAPER.length];
      const SW = 0.085, SH = 0.3, y0 = top[1] - 0.06, yaw = a + uni(-0.5, 0.5);
      const tx = -Math.sin(yaw), tz = Math.cos(yaw), lean = uni(-0.04, 0.04);
      link(orn.el, orn.type, paper, [top[0], y0 - SH / 2, top[2]], a, orn.birth);
      seg(top, [top[0], y0, top[2]], 0.004, 40, [0.3, 0.25, 0.2], orn.birth);
      for (let i = 0; i < 1400; i++) {
        const u = rnd() - 0.5, v = rnd(), sideOut = i % 2 ? 1 : -1;
        add(top[0] + tx * u * SW + lean * v, y0 - v * SH, top[2] + tz * u * SW,
          sideOut * Math.cos(yaw), 0.2, sideOut * Math.sin(yaw), paper[0], paper[1], paper[2], orn.birth, SOLID);
      }
      curObj = 0;
    });

    // flower pots
    const TULIPS = [[0.95, 0.25, 0.3], [1, 0.8, 0.25], [0.85, 0.45, 0.85], [1, 0.55, 0.3]];
    const pots = linked('present');
    pots.forEach((el, gi) => {
      const a = 3.9 + (gi * TAU) / pots.length + uni(-0.15, 0.15), dist = 1.15 + uni(-0.04, 0.06);
      const px = dist * Math.cos(a), pz = dist * Math.sin(a), t0 = birthOf(el), PH = 0.18, col = TULIPS[gi % TULIPS.length];
      const when = (y) => t0 + 0.35 * clamp(y / 0.45, 0, 1);
      link(el, 'present', col, [px, 0.2, pz], a, t0);
      seg([px, 0, pz], [px, PH, pz], (s) => 0.1 + 0.04 * s, 1400, (s) => (s > 0.82 ? [0.82, 0.46, 0.3] : [0.68, 0.33, 0.2]), (s) => when(s * PH));
      for (let i = 0; i < 260; i++) {
        const rr = 0.13 * Math.sqrt(rnd()), aa = rnd() * TAU;
        add(px + rr * Math.cos(aa), PH - 0.01, pz + rr * Math.sin(aa), 0, 1, 0, 0.24, 0.16, 0.1, when(PH), SOLID);
      }
      for (let f = 0; f < 3; f++) {
        const fa = a + f * 2.1, off = 0.05, hx = px + off * Math.cos(fa), hz = pz + off * Math.sin(fa), top = 0.33 + 0.05 * f;
        seg([hx, PH, hz], [hx, top, hz], 0.008, 90, [0.3, 0.6, 0.25], (s) => when(PH + s * (top - PH)));
        blob([hx, top + 0.04, hz], [0.04, 0.055, 0.04], 260, (n) => (n[1] > 0.7 ? col.map((c) => c * 0.7) : col), when(top));
      }
      curObj = 0;
    });

    // picnic basket
    basket(3.9 + TAU / (2 * Math.max(1, pots.length)), 0.82);

    // bird
    const by = C[1] + RY * shell([0, 1, 0]) * 0.97;
    if (starEl) link(starEl, 'star', [1.0, 0.62, 0.35], [0, by + 0.08, 0], null, T_STAR);
    const brown = [0.55, 0.38, 0.26], breast = [1, 0.52, 0.28];
    blob([0, by + 0.08, 0], [0.09, 0.065, 0.065], 700, (n) => (n[0] > 0.2 && n[1] < 0.4 ? breast : brown), T_STAR, STAR);
    blob([0.08, by + 0.14, 0], [0.045, 0.045, 0.045], 260, (n) => (n[0] > 0.3 && n[1] < 0 ? breast : brown), T_STAR, STAR);
    seg([0.12, by + 0.14, 0], [0.16, by + 0.135, 0], 0.01, 40, [1, 0.8, 0.3], T_STAR, STAR);
    seg([-0.07, by + 0.09, 0], [-0.17, by + 0.13, 0], (s) => 0.02 + 0.01 * s, 160, brown, T_STAR, STAR);
    curObj = 0;
  }

  // ------------------------------------------------------------ autumn
  function buildAutumn() {
    const ARM_Y = 1.42, HEAD_Y = 1.76;
    const grow = (y) => T_TREE + TREE_DUR * 0.9 * clamp(y / 2.1, 0, 1) + gauss() * 0.04;
    const plaid = (y, a) => {
      const line = Math.abs(((y * 16) % 1) - 0.5) < 0.12 || Math.abs((((a / TAU) * 10) % 1) - 0.5) < 0.12;
      const t = uni(0.85, 1.05);
      return line ? [0.15 * t, 0.12 * t, 0.1 * t] : [0.66 * t, 0.2 * t, 0.13 * t];
    };
    const straw = (x, y, z, n, spread) => {
      for (let i = 0; i < n; i++) {
        const d = unit(gauss() * spread[0], gauss() * spread[1] - (spread[1] > spread[0] ? 0.6 : 0), gauss() * spread[2]);
        const l = uni(0.02, 0.1), tone = uni(0.75, 1.05);
        add(x + d[0] * l, y + d[1] * l, z + d[2] * l, d[0], 0.6, d[2], 0.92 * tone, 0.76 * tone, 0.38 * tone, grow(y), NEEDLE);
      }
    };

    // post and crossbar
    const wood = (s, a) => { const b = 0.75 + 0.25 * Math.sin(s * 60 + a * 3); return [0.42 * b, 0.29 * b, 0.17 * b]; };
    seg([0, 0, 0], [0, HEAD_Y, 0], 0.04, 1300, wood, (s) => T_TRUNK + s * 1.2);
    seg([-0.66, ARM_Y, 0], [0.66, ARM_Y, 0], 0.032, 900, wood, T_TRUNK + 1.2);

    // legs, coat, sleeves
    for (const side of [-1, 1]) {
      seg([side * 0.09, 0.4, 0], [side * 0.1, 0.98, 0], 0.07, 1600, (s, a) => {
        const t = uni(0.85, 1.05), patch = side > 0 && s > 0.35 && s < 0.55 && Math.cos(a) < -0.2;
        return patch ? [0.62 * t, 0.5 * t, 0.3 * t] : [0.27 * t, 0.34 * t, 0.48 * t];
      }, (s) => grow(0.4 + s * 0.58));
      straw(side * 0.09, 0.4, 0, 260, [0.7, 1.2, 0.7]);
      seg([side * 0.14, ARM_Y, 0], [side * 0.6, ARM_Y - 0.03, 0], 0.065, 2200, (s, a) => plaid(s * 0.5, a), (s) => grow(ARM_Y) + 0.3 * s);
      straw(side * 0.66, ARM_Y - 0.03, 0, 220, [1.4, 0.6, 0.6]);
    }
    seg([0, 0.92, 0], [0, 1.5, 0], (s) => 0.19 - 0.03 * s, 6000, (s, a) => plaid(s * 0.6, a), (s) => grow(0.92 + s * 0.58));
    blob([0, 1.5, 0], [0.18, 0.06, 0.16], 900, (n) => plaid(n[0], n[2] * 3), grow(1.5));
    for (let i = 0; i < 9000; i++) {
      const y = uni(0.95, 1.5), rr = 0.15 * Math.sqrt(rnd()), a = rnd() * TAU;
      add(rr * Math.cos(a), y, rr * Math.sin(a), 0, 1, 0, 0, 0, 0, grow(y), OCC);
    }

    // pumpkin head and hat
    const headR = [0.2, 0.165, 0.2];
    const ribbed = (n, base) => { const t = 0.7 + 0.3 * Math.abs(Math.cos(4 * Math.atan2(n[2], n[0]))); return base.map((c) => c * t); };
    blob([0, HEAD_Y, 0], headR, 2600, (n) => ribbed(n, [0.95, 0.5, 0.12]), grow(HEAD_Y));
    const hatY = HEAD_Y + 0.12, felt = [0.33, 0.24, 0.15];
    for (let i = 0; i < 1600; i++) {
      const rr = 0.3 * Math.sqrt(uni(0.05, 1)), a = rnd() * TAU;
      add(rr * Math.cos(a), hatY, rr * Math.sin(a), 0, 1, 0, felt[0], felt[1], felt[2], grow(hatY), SOLID);
    }
    seg([0, hatY, 0], [0, hatY + 0.22, 0], (s) => 0.145 - 0.03 * s, 1500, (s) => (s < 0.25 ? [0.62, 0.2, 0.12] : felt), grow(hatY + 0.1));
    blob([0, hatY + 0.22, 0], [0.115, 0.02, 0.115], 300, felt, grow(hatY + 0.2));

    // jack-o'-lantern face, lit at the end
    if (starEl) link(starEl, 'star', [1.0, 0.75, 0.3], [0, HEAD_Y, 0], null, T_STAR);
    const carved = (x, y) => {
      const eye = (cx) => y > 0.15 && y < 0.42 && Math.abs(x - cx) < 0.12 * (0.42 - y) / 0.27;
      const mouth = y > -0.5 && y < -0.24 && Math.abs(x) < 0.45 && !(y > -0.3 && Math.abs(((x + 0.55) / 0.22) % 1 - 0.5) < 0.22);
      return eye(-0.34) || eye(0.34) || mouth;
    };
    for (const d of fib(5200)) {
      if (d[2] > -0.45 || !carved(d[0], d[1])) continue;
      add(d[0] * headR[0] * 1.01, HEAD_Y + d[1] * headR[1] * 1.01, d[2] * headR[2] * 1.01, d[0], d[1], d[2], 1, 0.86, 0.38, T_STAR, STAR);
    }
    curObj = 0;

    // crows, scattered: a few perched, the rest on the ground
    const hatTop = HEAD_Y + 0.12;
    const SPOTS = [
      [-0.5, ARM_Y + 0.12, 0.02, 0.5], [0.22, hatTop + 0.08, 0.04, -0.9], [0.42, ARM_Y + 0.12, -0.02, 2.6],
      [0.31, 0.07, 0.39, 0.3], [-0.45, 0.07, 0.21, -1.2], [-0.2, 0.07, -0.46, 2.0],
      [0.39, 0.07, -0.32, -2.4], [0.05, 0.07, 0.55, 3.0], [-0.5, 0.07, -0.15, 1.1],
    ];
    const ink = [0.24, 0.24, 0.3], beak = [0.55, 0.48, 0.3];
    linked('ornament-red').map((el) => ({ el, type: 'ornament-red', birth: birthOf(el) })).forEach((orn, k) => {
      const [x, y, z, yaw] = SPOTS[k] || [0.55 * Math.cos(k * 2.39996), 0.07, 0.55 * Math.sin(k * 2.39996), k];
      const f = [-Math.sin(yaw), 0, -Math.cos(yaw)], at = (ahead, up) => [x + f[0] * ahead, y + up, z + f[2] * ahead];
      const head = at(0.085, 0.06);
      link(orn.el, orn.type, [0.95, 0.62, 0.3], [x, y, z], Math.atan2(z, x), orn.birth);
      seg(at(-0.09, 0.01), at(0.07, 0), (s) => 0.07 * Math.sin(Math.PI * (0.12 + 0.8 * s)), 900, ink, orn.birth);
      blob(head, [0.045, 0.045, 0.045], 260, ink, orn.birth);
      seg([head[0] + f[0] * 0.04, head[1], head[2] + f[2] * 0.04], [head[0] + f[0] * 0.095, head[1] - 0.01, head[2] + f[2] * 0.095], 0.012, 40, beak, orn.birth);
      seg(at(-0.08, 0), at(-0.19, -0.05), (s) => 0.02 + 0.012 * s, 140, ink.map((c) => c * 0.8), orn.birth);
      curObj = 0;
    });

    // maple leaves pinned to the coat for the wins
    const MAPLE = [[1, 0.62, 0.15], [1, 0.82, 0.28], [1, 0.45, 0.14]];
    linked('ornament-gold').forEach((el, k) => {
      const phi = -Math.PI / 2 + (k - 1) * 0.55, ly = 1.32 - 0.16 * k, rc = 0.19 - 0.03 * ((ly - 0.92) / 0.58) + 0.012;
      const ox = Math.cos(phi), oz = Math.sin(phi), tx = -oz, tz = ox, t0 = birthOf(el), col = MAPLE[k % MAPLE.length];
      link(el, 'ornament-gold', col, [rc * ox, ly, rc * oz], phi, t0);
      for (let i = 0; i < 1500; i++) {
        const th = rnd() * TAU, rr = Math.sqrt(rnd()) * 0.12 * (0.55 + 0.45 * Math.abs(Math.cos(2.5 * th)));
        const u = rr * Math.cos(th + 0.3), v = rr * Math.sin(th + 0.3), vein = Math.abs(Math.sin(2.5 * th)) < 0.08 ? 0.7 : 1;
        add(rc * ox + tx * u, ly + v, rc * oz + tz * u, ox, 0.1, oz, col[0] * vein, col[1] * vein, col[2] * vein, t0, SOLID);
      }
      curObj = 0;
    });

    // string lights on a short fence behind
    const FENCE = 5, FR = 1.32, posts = [];
    for (let i = 0; i < FENCE; i++) {
      const a = Math.PI * (0.18 + (0.64 * i) / (FENCE - 1)), p = [FR * Math.cos(a), 0, FR * Math.sin(a)];
      posts.push(p);
      seg(p, [p[0], 0.5, p[2]], 0.026, 260, wood, T_TRUNK + 0.6);
      if (i) seg([posts[i - 1][0], 0.4, posts[i - 1][2]], [p[0], 0.4, p[2]], 0.016, 260, wood, T_TRUNK + 0.7);
    }
    // an owl on a fence post for school
    linked('ornament-blue').forEach((el, k) => {
      const p = posts[(1 + k * 2) % FENCE], t0 = birthOf(el), yaw = Math.atan2(-p[2], -p[0]);
      const f = [Math.cos(yaw), Math.sin(yaw)], side = [-f[1], f[0]], by = 0.6;
      const feather = [0.5, 0.4, 0.3], pale = [0.85, 0.78, 0.62];
      link(el, 'ornament-blue', [0.95, 0.85, 0.5], [p[0], by + 0.08, p[2]], Math.atan2(p[2], p[0]), t0);
      blob([p[0], by, p[2]], [0.075, 0.095, 0.075], 900, (n) => (n[0] * f[0] + n[2] * f[1] > 0.5 ? pale : feather), t0);
      blob([p[0], by + 0.13, p[2]], [0.065, 0.06, 0.065], 600, feather, t0);
      for (const sd of [-1, 1]) {
        const ex = p[0] + f[0] * 0.05 + side[0] * sd * 0.028, ez = p[2] + f[1] * 0.05 + side[1] * sd * 0.028;
        blob([ex, by + 0.135, ez], [0.022, 0.022, 0.022], 90, [1, 0.85, 0.3], t0, STAR);
        seg([p[0] + side[0] * sd * 0.04, by + 0.17, p[2] + side[1] * sd * 0.04], [p[0] + side[0] * sd * 0.055, by + 0.22, p[2] + side[1] * sd * 0.055], 0.012, 40, feather, t0);
      }
      curObj = 0;
    });
    for (let i = 1, n = 0; i < FENCE; i++) {
      const p = posts[i - 1], q = posts[i];
      for (let j = 0; j < 7; j++, n++) {
        const u = (j + 0.5) / 7;
        bulb(p[0] + (q[0] - p[0]) * u, 0.5 - 0.09 * Math.sin(Math.PI * u), p[2] + (q[2] - p[2]) * u,
          T_GARLAND + GARLAND_DUR * (n / 28), n % 2 ? CANDLE : 5);
      }
    }

    // pumpkins
    const patch = linked('present');
    patch.forEach((el, gi) => {
      const a = 3.9 + (gi * TAU) / patch.length + uni(-0.15, 0.15), dist = 0.98 + uni(-0.04, 0.06);
      const r = 0.27 - 0.04 * (gi % 3), px = dist * Math.cos(a), pz = dist * Math.sin(a), t0 = birthOf(el);
      const col = gi % 3 === 2 ? [0.95, 0.8, 0.55] : [0.95, 0.48, 0.1];
      link(el, 'present', col, [px, r * 0.75, pz], a, t0);
      blob([px, r * 0.75, pz], [r, r * 0.75, r], 3200, (n) => ribbed(n, col), (n) => t0 + 0.35 * ((n[1] + 1) / 2));
      seg([px, r * 1.45, pz], [px + 0.03, r * 1.45 + 0.09, pz], 0.022, 80, [0.32, 0.4, 0.18], t0 + 0.35);
      curObj = 0;
    });

    // hay bale with the polaroids
    const snaps = linked('polaroid');
    if (snaps.length) {
      const ba = 3.9 + TAU / (2 * Math.max(1, patch.length)), bd = 0.82, bx = bd * Math.cos(ba), bz = bd * Math.sin(ba);
      const W2 = 0.3, D2 = 0.18, BH = 0.26, ca = Math.cos(ba), sa = Math.sin(ba);
      const hay = (u, v) => {
        const twine = Math.abs(u - 0.3) < 0.03 || Math.abs(u - 0.7) < 0.03, t = uni(0.7, 1.05);
        return twine ? [0.45 * t, 0.32 * t, 0.18 * t] : [0.86 * t, 0.7 * t, 0.36 * t];
      };
      const put = (lx, ly, lz, nx, ny, nz, col) => add(bx + lx * -sa + lz * ca, ly, bz + lx * ca + lz * sa,
        nx * -sa + nz * ca, ny, nx * ca + nz * sa, col[0], col[1], col[2], T_TRUNK + 0.5 + (ly / BH) * 0.5, NEEDLE);
      for (let i = 0; i < 5200; i++) {
        const u = rnd(), v = rnd(), face = i % 5;
        if (face === 0) put((u - 0.5) * 2 * W2, BH, (v - 0.5) * 2 * D2, 0, 1, 0, hay(u, v));
        else if (face < 3) put((u - 0.5) * 2 * W2, v * BH, face === 1 ? -D2 : D2, 0, 0, face === 1 ? -1 : 1, hay(u, v));
        else put(face === 3 ? -W2 : W2, v * BH, (u - 0.5) * 2 * D2, face === 3 ? -1 : 1, 0, 0, hay(0.5, v));
      }
      fanCards(snaps, bx, BH + 0.1, bz, ba);
    }
  }

  const make = (builder) => {
    pts.length = 0; objects = []; lightTimes = []; photoJobs = []; curObj = 0;
    builder();
    lightTimes.sort((a, b) => a - b);
    const scene = { P: new Float32Array(pts), N: pts.length / STRIDE, objects, lightTimes, jobs: photoJobs };
    pts.length = 0;
    return scene;
  };
  const builders = { spring: buildSpring, summer: buildSummer, autumn: buildAutumn, winter: buildWinter };
  const scenes = {};
  let P = new Float32Array(0), N = 0;
  let season = 'winter';
  // particles: share of flakes shown, speed, direction, sway, colours; ground: density and tint
  const LOOK = {
    winter: { every: 1, speed: 1, up: false, sway: 0.006, cols: ['244,236,222'], dens: 1 },
    spring: { every: 2, speed: 0.4, up: false, sway: 0.03, cols: ['255,196,214', '255,226,236', '250,170,196'], dens: 1.5, ground: [120, 196, 112], fleck: [255, 196, 214] },
    summer: { every: 3, speed: 0.35, up: true, sway: 0.006, cols: ['255,232,170'], dens: 1.35, ground: [246, 214, 150] },
    autumn: { every: 2, speed: 0.5, up: false, sway: 0.04, cols: ['236,120,48', '214,64,40', '240,180,60'], dens: 1.3, ground: [196, 158, 96], fleck: [222, 96, 44] },
  };
  const THEME_COLOR = { spring: '#1f3326', summer: '#2b3dc3', autumn: '#2e1a2b', winter: '#2a1b12' };

  const sceneFor = (name) => scenes[name] || (scenes[name] = paint(make(builders[name])));
  function paint(scene) {
    for (const job of scene.jobs) paintJob(scene, job);
    return scene;
  }
  function paintJob(scene, job) {
    if (!job.src) return;
    const img = new Image();
    img.onload = () => {
      const S = 40, c = document.createElement('canvas');
      c.width = c.height = S;
      const x = c.getContext('2d', { willReadFrequently: true });
      const iw = img.naturalWidth || S, ih = img.naturalHeight || S, m = Math.min(iw, ih);
      x.drawImage(img, (iw - m) / 2, (ih - m) / 2, m, m, 0, 0, S, S);
      let px;
      try { px = x.getImageData(0, 0, S, S).data; } catch (err) { return; }
      for (let k = 0; k < job.uv.length / 2; k++) {
        const q = (Math.min(S - 1, (job.uv[k * 2 + 1] * S) | 0) * S + Math.min(S - 1, (job.uv[k * 2] * S) | 0)) * 4;
        const o = (job.from + k) * STRIDE;
        scene.P[o + 6] = px[q] / 255; scene.P[o + 7] = px[q + 1] / 255; scene.P[o + 8] = px[q + 2] / 255;
      }
      render();
    };
    img.src = job.src;
  }

  // -------------------------------------------------------------- snow
  const FLAKES = 380;
  const flakes = new Float32Array(FLAKES * 5);
  for (let i = 0; i < FLAKES; i++) {
    const depth = rnd();
    flakes.set([rnd(), rnd(), 0.006 + 0.03 * depth * depth, depth, rnd() * TAU], i * 5);
  }

  // ------------------------------------------------------------ camera
  const CAM_D = 6.2, PITCH = (16 * Math.PI) / 180, TARGET_Y = 1.38;
  const CP = Math.cos(PITCH), SP = Math.sin(PITCH);
  const CAM_Y = TARGET_Y + CAM_D * Math.tan(PITCH);
  const LIGHT_DIR = unit(-0.45, 0.72, -0.55);

  let W = 0, H = 0, dpr = 1, cellW = 6, cellH = 10, cols = 0, rows = 0, focal = 1;
  let wide = true;
  const heroEl = document.getElementById('top');
  let originX = 0, originY = 0;
  let zbuf, ibuf, groundR, groundHash;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    glowCanvas.width = Math.max(1, Math.round(W / 4));
    glowCanvas.height = Math.max(1, Math.round(H / 4));

    wide = window.innerWidth >= 900;
    originX = wide ? W * 0.31 : W * 0.5;
    originY = H * 0.5;
    focal = wide ? Math.min(1.68 * H, 3.3 * W * 0.52) : Math.min(1.62 * H, 3.3 * W);
    cellH = Math.max(5, (focal * 0.4) / 64);
    cellW = cellH * 0.6;
    cols = Math.ceil(W / cellW); rows = Math.ceil(H / cellH);
    zbuf = new Float32Array(cols * rows);
    ibuf = new Int32Array(cols * rows);
    groundR = new Float32Array(cols * rows);
    groundHash = new Float32Array(cols * rows);

    const h = mulberry32(99);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const u = ((c + 0.5) * cellW - originX) / focal;
        const v = -((r + 0.5) * cellH - originY) / focal;
        const dy = v * CP - SP;
        let rad = -1;
        if (dy < -1e-4) {
          const t = -CAM_Y / dy;
          const d = Math.hypot(u * t, -CAM_D + t * (v * SP + CP));
          if (d < GROUND_R) rad = d;
        }
        groundR[r * cols + c] = rad;
        groundHash[r * cols + c] = h();
      }
    }
    readScroll();
  }

  function project(x, y, z) {
    const qy = y - CAM_Y, qz = z + CAM_D, zc = -qy * SP + qz * CP;
    return [originX + (x * focal) / zc, originY - ((qy * CP + qz * SP) * focal) / zc];
  }

  // ------------------------------------------------------------ sprites
  const sprite = (r, g, b) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${r},${g},${b},0.55)`);
    gr.addColorStop(0.35, `rgba(${r},${g},${b},0.16)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    return c;
  };
  const whiteGlow = sprite(255, 250, 240);
  const bulbGlow = BULBS.map((c) => sprite(...c.map((v) => Math.round(v * 255))));

  const colorCache = new Map();
  const css = (r, g, b) => {
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    let s = colorCache.get(key);
    if (!s) { s = `rgb(${r & 0xf8},${g & 0xf8},${b & 0xf8})`; colorCache.set(key, s); }
    return s;
  };

  // ------------------------------------------------------------- state
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // debug: ?t= holds the timeline, ?a= holds the angle
  const query = new URLSearchParams(location.search);
  const floorT = parseFloat(query.get('t')) || 0;
  const holdA = parseFloat(query.get('a'));
  const BASE_SPIN = !isNaN(holdA) ? 0 : reduced ? 0.08 : 0.33;
  const AUTO_END = T_GARLAND - 0.05;
  let t = floorT;
  let autoT = reduced ? AUTO_END : 0;
  let scrollT = 0;
  let clock = 0;
  let angle = holdA || 0, spin = BASE_SPIN, last = 0;
  let dragging = false, dragX = 0, dragV = 0, downX = 0, downY = 0, moved = false;
  let hoverObj = null;
  let focusObj = null;
  const visLights = [];

  function readScroll() {
    const vh = window.innerHeight;
    let s = 0;
    if (aboutEl) {
      const p = clamp((vh * 0.9 - aboutEl.getBoundingClientRect().top) / (vh * 0.55), 0, 1);
      if (p > 0) s = T_GARLAND + p * (T_LIGHTS_END - T_GARLAND);
    }
    for (const [el, slot] of slots) {
      const p = clamp((vh * 0.85 - el.getBoundingClientRect().top) / (vh * 0.2), 0, 1);
      if (p > 0) s = Math.max(s, slot.a + p * (slot.b - slot.a));
    }
    const doc = document.documentElement;
    if (heroEl) doc.classList.toggle('compact', !wide && heroEl.getBoundingClientRect().bottom < vh * 0.5);
    if (vh + window.scrollY >= doc.scrollHeight - 2) s = T_DONE;
    scrollT = s;
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    clock += dt;

    autoT = Math.min(AUTO_END, autoT + dt);
    const target = Math.max(autoT, scrollT, floorT);
    if (reduced) t = target;
    else if (target > t) t += Math.min(target - t, dt * (1.6 + Math.min(12, (target - t) * 1.6)));
    else t += (target - t) * Math.min(1, dt * 8);

    if (!dragging) {
      if (focusObj && focusObj.azimuth !== null && focusObj.birth <= t) {
        const want = focusObj.azimuth + Math.PI / 2;
        const d = ((((want - angle) % TAU) + TAU * 1.5) % TAU) - Math.PI;
        angle += d * Math.min(1, dt * 4);
        spin = 0;
      } else {
        angle += spin * dt;
        spin += ((hoverObj ? 0 : BASE_SPIN) - spin) * Math.min(1, dt * (hoverObj ? 8 : 1.2));
      }
    }
    render();
    requestAnimationFrame(frame);
  }

  function render() {
    if (!W || !H) return;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const fx = focal / cellW, fy = focal / cellH, ccx = originX / cellW, ccy = originY / cellH;
    zbuf.fill(Infinity); ibuf.fill(-1);

    for (let i = 0, o = 0; i < N; i++, o += STRIDE) {
      const age = t - P[o + 9];
      if (age < 0) continue;
      const kind = P[o + 10];
      let wx = P[o], wy = P[o + 1], wz = P[o + 2];
      const obj = P[o + 12] > 0 ? objects[P[o + 12] - 1] : null;
      if (obj && obj.soft) {
        if (age < GROW) {
          const k = 1 - age / GROW, sc = 1 - k * k * k;
          wx = obj.pos[0] + (wx - obj.pos[0]) * sc;
          wy = obj.pos[1] + (wy - obj.pos[1]) * sc;
          wz = obj.pos[2] + (wz - obj.pos[2]) * sc;
        }
      }
      const still = kind === SUN || kind === RAY;
      const x = still ? wx : wx * ca + wz * sa, z = still ? wz : -wx * sa + wz * ca;
      const qy = wy - CAM_Y, qz = z + CAM_D;
      const zc = -qy * SP + qz * CP;
      if (zc < 0.2) continue;
      const c = Math.floor(ccx + (x * fx) / zc);
      const r = Math.floor(ccy - ((qy * CP + qz * SP) * fy) / zc);
      if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
      const cell = r * cols + c, zz = zc - BIAS[kind];
      if (zz < zbuf[cell]) { zbuf[cell] = zz; ibuf[cell] = i; }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const look = LOOK[season];
    for (let i = 0, o = 0; i < FLAKES; i++, o += 5) {
      if (i % look.every) continue;
      const depth = flakes[o + 3];
      const fall = (flakes[o + 1] + flakes[o + 2] * clock * look.speed) % 1;
      const y = look.up ? 1 - fall : fall;
      const x = flakes[o] + look.sway * Math.sin(clock * 0.5 + flakes[o + 4]);
      const px = x * W, py = y * H;
      const cell = Math.floor(py / cellH) * cols + Math.floor(px / cellW);
      if (depth < 0.85 && ibuf[cell] >= 0) continue;
      const tw = 0.55 + 0.45 * Math.sin(clock * (0.6 + depth) + flakes[o + 4] * 3);
      const s = 0.9 + 1.8 * depth * depth;
      const quiet = wide && px > originX * 1.75 ? 0.4 : 1;
      ctx.fillStyle = `rgba(${look.cols[i % look.cols.length]},${(0.2 + 0.7 * depth) * tw * quiet})`;
      ctx.fillRect(px, py, s, s);
    }

    ctx.font = `bold ${(cellH * 1.08).toFixed(2)}px "SF Mono", ui-monospace, Menlo, Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const reveal = GROUND_R * Math.min(1, 1 - Math.pow(1 - Math.min(1, t / 1.4), 3));
    let lit = 0;
    while (lit < lightTimes.length && lightTimes[lit] <= t) lit++;
    const warm = lit / lightTimes.length;
    const hl = hoverObj || focusObj;
    const hlId = hl ? objects.indexOf(hl) + 1 : -1;
    const hlPulse = 0.5 + 0.5 * Math.sin(clock * 6);
    visLights.length = 0;

    for (let r = 0, cell = 0; r < rows; r++) {
      const py = (r + 0.5) * cellH;
      for (let c = 0; c < cols; c++, cell++) {
        const i = ibuf[cell];
        const px = (c + 0.5) * cellW;
        if (i < 0) {
          const gr = groundR[cell];
          if (gr < 0 || gr > reveal) continue;
          const hh = groundHash[cell];
          const dens = (0.62 * Math.exp(-Math.pow(gr / 0.85, 2)) + 0.05 * (1 - gr / GROUND_R)) * look.dens;
          if (hh > dens) continue;
          const b = 0.4 + 0.6 * (1 - gr / GROUND_R);
          const tint = look.fleck && hh < dens * 0.08 ? look.fleck : look.ground;
          ctx.fillStyle = tint ? css((b * tint[0]) | 0, (b * tint[1]) | 0, (b * tint[2]) | 0)
            : css((b * (228 + 20 * warm)) | 0, (b * 222) | 0, (b * (214 - 24 * warm)) | 0);
          ctx.fillText(hh < dens * 0.08 ? '*' : hh < dens * 0.5 ? ':' : '.', px, py);
          continue;
        }
        const o = i * STRIDE, kind = P[o + 10];
        if (kind === OCC) continue;
        const seed = P[o + 11];
        const nx = P[o + 3] * ca + P[o + 5] * sa, nz = -P[o + 3] * sa + P[o + 5] * ca;
        const d = Math.max(0, nx * LIGHT_DIR[0] + P[o + 4] * LIGHT_DIR[1] + nz * LIGHT_DIR[2]);
        const age = t - P[o + 9];
        const soft = P[o + 12] > 0 && objects[P[o + 12] - 1].soft;
        const flash = soft ? 0 : Math.max(0, 1 - age / FLASH);
        const fade = soft ? Math.min(1, age / GROW) : 1;
        let lum, spec = 0, level;

        if (kind === NEEDLE) {
          lum = 0.8 + 1.05 * d;
          level = d * 0.6 + seed * 0.55;
        } else if (kind === SOLID) {
          lum = 0.32 + 0.85 * d;
          spec = Math.pow(d, 24) * 0.7;
          level = 0.25 + d * 0.6 + seed * 0.25;
        } else if (kind === CARD) {
          lum = 0.78 + 0.3 * d;
          level = 0.12 + 0.88 * (0.3 * P[o + 6] + 0.59 * P[o + 7] + 0.11 * P[o + 8]);
        } else {
          const tw = kind === STAR || kind === SUN ? 0.9 + 0.1 * Math.sin(clock * 3 + seed * 9)
            : kind === RAY ? 0.7 + 0.3 * Math.sin(clock * 1.6 + seed * 20)
            : 0.62 + 0.38 * Math.sin(clock * (2 + 3 * seed) + seed * 40);
          lum = tw; level = seed;
          if (kind === LIGHT) visLights.push(px, py, tw, P[o + 3]);
        }
        if (P[o + 12] === hlId) {
          lum = lum * 1.3 + 0.15;
          spec += 0.1 + 0.14 * hlPulse;
          level += 0.2;
        }
        lum *= fade; spec *= fade;
        level = Math.min(0.999, level + flash);
        const f = flash * 0.9;
        const R = Math.min(255, ((P[o + 6] * lum + spec) * (1 - f) + f) * 255) | 0;
        const G = Math.min(255, ((P[o + 7] * lum + spec) * (1 - f) + f) * 255) | 0;
        const B = Math.min(255, ((P[o + 8] * lum + spec) * (1 - f) + f) * 255) | 0;
        const ramp = RAMPS[kind];
        ctx.fillStyle = css(R, G, B);
        ctx.fillText(ramp[(level * ramp.length) | 0], px, py);
      }
    }

    ctx.globalCompositeOperation = 'lighter';
    const gs = cellH * 5.5;
    for (let i = 0; i < visLights.length; i += 4) {
      ctx.globalAlpha = visLights[i + 2] * 0.8;
      ctx.drawImage(bulbGlow[visLights[i + 3]], visLights[i] - gs / 2, visLights[i + 1] - gs / 2, gs, gs);
    }
    if (hl && hl.birth <= t) {
      const [x, y, z] = hl.pos;
      const zr = hl.fixed ? z : -x * sa + z * ca;
      if (zr < 0.25 || hl.type === 'star') {
        const [sx, sy] = project(hl.fixed ? x : x * ca + z * sa, y, zr);
        const size = cellH * (hl.type === 'present' ? 20 : 13);
        ctx.globalAlpha = 0.5 + 0.3 * hlPulse;
        ctx.drawImage(whiteGlow, sx - size / 2, sy - size / 2, size, size);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
    glowCtx.drawImage(canvas, 0, 0, glowCanvas.width, glowCanvas.height);
  }

  // ------------------------------------------------------- interaction
  function pick(px, py) {
    const c0 = Math.floor(px / cellW), r0 = Math.floor(py / cellH);
    let best = null, bestD = 99;
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const c = c0 + dc, r = r0 + dr;
        if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
        const i = ibuf[r * cols + c];
        if (i < 0) continue;
        const id = P[i * STRIDE + 12];
        const d = dr * dr + dc * dc * 0.36;
        if (id > 0 && d < bestD) { bestD = d; best = objects[id - 1]; }
      }
    }
    return best;
  }

  function setHover(obj, x, y) {
    hoverObj = obj;
    canvas.classList.toggle('pointing', !!obj);
    tip.classList.toggle('on', !!obj);
    if (!obj) return;
    tip.textContent = obj.label ? `${obj.section} · ${obj.label}` : obj.section;
    tip.style.setProperty('--accent', obj.accent);
    tip.style.left = `${Math.min(x + 14, W - tip.offsetWidth - 8)}px`;
    tip.style.top = `${Math.max(8, y - 34)}px`;
  }

  // ---------------------------------------------------------- lightbox
  const box = document.getElementById('lightbox');
  let tiles = [], wheels = [];
  let wheelPos = 0, wheelTo = 0, wheelRaf = 0, snapTimer = 0, wheelEase = 0.3;
  let grabbed = false, grabAt = 0, grabMoved = false;
  let hintEl = null, opener = null, shownAt = -1;
  const coarse = window.matchMedia('(pointer: coarse)');
  const behind = () => [document.querySelector('main'), document.querySelector('.stage'), document.getElementById('season')].filter(Boolean);

  function layoutWheels() {
    const vw = window.innerWidth, vh = window.innerHeight, narrow = vw < 800;
    const groups = narrow ? [tiles] : [tiles.filter((_, i) => i % 2 === 0), tiles.filter((_, i) => i % 2 === 1)];
    wheels = groups.filter((items) => items.length).map((items, side) => {
      const ring = items.length >= 12;
      const step = ring ? TAU / items.length : 0.5;
      const R = narrow ? vw * 0.95 : vh * 0.5;
      const wheel = narrow
        ? { cx: vw / 2, cy: vh + R * 0.62, dir: -Math.PI / 2, sign: 1 }
        : side === 0 ? { cx: -R * 0.45, cy: vh / 2, dir: 0, sign: 1 }
          : { cx: vw + R * 0.45, cy: vh / 2, dir: Math.PI, sign: -1 };
      Object.assign(wheel, { items, ring, step, R, pitch: R * step });
      const boxW = narrow ? vw * 0.88 : vw / 2 - R * 0.55 - 64;
      const boxH = narrow ? vh - R * 0.38 - 120 : vh * 0.66;
      const small = clamp(wheel.pitch * 0.82, 44, 130);
      items.forEach((tile, k) => {
        tile.fw = Math.min(boxW, boxH * tile.ar);
        tile.fh = tile.fw / tile.ar;
        tile.small = small / Math.max(tile.fw, tile.fh);
        tile.reach = narrow ? tile.fh / 2 : tile.fw / 2;
        tile.wheel = wheel; tile.k = k;
        tile.img.style.width = `${tile.fw}px`;
        tile.img.style.height = `${tile.fh}px`;
      });
      return wheel;
    });
  }

  const offsetOf = (tile) => {
    const n = tile.wheel.items.length;
    const d = tile.k - wheelPos;
    return tile.wheel.ring ? ((d % n) + n * 1.5) % n - n / 2 : d;
  };

  function drawWheels() {
    for (const wheel of wheels) {
      for (const tile of wheel.items) {
        const d = offsetOf(tile), ang = d * wheel.step, st = tile.img.style;
        if (Math.abs(ang) > 1.9) { st.visibility = 'hidden'; tile.img.classList.remove('hot'); continue; }
        const f = Math.exp(-Math.pow(d / 0.62, 2));
        const r = wheel.R + f * (30 + tile.reach);
        const a = wheel.dir + wheel.sign * ang;
        const x = wheel.cx + r * Math.cos(a), y = wheel.cy + r * Math.sin(a);
        const size = tile.small + (1 - tile.small) * f;
        const lean = wheel.sign * ang * 0.3 * (1 - f);
        st.visibility = 'visible';
        st.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${lean.toFixed(3)}rad) scale(${size.toFixed(4)})`;
        st.zIndex = f > 0.5 ? 2 : 1;
        tile.img.classList.toggle('hot', f > 0.5);
      }
    }
    showPosition();
  }
  function showPosition() {
    if (!hintEl || !wheels.length) return;
    const n = wheels[0].items.length, k = ((Math.round(wheelPos) % n) + n) % n;
    if (k === shownAt) return;
    shownAt = k;
    const total = tiles.length;
    // desktop splits the album across two wheels: tiles 2k and 2k+1 face each other
    const at = wheels.length === 2 ? `${2 * k + 1}–${Math.min(2 * k + 2, total)}` : `${k + 1}`;
    hintEl.textContent = `${at} / ${total} · ${coarse.matches ? 'swipe · tap to close' : 'scroll · esc to close'}`;
  }

  function turn() {
    wheelPos += (wheelTo - wheelPos) * (reduced ? 1 : wheelEase);
    if (Math.abs(wheelTo - wheelPos) < 0.004) wheelPos = wheelTo;
    drawWheels();
    wheelRaf = !box.hidden && wheelPos !== wheelTo ? requestAnimationFrame(turn) : 0;
  }
  function turnTo(to, settleNow) {
    const longest = Math.max(1, ...wheels.map((wheel) => wheel.items.length));
    wheelTo = wheels.every((wheel) => wheel.ring) ? to : clamp(to, 0, longest - 1);
    wheelEase = settleNow ? 0.12 : 0.3;
    if (!wheelRaf) wheelRaf = requestAnimationFrame(turn);
    clearTimeout(snapTimer);
    snapTimer = setTimeout(() => {
      wheelTo = Math.round(wheelTo);
      wheelEase = settleNow ? 0.14 : 0.07;
      if (!wheelRaf) wheelRaf = requestAnimationFrame(turn);
    }, settleNow ? 0 : 280);
  }

  function openPhoto(obj) {
    const photos = photosOf(obj.el);
    if (!box || !photos.length) return;
    box.textContent = '';
    tiles = [];
    photos.forEach((photo) => {
      const img = document.createElement('img');
      img.src = photo.src;
      img.alt = `${obj.label}, photo ${tiles.length + 1} of ${photos.length}`;
      img.draggable = false;
      box.appendChild(img);
      tiles.push({ img, ar: photo.w && photo.h ? photo.w / photo.h : 1 });
    });
    hintEl = document.createElement('p');
    hintEl.className = 'hint wheel-hint';
    box.appendChild(hintEl);
    shownAt = -1;
    box.setAttribute('aria-label', obj.label);
    opener = document.activeElement;
    for (const el of behind()) el.inert = true;
    box.hidden = false;
    box.focus({ preventScroll: true });
    layoutWheels();
    wheelPos = reduced ? 0 : -1.5;
    drawWheels();
    box.getBoundingClientRect();
    box.classList.add('open');
    turnTo(0, true);
  }
  function closePhoto() {
    if (!box || box.hidden) return;
    box.classList.remove('open');
    for (const el of behind()) el.inert = false;
    if (opener && opener.focus) opener.focus({ preventScroll: true });
    opener = null;
    setTimeout(() => { if (!box.classList.contains('open')) box.hidden = true; }, reduced ? 0 : 450);
  }
  if (box) {
    const narrowNow = () => window.innerWidth < 800;
    box.addEventListener('wheel', (e) => {
      e.preventDefault();
      const px = (e.deltaY + e.deltaX) * (e.deltaMode === 1 ? 32 : 1);
      turnTo(wheelTo + clamp(px, -240, 240) / 300);
    }, { passive: false });
    box.addEventListener('pointerdown', (e) => {
      grabbed = true; grabMoved = false;
      grabAt = narrowNow() ? e.clientX : e.clientY;
    });
    box.addEventListener('pointermove', (e) => {
      if (!grabbed || !wheels.length) return;
      const at = narrowNow() ? e.clientX : e.clientY;
      if (!grabMoved && Math.abs(at - grabAt) < 6) return;
      grabMoved = true;
      turnTo(wheelTo - (at - grabAt) / wheels[0].pitch);
      grabAt = at;
    });
    const release = () => { if (grabbed && grabMoved) turnTo(wheelTo, true); grabbed = false; };
    box.addEventListener('pointerup', release);
    box.addEventListener('pointercancel', release);
    box.addEventListener('click', (e) => {
      if (grabMoved) { grabMoved = false; return; }
      const tile = tiles.find((item) => item.img === e.target);
      if (tile && !tile.img.classList.contains('hot')) turnTo(Math.round(wheelPos + offsetOf(tile)), true);
      else closePhoto();
    });
  }

  function activate(obj) {
    if (obj.type === 'polaroid') { openPhoto(obj); return; }
    const calm = reduced ? 'auto' : 'smooth';
    obj.el.scrollIntoView({ behavior: calm, block: wide ? 'center' : 'end' });
    obj.el.classList.add('is-lit');
    setTimeout(() => obj.el.classList.remove('is-lit'), 2200);
  }

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; moved = false;
    dragX = downX = e.clientX; downY = e.clientY; dragV = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) {
      if (e.pointerType === 'mouse') setHover(pick(e.clientX, e.clientY), e.clientX, e.clientY);
      return;
    }
    if (!moved && Math.hypot(e.clientX - downX, e.clientY - downY) < 6) return;
    if (!moved) { moved = true; setHover(null); canvas.classList.add('dragging'); }
    const dx = e.clientX - dragX;
    dragX = e.clientX;
    angle -= dx * 0.008;
    dragV = -dx * 0.008 * 60;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove('dragging');
    if (moved) { spin = clamp(dragV || BASE_SPIN, -6, 6); return; }
    const obj = pick(e.clientX, e.clientY);
    if (obj) activate(obj);
  });
  canvas.addEventListener('pointercancel', () => {
    dragging = false;
    canvas.classList.remove('dragging');
  });
  canvas.addEventListener('pointerleave', () => { if (!dragging) setHover(null); });

  for (const el of document.querySelectorAll('[data-tree]')) {
    const mine = () => objects.find((obj) => obj.el === el);
    const on = () => { focusObj = mine() || null; };
    const off = () => { if (focusObj && focusObj.el === el) focusObj = null; };
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') on(); });
    el.addEventListener('pointerleave', off);
    el.addEventListener('focusin', on);
    el.addEventListener('focusout', off);
    if (el.dataset.tree === 'polaroid') {
      const show = () => { const obj = mine(); if (obj) openPhoto(obj); };
      el.addEventListener('click', show);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); }
      });
    }
  }

  // ------------------------------------------------------------ season
  const seasonBtns = document.querySelectorAll('[data-season]');
  const worded = document.querySelectorAll('[data-spring], [data-summer], [data-autumn]');
  function setSeason(name, replay) {
    season = builders[name] ? name : 'winter';
    ({ P, N, objects, lightTimes } = sceneFor(season));
    hoverObj = null; focusObj = null;
    document.documentElement.dataset.theme = season;
    for (const obj of objects) obj.el.style.setProperty('--accent', obj.accent);
    for (const el of worded) {
      if (el.dataset.winter === undefined) el.dataset.winter = el.textContent;
      el.textContent = el.dataset[season] || el.dataset.winter;
    }
    for (const btn of seasonBtns) btn.setAttribute('aria-pressed', btn.dataset.season === season);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = THEME_COLOR[season];
    if (replay) { t = 0; autoT = reduced ? AUTO_END : 0; }
  }
  for (const btn of seasonBtns) btn.addEventListener('click', () => { if (btn.dataset.season !== season) setSeason(btn.dataset.season, true); });
  const month = new Date().getMonth();
  setSeason(query.get('season') || ['winter', 'spring', 'summer', 'autumn'][Math.floor(((month + 1) % 12) / 3)], false);

  for (const a of document.querySelectorAll('a[href]')) {
    if (/^(#|mailto:)/.test(a.getAttribute('href'))) continue;
    a.target = '_blank';
    a.rel = 'noopener';
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePhoto();
    if (box && !box.hidden && /^Arrow/.test(e.key)) {
      e.preventDefault();
      turnTo(Math.round(wheelTo) + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1), true);
    }
    if ((e.key === 'r' || e.key === 'R') && !e.metaKey && !e.ctrlKey) { t = 0; autoT = 0; }
  });
  window.addEventListener('scroll', readScroll, { passive: true });
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(() => { if (canvas.clientHeight !== H || canvas.clientWidth !== W) resize(); }).observe(canvas);
  window.addEventListener('resize', () => { if (box && !box.hidden) { layoutWheels(); drawWheels(); } });

  resize();
  render();
  requestAnimationFrame((now) => { last = now; requestAnimationFrame(frame); });
})();

// The page background: a faint wireframe of rolling terrain on one fixed 2D canvas (nothing to
// download). Drifts slowly at a low frame rate on desktop; on phones and under reduced motion it is
// drawn once and stays still (battery, and it is barely visible there anyway).
const canvas = document.createElement('canvas');
canvas.className = 'backdrop';
canvas.setAttribute('aria-hidden', 'true');
document.body.prepend(canvas);
const ctx = canvas.getContext('2d')!;
const still = matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse), (max-width: 699px)');
const css = getComputedStyle(document.documentElement);
const rgb = (name: string, fallback: string) => (css.getPropertyValue(name).trim() || fallback).split(/\s+/).map(Number);
const NEAR = rgb('--mesh-near', '122 98 92');  // taupe-rose up close
const FAR = rgb('--mesh-far', '214 166 152');  // blush that melts into the page
// colour and opacity both follow depth: z = 0 near, 1 far
const ink = (z: number, a: number) => {
  const c = NEAR.map((n, i) => Math.round(n + (FAR[i] - n) * z));
  return `rgb(${c[0]} ${c[1]} ${c[2]} / ${a.toFixed(3)})`;
};
let w = 0, h = 0, t = 0, last = 0;

const size = () => {
  const dpr = Math.min(devicePixelRatio, 2);
  w = innerWidth; h = innerHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
};

// rolling hills
const wave = (x: number, z: number) =>
  Math.sin(x * 1.7 + t * 0.3) * 0.6 + Math.sin(z * 2.6 - t * 0.2 + x * 1.1) * 0.7 +
  Math.cos((x - z) * 1.3 + t * 0.15) * 0.4;

type Pt = [number, number, number]; // screen x, screen y, depth 0..1
function terrain(cols: number, rows: number): Pt[][] {
  const horizon = h * 0.42;
  const out: Pt[][] = [];
  for (let r = 0; r <= rows; r++) {
    const z = r / rows;
    const d = 1 + z * 5;
    const row: Pt[] = [];
    for (let c = 0; c <= cols; c++) {
      const x = (c / cols) * 2 - 1;
      const y = wave(x * 1.6, z * 1.8);
      row.push([w / 2 + (x * w * 1.5) / d, horizon + (h * 0.7) / d - (y * h * 0.42) / d, z]);
    }
    out.push(row);
  }
  return out;
}

function drawMesh() {
  const pts = terrain(72, 32);
  ctx.lineWidth = 0.6;
  ctx.lineJoin = 'round';
  const stroke = (line: Pt[], z: number) => {
    const a = 0.13 * (1 - z * 0.9) ** 2.2;
    if (a < 0.004) return;
    ctx.strokeStyle = ink(z, a);
    ctx.beginPath();
    ctx.moveTo(line[0][0], line[0][1]);
    for (let i = 1; i < line.length - 1; i++) {
      ctx.quadraticCurveTo(line[i][0], line[i][1], (line[i][0] + line[i + 1][0]) / 2, (line[i][1] + line[i + 1][1]) / 2);
    }
    ctx.lineTo(line[line.length - 1][0], line[line.length - 1][1]);
    ctx.stroke();
  };
  pts.forEach((row, r) => stroke(row, r / (pts.length - 1)));
  for (let c = 0; c < pts[0].length; c++) {
    const col = pts.map((row) => row[c]);
    for (let r = 0; r < col.length - 1; r += 4) stroke(col.slice(r, r + 5), r / (col.length - 1));
  }
}

const draw = () => { ctx.clearRect(0, 0, w, h); drawMesh(); };

function loop(now: number) {
  if (!document.hidden && now - last > 80) { t += 0.04; last = now; draw(); } // ~12 fps, slow drift
  requestAnimationFrame(loop);
}

size();
addEventListener('resize', () => { size(); draw(); });
if (still.matches) draw(); else requestAnimationFrame(loop);

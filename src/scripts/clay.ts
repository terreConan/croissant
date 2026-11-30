// Clay objects: pop in once when seen, then tilt toward the cursor (or with scroll on touch).
const MAX = 8; // degrees
const clays = [...document.querySelectorAll<HTMLElement>('[data-clay]')];
const still = matchMedia('(prefers-reduced-motion: reduce)');

const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px' });
clays.forEach((c) => io.observe(c));

const tilt = (el: HTMLElement, x: number, y: number) => {
  const t = el.firstElementChild as HTMLElement;
  t.style.setProperty('--ry', `${(x * MAX).toFixed(2)}deg`);
  t.style.setProperty('--rx', `${(-y * MAX).toFixed(2)}deg`);
};

let frame = 0;
const schedule = (fn: () => void) => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fn); };

if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  addEventListener('pointermove', (e) => {
    if (still.matches) return;
    schedule(() => {
      for (const c of clays) {
        const r = c.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth;
        const dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
        tilt(c, Math.max(-1, Math.min(1, dx * 2)), Math.max(-1, Math.min(1, dy * 2)));
      }
    });
  }, { passive: true });
} else {
  // touch: no gyro prompt; tilt follows each object's position in the viewport
  addEventListener('scroll', () => {
    if (still.matches) return;
    schedule(() => {
      for (const c of clays) {
        const r = c.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const p = (r.top + r.height / 2) / innerHeight - 0.5; // -0.5 top .. 0.5 bottom
        tilt(c, p * 0.8, p * 1.4);
      }
    });
  }, { passive: true });
}

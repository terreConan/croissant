// say hi: the mail form (POST /api/hi -> worker/index.ts -> Cloudflare Email Routing), guarded by Turnstile.
// Shared by Contact.astro (the scrolling page) and the sky page's letter; the form carries data-hi.
declare global { interface Window { turnstile?: { render: (el: HTMLElement, o: object) => string; reset: (id?: string) => void } } }
const form = document.querySelector<HTMLFormElement>('[data-hi]')!;
const status = form.querySelector<HTMLElement>('[data-status]')!;
const send = form.querySelector<HTMLButtonElement>('.send')!;
const copy = form.querySelector<HTMLButtonElement>('[data-copy]')!;
let token = '';
let widget: string | undefined;

copy.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(copy.dataset.copy!); } catch { return; }
  copy.classList.add('done');
  copy.setAttribute('aria-label', 'copied');
  setTimeout(() => { copy.classList.remove('done'); copy.setAttribute('aria-label', 'copy email address'); }, 1600);
});

// load Turnstile only when the form is close to view
new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return;
  io.disconnect();
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  s.async = true;
  s.onload = () => {
    widget = window.turnstile?.render(form.querySelector('[data-captcha]') as HTMLElement, {
      sitekey: form.dataset.sitekey, appearance: 'interaction-only', theme: form.dataset.theme ?? 'light',
      callback: (t: string) => { token = t; },
      'expired-callback': () => { token = ''; },
    });
  };
  document.head.append(s);
}, { rootMargin: '400px 0px' }).observe(form);

const say = (text: string, tone = '') => { status.textContent = text; status.dataset.tone = tone; };

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!form.checkValidity()) { form.reportValidity(); return; }
  if (!token) { say('one sec, checking you’re not a bot…'); return; }
  send.disabled = true;
  say('sending…');
  const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
  try {
    const r = await fetch('/api/hi', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...data, token }),
    });
    const body = await r.json().catch(() => ({}));
    // a 404 means there is no worker behind this page (e.g. the plain dev server)
    if (r.status === 404) throw new Error('the form only sends on the live site');
    if (!r.ok) throw new Error(body.error || `error ${r.status}`);
    form.reset();
    say('sent! i’ll get back to you soon.', 'ok');
  } catch (err) {
    say(`couldn’t send that (${(err as Error).message}). you can email me at andrew.shin@columbia.edu`, 'err');
  } finally {
    send.disabled = false;
    token = '';
    window.turnstile?.reset(widget);
  }
});
export {};

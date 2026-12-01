// Cloudflare Worker: serves the static site (ASSETS) and handles the say-hi form at POST /api/hi.
// Mail goes out through Email Routing's send_email binding, which can only deliver to the
// verified destination set in wrangler.jsonc, so this can never be used to mail anyone else.
import { EmailMessage } from 'cloudflare:email';

interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> };
  MAIL: { send: (m: EmailMessage) => Promise<void> };
  TURNSTILE_SECRET: string;
  MAIL_FROM: string; // e.g. hi@andrshin.com, must be on a domain with Email Routing enabled
  MAIL_TO: string; // the verified destination address
}

const json = (body: object, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;
const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').trim(); // no header injection

const b64 = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const encodeHeader = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);
const wrap76 = (s: string) => s.replace(/.{76}/g, '$&\r\n');

async function verifyTurnstile(token: string, secret: string, ip: string | null) {
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  const out = (await r.json()) as { success: boolean };
  return out.success === true;
}

async function hi(req: Request, env: Env) {
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);
  if (!(req.headers.get('content-type') ?? '').includes('application/json')) return json({ error: 'bad request' }, 415);
  if (Number(req.headers.get('content-length') ?? 0) > 20_000) return json({ error: 'too long' }, 413);

  let data: Record<string, unknown>;
  try { data = await req.json(); } catch { return json({ error: 'bad request' }, 400); }
  const str = (k: string) => (typeof data[k] === 'string' ? (data[k] as string) : '');

  if (str('website')) return json({ ok: true }); // honeypot filled: pretend it worked
  const from = oneLine(str('email'));
  const subject = oneLine(str('subject'));
  const message = str('message').trim();
  if (!EMAIL.test(from) || from.length > 254) return json({ error: 'check your email address' }, 400);
  if (!subject || subject.length > 150) return json({ error: 'add a short subject' }, 400);
  if (!message || message.length > 5000) return json({ error: 'add a message (under 5000 characters)' }, 400);

  if (!env.TURNSTILE_SECRET) {
    console.error('TURNSTILE_SECRET is not set (npx wrangler secret put TURNSTILE_SECRET)');
    return json({ error: 'the form isn’t set up yet' }, 503);
  }
  const ok = await verifyTurnstile(str('token'), env.TURNSTILE_SECRET, req.headers.get('cf-connecting-ip'));
  if (!ok) return json({ error: 'bot check failed, refresh and try again' }, 403);

  const id = `<${crypto.randomUUID()}@${env.MAIL_FROM.split('@')[1]}>`;
  const raw = [
    `From: andrshin.com <${env.MAIL_FROM}>`,
    `To: <${env.MAIL_TO}>`,
    `Reply-To: <${from}>`,
    `Subject: ${encodeHeader(`[say hi] ${subject}`)}`,
    `Message-ID: ${id}`,
    `Date: ${new Date().toUTCString()}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrap76(b64(`from: ${from}\n\n${message}\n`)),
  ].join('\r\n');

  try {
    await env.MAIL.send(new EmailMessage(env.MAIL_FROM, env.MAIL_TO, raw));
  } catch (e) {
    console.error('send failed', e instanceof Error ? `${e.name}: ${e.message}` : e);
    return json({ error: 'mail server said no' }, 502);
  }
  return json({ ok: true });
}

// Videos in byte ranges: iPhones and Safari only play a video when the server can send it in pieces
// (they ask for bytes=0-1 first), and the static asset store answers with the whole file, without
// even its length, so ranges are cut here. Reading the file whole is fine at these sizes (~16 MB).
async function ranged(req: Request, env: Env) {
  const range = req.method === 'GET' ? req.headers.get('range') : null;
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (!m[1] && !m[2])) {
    const res = await env.ASSETS.fetch(req);
    const headers = new Headers(res.headers);
    headers.set('accept-ranges', 'bytes');
    return new Response(res.body, { status: res.status, headers });
  }
  const res = await env.ASSETS.fetch(new Request(req.url, { headers: { accept: req.headers.get('accept') ?? '*/*' } }));
  if (res.status !== 200) return res;
  const file = await res.arrayBuffer();
  const size = file.byteLength;
  const start = m[1] ? Number(m[1]) : Math.max(size - Number(m[2]), 0); // "bytes=-500" is the last 500
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start > end || start >= size) {
    return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}`, 'accept-ranges': 'bytes' } });
  }
  const headers = new Headers(res.headers);
  headers.set('accept-ranges', 'bytes');
  headers.set('content-range', `bytes ${start}-${end}/${size}`);
  return new Response(file.slice(start, end + 1), { status: 206, headers });
}

export default {
  async fetch(req: Request, env: Env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/hi') {
      try {
        return await hi(req, env);
      } catch (e) {
        // never answer the form with an HTML error page: log the cause, return JSON
        console.error('say-hi failed', e instanceof Error ? `${e.name}: ${e.message}` : e);
        return json({ error: 'something broke on my end' }, 500);
      }
    }
    if (url.pathname.startsWith('/work/')) return ranged(req, env);
    return env.ASSETS.fetch(req);
  },
};

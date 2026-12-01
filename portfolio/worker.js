const cookieName = '__Host-portfolio_session';
const sessionSeconds = 8 * 60 * 60;
const pinPattern = /^[0-9]{6}$/;
const encoder = new TextEncoder();

function pinPage(message = '', status = 200) {
  const headers = {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    'Referrer-Policy': 'same-origin',
  };
  if (status === 429) headers['Retry-After'] = '60';

  return new Response(`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Portfolio access</title>
<style>
  * { box-sizing: border-box }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px;
    color: #f1f5f9; background: radial-gradient(ellipse at top right, #3a0ca3, #0b0f2f 68%);
    font: 1rem/1.5 system-ui, sans-serif; color-scheme: dark }
  main { width: min(100%, 24rem); padding: clamp(24px, 5vw, 40px); border: 1px solid #7468a0;
    border-radius: 24px; background: #1b1d3f; box-shadow: 0 20px 56px #05071680 }
  h1 { margin: 0 0 24px; line-height: 1.2; font-size: 1.75rem }
  label, input, button { display: block; width: 100% }
  input, button { margin-top: 8px; padding: 12px; border-radius: 10px; font: inherit }
  input { color: inherit; background: #0b0f2f; border: 1px solid #8c82b2; letter-spacing: .18em }
  button { margin-top: 16px; border: 0; color: #0b0f2f; background: #65e6de; font-weight: 700; cursor: pointer }
  :focus-visible { outline: 2px solid #65e6de; outline-offset: 3px }
  [role=alert] { margin: 12px 0 0; color: #fecdd3 }
</style>
<main>
  <h1>Portfolio access</h1>
  <form method="post" action="/">
    <label for="pin">Six-digit access code</label>
    <input id="pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required>
    ${message ? `<p role="alert">${message}</p>` : ''}
    <button type="submit">Open portfolio</button>
  </form>
</main>
</html>`, { status, headers });
}

function accessResponse(status) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function sessionKey(secret) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function validSession(cookie, env) {
  const match = /^(\d{10})\.([A-Za-z0-9+/]{43}=)$/.exec(cookie ?? '');
  if (!match || Number(match[1]) <= Math.floor(Date.now() / 1000)) return false;

  const [, expiry, signature] = match;
  return crypto.subtle.verify('HMAC', await sessionKey(env.SESSION_SECRET),
    Uint8Array.from(atob(signature), char => char.charCodeAt(0)),
    encoder.encode(`session:${expiry}:${env.PORTFOLIO_PIN}`));
}

async function signIn(request, origin, env) {
  if (request.headers.get('Origin') !== origin) return accessResponse(403);
  const client = request.headers.get('CF-Connecting-IP') ?? 'local';
  if (!(await env.PIN_ATTEMPTS.limit({ key: client })).success) {
    return pinPage('Too many attempts. Try again in one minute.', 429);
  }

  const length = Number(request.headers.get('Content-Length'));
  const type = request.headers.get('Content-Type')?.split(';')[0];
  if (!Number.isInteger(length) || length < 1 || length > 64 || type !== 'application/x-www-form-urlencoded') {
    return pinPage('Enter a six-digit access code.', 400);
  }

  const pin = new URLSearchParams(await request.text()).get('pin') ?? '';
  if (!pinPattern.test(pin)) return pinPage('Enter a six-digit access code.', 400);

  const key = await sessionKey(env.SESSION_SECRET);
  const expected = await crypto.subtle.sign('HMAC', key, encoder.encode(`pin:${env.PORTFOLIO_PIN}`));
  if (!await crypto.subtle.verify('HMAC', key, expected, encoder.encode(`pin:${pin}`))) {
    return pinPage('Incorrect access code. Try again.', 401);
  }

  const expiry = Math.floor(Date.now() / 1000) + sessionSeconds;
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(`session:${expiry}:${env.PORTFOLIO_PIN}`));
  const token = btoa(String.fromCharCode(...new Uint8Array(signature)));
  return new Response(null, {
    status: 303,
    headers: {
      Location: '/',
      'Cache-Control': 'no-store',
      'Set-Cookie': `${cookieName}=${expiry}.${token}; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=${sessionSeconds}`,
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === 'http:' && !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return accessResponse(403);
      url.protocol = 'https:';
      return Response.redirect(url, 308);
    }

    if (!pinPattern.test(env.PORTFOLIO_PIN) || !(env.SESSION_SECRET?.length >= 32)) return accessResponse(503);

    const { origin, pathname } = url;
    if (request.method === 'POST' && pathname === '/') return signIn(request, origin, env);
    if (request.method !== 'GET' && request.method !== 'HEAD') return accessResponse(405);

    const cookie = (request.headers.get('Cookie') ?? '').split(';').map(value => value.trim())
      .find(value => value.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
    if (!(await validSession(cookie, env))) {
      return pathname === '/' && request.method === 'GET' ? pinPage() : accessResponse(401);
    }

    const asset = await env.ASSETS.fetch(request);
    const protectedAsset = new Response(asset.body, asset);
    protectedAsset.headers.set('Cache-Control', 'private, no-cache');
    return protectedAsset;
  },
};

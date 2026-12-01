import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from './worker.js';

const origin = 'https://portfolio.example';
const pin = '654321';
const env = {
  PORTFOLIO_PIN: pin,
  SESSION_SECRET: 'test-session-secret-with-at-least-32-characters',
  ASSETS: { fetch: () => new Response('Protected content') },
  PIN_ATTEMPTS: { limit: async () => ({ success: true }) },
};

function submit(code, bindings = env, requestOrigin = origin) {
  const body = new URLSearchParams({ pin: code }).toString();
  return worker.fetch(new Request(origin, {
    method: 'POST',
    body,
    headers: {
      Origin: requestOrigin,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': String(body.length),
    },
  }), bindings);
}

test('an anonymous visitor sees the PIN form and cannot request portfolio files', async () => {
  const page = await worker.fetch(new Request(origin), env);
  assert.equal(page.headers.get('Referrer-Policy'), 'same-origin');
  assert.match(await page.text(), /name="pin"/);
  for (const path of ['/index.html', '/assets/app.js', '/data/project.webp']) {
    const response = await worker.fetch(new Request(origin + path), env);
    assert.equal(response.status, 401);
    assert.doesNotMatch(await response.text(), /Protected content/);
  }
});

test('public HTTP requests go to HTTPS before showing the PIN form', async () => {
  const publicUrl = 'http://portfolio.example/';
  const response = await worker.fetch(new Request(publicUrl), env);
  assert.equal(response.status, 308);
  assert.equal(response.headers.get('Location'), `${origin}/`);

  const post = await worker.fetch(new Request(publicUrl, { method: 'POST' }), env);
  assert.equal(post.status, 403);

  const local = await worker.fetch(new Request('http://127.0.0.1:8787/'), env);
  assert.equal(local.status, 200);
});

test('only the correct PIN creates a signed session that opens the page and its files', async () => {
  const wrong = await submit('111111');
  assert.equal(wrong.status, 401);
  assert.equal(wrong.headers.get('Set-Cookie'), null);
  const login = await submit(pin);
  assert.equal(login.status, 303);
  assert.equal(login.headers.get('Location'), '/');
  const setCookie = login.headers.get('Set-Cookie');
  assert.match(setCookie, /; Secure; HttpOnly; SameSite=Lax/);
  const [cookie] = setCookie.split(';');
  for (const path of ['/', '/assets/app.js']) {
    const response = await worker.fetch(new Request(origin + path, { headers: { Cookie: cookie } }), env);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('Cache-Control'), /^private/);
    assert.equal(await response.text(), 'Protected content');
  }
  const asset = new Request(origin + '/assets/app.js', { headers: { Cookie: cookie } });
  assert.equal((await worker.fetch(asset, { ...env, PORTFOLIO_PIN: '123456' })).status, 401);
  const forged = new Request(origin + '/assets/app.js', { headers: { Cookie: cookie.replace(/\.(.)/, (_, char) => `.${char === 'A' ? 'B' : 'A'}`) } });
  assert.equal((await worker.fetch(forged, env)).status, 401);
});

test('login rejects cross-origin attempts and enforces the rate limit even for a correct PIN', async () => {
  assert.equal((await submit(pin, env, 'https://other.example')).status, 403);
  const blocked = await submit(pin, { ...env, PIN_ATTEMPTS: { limit: async () => ({ success: false }) } });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get('Set-Cookie'), null);
  assert.equal((await worker.fetch(new Request(origin), { ...env, PORTFOLIO_PIN: undefined })).status, 503);
});

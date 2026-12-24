import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { handle, SLUGS, PRODUCTION_ORIGIN, UPSTREAM } from './handler.js';

const BASE = 'https://proxy.example';

function req(path, { origin, method = 'GET' } = {}) {
  const headers = origin ? { Origin: origin } : {};
  return new Request(BASE + path, { method, headers });
}

function stubFetch(response = () => new Response('{"slug":"x"}', {
  status: 200,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' },
})) {
  const calls = [];
  const fetch = async (url, init) => { calls.push({ url, init }); return response(); };
  return { fetch, calls };
}

test('production origin gets CORS access and the upstream record', async () => {
  const { fetch, calls } = stubFetch();
  const res = await handle(req('/resorts/st-jean-aulps', { origin: PRODUCTION_ORIGIN }), { fetch });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), PRODUCTION_ORIGIN);
  assert.equal(res.headers.get('Vary'), 'Origin');
  assert.equal(res.headers.get('Cache-Control'), 'public, max-age=300');
  assert.deepEqual(await res.json(), { slug: 'x' });
  assert.equal(calls[0].url, `${UPSTREAM}/resorts/st-jean-aulps`);
});

test('localhost and 127.0.0.1 on any port get CORS access', async () => {
  for (const origin of ['http://localhost:3000', 'http://127.0.0.1:8000', 'http://localhost']) {
    const res = await handle(req('/resorts/avoriaz', { origin }), stubFetch());
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), origin, origin);
  }
});

test('other origins get no CORS access', async () => {
  for (const origin of ['https://example.com', 'null', 'https://chemins-du-soleil.diek.us.evil.com',
    'http://chemins-du-soleil.diek.us', 'http://localhost.evil.com', 'https://localhost:3000']) {
    const res = await handle(req('/resorts/avoriaz', { origin }), stubFetch());
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), null, origin);
    assert.equal(res.headers.get('Vary'), 'Origin');
  }
});

test('unknown slugs, other paths and other methods are refused without calling upstream', async () => {
  const cases = [
    req('/resorts/val-thorens', { origin: PRODUCTION_ORIGIN }),
    req('/resorts', { origin: PRODUCTION_ORIGIN }),
    req('/', { origin: PRODUCTION_ORIGIN }),
    req('/resorts/avoriaz/lifts', { origin: PRODUCTION_ORIGIN }),
    req('/health', { origin: PRODUCTION_ORIGIN }),
    req('/resorts/avoriaz', { origin: PRODUCTION_ORIGIN, method: 'POST' }),
    req('/resorts/avoriaz', { origin: PRODUCTION_ORIGIN, method: 'DELETE' }),
  ];
  for (const r of cases) {
    const { fetch, calls } = stubFetch();
    const res = await handle(r, { fetch });
    assert.ok(res.status >= 400 && res.status < 500, `${r.method} ${r.url} → ${res.status}`);
    assert.equal(calls.length, 0, `${r.method} ${r.url} called upstream`);
  }
});

test('OPTIONS from an allowed origin returns 204 without calling upstream', async () => {
  const { fetch, calls } = stubFetch();
  const res = await handle(req('/resorts/avoriaz', { origin: PRODUCTION_ORIGIN, method: 'OPTIONS' }), { fetch });
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), PRODUCTION_ORIGIN);
  assert.match(res.headers.get('Access-Control-Allow-Methods'), /GET/);
  assert.equal(calls.length, 0);
});

test('an upstream 404 passes through with CORS headers', async () => {
  const res = await handle(req('/resorts/morgins', { origin: PRODUCTION_ORIGIN }),
    stubFetch(() => new Response('{"error":"Resort not found"}', { status: 404 })));
  assert.equal(res.status, 404);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), PRODUCTION_ORIGIN);
});

test('an unreachable upstream gives 502 with CORS headers', async () => {
  const fetch = async () => { throw new TypeError('network down'); };
  const res = await handle(req('/resorts/avoriaz', { origin: PRODUCTION_ORIGIN }), { fetch });
  assert.equal(res.status, 502);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), PRODUCTION_ORIGIN);
});

test('fetchInit (Cloudflare cache options) is passed upstream', async () => {
  const { fetch, calls } = stubFetch();
  await handle(req('/resorts/avoriaz'), { fetch, fetchInit: { cf: { cacheTtl: 300 } } });
  assert.deepEqual(calls[0].init.cf, { cacheTtl: 300 });
});

test('SLUGS matches the resorts in data/resorts.json', () => {
  const url = new URL('../../data/resorts.json', import.meta.url);
  const { resorts } = JSON.parse(readFileSync(url, 'utf8'));
  assert.deepEqual([...SLUGS].sort(), resorts.map((r) => r.slug).sort());
});

// open-piste only returns Access-Control-Allow-Origin to localhost pages, so
// the deployed app can't read it from the browser. This proxy fetches the
// resort record server-side (where CORS doesn't apply) and hands it back with
// CORS headers for the app's own origins only. See README.md.

export const UPSTREAM = 'https://open-piste.raed.workers.dev';

export const PRODUCTION_ORIGIN = 'https://chemins-du-soleil.diek.us';

const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

// The `slug` of every resort in data/resorts.json (handler.test.js checks they
// match). Uncovered ones just get open-piste's own 404 back.
export const SLUGS = [
  'avoriaz', 'morzine', 'les-gets', 'chatel', 'chapelle-abondance',
  'abondance', 'st-jean-aulps', 'torgon', 'morgins', 'champoussin',
  'les-crosets', 'val-dilliez', 'champery',
];

const ROUTE = /^\/resorts\/([a-z0-9-]+)$/;

export function isAllowedOrigin(origin) {
  return origin === PRODUCTION_ORIGIN || (origin != null && LOCAL_ORIGIN.test(origin));
}

function corsHeaders(request) {
  const headers = new Headers({ Vary: 'Origin' });
  const origin = request.headers.get('Origin');
  if (isAllowedOrigin(origin)) headers.set('Access-Control-Allow-Origin', origin);
  return headers;
}

function reply(request, status, body = null, extra = {}) {
  const headers = corsHeaders(request);
  for (const [k, v] of Object.entries(extra)) headers.set(k, v);
  if (body != null) headers.set('Content-Type', 'application/json');
  return new Response(body == null ? null : JSON.stringify(body), { status, headers });
}

/**
 * Handle one request. `fetch` is injected so tests can stub the upstream;
 * `fetchInit` lets the Worker entry add Cloudflare cache options.
 */
export async function handle(request, { fetch, fetchInit = {} }) {
  const { method } = request;

  if (method === 'OPTIONS') {
    return reply(request, 204, null, { 'Access-Control-Allow-Methods': 'GET, HEAD' });
  }
  if (method !== 'GET' && method !== 'HEAD') {
    return reply(request, 405, { error: 'Method not allowed' }, { Allow: 'GET, HEAD, OPTIONS' });
  }

  const match = ROUTE.exec(new URL(request.url).pathname);
  if (!match || !SLUGS.includes(match[1])) {
    return reply(request, 404, { error: 'Not found' });
  }

  let upstream;
  try {
    upstream = await fetch(`${UPSTREAM}/resorts/${match[1]}`, { method, ...fetchInit });
  } catch {
    return reply(request, 502, { error: 'Upstream unavailable' });
  }

  const headers = corsHeaders(request);
  for (const name of ['Content-Type', 'Cache-Control', 'Last-Modified']) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers });
}

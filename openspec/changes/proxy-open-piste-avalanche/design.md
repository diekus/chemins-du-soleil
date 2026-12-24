# Design

## Context

- The site is static, served by GitHub Pages (`CNAME`, `_config.yml`), so it can't run server code. Any proxy has to live somewhere else.
- `src/conditions.js:fetchOpenPiste(slug)` makes a plain `fetch` to `https://open-piste.raed.workers.dev/resorts/{slug}` with no custom headers. That makes it a CORS *simple request*, so the browser sends no preflight; it only checks `Access-Control-Allow-Origin` on the response.
- open-piste mirrors the request's `Origin` into `Access-Control-Allow-Origin` only for `localhost`/`127.0.0.1`, and sends `Vary: Origin`. Every other origin gets the body but no CORS header. Its canonical host `open-piste.raed.dev` behaves the same.
- `app.js` already turns a thrown fetch error into the last stored reading or "unavailable" (`loadAvalanche`, and `.catch(() => ({}))` in the overview loaders). So the app's failure behaviour needs no change.
- The app reads only `weather.avalanche_risk` from the record. open-piste updates its data about four times a day.
- `sw.js` keeps live-conditions origins out of its cache through `NETWORK_ONLY_ORIGINS`.

## Goals / Non-Goals

**Goals:**
- Avalanche risk works on the production origin with no change to how it's shown.
- The proxy is small and stateless. Its logic can be unit-tested with `node --test` alongside the rest of the suite.
- The proxy can't be used as a general relay to open-piste, or to anything else.

**Non-Goals:**
- Reshaping or trimming the open-piste record. The proxy passes it through unchanged, so `readAvalanche()` stays as it is.
- Adding coverage for the five resorts open-piste has no record for.
- Using open-piste's update time as the reading's timestamp instead of the fetch time. That's an existing behaviour and stays out of scope.
- Proxying Open-Meteo, which already sends `Access-Control-Allow-Origin: *`.

## Decisions

**1. A Cloudflare Worker that we own, kept in this repo under `workers/open-piste-proxy/`.**
open-piste is itself a Worker, and the free tier (100k requests/day) covers this app many times over. The Worker's source lives next to the app so that its slug list and the app's `data/resorts.json` can't silently drift apart. Alternatives considered:
- Asking open-piste to allow our origin: no code at all, but it depends on a third party and offers no fix in the meantime. It's still worth requesting. Once they allow the origin, this proxy can be retired (see Migration Plan).
- A scheduled GitHub Action that publishes a snapshot JSON: no extra service, but it adds commit or deploy churn, and the readings could lag by a few hours.
- Public CORS proxies (corsproxy.io and similar): unreliable, rate-limited, and they'd route users' requests through an unknown third party. Rejected.

**2. Split the logic into a pure handler so it can be tested.**
`workers/open-piste-proxy/handler.js` exports `handle(request, { fetch })`, which returns a `Response`. `index.js` is a thin `export default { fetch: (req) => handle(req, { fetch }) }`. `handler.test.js` drives `handle` with fake `Request` objects and a stub `fetch` using Node's built-in `Request`/`Response` (Node ≥18). `npm test` gets the worker test added to its glob.

**3. Allow-lists.**
- *Origins*: the exact `https://chemins-du-soleil.diek.us`, plus `http://localhost:<any port>` and `http://127.0.0.1:<any port>`, matched with an anchored regex. For an allowed origin, the response sets `Access-Control-Allow-Origin: <that origin>`. Every response sets `Vary: Origin`, so Cloudflare and browser caches don't mix responses between origins.
- *Paths and slugs*: only `GET`/`HEAD /resorts/{slug}`, where `slug` is in a constant `SLUGS` array, the 13 `slug` values from `data/resorts.json`. Allowing all 13, not just the 8 open-piste covers today, means new upstream coverage works without a redeploy, and uncovered slugs simply get open-piste's 404 back. A test checks that `SLUGS` equals the set of slugs in `data/resorts.json`, so adding a resort without updating the proxy fails `npm test`. Any other path, slug or method gets `404`/`405` and the handler never calls `fetch`.
- `OPTIONS` returns `204` with `Access-Control-Allow-Methods: GET, HEAD` for allowed origins. The app doesn't need it today (simple request), but it costs nothing and covers future headers.
- We don't import the JSON into the Worker. Import attributes work differently in wrangler's bundler than in Node's test runner, so a constant plus a parity test is simpler and works the same in both.

**4. Pass upstream responses through, adding only CORS headers.**
Status, body, `Content-Type` and `Cache-Control` all come from open-piste. A 404 therefore reaches the app as a normal non-OK response, not a CORS failure, and the app treats it as "unavailable". If the upstream `fetch` throws, the handler returns `502` with CORS headers, so the browser can see the failure. The upstream is `https://open-piste.raed.workers.dev`, the host the app uses today; its `max-age=300` is right for data that changes a few times a day. The upstream fetch passes `cf: { cacheTtl: 300 }`, so repeated requests from many users hit Cloudflare's edge cache, not open-piste.

**5. App changes are just the URL.**
`OPEN_PISTE_BASE` in `src/conditions.js` changes to the proxy URL, and `NETWORK_ONLY_ORIGINS` in `sw.js` swaps the old origin for the proxy origin. `CACHE_NAME` gets bumped so clients pick up the new `conditions.js`.

**6. Attribution goes on the privacy page.**
It's already linked from the footer on every load and already lists third-party services. The open-piste bullet gets the required CC BY 4.0 credit line and a link, plus a sentence saying lookups go through a small proxy run by the project, which sees only the resort name and standard request metadata (IP, user agent) like any web request. `privacy.html` is English-only static HTML today, so no locale keys are needed.

## Risks / Trade-offs

- [The proxy is a new thing to keep running] → It's stateless and about 60 lines, on the free tier. If it goes down, the app shows "unavailable", exactly as it does today.
- [open-piste changes its API or blocks Worker-to-Worker traffic] → Shows as upstream errors, and so as "unavailable". No invented data. The `/health` endpoint and the open-piste status page help diagnose it.
- [Our Worker becomes a free mirror of open-piste for others] → The origin and slug allow-lists limit it to 13 records. Non-browser clients ignore CORS anyway and could hit open-piste directly, so nothing new is exposed.
- [Rate or volume limits on the free tier] → Edge caching (300 s) means open-piste sees at most about 13 requests per 5 minutes per Cloudflare location, whatever our traffic. The Worker's own limit is 100k requests/day.
- [The production origin changes, for example a new domain] → Update the origin constant and redeploy. A test pins the current origin so the change is deliberate.

## Migration Plan

1. Deploy the Worker (`npx wrangler deploy` from `workers/open-piste-proxy/`). Check with `curl -H "Origin: https://chemins-du-soleil.diek.us"` that the response carries `Access-Control-Allow-Origin`, and that a foreign origin gets none.
2. Ship the app change (base URL, `sw.js`, privacy page). Merging to `main` publishes it on GitHub Pages.
3. Check on the live site that the avalanche level shows for a covered resort (for example `st-jean-aulps`) and that the console has no CORS errors.
4. **Rollback**: revert the app commit. The app goes back to calling open-piste directly, which is broken on production but harmless. The Worker can stay deployed or be deleted.
5. **Optional retirement**: if open-piste adds our origin to its allow-list, point `OPEN_PISTE_BASE` back at it and delete the Worker.

## Open Questions

- Hostname: the default `open-piste-proxy.<account>.workers.dev`, or a custom subdomain such as `api.chemins-du-soleil.diek.us` (which needs `diek.us` DNS on Cloudflare)? It only changes the `OPEN_PISTE_BASE` value and the `sw.js` origin, so it can be decided at deploy time.

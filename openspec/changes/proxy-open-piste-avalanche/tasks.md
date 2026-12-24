# Tasks

## 1. Proxy Worker

- [x] 1.1 Create `workers/open-piste-proxy/handler.js` exporting `handle(request, { fetch })`. It applies the origin allow-list (exact production origin, plus `localhost`/`127.0.0.1` on any port), the `SLUGS` constant (the 13 slugs from `data/resorts.json`), and the `GET`/`HEAD /resorts/{slug}` route. It passes upstream responses through with CORS headers and `Vary: Origin`, returns `502` when the upstream fetch throws, and `204` for allowed-origin `OPTIONS`. Verify by running `node -e "import('./workers/open-piste-proxy/handler.js')"` without errors.
- [x] 1.2 Add `workers/open-piste-proxy/handler.test.js` covering every scenario in `specs/avalanche-risk-source/spec.md` that the proxy owns: production and localhost origins get `Access-Control-Allow-Origin`, a foreign origin gets none, unknown slugs/paths/methods return 4xx without calling the stub `fetch`, a 404 upstream passes through with CORS headers, a thrown upstream fetch gives `502`, and `SLUGS` equals the set of slugs in `data/resorts.json`. Verify with `node --test workers/open-piste-proxy/handler.test.js`, which should pass.
- [x] 1.3 Add `workers/open-piste-proxy/index.js` (the thin Worker entry that calls `handle` with the global `fetch`, passing `cf: { cacheTtl: 300 }` upstream) and `wrangler.toml` (name `open-piste-proxy`, `main = "index.js"`, a current `compatibility_date`). Verify with `npx wrangler deploy --dry-run` from that folder, which should bundle without errors.
- [x] 1.4 Extend the `test` script in `package.json` to include `workers/**/*.test.js`. Verify that `npm test` runs and passes both the `src` and worker tests.
- [x] 1.5 Add a short `workers/open-piste-proxy/README.md`: what the proxy is for (open-piste's localhost-only CORS), how to deploy it (`npx wrangler login`, `npx wrangler deploy`), how to check it with `curl -H "Origin: …"`, and when it can be retired. Verify that following its curl commands against a local `npx wrangler dev` gives the documented headers.

## 2. Deploy the proxy (needs the owner's Cloudflare account)

- [x] 2.1 The owner runs `npx wrangler login` and `npx wrangler deploy` from `workers/open-piste-proxy/` and notes the deployed URL (and decides between the default workers.dev hostname and a custom one, per design.md). Verify that `curl -sD - -o /dev/null -H "Origin: https://chemins-du-soleil.diek.us" <proxy>/resorts/st-jean-aulps` shows `200` and `access-control-allow-origin: https://chemins-du-soleil.diek.us`, and the same request with `Origin: https://example.com` shows no `access-control-allow-origin`.

## 3. Point the app at the proxy

- [x] 3.1 Change `OPEN_PISTE_BASE` in `src/conditions.js` to the deployed proxy URL. Verify by serving the app locally (`npx serve .`): the Network panel shows the resort request going to the proxy, and the avalanche badge shows for a covered resort.
- [x] 3.2 In `sw.js`, replace `https://open-piste.raed.workers.dev` in `NETWORK_ONLY_ORIGINS` with the proxy origin, update the comment, and bump `CACHE_NAME`. Verify that with DevTools → Application → Cache Storage, no proxy response gets cached after a reload.
- [x] 3.3 Update `privacy.html` "Third-party services": the open-piste bullet gets the CC BY 4.0 credit "open-piste (https://open-piste.raed.dev), original data from Lumiplan resort bulletins" with links, and a sentence saying avalanche lookups go through a small proxy run by the project that sees only the resort name and standard request metadata. Verify by opening `privacy.html` and checking the credit and links render.
- [x] 3.4 Update `CLAUDE.md` (live-conditions data flow, step 3, and the PWA network-only note) to describe the proxy and why it exists. Verify that a grep for `open-piste.raed.workers.dev` across `src/`, `sw.js` and `CLAUDE.md` only finds it as the proxy's upstream, documented as such.

## 4. Integration check on production

- [x] 4.1 After merging to `main` and GitHub Pages publishing it, open `https://chemins-du-soleil.diek.us` (after the service worker updates) and pick St-Jean-d'Aulps. Verify that the console has no CORS errors, the avalanche level shows on the weather card and in the Resorts tab for covered resorts, uncovered resorts (for example Morgins) still say "unavailable", and the Alerts tab appears when any covered resort is at level ≥ 2.

## Workflow follow-up

- Optionally ask the open-piste maintainer to allow `https://chemins-du-soleil.diek.us`. If they do, the proxy can be retired as described in design.md, Migration Plan, step 5.
- Archive the change once the production check passes.

# open-piste proxy

A tiny Cloudflare Worker that lets the deployed app read avalanche risk from
[open-piste](https://open-piste.raed.dev).

**Why it exists:** open-piste only sends `Access-Control-Allow-Origin` to
`localhost`/`127.0.0.1` pages, so the browser blocks its responses on
`https://chemins-du-soleil.diek.us` ("CORS request did not succeed"). This
Worker fetches the record server-side, where CORS doesn't apply, and returns it
unchanged with CORS headers for the app's own origins only.

What it serves:

- `GET`/`HEAD /resorts/{slug}`, only for the slugs in `data/resorts.json`
  (`SLUGS` in `handler.js`; `npm test` fails if the two drift apart).
- Everything else gets `404`/`405`, without contacting open-piste.
- open-piste's status codes pass through (e.g. `404` for resorts it doesn't
  cover). If open-piste can't be reached, it returns `502`.
- Records are cached at Cloudflare's edge for 5 minutes.

Data: CC BY 4.0, open-piste (https://open-piste.raed.dev), original data from
Lumiplan resort bulletins.

## Deploy

From this folder:

```bash
npx wrangler login      # opens a browser to sign in to Cloudflare (free account is fine)
npx wrangler deploy     # prints the URL, e.g. https://open-piste-proxy.<account>.workers.dev
```

Then set `OPEN_PISTE_BASE` in `src/conditions.js` and the matching entry in
`NETWORK_ONLY_ORIGINS` in `sw.js` to that URL.

Redeploy after changing `handler.js` (for example, after adding a resort or
changing the production domain in `PRODUCTION_ORIGIN`).

## Check it

```bash
PROXY=https://open-piste-proxy.<account>.workers.dev   # or http://localhost:8787 under `npx wrangler dev`

# The app's origin: expect 200 and access-control-allow-origin: https://chemins-du-soleil.diek.us
curl -sD - -o /dev/null -H "Origin: https://chemins-du-soleil.diek.us" $PROXY/resorts/st-jean-aulps

# Any other origin: expect 200 but NO access-control-allow-origin header
curl -sD - -o /dev/null -H "Origin: https://example.com" $PROXY/resorts/st-jean-aulps

# A slug the app doesn't use: expect 404
curl -s -o /dev/null -w "%{http_code}\n" $PROXY/resorts/val-thorens
```

## Retiring it

If open-piste adds `https://chemins-du-soleil.diek.us` to its CORS allow-list,
point `OPEN_PISTE_BASE` (and `sw.js`) back at `https://open-piste.raed.workers.dev`
and delete the Worker (`npx wrangler delete`).

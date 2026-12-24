# Proposal

## Why

On the live site (`https://chemins-du-soleil.diek.us`) every avalanche reading fails with "Cross-Origin Request Blocked … CORS request did not succeed". The open-piste API (`open-piste.raed.workers.dev`, and its canonical `open-piste.raed.dev`) returns `Access-Control-Allow-Origin` only for `localhost`/`127.0.0.1` origins. Requests from any other origin, ours included, get a 200 with `Vary: Origin` and no CORS header (checked with curl on 2026-12-24). The browser therefore drops every response. On the live app, avalanche risk shows "unavailable" for every resort and the Alerts tab never appears. Local testing can't catch this.

## What Changes

- Add a small read-only proxy, our own Cloudflare Worker, that fetches the open-piste resort record on the server (where CORS doesn't apply) and returns it with `Access-Control-Allow-Origin` for the app's origins only (production, plus localhost for development).
- The proxy only allows `GET /resorts/{slug}` for the open-piste slugs listed in `data/resorts.json`. Any other path or slug is refused, so it can't be used as an open relay.
- The proxy passes open-piste's own status codes through. A 404 for a resort open-piste doesn't cover still reaches the app as a failure, which the app already shows as "unavailable".
- Point `src/conditions.js` at the proxy instead of `open-piste.raed.workers.dev`. Replace the open-piste origin in `sw.js`'s `NETWORK_ONLY_ORIGINS` with the proxy origin, and bump `CACHE_NAME`.
- Credit open-piste as its CC BY 4.0 licence requires ("open-piste (https://open-piste.raed.dev), original data from Lumiplan resort bulletins"). Today the app only names it on the privacy page. Also update the privacy page to say that avalanche lookups now go through the project's own proxy.
- No change to how readings are shown, cached in `localStorage`, or refreshed on wake.

## Capabilities

### New Capabilities
- `avalanche-risk-source`: where the app gets avalanche risk from. That source must be readable from the deployed origin, must not become an open relay, must report a missing reading as unavailable rather than guessing one, and must credit the upstream data.

### Modified Capabilities
<!-- None: live-conditions-refresh's requirements (refresh-on-wake timing, keeping readings visible during refresh) are unchanged. -->

## Impact

- **New code**: `workers/open-piste-proxy/` (Worker script + `wrangler.toml`), deployed separately from the GitHub Pages site. It needs a Cloudflare account (free tier) and a one-time `wrangler deploy`. GitHub Pages can't host it because it serves static files only.
- **App code**: `src/conditions.js` (base URL), `sw.js` (network-only origin list, `CACHE_NAME`), `privacy.html` (third-party wording and attribution), and possibly a settings or footer attribution line plus locale keys in `locale/*.json`.
- **Docs**: `CLAUDE.md` live-conditions data flow, step 3.
- **Dependencies**: a new runtime dependency on our own Worker, which in turn depends on open-piste. `wrangler` is used only to deploy and isn't added to the app's install.
- **Unaffected**: Open-Meteo weather (it already sends `Access-Control-Allow-Origin: *`), route finding, and the meet-up feature.

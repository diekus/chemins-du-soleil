# Proposal

## Why

Chemins du Soleil suggests ski routes and shows live conditions, but much of what it shows is approximate or comes from others:
- the route network is generated from OpenStreetMap;
- node positions are approximate;
- there's no lift open/closed status;
- weather and avalanche risk come from third-party services that may be wrong or missing.

Nothing in the app tells users this, or that they stay responsible for their own decisions on the mountain. The app needs a clear disclaimer: accuracy isn't guaranteed, the developer isn't responsible for what users do, and users must check for themselves and use their own judgement before following a route or skiing.

## What Changes

- Add a standalone **disclaimer page** (`disclaimer.html`) in all five app languages (en/fr/es/it/nl). It's built from the locale dictionaries like `setup.html`, with the same language picker, theme handling and offline availability. It states:
  - The app is a planning aid. Routes, positions, difficulty grades and live conditions may be incomplete, out of date or wrong, and nothing is guaranteed.
  - The app doesn't know whether lifts or pistes are open, closed or groomed, or about hazards on the day.
  - Users are responsible for their own actions and safety. They must follow official piste maps, signage, closures and ski-patrol instructions, check conditions and avalanche bulletins themselves, ski within their ability, and use their own judgement.
  - The developer accepts no liability for loss, injury or damage from using the app, to the extent the law allows.
  - In an emergency, call 112.
- Link the page from the footer of the app and of the standalone pages (next to "Privacy Policy"), and from the Settings tab.
- Add a **short reminder on routes**: one line under the route result cards and in the route detail view ("Routes are approximate — always check signage, closures and conditions yourself."), linking to the page. It doesn't block anything and isn't a popup.
- Add the new page and its script to the service worker's precache so they work offline, and bump `CACHE_NAME`.

## Capabilities

### New Capabilities
- `safety-disclaimer`: the app's statement of its limits and of user responsibility. What it must say, in which languages, where it must be reachable from, and the reminder shown alongside routes.

### Modified Capabilities
<!-- None. -->

## Impact

- **New files**: `disclaimer.html`, `src/disclaimer.js`.
- **Changed**:
  - `index.html`, `setup.html`, `reference.html`, `privacy.html` (footer link);
  - `src/components/settings-panel.js` (link);
  - `src/components/route-result.js` and `src/components/route-detail.js` (reminder line);
  - `css/components.css` (reminder style);
  - `locale/{en,fr,es,it,nl}.json` (new keys);
  - `sw.js` (precache plus `CACHE_NAME`);
  - `CLAUDE.md` (standalone pages list).
- **Translations**: I'll write the fr/es/it/nl text. Since this is safety and legal wording, a native speaker should review it before relying on it.
- **Legal**: this is a plain-language disclaimer, not legal advice. Whether a liability limitation holds depends on local law (France, Switzerland, users' home countries); consumer law generally doesn't allow excluding liability for gross negligence or personal injury caused by fault. A lawyer's review is recommended if you need more than a good-faith notice.
- **Unaffected**: route finding, live-conditions data, and the foldable layouts. The reminder sits inside the existing scrollable route panel.

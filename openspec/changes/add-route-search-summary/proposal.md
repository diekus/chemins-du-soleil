# Proposal

## Why

The Routes tab shows the routes found but never says what was searched. Someone opening a shared link, or coming back to a remembered search the next day, has to work out the start, destination and difficulty choices from the steps.

## What Changes

- Add a short search summary at the very top of the Routes tab, above the Route 1 | 2 | 3 tabs: the start and destination ("Morzine → Champéry") and, below, the difficulty choices ("Up to red · Prefer blue").
- The preference is left out when it is "Any".
- The summary also shows when only one route is found (no route tabs) and when no route is found, so the user can see which choices led there.
- For a Meet up route, the destination reads "Shared location".
- It is translated in all five languages and is information only: editing a search stays on Home.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `routes-section`: adds the search summary, and changes "Switching between found routes" so the route tabs come right after the summary instead of being the first thing in the tab.

## Impact

- `src/components/route-detail.js` (summary markup), `src/app.js` (passes the search to it), `src/route-view.js` (shared difficulty names), `src/icons.js` (arrow).
- `css/components.css` and `css/foldable.css` (the pinned header gets taller on half-open foldables).
- `locale/*.json`, `data/changelog.json`, `sw.js` cache version, `CLAUDE.md`.
- No change to route finding, link format or stored data.

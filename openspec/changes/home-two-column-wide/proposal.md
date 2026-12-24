# Proposal

## Why

On tablets and desktops the Home tab is a single 480px column in the middle of the window. Most of the screen is empty, and the weather card opens as a one-line strip, so to read the full conditions people have to expand it even though there is plenty of room. On a wide screen the search form and the conditions can sit side by side, with nothing hidden.

## What Changes

- At the desktop breakpoint (≥ 900px, the width where the tab bar moves into the header), Home becomes two columns: the search form (Route / Meet up switcher, difficulty, preference, Find) on the left, and the "What's new" card above the weather card on the right. The resort picker (`<location-gate>`) takes the weather card's place in the right column when no resort has been chosen yet.
- Below 900px Home stays exactly as it is today: one column, in the current order.
- On wide screens the weather card opens expanded instead of as the one-line strip. Its show more / show less toggle stays, so people can still collapse it.
- If the window crosses the breakpoint (resize, rotate, unfold), the card follows the new width unless the user has toggled it since the page loaded. Their choice is kept until the next load.
- No change to how the card looks when expanded or collapsed, to the snow effect, or to the other tabs.

## Capabilities

### New Capabilities
- `home-layout`: How the Home tab arranges the search form, the "What's new" card and the weather card at different screen widths, and whether the weather card starts expanded or collapsed.

### Modified Capabilities
<!-- None: weather-card-effects covers only the snow decoration, which is unchanged. -->

## Impact

- `css/layout.css`: a two-column grid for `#view-home .app-main` at `min-width: 900px` (and a wider max-width there, like Resorts and Routes).
- `index.html`: possibly wrapping the right-column items so they stack together; DOM order is kept.
- `src/components/weather-hero.js`: initial expanded state from a `matchMedia('(min-width: 900px)')` query, following changes until the user toggles.
- `src/app.js`: the header temperature badge (shown when the weather card scrolls out of view) should keep working with the card in the right column; no logic change expected.
- `data/changelog.json` entry in all five languages and a `CACHE_NAME` bump in `sw.js`, since this is user-visible.
- Foldables: Home is deliberately posture-independent (see CLAUDE.md). The two columns are chosen by width only, never by posture.

# Design

## Context

- `#view-home .app-main` is a flex column capped at `max-width: 480px` (`css/layout.css`). Its children, in DOM order: `<whats-new-card>`, `<location-gate>`, `<weather-hero>`, `.search-panel` (the form). Only one of `<location-gate>` / `<weather-hero>` shows at a time; `app.js` toggles their `hidden`.
- 900px is already the app's desktop breakpoint: the tab bar moves into the header there, and Resorts and Routes widen their `.app-main` (1080px / 1040px).
- `<weather-hero>` keeps a private `#expanded = false` and re-renders its whole `innerHTML` on every data, avalanche, vicinity or locale change, so whatever `#expanded` holds survives those re-renders already. The toggle wraps the change in `animateHeightChange()`.
- `app.js` watches `<weather-hero>` with an IntersectionObserver to show a temperature badge in the header when the card scrolls out of view, and `nextFocusableAfter()` moves focus forward in DOM order when the "What's new" card is closed.
- Home is deliberately the same in every foldable posture (CLAUDE.md, "Foldable device support").

## Goals / Non-Goals

**Goals:**
- Pure CSS layout switch at 900px, with the DOM order (and so focus and reading order) unchanged.
- The weather card's starting state follows the same 900px query, with one source of truth for the breakpoint per file.

**Non-Goals:**
- Remembering the user's expand/collapse choice across loads (`localStorage`). The spec keeps it for the page's lifetime only.
- Any change to the card's expanded or collapsed markup, the snow effect, `<location-gate>`, or `foldable.css`.
- A third column or a different arrangement for very wide screens.

## Decisions

**1. Wrap the right-column items in one element, instead of placing each in a grid cell.**
`index.html` gets `<div class="home-aside">` around `<whats-new-card>`, `<location-gate>` and `<weather-hero>`, in their current order, followed by `.search-panel`. Below 900px the wrapper is `display: contents`, so the single column and its `gap` are exactly as today. At ≥ 900px, `#view-home .app-main` becomes `display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; max-width: 1040px`, `.search-panel` goes to column 1 and `.home-aside` to column 2 (row 1 for both), and `.home-aside` is a flex column with the same `gap` as `.app-main`.
- *Alternative:* no wrapper, with `grid-row: 1 / -1` on the form and the three cards auto-placed into column 2. Rejected: hidden cards leave empty implicit rows whose gaps add space, and the placement gets fragile as items are added.
- `display: contents` has had accessibility bugs on elements with roles. The wrapper is a plain `div` with no role, which browsers handle correctly.

**2. DOM order stays "What's new", weather, form.**
The visual order at ≥ 900px is form on the left, cards on the right, but focus and screen readers keep the phone order: the cards come first. That keeps WCAG 1.3.2 / 2.4.3 satisfied (the sequence is still meaningful and identical across widths), keeps `nextFocusableAfter()` correct when the "What's new" card is closed (focus goes to the weather card), and avoids reordering the narrow layout.
- *Alternative:* move the form first in the DOM. Rejected: it would change the phone order, or need CSS `order` on narrow screens, which is the visual/DOM mismatch the spec rules out.

**3. `<weather-hero>` derives its starting state from `matchMedia('(min-width: 900px)')`.**
- A module-level `const WIDE = matchMedia('(min-width: 900px)')`; `#expanded` initialises to `WIDE.matches`.
- A new `#userToggled = false`, set to `true` in the toggle click handler.
- In `connectedCallback` add a `change` listener on `WIDE` (removed in `disconnectedCallback`): if `!#userToggled`, set `#expanded = WIDE.matches` and re-render. No height animation here: it is a layout change, not a user action.
- If focus was inside the card before that re-render, put it back on the new `[data-action="toggle"]` button, since replacing `innerHTML` would otherwise drop it to `<body>`.
- The query string is duplicated in `layout.css` and `weather-hero.js`; a comment on each names the other.
- *Alternative:* `app.js` sets an `expanded` property on the card. Rejected: the card already owns its state and the toggle, so the breakpoint logic belongs with it.

**4. The header temperature badge is left as it is.**
With the card at the top of the right column it scrolls out of view later (if at all) on wide screens, and the IntersectionObserver handles that without changes.

## Risks / Trade-offs

- [Tall expanded weather card next to a short form, leaving empty space under the form] → Accepted. `align-items: start` keeps both columns top-aligned, and the form's dropdown suggestions need room below it anyway.
- [Station-input suggestion lists are clipped by the narrower left column] → Columns are each ~500px at 1040px, wider than today's 480px column, so no clipping. Check during verification.
- [Book-style foldable opened flat crosses 900px, so the column split can fall on the hinge] → Accepted for now: Home is posture-independent by design, and the user asked for the split by width. Note in verification.
- [Expanded card shows on first paint on desktop, so the snowfall plays in the larger card] → No issue: snow already works in both states (weather-card-effects spec).

## Migration Plan

Static deploy with the next GitHub Pages push. Add a `data/changelog.json` entry in all five languages and bump `CACHE_NAME` in `sw.js` so installed apps pick up the new `index.html`, CSS and component. Rollback is a revert of the commit.

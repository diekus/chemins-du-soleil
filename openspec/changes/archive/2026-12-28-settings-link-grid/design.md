# Design

## Context

`src/components/settings-panel.js` renders each of the five links in its own `<p class="settings-hint">`. Settings content is at most 480px wide at every screen size (`.app-main`), so the usable width runs from 288px (320px phone) to 448px. The component re-renders its whole `innerHTML` on language change, so the markup needs no new state. `<html lang>` already follows the app language.

## Goals / Non-Goals

**Goals:**
- A layout that needs no media queries and holds in all five languages.

**Non-Goals:**
- Icons on the tiles. They would mean designing several new glyphs, and the labels are clear alone.
- Restyling "Buy me a coffee", or links on other pages.
- New or shortened labels.

## Decisions

**Markup: a list of plain links.** `<ul class="settings-links" role="list">` holding five `<li><a class="settings-link" href="…">`. A list tells screen reader users how many links there are; `role="list"` is needed because Safari drops list semantics when bullets are removed. Never `role="button"`: these navigate. A `<nav>` landmark was rejected as noise, since the list sits directly under the Settings heading.

**Grid: two columns, falling back to one, in pure CSS.**
`grid-template-columns: repeat(auto-fit, minmax(max(8.5rem, 50% - var(--sp-3)), 1fr))` with `gap: var(--sp-3)`. The `50%` term prevents a third column on wider screens; the `8.5rem` term forces one column when text is enlarged. At the default size 8.5rem is 136px, and a 320px phone gives 138px per column. A fixed `1fr 1fr` was rejected because it squeezes enlarged text; a width media query was rejected because `rem` there ignores the page's own font size.

**Fifth tile spans the row.** `li:last-child:nth-child(odd) { grid-column: 1 / -1; }`, so adding a sixth link later fills the gap by itself.

**Tile style: an outlined button.** `--color-surface` background, 1px `--color-primary` border, `--r-md` radius, `--color-text` semibold label at 0.9375rem, centred, no underline, `min-height: 48px`. Hover, active and focus follow `.meet-share-btn`. Filled `.btn-find` styling was rejected: five solid blocks would compete with Install, the tab's one real action. Primary-coloured text was rejected because `#1E7FBF` on a near-white background falls short of 4.5:1. The link is a flex box filling its `<li>`, so tiles in a row match in height and the whole area is tappable.

**Long words hyphenate.** `hyphens: auto` with `overflow-wrap: anywhere` as the backstop, plus `min-width: 0` on the items. "Wijzigingsoverzicht" (nl) is wider than a tile's text area on a 320px phone. Side padding is `--sp-3` to leave labels the most room.

## Risks / Trade-offs

- [Browsers without a hyphenation dictionary for a language break a long word without a hyphen] → Only affects the narrowest phones, and the label stays complete.
- [Tiles could be mistaken for in-page actions] → Labels name destinations, and they keep link semantics and browser link actions.

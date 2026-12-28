# Design

## Context

See proposal.md for motivation. What shapes the approach:

- `<route-detail>` renders `.detail-map-section` with the map card, size toggle and graph as direct children. `layout.css` (wide) and `foldable.css` (half-open) lay out those children as a flex column, and wide rules key off `:has(.detail-map-card)`.
- The phone layout is already isolated in one query in `components.css`: `(max-width: 899.98px) and (not (device-posture: folded))`. It moves the graph above the map with `order: -1`.
- `#render()` calls `#initMap()` at once. That sizes Leaflet's rotor from the container's box, so creating it inside a hidden box gives the wrong size and zoom.
- The `ResizeObserver` that rebuilds the map is only attached by `#initMap()`, and would treat a collapse (0 × 0) as a resize and rebuild into a hidden box.
- `showRoutes()` in `app.js` sets `routes` on every opening of the Routes tab; route tabs only set `index`. Neither needs changing. Its `localechange` listener also re-ran `showRoutes()`, although `<route-detail>` re-renders itself; that would collapse an open panel, so on the Routes tab the listener now leaves the re-render to the component.

## Goals / Non-Goals

**Goals:** CSS alone decides whether the panel applies, as with every other Routes layout; one code path creates the map, whatever made it visible.

**Non-Goals:** remembering the open state across visits, a preview of the altitude in the collapsed row, removing the smaller/larger map button, or changing wide and foldable layouts.

## Decisions

### Markup: a button plus a wrapper that vanishes outside phones

`.detail-map-section` becomes a `.detail-map-toggle` button (label and `.chevron` with `ICONS.chevronDown`, `aria-expanded`, `aria-controls`) followed by `.detail-map-content`, which holds the card, size button and graph. By default the button is `display: none` and the wrapper `display: contents`, so the wide and foldable rules still see the same flex children. The phone query shows the button, makes the wrapper a flex column with the section's gap, and hides it when the section has `.detail-map-section--collapsed`.

`display: none` takes the contents out of focus order and the accessibility tree without extra ARIA.

Alternatives: `<details>` hides its content at every width unless scripted open, so wide layouts would need a JS width listener. The `hidden` attribute has the same problem, since the global `[hidden]` rule always wins.

### State

A private `#mapOpen = false`, reset to `false` in the `routes` setter and left alone in the `index` setter and in re-renders (language, reconnecting). The toggle flips the class, `aria-expanded` and the chevron's `.chevron--up` in place, without re-rendering, so focus stays on the button. Collapsing also calls `#stopCompass()`, so motion sensors don't run for a map nobody can see.

### The card's observer creates the map

`#render()` observes the card instead of calling `#initMap()`. The observer callback:

1. ignores a zero-sized box (collapsed), leaving any existing map as it is, so zoom survives closing and reopening;
2. with no map yet, creates it immediately;
3. with a map, rebuilds it after the current 150 ms debounce if the size changed.

This covers first opening, widening past 900 px and folding half-open with no `matchMedia` for the panel. The observer's lifetime moves from the map to the rendered card: `#render()` disconnects and re-creates it, and `#teardownMap()` no longer does. The debounced rebuild must check for a zero-sized box again when it runs.

`#initMap()` waits for Leaflet, so after that wait it must also stop if its container is no longer connected (re-rendered), a map already exists (two size changes during loading), or the box is now zero-sized (closed while loading). In the last case the next opening triggers the observer again.

Alternative: call `#initMap()` from the toggle handler. Rejected because widening and folding would each need their own trigger.

### Offline uses the same section

The offline note and the graph go into `.detail-map-content`, instead of the note standing alone and the graph heading `.detail-body`. Phones then behave the same with or without signal. The wide offline column still shows the note, the graph and the route in that order, and stays narrow because there is no `.detail-map-card`. On a half-open foldable the offline graph moves from the route's segment to the map's, beside the note.

### Label

One new key, `detail.mapAndAltitude`, the same in both states because `aria-expanded` carries the state:

| en | fr | es | it | nl |
|---|---|---|---|---|
| Map and altitude | Carte et altitude | Mapa y altitud | Mappa e altitudine | Kaart en hoogte |

The row uses the card look (surface colour, border, `--r-lg`), is at least 48 px tall, and has a visible focus outline.

## Risks / Trade-offs

- [The map is one tap further away, including for Meet up's shared pin] → Intended by the request; the row names the map and sits directly above the route.
- [`display: contents` changes wide or foldable layout] → Those rules use descendant selectors, not `>`; tasks check both layouts explicitly.
- [Changing when the map is created could cause missing, doubled or wrongly sized maps] → One creation path with the guards above, and browser checks for opening during a slow load.
- [The component has no DOM unit tests] → Verified in the browser; adding a DOM test setup is out of scope.

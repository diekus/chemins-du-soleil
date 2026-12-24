# Design

## Context

`showView()` in `src/app.js` switches tabs by setting the `hidden` attribute on each section, and this works. The browser hides `[hidden]` elements through its own stylesheet, though, so any author rule that sets `display` overrides it, whatever its specificity.

Two rules do so today:

| Rule | Effect |
|---|---|
| `#view-routes:has(.detail-map-card) { display: flex }` (`css/layout.css`, from 900px, not folded) | The Routes section stays visible on every tab |
| `route-detail { display: block }` (`css/components.css`), plus the `#view-routes route-detail` variants in `layout.css` | `<route-detail hidden>` stays visible beside the empty state |

Measured in headless Chrome: at 1280px, on each of the other four tabs, `#view-routes` has `hidden` set but computes to `display: flex` and is 695px tall. At 390px it computes to `none`. Adding the rule below made it `none` on all four tabs at 1280px and left the Routes tab's own layout unchanged (`flex`, 711px tall).

The project already works around this one element at a time, with about a dozen `x[hidden] { display: none; }` rules.

## Goals / Non-Goals

**Goals:**
- Make `hidden` reliable for every element, including ones added later.

**Non-Goals:**
- Changing `showView()`, or clearing `<route-detail>` on leaving the tab. The content is kept on purpose, and Routes rebuilds from the link anyway.
- Removing the existing per-element `[hidden]` rules. They become redundant but harmless; removing them would widen a bug fix.

## Decisions

**One global rule in the `base.css` reset: `[hidden] { display: none !important; }`.** It fixes both cases. `!important` is needed because the overriding rules have ID specificity.

Alternatives considered:
- *Add `:not([hidden])` to the `#view-routes` rule.* Smallest diff, but it leaves the `route-detail` case and the next one to be found by users.
- *Remove the route from the DOM on tab change.* Treats the symptom, and adds work to every tab switch.

**A small text-level test for the rule.** `npm test` runs in plain Node with no DOM, so it can only check that `base.css` still contains the rule with `!important`. Real rendering is checked in a browser as part of the tasks. Adding a browser test runner for one rule is not worth a new dependency.

## Risks / Trade-offs

- [Some element relies on being visible while `hidden`] → None was found in the HTML or components: each use of `hidden` means "not shown". The tasks recheck the station suggestions, Meet up cards and the reference page's filter, which toggle it most.
- [The map is laid out while its section has no size] → Phones already hide the section this way, and the `ResizeObserver` in `route-detail.js` rebuilds the map when its card changes size. The tasks check returning to Routes on a wide screen.
- [Installed apps keep the old CSS] → Bump `CACHE_NAME`.

# Design

## Context

See proposal.md for motivation. `<route-detail>` renders the whole Routes tab. Its `.detail-route-header` holds the route tabs and is only rendered for two or more routes. `showRoutes()` in `app.js` reads the search from the link (`from`, `to`, `max`, `pref`, optional `mlat`/`mlon`) and already passes the preference and the meet point.

Two layouts depend on that header:
- Wide screens (`layout.css`): it is an `auto` grid row, so it can grow freely.
- Half-open foldables (`foldable.css`): it is `position: fixed` with a hard-coded `--route-header-h` of 49px (0 without tabs), which also offsets the route panel.

## Goals / Non-Goals

**Goals:**
- Reuse the existing header strip, so the wide-screen and foldable layouts need little change.
- Keep the summary compact: the map and steps matter more.

**Non-Goals:**
- Editing the search from the summary.
- Showing the après-ski place that was picked. The link only stores the lift station it stands for, so the summary shows that station.
- Totals such as stops, lifts or metres climbed, which the route card and altitude graph already show.

## Decisions

**The summary goes inside `.detail-route-header`, above the tablist.** With routes found, the header is now always rendered, and the tablist inside it only for two or more routes. A separate sibling element would need its own grid row and its own fixed position in both fold postures.

**With no route, the summary is rendered without the header wrapper.** The wrapper is fixed to a segment in folded postures, while the "no route" message is in normal flow, so wrapping it would separate or overlap the two.

**The search is passed as one `search` property** (`{ from, to, max }`, node ids and difficulty), set in `showRoutes()` before `routes`, like `meetPoint`. The existing `preferDifficulty` and `meetPoint` supply the rest. Deriving the ends from `route.path` was rejected because it fails when no route is found, and the maximum isn't in the route at all.

**An arrow, not a "from A to B" sentence.** French, Italian and Spanish need different prepositions and articles per place name ("à Champéry" but "aux Gets"), which a template can't get right. The line is an `<h2>` showing `Morzine → Champéry`, with an `aria-label` built from the existing `home.fromLabel` and `home.toLabel`. The arrow is a new `ICONS.arrowRight` following the icon set's convention, `aria-hidden`.

**Two new strings for the difficulty line**, each preceded by the usual `.diff-dot` and joined with "·":

| Key | en | fr | es | it | nl |
|---|---|---|---|---|---|
| `routes.summaryMax` | Up to {difficulty} | Max. {difficulty} | Máx. {difficulty} | Max {difficulty} | Max. {difficulty} |
| `routes.summaryPrefer` | Prefer {difficulty} | Préférence : {difficulty} | Preferencia: {difficulty} | Preferenza: {difficulty} | Voorkeur: {difficulty} |

**Difficulties are looked up, never echoed.** Values come from a link anyone can write. Only own keys of `DIFFICULTY_NAME_KEY` are rendered; anything else is left out, so link text never reaches `innerHTML`. Names come from the network's nodes, not from the link.

**Foldables use a taller fixed header in `rem`.** The summary is limited there to one line for the stations (each name shortened with an ellipsis) and one for the difficulties, so its height is known: `--route-header-h` becomes the summary height, plus 49px when `.detail-route-tabs` is present. Using `rem` keeps it correct with larger text. Measuring the header in JS was rejected because the fold layout is deliberately pure CSS. Everywhere else names wrap.

## Risks / Trade-offs

- [The summary takes about 60px from the map on short wide windows] → Two compact lines with small margins; the map keeps its 120px minimum, and below 700px of window height the altitude graph is drawn 56px tall (as on flip-style foldables) so both still fit. Checked at 1280 × 600.
- [Shortened names on half-open foldables] → The full name stays in the heading's accessible label, and unfolding shows it in full.
- [Lift names carry "(base)" or "(summit)"] → Shown as they are, matching the station search.

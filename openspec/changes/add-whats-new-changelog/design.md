# Design

## Context

- **Standalone pages**: `disclaimer.html` + `src/disclaimer.js` (and `setup.js`, `reference-page.js`) are the pattern to follow:
  - a copied head with the pre-paint theme script;
  - a `<main>` rendered from `t()`, with the same language picker;
  - `[data-i18n]` filling, `trackView()`, re-render on `localechange`;
  - a back link that uses `history.back()` when the user came from the app (`cameFromApp()`), so an open route isn't lost.
- **Storage**: `localStorage` keys are all prefixed `cds:`. `cds:locale` and `cds:theme` are set only by an explicit choice, while `cds:selected-resort`, `cds:weather:*`, `cds:conditions:*`, `cds:alerts-overview` and `cds:resorts-overview` are written during normal use.
- **Service worker**: `sw.js` is cache-first for everything except live-conditions origins, and the cache is replaced only when `CACHE_NAME` changes. So a data file only changes for installed users with a cache bump. That makes "a release" and "a cache bump" the same event as far as users are concerned.
- **Home**: `index.html` `#view-home > main` holds `<location-gate>`, `<weather-hero>`, the search panel and `<route-result>`. `app.js` wires components and owns static translations.
- **Dismiss button style**: there's one already, `.meet-dismiss` (text button, 44px min height, primary colour).

## Goals / Non-Goals

**Goals:**
- One source of release notes, written in all five languages, that both the card and the page read.
- "Should the card show" logic as a pure function, fully unit-tested without a browser.
- Adding a release is just editing one JSON file and bumping `CACHE_NAME`.

**Non-Goals:**
- Fetching release notes from a server or GitHub releases, or showing notes before the new version is installed.
- An "update available, reload" prompt. The service worker already calls `skipWaiting()`/`clients.claim()`, and changing that is a separate concern.
- A per-item "new" badge on features, or a release-notes feed.
- Version numbers. Releases are identified by date.

## Decisions

**1. Release notes live in `data/changelog.json`, not in the locale dictionaries.**

```json
{
  "_meta": { "note": "Newest first. Add an entry and bump CACHE_NAME in sw.js for every user-visible release." },
  "releases": [
    {
      "id": "2026-12-24",
      "date": "2026-12-24",
      "summary": { "en": "…", "fr": "…", "es": "…", "it": "…", "nl": "…" },
      "changes": [ { "en": "…", "fr": "…", "es": "…", "it": "…", "nl": "…" } ]
    }
  ]
}
```

- `id` is the date, with `-2`, `-3` appended for a second release on the same day. It is opaque: comparisons use the release's position in the list, never string order.
- Text is plain, with no HTML. Both the card and the page escape it before inserting it.

Alternative: `changelog.<id>.*` keys in each `locale/*.json`. That gets parity checking from `validate-locales.js` for free, but the dictionaries would grow with every release forever, and keeping one release's text together is easier to review. A test gives the same guarantee (decision 5).

Labels that aren't release text go in the locale dictionaries as usual: card heading, "Updated" line, link text, close label, page title, back link, empty/error text, and the Settings link (`whatsNew.*`, `changelog.*`, `settings.changelogLink`).

**2. `src/release-notes.js` holds the logic; components stay thin.**

- `loadReleaseNotes()` fetches `data/changelog.json` once, memoised, and returns `releases`.
- `releaseText(field, locale)` picks the active locale, falling back to `en`, as `t()` does.
- `whatsNewState({ releases, seenId, hasPriorUse })` is pure and returns `{ show: boolean, release?, markSeen?: id }`:
  - no releases → `{ show: false }`;
  - `seenId` equals the latest id → no card;
  - `seenId` is missing and `hasPriorUse` is false → no card, with `markSeen: latest` (a new user);
  - otherwise (`seenId` is older, unknown or missing for a returning user) → show the latest release.
- `getSeenId()`, `markSeen(id)` and `hasPriorUse()` wrap `localStorage` in `try/catch`, like `theme.js`. If storage throws, state is kept in memory for the visit.

An unknown `seenId`, for example from a release that was removed, counts as not seen, so the card shows once rather than never.

**3. Spotting a returning user from before this feature: any existing `cds:` usage key.**
`hasPriorUse()` returns true if `localStorage` has any key starting with `cds:` other than the new `cds:whats-new-seen`. Weather and conditions caches are written on every normal visit, so anyone who has used the app has some.
- Alternative: treat a missing key as "returning". Every brand-new user would then see the card, which breaks the spec.
- Alternative: treat a missing key as "new". Every existing user would miss the first card, which defeats the point of launching the feature.

New users are marked seen in the same load, before any of their own `cds:` keys are written, so that ordering doesn't matter afterwards.

**4. `<whats-new-card>` component, placed first in Home's `<main>` and hidden by default.**
- `app.js` calls `loadReleaseNotes()` in parallel with the network fetch. It never awaits it on the route-finding path. It computes `whatsNewState()`, calls `markSeen` for new users, and sets `card.release = …` to show it. A load failure is logged and leaves the card hidden, with nothing marked seen.
- The card renders:
  - `<section aria-labelledby>` with a heading ("What's new");
  - a secondary line, "Chemins du Soleil has been updated" plus the localized release date;
  - the summary;
  - a link to `changelog.html#<id>`, labelled "See all changes";
  - a close button showing a new `ICONS.close` × (`icons.js` has none yet; added with the 24×24, stroke-only, `currentColor`, 2px round-cap convention) with `aria-label` "Close What's new".
- It re-renders on `localechange`.
- On close, the card dispatches `dismiss`. `app.js` calls `markSeen(id)`, hides the card and moves focus to the first focusable element after it (the visible `<weather-hero>` toggle or the first search input), which `app.js` knows and the component doesn't.
- On link click, it calls `markSeen(id)` before navigating, with no `preventDefault`.

Placement: above `<location-gate>`/`<weather-hero>`, so it's the first thing seen after an update and doesn't push the search form far down once closed. It's styled as a quiet surface card (`--color-surface`, border, `--r-md`), not an alert, with no animation. The close target is at least 44×44.

**5. Tests and validation.**
`src/release-notes.test.js` (`node --test`) covers:
- every branch of `whatsNewState`;
- `releaseText` fallback;
- `hasPriorUse` with a fake storage.

It also checks the real `data/changelog.json`:
- every release has every `SUPPORTED_LOCALES` code, non-empty, for the summary and every change;
- at least one change per release;
- ids are unique;
- `date` is a valid `YYYY-MM-DD`;
- releases are sorted newest first, by date and then by position.

This mirrors `reference.test.js` running against the real `network.json`. It runs in `npm test`, so a bad entry fails CI.

**6. `changelog.html` + `src/changelog-page.js`, built like `disclaimer.js`.**
The page:
- copies disclaimer.html's head and footer;
- renders the back link, title, language picker, then one `<article id="<id>" aria-labelledby>` per release, with an `<h2>` date (Intl long format, UTC), the summary paragraph and a `<ul>` of changes;
- shows a translated message if loading fails;
- fills `[data-i18n]`, calls `trackView('/changelog')`, and re-renders on `localechange`;
- scrolls to the release in the URL hash after the first render.

`cameFromApp()` is copied from `disclaimer.js`, not shared. Moving it to a shared module would also mean editing `disclaimer.js`, which is out of scope. It's noted as a backlog candidate if a third page needs it.

**7. Backfilled history.**
Releases are grouped by the dates user-visible work landed on `main`, written as user-facing benefits rather than commit messages. Developer-only work is left out (OSM tooling, CLAUDE.md, assetlinks). Planned entries:

| Date | Summary |
|---|---|
| 2026-07-01 | First release: routes between any two lifts with a difficulty cap and preference; installable and offline |
| 2026-08-10 | Live weather for every resort, avalanche risk, expandable weather card |
| 2026-08-21 | New look, desktop layout, side-by-side routes |
| 2026-08-26 | Privacy policy |
| 2026-09-21 | Route detail with live GPS position; alerts across resorts; French, Spanish and Italian |
| 2026-10-03 | Theme picker and install button in Settings; foldable phone layouts |
| 2026-10-05 | Meet up: share your location and get a route to a friend |
| 2026-10-31 | Dutch; install guide; feedback link |
| 2026-11-08 | Lifts and slopes list |
| 2026-11-25 | Network checked against the official map; vertical drop per step; anonymous, cookie-free usage counting; optional support link |
| 2026-12-23 | Live position resumes after unlocking the phone; snowfall on the weather card |
| 2026-12-24 | Après-ski spots as start/destination; avalanche risk on the live site; safety disclaimer |
| *release day* | "What's new" card and this Changelog |

The final entry's date is set when the change ships. It is the release returning users see on the card.

**8. Offline.** Add `/changelog.html`, `/src/changelog-page.js`, `/src/release-notes.js`, `/src/components/whats-new-card.js` and `/data/changelog.json` to `PRECACHE`, and bump `CACHE_NAME`.

## Risks / Trade-offs

- [Someone ships a user-visible change and forgets the changelog entry] → `CLAUDE.md` and `_meta.note` document the rule. It's a process risk with no technical gate, since not every cache bump is user-visible.
- [Entry added without a `CACHE_NAME` bump: installed users never see it] → Same documentation. The release-day checklist in `tasks.md` covers this change.
- [A returning user with cleared storage is treated as new] → They miss one card. The Changelog is still in Settings. Acceptable.
- [A user who only ever opened the page once, before weather loaded, has no `cds:` keys] → Treated as new, and misses this one card. Negligible.
- [The card pushes Home content down on small screens] → It's short: heading, one line, summary, link. It only appears once per release until closed.
- [fr/es/it/nl wording] → Written with care; a native-speaker review is recommended. The test guarantees no language is missing.

## Migration Plan

Static additions deployed with GitHub Pages. The `CACHE_NAME` bump delivers the new files. On their first load after the update, existing users see the card for the release that introduces this feature. Rollback is reverting the commit; the leftover `cds:whats-new-seen` key is harmless.

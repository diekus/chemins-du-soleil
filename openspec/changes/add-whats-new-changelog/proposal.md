# Proposal

## Why

The app updates silently. The service worker swaps in a new version and nothing tells the user. Features like Meet up, après-ski places and the route safety note go unnoticed unless someone stumbles on them, and there's nowhere to see what changed over time.

## What Changes

- Add a **"What's new" card** at the top of the Home tab. It says the app has been updated, gives a one-line summary of the latest release, and links to the Changelog.
  - It appears only for people who used the app before the release. Someone opening the app for the very first time never sees it.
  - It stays on Home across visits until the user closes it with its close button, then stays hidden until the next release. Following its Changelog link also counts as seen.
  - If someone skipped several releases, the card shows the latest one; the Changelog has the rest.
- Add a standalone **Changelog page** (`changelog.html`) listing every release newest first: date, summary and the list of changes. It follows the install guide and disclaimer pages: rendered from the active language, with the same language picker, theme handling, back link and offline availability.
- Keep release notes in one **hand-maintained data file**, `data/changelog.json`, with the text of each release in all five languages (en/fr/es/it/nl). The card and the page both read it. A test checks every entry for all five languages, a unique id, a valid date and newest-first order.
- **Backfill** the Changelog with dated entries for the user-visible features already shipped, from the first release to the safety disclaimer, based on the git history.
- Link the Changelog from the Settings tab.
- Precache the new page, scripts and data file, and bump `CACHE_NAME`.

## Capabilities

### New Capabilities
- `release-notes`: telling users what changed in the app. Covers the "What's new" card on Home (who sees it, when, and how it's dismissed), the Changelog page, and the rules for the release-notes data (languages, ordering, offline availability).

### Modified Capabilities
<!-- None. -->

## Impact

- **New files**:
  - `data/changelog.json`;
  - `changelog.html`, `src/changelog-page.js`;
  - `src/release-notes.js` (loading and the "should the card show" logic) with `src/release-notes.test.js`;
  - `src/components/whats-new-card.js`.
- **Changed**:
  - `index.html` (card on Home) and `src/app.js` (wiring);
  - `src/components/settings-panel.js` (Changelog link);
  - `css/components.css` (card style);
  - `locale/{en,fr,es,it,nl}.json` (card and page labels);
  - `sw.js` (precache plus `CACHE_NAME`);
  - `CLAUDE.md` (standalone pages, and how to add a release).
- **Release process**: every user-visible release from now on adds an entry to `data/changelog.json` and bumps `CACHE_NAME`. Since the service worker is cache-first, an entry only reaches installed apps with a cache bump.
- **Storage**: one new `localStorage` key, the last release the user has seen. No server, nothing sent anywhere.
- **Translations**: I'll write the fr/es/it/nl text; a native-speaker review is worthwhile, as for the disclaimer.
- **Unaffected**: route finding, live conditions, Meet up, and the foldable layouts. The card only appears on Home.

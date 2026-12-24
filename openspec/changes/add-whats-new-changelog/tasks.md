# Tasks

## 1. Release-notes data and logic

- [x] 1.1 Create `data/changelog.json` (`_meta.note` plus `releases`, newest first) with the backfilled entries from design.md decision 7, written as user-facing benefits in en/fr/es/it/nl, plus a final entry for this change dated on release day. Verify by reading each entry against the git history (`git log --date=short main`) so no date or feature is invented.
- [x] 1.2 Create `src/release-notes.js` with `loadReleaseNotes()`, `releaseText()`, the pure `whatsNewState()`, and storage wrappers (`getSeenId`, `markSeen`, `hasPriorUse`) on `cds:whats-new-seen` that fall back to memory when `localStorage` throws. Verify with 1.3.
- [x] 1.3 Add `src/release-notes.test.js`. It covers every `whatsNewState` branch (no releases, seen latest, new user → markSeen, returning user with missing/older/unknown id), `releaseText` fallback to English, and `hasPriorUse` with a fake storage. It also checks the real `data/changelog.json`: all five locales non-empty for every summary and change, at least one change per release, unique ids, valid dates, newest-first order. Verify `npm test` passes, and that temporarily deleting one `nl` string makes it fail, naming the release.

## 2. Labels

- [x] 2.1 Add the `whatsNew.*` (heading, updated line with `{date}`, link text, close label), `changelog.*` (title, back, intro, load error) and `settings.changelogLink` keys to `locale/en.json`, and translated to `fr`, `es`, `it` and `nl`. Verify `node scripts/validate-locales.js` passes.

## 3. "What's new" card

- [x] 3.1 Add `ICONS.close` to `src/icons.js`, following the 24×24 stroke-only `currentColor` convention. Verify it renders at the same weight as `ICONS.back` side by side.
- [x] 3.2 Create `src/components/whats-new-card.js` (`<whats-new-card>`). It's hidden until given a `release`, renders the heading, "updated" line with localized date, escaped summary, a `changelog.html#<id>` link that calls `markSeen` on click, and a ≥44×44 close button with an accessible name that dispatches `dismiss`. It re-renders on `localechange`. Add its style to `css/components.css`: surface card, AA contrast in light and dark, visible focus, no animation. Verify in the browser in both themes, by keyboard, and with VoiceOver reading heading, summary, link and "Close What's new".
- [x] 3.3 Place `<whats-new-card hidden>` first in `#view-home main` in `index.html`. In `src/app.js`, load release notes without blocking route-finding, apply `whatsNewState()` (marking new users seen), show the card, and on `dismiss` mark it seen, hide it and move focus to the next focusable Home element. Verify in the browser with DevTools storage:
  - empty storage → no card, and `cds:whats-new-seen` is set to the latest id;
  - other `cds:` keys but no seen key → card shows;
  - reload without closing → still shown;
  - close → gone after reload, and focus is not on `<body>`;
  - set the seen key to an older id → card shows again;
  - follow the link, come back → no card;
  - block `data/changelog.json` → no card, Home works, no seen key written.

## 4. Changelog page

- [x] 4.1 Create `changelog.html` (head and footer copied from `disclaimer.html`) and `src/changelog-page.js`. It renders the back link (with `cameFromApp()` history-back behaviour), title, language picker, one `<article id>` per release (localized date, summary, changes), and a translated error on load failure. It fills `[data-i18n]`, calls `trackView('/changelog')`, re-renders on `localechange` and scrolls to the hash release. Verify in the browser that:
  - every release shows newest first;
  - switching to French re-renders it, and the app then opens in French;
  - dark theme applies;
  - `changelog.html#<latest id>` scrolls to it;
  - "Back" from the card's link returns to Home.
- [x] 4.2 Add the Changelog link to `src/components/settings-panel.js`, next to the disclaimer link. Verify it appears in Settings and is re-labelled when the language changes.

## 5. Offline, docs and final check

- [x] 5.1 Add `/changelog.html`, `/src/changelog-page.js`, `/src/release-notes.js`, `/src/components/whats-new-card.js` and `/data/changelog.json` to `PRECACHE` in `sw.js`, and bump `CACHE_NAME`. Verify by loading once online, going offline in DevTools, and checking that the Changelog page and the card both still work.
- [x] 5.2 Update `CLAUDE.md`: add `changelog.html` to the standalone pages, `<whats-new-card>` to the components table, `release-notes.js` to shared modules, and a "Releases" note (every user-visible release adds a `data/changelog.json` entry in all five languages and bumps `CACHE_NAME`). Verify by reading the sections back.
- [x] 5.3 Set the final changelog entry's id and date to the release day, then run `npm test` and `npm run validate` and do a pass in all five languages. Verify both commands pass and the card, Settings link and Changelog page read correctly in each language.

## Workflow follow-up

- Have a native speaker review the fr/es/it/nl release notes.
- Archive the change after it's deployed and checked.

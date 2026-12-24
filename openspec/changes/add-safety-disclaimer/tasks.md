# Tasks

## 1. Disclaimer text

- [x] 1.1 Add the `disclaimer.*`, `footer.disclaimer`, `settings.disclaimerLink`, `route.safetyNote` and `route.safetyLink` keys to `locale/en.json`. The text covers every content requirement in `specs/safety-disclaimer/spec.md`: limits, responsibility, liability "to the extent permitted by law", and the emergency number 112. Verify by reading it against each requirement.
- [x] 1.2 Add the same keys, translated, to `locale/fr.json`, `es.json`, `it.json` and `nl.json`, using standard ski terms for each language. Verify that `node scripts/validate-locales.js` passes, meaning key and placeholder parity across all five.

## 2. Disclaimer page

- [x] 2.1 Create `disclaimer.html`, copying `setup.html`'s head (pre-paint theme script, manifest, CSS, logo `<picture>` with `data-scheme`), with an empty `<main id="disclaimer">`. Its footer links to Privacy Policy, Install and the page itself via `data-i18n`. Verify by opening `http://localhost:8000/disclaimer.html` with no console errors.
- [x] 2.2 Create `src/disclaimer.js`, which renders the page from the locale keys: back link, title, localized "last updated" date, sections and lists, plus the same language picker as `setup.js`. It also fills `[data-i18n]`, imports `theme.js`, calls `trackView('/disclaimer')` and re-renders on `localechange`. Verify in the browser that:
  - all four sections and "112" appear;
  - switching to French re-renders everything in French, and the main app opens in French afterwards;
  - forcing dark mode in Settings applies on the page.
- [x] 2.3 Add `/disclaimer.html` and `/src/disclaimer.js` to `PRECACHE` in `sw.js` and bump `CACHE_NAME`. Verify by loading the app once, going offline in DevTools, and checking that `disclaimer.html` still loads fully.

## 3. Links

- [x] 3.1 Add the footer link (`data-i18n="footer.disclaimer"`) to `index.html`, `setup.html` and `reference.html`, and a static English "Disclaimer" link to `privacy.html`'s footer. Verify that each footer shows the link in the active language (English on privacy.html) and that it wraps cleanly at 320px width.
- [x] 3.2 Add the disclaimer link to `src/components/settings-panel.js`, next to the reference and install links. Verify that it appears in the Settings tab and is re-labelled when the language changes.

## 4. Reminder on routes

- [x] 4.1 Add `safetyNoteHTML()` to `src/route-view.js`, returning `<p class="route-safety-note">` with `route.safetyNote` and a link (`route.safetyLink`) to `disclaimer.html`. Add a `.route-safety-note` style to `css/components.css` (secondary text, small, underlined link, AA contrast in light and dark). Verify that `npm test` still passes.
- [x] 4.2 Render the note after the result list in `<route-result>`'s cards template only, and inside `.detail-body` after the share status in `<route-detail>`. Verify in the browser that:
  - the note shows under route cards and in route detail;
  - it's absent while loading and when no route is found;
  - its link opens the disclaimer;
  - it's reachable by keyboard in reading order;
  - in a book-style foldable emulation it scrolls within the route panel.

## 5. Docs and final check

- [x] 5.1 Add `disclaimer.html` (`src/disclaimer.js`) to the standalone pages paragraph in `CLAUDE.md`, and mention the route safety note. Verify by reading the paragraph back.
- [x] 5.2 Run `npm test` and `npm run validate`, then do a final pass across all five languages. Verify that both commands pass and the disclaimer page, footer links, Settings link and route note read correctly in each language.

## Workflow follow-up

- Have a native speaker review the fr/es/it/nl disclaimer text, and consider a lawyer's review if you need more than a good-faith notice.
- Archive the change after it's deployed and checked.

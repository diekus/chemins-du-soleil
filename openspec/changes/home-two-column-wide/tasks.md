# Tasks

## 1. Two-column Home layout

- [x] 1.1 In `index.html`, wrap `<whats-new-card>`, `<location-gate>` and `<weather-hero>` (current order) in `<div class="home-aside">`, kept before `.search-panel`; verify `grep -c home-aside index.html` is 1 and the DOM order is unchanged
- [x] 1.2 In `css/layout.css`, make `.home-aside` `display: contents` by default, and at `min-width: 900px` turn `#view-home .app-main` into a two-column grid (`max-width: 1040px`, `align-items: start`, form in column 1, `.home-aside` in column 2 as a flex column with the same gap), with a comment naming the matching query in `weather-hero.js`; verify in the browser at 390px (identical to before) and 1280px (form left, cards right, tops aligned)
- [x] 1.3 Check the layout's edge cases in the browser at 1280px: "What's new" card shown and then closed (weather card moves up, form doesn't move, focus lands on the weather card), resort picker in place of the weather card, a station-input suggestion list not clipped, and 400% zoom reflowing to one column without horizontal scrolling
- [x] 1.4 Update CLAUDE.md's Architecture "Home" bullet to describe the two columns at ≥ 900px; verify the text matches the implementation

## 2. Weather card starting state

- [x] 2.1 In `src/components/weather-hero.js`, add a module-level `matchMedia('(min-width: 900px)')` (with a comment naming `layout.css`), initialise `#expanded` from it, and set a new `#userToggled` flag in the toggle handler; verify the card loads expanded at 1280px and collapsed at 390px
- [x] 2.2 Add a `change` listener on that query in `connectedCallback` (removed in `disconnectedCallback`) that, unless `#userToggled`, sets `#expanded` to the query's value and re-renders without animation, restoring focus to the toggle button if focus was inside the card; verify by resizing 800px → 1200px → 600px (expands, then collapses), and after a manual collapse at 1200px resizing narrow and back (stays collapsed)
- [x] 2.3 Verify the expanded state survives a data refresh and a language change on a wide screen (switch language in Settings, return to Home: still expanded), and update CLAUDE.md's `<weather-hero>` table row to say it starts expanded at ≥ 900px

## 3. Release

- [x] 3.1 Add a `data/changelog.json` entry at the top (next id for the release date) with a summary and changes in en/fr/es/it/nl describing the side-by-side Home and the expanded weather card on wide screens, and bump `CACHE_NAME` in `sw.js`; verify `npm test` passes (including `src/release-notes.test.js`) and `npm run validate` exits 0

## 4. Integration check

- [x] 4.1 Serve the app (`npx serve .`) and run through Home end to end at 390px, 900px, 899px and 1440px, in light and dark themes: a route search from the left column opens the Routes tab, Meet up page works, the header temperature badge still appears when the weather card scrolls out of view, and nothing on Resorts, Alerts, Settings or Routes changed

# Tasks

## 1. Link grid

- [x] 1.1 In `src/components/settings-panel.js`, replace the five `<p class="settings-hint"><a>` links with one `<ul class="settings-links" role="list">` of `<li><a class="settings-link">` items, keeping order, `href`s and locale keys. Leave the "Support the app" block as it is. Verify in the browser that all five open the same destinations as before (feedback opens an email with its subject filled in).
- [x] 1.2 In the settings-panel section of `css/components.css`, add the grid, last-tile span and tile styles from design.md, including hover, active and `:focus-visible`. Verify at 320px, 390px and 1280px wide that there are two equal columns with "Send feedback" across the last row, tiles in a row share a height, each is at least 48px tall, and clicking a tile's corner opens the link.
- [x] 1.3 Check all five languages at 320px wide and at 200% text size on a 390px screen. Verify no label is cut off or overflows, the page doesn't scroll sideways, and the enlarged text gives one column.
- [x] 1.4 Check accessibility: tab through Settings and verify the order and focus outline; verify in the accessibility tree that the tiles are links in a list of five; verify label contrast is at least 4.5:1 in light and dark, and that tile edges show with forced colours emulated.

## 2. Release

- [x] 2.1 Add an entry at the top of `data/changelog.json` (id per the file's rules, plain text, en/fr/es/it/nl) saying the Settings links are now larger and easier to tap, and bump `CACHE_NAME` in `sw.js`. Verify `npm test` passes and `npm run validate` exits 0.
- [x] 2.2 Update the `<settings-panel>` row in `CLAUDE.md`'s Web Components table to mention the link grid (real links styled as tiles, never buttons). Verify the row matches the shipped markup.

## Workflow follow-up

- Archive the change once reviewed, which creates `openspec/specs/settings-links/spec.md`.

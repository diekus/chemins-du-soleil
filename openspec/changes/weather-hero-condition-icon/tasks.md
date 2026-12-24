# Tasks

## 1. Condition icon on the weather card

- [x] 1.1 In `src/components/weather-hero.js`, import `WEATHER_ICONS` and `weatherIconKey`, and add a helper that returns `<span class="hero-condition-icon" aria-hidden="true">…</span>` for `WEATHER_ICONS[weatherIconKey(d.weatherCode, d.isDay)]`. Verify the loading and unavailable templates don't call it (they take no reading).
- [x] 1.2 Render the icon first inside `.hero-temp-row` in `#expandedHTML()`. Verify in the browser (`npx serve .`) that the expanded card shows the icon left of the temperature, and that it matches the header temperature icon once the header temperature appears on scroll.
- [x] 1.3 Render the icon (with a `hero-condition-icon--compact` modifier) just before `.hero-compact-temp` in `#collapsedHTML()`. Verify the collapsed strip shows it and stays on one line.
- [x] 1.4 In `css/components.css`, add `.hero-condition-icon` (inline-flex, `flex-shrink: 0`, `align-self: center`, SVG ≈2.75rem) and the compact modifier (SVG ≈1.25rem). Leave `.hero-icon` untouched. Make `.hero-card--collapsed` an inline-size container and hide the compact icon below a content width of `18rem`. Verify that a 288px card (320px phone) and 200% text hide the compact icon and the name gets its space back, that a 343px card (375px phone) shows both the icon and the full name, that the expanded temperature/"feels like" alignment is unchanged, and that the icon is legible in both light and dark themes.
- [x] 1.5 Accessibility check: in the accessibility tree (DevTools or a screen reader), confirm the icon isn't exposed, the collapsed toggle's name is still its `aria-label`, and the expanded card reads the condition once from its label. Tap the icon and confirm the card toggles.
- [x] 1.6 Check behaviour against the spec: change resort and confirm the icon updates. Simulate offline with a cached reading and confirm the icon matches that reading. Check a snow reading and confirm flakes pass behind the icon, and that the snowfall doesn't restart on locale change.

## 2. Release

- [x] 2.1 Add a `data/changelog.json` entry at the top (id per the file's rules, plain text, en/fr/es/it/nl) describing the weather icon on Home's weather card, and bump `CACHE_NAME` in `sw.js`. Verify `npm test` passes (including `src/release-notes.test.js`) and `npm run validate` exits 0.
- [x] 2.2 Update the `<weather-hero>` row in `CLAUDE.md`'s Web Components table to mention the condition icon (same lookup as the header and Resorts tab). Verify the row reads correctly.

## Workflow follow-up

- Archive the change once reviewed, so the new requirements merge into `openspec/specs/weather-card-effects/spec.md`.

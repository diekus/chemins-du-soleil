# Design

## Context

- Standalone pages come in two styles today:
  - `privacy.html` is static English HTML with no i18n.
  - `setup.html` + `src/setup.js` render the whole `<main>` from `t()` keys, offer a language picker, import `theme.js`, re-render on `localechange`, fill `[data-i18n]` elements (the footer link), and call `trackView()`. `reference.html` follows the same pattern.
- `i18n.js` resolves the locale with a top-level `await`, so a page module that imports it renders straight into the right language. There's no flash of English.
- The footer in `index.html` uses `data-i18n="footer.privacyPolicy"`, filled by `app.js`. `setup.html` and `reference.html` carry the same link, filled by their own scripts.
- `<route-result>` renders `<ul class="result-cards">` for results, with separate templates for loading and no-route. `<route-detail>` renders `.detail-body`, which ends with the share button and status. In both foldable postures, `.detail-body` is the scrollable route panel.
- `sw.js` precaches every page and module explicitly. A missing entry means the page fails offline.

## Goals / Non-Goals

**Goals:**
- One disclaimer, written once per language in the locale dictionaries, rendered the same way as the install guide.
- A reminder on routes that's visible but adds no interaction cost.

**Non-Goals:**
- A blocking or first-launch acknowledgement (the user chose the non-blocking option).
- Translating `privacy.html`. It stays English; only its footer gains the new link.
- Legal review. The text is a plain-language, good-faith notice (see proposal, Impact).

## Decisions

**1. Build `disclaimer.html` + `src/disclaimer.js` by following `setup.html`/`setup.js`.**
The HTML shell copies setup.html's head: the pre-paint theme script, manifest, CSS and logo `<picture>` with `data-scheme`. Its `<main id="disclaimer">` is filled by `disclaimer.js`, which:
- imports `i18n.js`, `theme.js` and `analytics.js`;
- renders the language picker, the same markup and behaviour as setup.js;
- calls `trackView('/disclaimer')`, as other pages do;
- re-renders on `localechange`.

The alternative, a static page per language (`disclaimer.fr.html` and so on), would duplicate markup five times and miss the stored language choice.

**2. Locale keys: one key per paragraph or list item, no HTML in strings.**
- Page text: `disclaimer.title`, `disclaimer.back`, `disclaimer.updated` (with a `{date}` placeholder), `disclaimer.intro`. Then, for each section, a heading and its items: `disclaimer.accuracy.heading`, `.body`, `.item1…n`; `disclaimer.responsibility.*`; `disclaimer.liability.*`; `disclaimer.emergency.*`.
- Links: `footer.disclaimer`, `settings.disclaimerLink`.
- Reminder: `route.safetyNote` (the sentence) and `route.safetyLink` (the link text, e.g. "Read the disclaimer").

Keeping HTML out of the dictionaries avoids markup injection through translations and keeps `validate-locales.js` parity simple. The "last updated" date is a constant in `disclaimer.js`, formatted with `Intl.DateTimeFormat(getLocale())`.

**3. The reminder goes after the result list and inside `.detail-body`.**
- `<route-result>`: `#cardsHTML` appends `<p class="route-safety-note">…<a href="disclaimer.html">…</a></p>` after the `<ul>`. It's only in the cards template, so loading and no-route states don't show it.
- `<route-detail>`: the same element after `.detail-share-status`. Being inside `.detail-body` means it scrolls with the route panel on foldables, without touching `foldable.css`.

Both use one small helper in `route-view.js`, `safetyNoteHTML()`, which already holds rendering shared by the two components. Styling goes in `components.css`:
- `--color-text-secondary`, smaller font;
- the link keeps the standard underline;
- contrast meets AA in light and dark, using existing tokens;
- no icon, to avoid an alarming look.

It's a plain `<p>` with a normal link, so screen readers and keyboard users get it in reading order with nothing extra to dismiss.

**4. Links:**
- **Footer:**
  - `index.html`, `setup.html` and `reference.html` get `· <a href="disclaimer.html" data-i18n="footer.disclaimer">`, filled by their existing `[data-i18n]` loops.
  - `privacy.html` gets a static English link.
  - `disclaimer.html`'s own footer links to Privacy Policy and Install.
- **Settings:** a `settings-hint` link alongside the reference and install links in `settings-panel.js`.

**5. Offline:** add `/disclaimer.html` and `/src/disclaimer.js` to `PRECACHE`, and bump `CACHE_NAME` (CLAUDE.md requires this whenever `PRECACHE` changes).

## Risks / Trade-offs

- [The fr/es/it/nl wording may be off for a safety/legal text] → Written carefully, with domain terms (piste, balisage, pisteurs-secouristes, etc.); recommend a native-speaker review before relying on it. `validate-locales.js` guarantees no language is missing a key.
- [A liability limitation may not be enforceable everywhere] → Wording says "to the extent permitted by law", and the proposal recommends a lawyer's review.
- [Reminder fatigue: users stop noticing it] → One quiet line, consistent placement, no popups. The cost is low and the page holds the detail.
- [Footer gets crowded on narrow screens] → The footer `<small>` already wraps. Three short links fit at 320px; to be checked during implementation.

## Migration Plan

Static additions, deployed with GitHub Pages as usual. The service worker version bump makes installed apps fetch the new page. Rollback is reverting the commit.

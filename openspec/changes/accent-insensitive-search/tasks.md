# Tasks

## 1. Shared folding helper

- [x] 1.1 Create `src/search-text.js` exporting `foldForSearch(s)` (NFKD, strip `\p{M}`, lower-case, map œ/æ/ß/ø/ł/đ/ı, collapse every run of non-letter/non-digit characters to one space, trim) per design.md; verify it has no imports.
- [x] 1.2 Add `src/search-text.test.js` covering: "Châtel"→"chatel", "Écoles"→"ecoles", "Pré-la-Joux"→"pre la joux", "Roc d'Enfer" and "Roc d’Enfer" both→"roc d enfer", "Mercheuson - Planachaux"→"mercheuson planachaux", "Bœufs"→"boeufs", "Straße"→"strasse", "-" and "'"→"", and that every name in `data/network.json` and `data/places.json` folds to a string of only `[a-z0-9 ]`; verify with `npm test`.

## 2. Station search

- [x] 2.1 In `src/components/station-input.js`, fold each item's name once when `stations` is set and match `#onInput()` with `foldForSearch(query)` as a substring of the folded name, showing no suggestions when the folded query is empty; verify in the served app (`npx serve .`) that "chatel" suggests "Châtel"/"Super-Châtel" with accents shown, "pre la joux" suggests Pré-la-Joux, "pointe de l’au" suggests Pointe de l'Au, an après-ski place is still found by an unaccented query, and choosing a suggestion still fills the field and routes as before.
- [x] 2.2 Update the `<station-input>` row in CLAUDE.md's Web Components table to say matching ignores case, accents, special letters and punctuation (via `search-text.js`), and add `search-text.js` to the Shared modules list; verify both mentions are present.

## 3. Reference page

- [x] 3.1 Replace the local `fold()` in `src/reference-page.js` with `foldForSearch` for both `data-name` and the query; verify on `reference.html` that "ecoles" and "pre la" still filter to the matching lifts/slopes and clearing the filter restores the list.

## 4. Release

- [x] 4.1 Add `/src/search-text.js` to `PRECACHE` in `sw.js` and bump `CACHE_NAME`; verify the path is listed and the version changed.
- [x] 4.2 Add a `data/changelog.json` entry (new id for 2026-12-25 or the release date, `-2` if one exists for that day) with a summary and change in en/fr/es/it/nl, e.g. "Searching for a lift no longer needs accents: type chatel to find Châtel."; verify `npm test` passes (release-notes test) and `npm run validate` passes.

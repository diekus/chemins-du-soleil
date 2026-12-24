# Proposal

## Why

Most lift, station and village names in Portes du Soleil are French (Châtel, Champéry, Pré-la-Joux, Crêt-Béni, Roc d'Enfer). The From/To station search matches only after lower-casing, so typing "chatel" finds nothing for "Châtel", and "pre la joux" finds nothing for "Pré-la-Joux". Typing accents on a phone, with gloves on, on the mountain, is slow and error-prone, and many users' keyboards aren't French. iOS keyboards also turn `'` into a curly `’`, so "Pointe de l’Au" typed on an iPhone doesn't match the network's straight apostrophe either.

## What Changes

- The station search (`<station-input>`, used by From and To on Home) matches names regardless of accents and case: "chatel" finds "Châtel", "ECOLES" finds "Écoles", and an accented query still finds the name ("Châtel" → "Châtel").
- Special letters match their plain-letter spelling: ligatures and similar letters fold too (œ → oe, æ → ae, ß → ss), so the rule holds for any name that uses them in future, not only today's set (é è ê à â ô ç É).
- Punctuation between words is ignored: hyphens, slashes, straight and curly apostrophes, quotes and brackets count as a space, and runs of spaces count as one. "super chatel" finds "Super-Châtel", "saint jean d aulps" finds "Saint-Jean-d'Aulps", "pointe de l’au" finds "Pointe de l'Au".
- Results are shown exactly as before, with the real names and their accents; only the matching changes.
- The lift and slope reference page's name filter uses the same matching, so both searches behave the same (it already ignores accents; it gains the punctuation rule).

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `route-search`: adds a requirement that station search matches names ignoring case, accents, special letters and punctuation between words.

## Impact

- `src/components/station-input.js`: `#onInput()` filter.
- `src/reference-page.js`: its local `fold()` is replaced by the shared helper.
- New shared module (`src/search-text.js`) with a unit test; added to `PRECACHE` in `sw.js`.
- `data/changelog.json` entry in all five languages and a `CACHE_NAME` bump in `sw.js`.
- No data, locale-key or dependency changes.

# Design

## Context

`<station-input>` filters its items in `#onInput()` with `s.name.toLowerCase().includes(q)`, where `q` is the trimmed, lower-cased query. `reference-page.js` already has a private `fold()` (`normalize('NFD')`, strip `\p{Diacritic}`, lower-case) that it applies both to the query and to each list item's `data-name`. Today's names use é è ê à â ô ç É, `'`, `-`, ` - `, `/`, brackets and `"` (counted across `network.json` node and connection names and `places.json`).

## Goals / Non-Goals

**Goals:**
- One shared, pure, unit-tested folding function used by both searches.
- The same fold applied to the query and to the names, so matching stays a plain substring check.

**Non-Goals:**
- Fuzzy or typo-tolerant matching, word-order independence and ranking. Results keep their current order.
- Highlighting the matched part of a name.
- Matching with all spaces removed ("daulps" for "d'Aulps"). Punctuation becomes a space, not nothing, so "saint jean d aulps" matches but "saint jean daulps" does not. This keeps the rule simple and predictable.

## Decisions

**New module `src/search-text.js` exporting `foldForSearch(s)`.** Not added to `format.js`, which is about display formatting and imports `i18n.js` (a top-level `await`), so loading it in a plain Node test pulls in more than needed. A small dependency-free module is easy to test with `node --test` and to import from a component and a page.

**Steps, in order:**
1. `normalize('NFKD')`: splits accented letters into base letter + combining mark, and also turns compatibility forms (ﬁ, full-width letters, `ª`) into plain ones. NFKD rather than NFD because it covers those forms at no extra cost.
2. Remove combining marks with `/\p{M}/gu`. `\p{M}` rather than `\p{Diacritic}`: `\p{Diacritic}` also matches stand-alone characters such as `^`, `` ` `` and `¨`, which then glue words together instead of acting as separators. `\p{M}` takes only the marks that NFKD split off.
3. `toLowerCase()`.
4. Map the letters NFKD does not decompose: `œ→oe`, `æ→ae`, `ß→ss`, `ø→o`, `ł→l`, `đ→d`, `ı→i`. A small explicit table; the first three cover French and German, the rest cost nothing.
5. Replace every run of characters that are not letters or digits (`/[^\p{L}\p{N}]+/gu`) with one space, then `trim()`. This turns hyphens, slashes, apostrophes (`'`, `’`, `‘`), quotes, brackets and repeated spaces into single spaces in one rule, instead of listing punctuation characters one by one.

**Matching:** `foldForSearch(name).includes(foldForSearch(query))`, and an empty folded query means no suggestions (so a query of only `-` behaves like an empty field). Because names that are spaced dashes ("Mercheuson - Planachaux") fold to single spaces, a query with one space matches.

**Fold names once.** `<station-input>` keeps its items in `#stations`; when they are set, store the folded name next to each item (for example a private `Map<key, folded>` or a parallel array) instead of re-folding about 1,000 names on every keystroke. The reference page already folds once into `data-name`.

**Display untouched.** Only the comparison uses folded text; the listbox, the committed input value and the `change` event detail keep the original item.

## Risks / Trade-offs

- [Shorter queries match more names: "e" now also matches every "é"/"É"] → Expected; the list was already unfiltered by relevance. No change to ordering.
- [A Unicode letter outside the table that NFKD doesn't decompose stays as-is] → Harmless: it still matches itself. Extend the table if a real name needs it; the unit test lists the expected folds.
- [Reference page search changes slightly: "pre la" now matches "Pré-la-Joux", which it didn't before] → Intended; both searches behave the same.

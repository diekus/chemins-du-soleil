// Search-text folding shared by every name search (<station-input>, the
// reference page). Fold both the query and the names, then match with a plain
// substring check: case, accents, special letters and punctuation between
// words are ignored ("chatel" finds "Châtel", "pre la joux" finds
// "Pré-la-Joux", "pointe de l’au" finds "Pointe de l'Au"). Only for comparing;
// always display the original name.

// Letters NFKD doesn't split into base letter + mark.
const SPECIAL_LETTERS = { 'œ': 'oe', 'æ': 'ae', 'ß': 'ss', 'ø': 'o', 'ł': 'l', 'đ': 'd', 'ı': 'i' };
const SPECIAL_RE = new RegExp(`[${Object.keys(SPECIAL_LETTERS).join('')}]`, 'g');

/**
 * Lower-case, accent-free form of `s` with only letters, digits and single
 * spaces: "Super-Châtel (base)" → "super chatel base". Punctuation becomes a
 * space, so a query of only punctuation folds to "".
 */
export function foldForSearch(s) {
  return String(s ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')          // marks NFKD split off (é → e + ́)
    .toLowerCase()
    .replace(SPECIAL_RE, ch => SPECIAL_LETTERS[ch])
    .replace(/[^\p{L}\p{N}]+/gu, ' ') // hyphens, apostrophes, brackets, spaces…
    .trim();
}

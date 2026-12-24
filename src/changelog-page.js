// Changelog page (changelog.html): every release in data/changelog.json,
// newest first, in the active language. Built like disclaimer.js, with the
// same language picker and back link; re-renders on 'localechange'.

import { t, getLocale, setLocale, SUPPORTED_LOCALES, LANGUAGE_NAMES } from './i18n.js';
import { loadReleaseNotes, releaseText } from './release-notes.js';
import './theme.js';
import { trackView } from './analytics.js';

const main = document.getElementById('changelog');

let releases = null;   // loaded releases, or null before/after a failed load
let loadFailed = false;

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function releaseHTML(r, locale, dateFormat) {
  const headingId = `release-${r.id}-date`;
  const date = dateFormat.format(new Date(`${r.date}T00:00:00Z`));
  const changes = r.changes.map(c => `<li>${escapeHTML(releaseText(c, locale))}</li>`).join('');
  return `
    <article class="changelog-release" id="${escapeHTML(r.id)}" aria-labelledby="${escapeHTML(headingId)}">
      <h2 id="${escapeHTML(headingId)}"><time datetime="${escapeHTML(r.date)}">${escapeHTML(date)}</time></h2>
      <p class="changelog-summary">${escapeHTML(releaseText(r.summary, locale))}</p>
      <ul>${changes}</ul>
    </article>
  `;
}

function render() {
  const current = getLocale();
  const langOpts = SUPPORTED_LOCALES.map(code =>
    `<option value="${code}"${code === current ? ' selected' : ''}>${LANGUAGE_NAMES[code]}</option>`
  ).join('');
  const dateFormat = new Intl.DateTimeFormat(current, { dateStyle: 'long', timeZone: 'UTC' });

  let body = '';
  if (releases) body = releases.map(r => releaseHTML(r, current, dateFormat)).join('');
  else if (loadFailed) body = `<p role="alert">${t('changelog.loadError')}</p>`;

  main.innerHTML = `
    <p class="back-link"><a href="index.html">&larr; ${t('changelog.back')}</a></p>

    <div>
      <h1 class="section-label">${t('changelog.title')}</h1>
      <p class="changelog-intro">${t('changelog.intro')}</p>
    </div>

    <!-- Reuses the install guide's language-picker styling. -->
    <div class="form-row setup-lang">
      <label for="changelog-lang">${t('settings.languageLabel')}</label>
      <select id="changelog-lang">${langOpts}</select>
    </div>

    ${body}
  `;

  main.querySelector('#changelog-lang').addEventListener('change', e => setLocale(e.target.value));

  document.title = `${t('changelog.title')} — ${t('app.title')}`;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
}

/**
 * Whether we arrived here from the app itself (e.g. the "What's new" card).
 * Same as disclaimer.js: the app keeps the open route only in its URL hash
 * and search results only in memory, so going back in history keeps them.
 */
function cameFromApp() {
  if (!document.referrer || history.length < 2) return false;
  try {
    const ref = new URL(document.referrer);
    return ref.origin === location.origin && (ref.pathname === '/' || ref.pathname.endsWith('/index.html'));
  } catch {
    return false;
  }
}

main.addEventListener('click', e => {
  if (!e.target.closest('.back-link a') || !cameFromApp()) return;
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  history.back();
});

/**
 * Scrolls to the release named in the URL hash (the card links to #<id>),
 * clear of the sticky header, whose height depends on the logo and layout.
 */
function scrollToHashRelease() {
  const id = decodeURIComponent(location.hash.slice(1));
  const target = id && document.getElementById(id);
  if (!target) return;
  const headerHeight = document.querySelector('.app-header')?.getBoundingClientRect().height ?? 0;
  const top = target.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
  window.scrollTo({ top: Math.max(0, top) });
}

render();
trackView('/changelog');
window.addEventListener('localechange', render);

loadReleaseNotes()
  .then(r => { releases = r; })
  .catch(err => { console.error('Failed to load changelog:', err); loadFailed = true; })
  .then(() => { render(); scrollToHashRelease(); });

// Disclaimer & safety page (disclaimer.html): the app's limits, the user's
// responsibility, limitation of liability and the emergency number. Rendered
// from the locale dictionaries like setup.js, with the same language picker;
// re-renders on 'localechange'.

import { t, getLocale, setLocale, SUPPORTED_LOCALES, LANGUAGE_NAMES } from './i18n.js';
import './theme.js';
import { trackView } from './analytics.js';

// Revise whenever the wording changes.
const LAST_UPDATED = new Date(Date.UTC(2026, 11, 24));

// Each section: a heading, an optional lead paragraph, then optional list items.
const SECTIONS = [
  { id: 'accuracy',       items: 4 },
  { id: 'responsibility', items: 4 },
  { id: 'liability',      items: 0 },
  { id: 'emergency',      items: 0 },
];

const main = document.getElementById('disclaimer');

function sectionHTML({ id, items }) {
  const list = items
    ? `<ul>${Array.from({ length: items }, (_, i) => `<li>${t(`disclaimer.${id}.item${i + 1}`)}</li>`).join('')}</ul>`
    : '';
  return `
    <section aria-labelledby="disclaimer-${id}">
      <h2 id="disclaimer-${id}">${t(`disclaimer.${id}.heading`)}</h2>
      <p>${t(`disclaimer.${id}.body`)}</p>
      ${list}
    </section>
  `;
}

function render() {
  const current = getLocale();
  const langOpts = SUPPORTED_LOCALES.map(code =>
    `<option value="${code}"${code === current ? ' selected' : ''}>${LANGUAGE_NAMES[code]}</option>`
  ).join('');
  const date = new Intl.DateTimeFormat(current, { dateStyle: 'long', timeZone: 'UTC' }).format(LAST_UPDATED);

  main.innerHTML = `
    <p class="back-link"><a href="index.html">&larr; ${t('disclaimer.back')}</a></p>

    <div>
      <h1 class="section-label">${t('disclaimer.title')}</h1>
      <p class="disclaimer-updated">${t('disclaimer.updated', { date })}</p>
    </div>

    <!-- Reuses the install guide's language-picker styling. -->
    <div class="form-row setup-lang">
      <label for="disclaimer-lang">${t('settings.languageLabel')}</label>
      <select id="disclaimer-lang">${langOpts}</select>
    </div>

    <p>${t('disclaimer.intro')}</p>

    ${SECTIONS.map(sectionHTML).join('')}
  `;

  main.querySelector('#disclaimer-lang').addEventListener('change', e => setLocale(e.target.value));

  document.title = `${t('disclaimer.title')} — ${t('app.title')}`;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
}

/**
 * Whether we arrived here from the app itself (e.g. the route safety note).
 * The app keeps the open route / Meet up position only in its URL hash and
 * search results only in memory, so returning via plain `index.html` would
 * lose them.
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

// "Back to the app" goes back in history when we came from the app, so the
// route or Meet up the user was on comes back, which matters in an installed
// app with no browser back button. Otherwise the link's own href (index.html)
// applies. Delegated, since render() replaces the link.
main.addEventListener('click', e => {
  if (!e.target.closest('.back-link a') || !cameFromApp()) return;
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  history.back();
});

render();
trackView('/disclaimer');
window.addEventListener('localechange', render);

import { t, getLocale } from '../i18n.js';
import { releaseText, markSeen } from '../release-notes.js';
import { ICONS } from '../icons.js';

let _uid = 0;

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/**
 * <whats-new-card>: Home's "the app has been updated" card for the latest
 * release (see src/release-notes.js for when it shows). Hidden until given
 * a `release`. Following the Changelog link marks the release seen; the
 * close button dispatches `dismiss`, and app.js records it, hides the card
 * and moves focus, since only app.js knows what comes next on Home.
 */
class WhatsNewCard extends HTMLElement {
  #release = null;
  #id = `whats-new-${++_uid}`;
  #onLocaleChange = () => this.#render();

  connectedCallback() {
    window.addEventListener('localechange', this.#onLocaleChange);
    this.#render();
  }

  disconnectedCallback() {
    window.removeEventListener('localechange', this.#onLocaleChange);
  }

  get release() { return this.#release; }

  set release(release) {
    this.#release = release ?? null;
    this.hidden = !this.#release;
    this.#render();
  }

  #render() {
    const r = this.#release;
    if (!r) { this.innerHTML = ''; return; }

    const locale = getLocale();
    const date = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' })
      .format(new Date(`${r.date}T00:00:00Z`));
    const headingId = `${this.#id}-heading`;

    this.innerHTML = `
      <section class="whats-new" aria-labelledby="${headingId}">
        <div class="whats-new-text">
          <h2 class="whats-new-heading" id="${headingId}">${t('whatsNew.heading')}</h2>
          <p class="whats-new-updated">${escapeHTML(t('whatsNew.updated', { date }))}</p>
          <p class="whats-new-summary">${escapeHTML(releaseText(r.summary, locale))}</p>
          <a class="whats-new-link" href="changelog.html#${encodeURIComponent(r.id)}">${t('whatsNew.link')}</a>
        </div>
        <button type="button" class="whats-new-close" aria-label="${escapeHTML(t('whatsNew.close'))}">${ICONS.close}</button>
      </section>
    `;

    this.querySelector('.whats-new-link').addEventListener('click', () => markSeen(r.id));
    this.querySelector('.whats-new-close').addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('dismiss', { bubbles: true, detail: { id: r.id } }));
    });
  }
}

customElements.define('whats-new-card', WhatsNewCard);

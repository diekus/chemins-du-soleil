import { FLAGS } from '../countries.js';
import { t } from '../i18n.js';
import { ICONS } from '../icons.js';
import { foldForSearch } from '../search-text.js';

let _uid = 0;

class StationInput extends HTMLElement {
  #stations  = [];
  #folded    = new Map(); // key → foldForSearch(name), built once per `stations`
  #filtered  = [];
  #activeIdx = -1;
  #selectedId = null;
  #lbId;

  constructor() {
    super();
    this.#lbId = `si-lb-${++_uid}`;
  }

  connectedCallback() {
    const placeholder = this.getAttribute('placeholder') ?? t('station.defaultPlaceholder');
    const labelledBy  = this.getAttribute('aria-labelledby') ?? '';

    this.innerHTML = `
      <input
        class="si-input"
        type="text"
        role="combobox"
        aria-expanded="false"
        aria-autocomplete="list"
        aria-controls="${this.#lbId}"
        ${labelledBy ? `aria-labelledby="${labelledBy}"` : ''}
        autocomplete="off"
        spellcheck="false"
        placeholder="${placeholder}"
      >
      <ul id="${this.#lbId}" class="si-listbox" role="listbox" hidden></ul>
    `;

    this.#el.addEventListener('input',   ()  => this.#onInput());
    this.#el.addEventListener('keydown', e   => this.#onKeydown(e));
    this.#el.addEventListener('blur',    ()  => this.#close());
    this.#lb.addEventListener('mousedown', e => {
      // Prevent blur from firing before we can register the click.
      e.preventDefault();
      const opt = e.target.closest('[role="option"]');
      if (opt) this.#commit(opt);
    });
  }

  /**
   * Options, set by app.js after data load: { key, nodeId, name, country, place? }.
   * `key` is the option's own id (unique); `nodeId` is the network node routing
   * uses. They're the same for lifts and villages, but a place (`place:<id>`,
   * with `place: { kind, nearName }`) routes to the lift station it's next to,
   * so a place and that lift are still two separate options.
   */
  set stations(list) {
    this.#stations = list ?? [];
    this.#folded   = new Map(this.#stations.map(s => [s.key, foldForSearch(s.name)]));
  }

  /** Translated placeholder text — set by app.js and kept fresh on locale change. */
  set placeholder(text) {
    this.setAttribute('placeholder', text);
    if (this.#el) this.#el.placeholder = text;
  }

  /** The node ID to route from/to, or null if nothing is selected. */
  get value() {
    return this.selection?.nodeId ?? null;
  }

  /** The whole selected option (see `stations`), or null — e.g. to label a place by its own name. */
  get selection() {
    return this.#stations.find(s => s.key === this.#selectedId) ?? null;
  }

  /**
   * Choose an option programmatically (e.g. swapping start and destination),
   * or clear the field with null. Fires no `change` event. An item that isn't
   * one of `stations` clears the field rather than showing something
   * routing can't use.
   */
  set selection(item) {
    const station = item ? this.#stations.find(s => s.key === item.key) ?? null : null;
    this.#selectedId = station?.key ?? null;
    if (this.#el) this.#el.value = station ? `${FLAGS[station.country] ?? ''} ${station.name}` : '';
    if (this.#lb) this.#close();
  }

  get #el() { return this.querySelector('.si-input'); }
  get #lb() { return this.querySelector('.si-listbox'); }

  // ── Private ──────────────────────────────────────────────────────────────

  #onInput() {
    // Ignores case, accents, special letters and punctuation (search-text.js).
    const q = foldForSearch(this.#el.value);
    this.#selectedId = null;
    this.#filtered   = q.length > 0
      ? this.#stations.filter(s => this.#folded.get(s.key).includes(q))
      : [];
    this.#activeIdx = -1;
    this.#paint();
  }

  #onKeydown(e) {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (this.#lb.hidden && this.#el.value.trim()) this.#paint();
        this.#shift(+1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.#shift(-1);
        break;
      case 'Enter':
        e.preventDefault();
        if (!this.#lb.hidden) {
          const active = this.#lb.querySelector('[aria-selected="true"]');
          if (active) this.#commit(active);
        }
        break;
      case 'Escape':
        this.#close();
        break;
      // Tab: let default focus move happen, but close the list first.
      case 'Tab':
        this.#close();
        break;
    }
  }

  #shift(dir) {
    if (this.#filtered.length === 0) return;
    this.#activeIdx = Math.max(0, Math.min(this.#filtered.length - 1, this.#activeIdx + dir));
    this.#highlight();
  }

  #paint() {
    const lb = this.#lb;
    if (this.#filtered.length === 0) {
      this.#setExpanded(false);
      lb.innerHTML = '';
      lb.hidden = true;
      return;
    }

    lb.innerHTML = this.#filtered.map((s, i) => `
      <li
        id="${this.#lbId}-${i}"
        class="si-option"
        role="option"
        aria-selected="false"
        data-id="${s.key}"
      >
        <span aria-hidden="true">${FLAGS[s.country] ?? ''}</span>
        ${s.place ? this.#placeLabel(s) : s.name}
      </li>
    `).join('');

    lb.hidden = false;
    this.#setExpanded(true);
    this.#highlight();
  }

  /** Icon, name, kind (for screen readers) and the lift station it stands in for. */
  #placeLabel(s) {
    return `
      <span class="si-place-icon" aria-hidden="true">${ICONS.apresSki}</span>
      <span class="si-place">
        <span class="si-place-name">${s.name}<span class="si-sr">, ${t(`place.kind.${s.place.kind}`)},</span></span>
        <span class="si-near">${t('place.near', { lift: s.place.nearName })}</span>
      </span>`;
  }

  #highlight() {
    const opts = [...this.#lb.querySelectorAll('[role="option"]')];
    opts.forEach((o, i) => o.setAttribute('aria-selected', String(i === this.#activeIdx)));
    const current = opts[this.#activeIdx];
    if (current) {
      this.#el.setAttribute('aria-activedescendant', current.id);
      current.scrollIntoView({ block: 'nearest' });
    }
  }

  #commit(optEl) {
    const station = this.#filtered.find(s => s.key === optEl.dataset.id);
    if (!station) return;
    this.#selectedId  = station.key;
    this.#el.value    = `${FLAGS[station.country] ?? ''} ${station.name}`;
    this.#close();
    this.dispatchEvent(new CustomEvent('change', {
      detail: { id: station.nodeId, station },
      bubbles: true,
    }));
  }

  #close() {
    this.#lb.hidden   = true;
    this.#lb.innerHTML = '';
    this.#activeIdx   = -1;
    this.#setExpanded(false);
  }

  #setExpanded(val) {
    this.#el.setAttribute('aria-expanded', String(val));
    if (!val) this.#el.removeAttribute('aria-activedescendant');
  }
}

customElements.define('station-input', StationInput);

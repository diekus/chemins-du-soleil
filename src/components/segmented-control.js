import { t } from '../i18n.js';

/**
 * Shared base for <difficulty-selector> and <preference-selector>: a row of
 * equal parts behaving as one radio group (WAI-ARIA radio group pattern).
 * Arrow keys move and select, skipping disabled parts; only the checked part
 * is in the tab order. Each part shows a difficulty dot (data-d) and its name.
 *
 * Subclasses provide `options` ([{ value, key, dot? }]) and `defaultValue`,
 * and may override `isDisabled(value)`. Fires a bubbling `change` event with
 * `detail.value` whenever the user changes the selection.
 */
export class SegmentedControl extends HTMLElement {
  #value;
  #onLocaleChange = () => this.render();

  get options()      { return []; }
  get defaultValue() { return ''; }
  isDisabled()       { return false; }

  connectedCallback() {
    if (this.#value === undefined) this.#value = this.defaultValue;
    this.render();
    window.addEventListener('localechange', this.#onLocaleChange);
  }

  disconnectedCallback() {
    window.removeEventListener('localechange', this.#onLocaleChange);
  }

  get value() { return this.#value ?? this.defaultValue; }

  /** Set programmatically (no `change` event). */
  set value(v) {
    this.#value = v;
    if (this.isConnected) this.render();
  }

  /** Select `v` as if the user did, firing `change` when it differs. */
  select(v, { focus = false } = {}) {
    if (this.isDisabled(v)) return;
    const changed = v !== this.value;
    this.#value = v;
    this.render();
    if (focus) this.querySelector(`[data-value="${v}"]`)?.focus();
    if (changed) {
      this.dispatchEvent(new CustomEvent('change', { detail: { value: v }, bubbles: true }));
    }
  }

  render() {
    const labelledBy = this.getAttribute('aria-labelledby') ?? '';
    const current = this.value;
    const parts = this.options.map(o => {
      const checked  = o.value === current;
      const disabled = this.isDisabled(o.value);
      return `
        <button type="button" role="radio" class="segment"
          data-value="${o.value}"
          aria-checked="${checked}"
          ${disabled ? 'aria-disabled="true"' : ''}
          tabindex="${checked ? 0 : -1}">
          ${o.dot ? `<span class="segment-dot" data-d="${o.dot}" aria-hidden="true"></span>` : ''}
          <span class="segment-label">${t(o.key)}</span>
        </button>`;
    }).join('');

    this.innerHTML = `
      <div class="segmented" role="radiogroup" ${labelledBy ? `aria-labelledby="${labelledBy}"` : ''}
        style="--segments: ${this.options.length}">${parts}</div>
    `;

    const group = this.querySelector('.segmented');
    group.addEventListener('click', e => {
      const btn = e.target.closest('.segment');
      if (btn) this.select(btn.dataset.value, { focus: true });
    });
    group.addEventListener('keydown', e => this.#onKeyDown(e));
  }

  #onKeyDown(e) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const edge = { Home: 'first', End: 'last' }[e.key];
    if (!step && !edge) return;
    e.preventDefault();

    const enabled = this.options.map(o => o.value).filter(v => !this.isDisabled(v));
    if (enabled.length === 0) return;
    let next;
    if (edge === 'first') next = enabled[0];
    else if (edge === 'last') next = enabled[enabled.length - 1];
    else {
      const i = enabled.indexOf(this.value);
      next = enabled[(i + step + enabled.length) % enabled.length];
    }
    this.select(next, { focus: true });
  }
}

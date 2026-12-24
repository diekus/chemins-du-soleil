import { SegmentedControl } from './segmented-control.js';

/**
 * Preferred difficulty: one control of five parts, Any / Green / Blue / Red /
 * Black, in the same style as <difficulty-selector> (see
 * segmented-control.js). `value` is '' for Any, else a difficulty id.
 *
 * `max` is the chosen maximum difficulty: parts harder than it are disabled
 * (preferring a colour the search excludes does nothing). Setting `max` below
 * the current preference resets it to Any and fires `change`.
 */
const OPTIONS = [
  { value: '',      key: 'preference.any' },
  { value: 'green', key: 'common.difficultyGreen', dot: 'green' },
  { value: 'blue',  key: 'common.difficultyBlue',  dot: 'blue' },
  { value: 'red',   key: 'common.difficultyRed',   dot: 'red' },
  { value: 'black', key: 'common.difficultyBlack', dot: 'black' },
];

const RANK = { green: 1, blue: 2, red: 3, black: 4 };

class PreferenceSelector extends SegmentedControl {
  #max = 'black';

  get options()      { return OPTIONS; }
  get defaultValue() { return ''; }

  isDisabled(value) {
    return value !== '' && RANK[value] > RANK[this.#max];
  }

  get max() { return this.#max; }

  set max(v) {
    this.#max = RANK[v] ? v : 'black';
    if (this.isDisabled(this.value)) this.select('');
    else if (this.isConnected) this.render();
  }
}

customElements.define('preference-selector', PreferenceSelector);

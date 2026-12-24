import { SegmentedControl } from './segmented-control.js';

/**
 * Maximum difficulty: one control of four parts, Green / Blue / Red / Black,
 * behaving as a radio group (see segmented-control.js). `value` is the
 * difficulty id; a `change` event fires when the user picks another.
 */
const OPTIONS = [
  { value: 'green', key: 'common.difficultyGreen', dot: 'green' },
  { value: 'blue',  key: 'common.difficultyBlue',  dot: 'blue' },
  { value: 'red',   key: 'common.difficultyRed',   dot: 'red' },
  { value: 'black', key: 'common.difficultyBlack', dot: 'black' },
];

class DifficultySelector extends SegmentedControl {
  get options()      { return OPTIONS; }
  get defaultValue() { return 'black'; }
}

customElements.define('difficulty-selector', DifficultySelector);

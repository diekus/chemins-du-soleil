import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'fs';

// Tabs are switched with the `hidden` attribute alone (app.js's showView), so
// it must beat every layout rule that sets `display`. There's no DOM here:
// this only guards that the global rule stays in base.css.
test('HA1 — base.css hides every [hidden] element, over any other display', () => {
  const css = readFileSync(new URL('../css/base.css', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /(?:^|\})\s*\[hidden\]\s*\{\s*display:\s*none\s*!important;?\s*\}/);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'fs';
import { foldForSearch } from './search-text.js';

const readJSON = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));

test('accents and case are ignored', () => {
  assert.equal(foldForSearch('Châtel'), 'chatel');
  assert.equal(foldForSearch('Écoles'), 'ecoles');
  assert.equal(foldForSearch('Champéry'), 'champery');
  assert.equal(foldForSearch('CHAMPERY'), 'champery');
});

test('special letters fold to their plain spelling', () => {
  assert.equal(foldForSearch('Bœufs'), 'boeufs');
  assert.equal(foldForSearch('Cæsar'), 'caesar');
  assert.equal(foldForSearch('Straße'), 'strasse');
});

test('punctuation between words counts as one space', () => {
  assert.equal(foldForSearch('Pré-la-Joux'), 'pre la joux');
  assert.equal(foldForSearch("Roc d'Enfer"), 'roc d enfer');
  assert.equal(foldForSearch('Roc d’Enfer'), 'roc d enfer');
  assert.equal(foldForSearch('Mercheuson - Planachaux'), 'mercheuson planachaux');
  assert.equal(foldForSearch('Super-Châtel (base)'), 'super chatel base');
  assert.equal(foldForSearch('  pre   la  joux '), 'pre la joux');
});

test('a query of only punctuation folds to nothing', () => {
  assert.equal(foldForSearch('-'), '');
  assert.equal(foldForSearch("'"), '');
  assert.equal(foldForSearch(''), '');
  assert.equal(foldForSearch(undefined), '');
});

test('folded query matches folded names as a substring', () => {
  const matches = (name, query) => foldForSearch(name).includes(foldForSearch(query));
  assert.ok(matches('Super-Châtel (base)', 'super chatel'));
  assert.ok(matches("Roc d'Enfer", 'roc d’enfer'));
  assert.ok(matches('Pré-la-Joux', 'pré'));
  assert.ok(matches('Prele', 'pré'));
});

test('every real station, slope and place name folds to plain a-z, 0-9 and spaces', () => {
  const names = new Set();
  for (const node of readJSON('data/network.json').nodes) {
    names.add(node.name);
    for (const c of node.connections) if (c.name) names.add(c.name);
  }
  for (const place of readJSON('data/places.json').places) names.add(place.name);
  for (const name of names) {
    assert.match(foldForSearch(name), /^[a-z0-9 ]*$/, `"${name}" folds to "${foldForSearch(name)}"`);
  }
});

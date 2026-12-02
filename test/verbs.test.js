// Verbs section: conjugation engine, unit detection, games' question logic.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UNITS } from '../js/content.js';
import { VERBS, VERB_BY_ID, regularForms, verbUnits, metVerbs, reachedTenses, checkForm, personsFor } from '../js/verbs-data.js';

const v = (id) => VERB_BY_ID.get(id);

test('regular endings, including Portugal-only accents', () => {
  assert.deepEqual(v('falar').tables.pres, ['falo', 'falas', 'fala', 'falamos', 'falam']);
  assert.deepEqual(v('falar').tables.past, ['falei', 'falaste', 'falou', 'falámos', 'falaram']);
  assert.deepEqual(v('comer').tables.past, ['comi', 'comeste', 'comeu', 'comemos', 'comeram']);
  assert.deepEqual(v('partir').tables.pres, ['parto', 'partes', 'parte', 'partimos', 'partem']);
  assert.deepEqual(v('partir').tables.imp, ['partia', 'partias', 'partia', 'partíamos', 'partiam']);
});

test('spelling changes before e', () => {
  assert.equal(regularForms('chegar', 'past')[0], 'cheguei');
  assert.equal(regularForms('ficar', 'past')[0], 'fiquei');
  assert.equal(regularForms('almoçar', 'past')[0], 'almocei');
  assert.equal(regularForms('almoçar', 'past')[1], 'almoçaste');
  assert.ok(v('chegar').regular);
});

test('irregular forms are flagged against the regular pattern', () => {
  assert.deepEqual(v('dormir').irregular.pres, [true, false, false, false, false]);
  assert.ok(v('ser').irregular.pres.every(Boolean));
  assert.ok(!v('estar').irregular.imp.some(Boolean));
});

test('every verb has five forms in every tense and an example', () => {
  for (const x of VERBS) {
    for (const t of ['pres', 'past', 'imp']) assert.equal(x.tables[t].length, 5, `${x.inf} ${t}`);
    assert.ok(x.exPt && x.exEn, x.inf);
  }
});

test('verbs are found in the units, ignoring look-alike words', () => {
  const w = verbUnits(UNITS);
  assert.equal(w.get('ser'), 2);
  assert.equal(w.get('vir'), 12);
  assert.ok(w.get('comer') >= 4, 'como (how) is not comer');
});

test('met verbs and reached tenses follow started units', () => {
  assert.equal(metVerbs(UNITS, new Set()).length, 0);
  const u8 = new Set([UNITS[7].items[0].id]);
  const met = metVerbs(UNITS, u8).map((x) => x.id);
  assert.ok(met.includes('beber') && !met.includes('ser'));
  assert.deepEqual(reachedTenses(UNITS, u8).map((t) => t.id), ['pres']);
  assert.deepEqual(reachedTenses(UNITS, new Set([UNITS[13].items[0].id])).map((t) => t.id), ['pres', 'past']);
});

test('answer checking: accents, alternatives, shared forms', () => {
  assert.equal(checkForm(v('falar'), 'past', 3, 'falámos'), 'correct');
  assert.equal(checkForm(v('falar'), 'past', 3, 'falamos'), 'accent');
  assert.equal(checkForm(v('ouvir'), 'pres', 0, 'oiço'), 'correct');
  assert.equal(checkForm(v('ter'), 'pres', 0, 'teno'), 'wrong');
  assert.deepEqual(personsFor(v('falar'), 'imp', 'falava'), [0, 2]);
});

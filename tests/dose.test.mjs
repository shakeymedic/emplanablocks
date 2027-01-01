import test from 'node:test';
import assert from 'node:assert/strict';
import * as dose from '../js/dose.js';
import { DRUGS, BLOCK_DRUGS, SKIN_DRUGS, parseAmount } from '../js/dose.js';
import { LOCSSIPS } from '../js/checklists.js';

test('no dose calculators are exported: the app shows maximums per kg only', () => {
    assert.deepEqual(Object.keys(dose).sort(), ['BLOCK_DRUGS', 'DRUGS', 'SKIN_DRUGS', 'parseAmount']);
});

test('reference maximums: bupivacaine and levobupivacaine 2 mg/kg (150 mg cap), lidocaine plain 3 mg/kg (200 mg cap)', () => {
    for (const k of BLOCK_DRUGS) assert.deepEqual([DRUGS[k].maxMgKg, DRUGS[k].capMg], [2, 150], k);
    for (const k of SKIN_DRUGS) assert.deepEqual([DRUGS[k].maxMgKg, DRUGS[k].capMg], [3, 200], k);
    assert.deepEqual(Object.fromEntries(Object.entries(DRUGS).map(([k, d]) => [k, d.mgPerMl])),
        { levo025: 2.5, levo05: 5, bupi025: 2.5, bupi05: 5, lido1: 10, lido2: 20 });
});

test('UHB dose table bands, with 50 kg not covered', () => {
    const t = LOCSSIPS.find((l) => l.id === 'uhb-fib').doseTable;
    assert.equal(t.bands.find((b) => b.test(45)).volume, 30);
    assert.equal(t.bands.find((b) => b.test(51)).volume, 40);
    assert.equal(t.bands.find((b) => b.test(50)), undefined);
});

test('B01: a volume or weight that is not a number is never repaired', () => {
    for (const bad of ['3..0', '1,2,3', '12a', '-5', '1 0']) assert.equal(parseAmount(bad).invalid, true, bad);
    assert.equal(parseAmount('').blank, true);
});

test('B01: decimal commas and points are both read', () => {
    assert.equal(parseAmount('2,5').value, 2.5);
    assert.equal(parseAmount('2.5').value, 2.5);
    assert.equal(parseAmount('.5').value, 0.5);
});

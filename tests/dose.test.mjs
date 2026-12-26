import test from 'node:test';
import assert from 'node:assert/strict';
import { maxDose, doseCheck, trustBand, idealBodyWeight, dosingWeight, HEIGHT_PROBLEMS, lipidDoses } from '../js/dose.js';
import { LOCSSIPS } from '../js/checklists.js';

test('bupivacaine maximum is 2 mg/kg with a 150 mg cap', () => {
    assert.deepEqual(maxDose('bupi025', 50), { mg: 100, ml: 40, capped: false });
    assert.deepEqual(maxDose('bupi025', 90), { mg: 150, ml: 60, capped: true });
    assert.equal(maxDose('levo05', 60).ml, 24);
});

test('lidocaine maximum is 3 mg/kg with a 200 mg cap', () => {
    assert.equal(maxDose('lido1', 50).mg, 150);
    assert.equal(maxDose('lido1', 80).mg, 200);
});

test('no weight gives no maximum', () => {
    assert.equal(maxDose('bupi025', 0), null);
    assert.equal(maxDose('bupi025', NaN), null);
});

test('doses of different drugs add up as shares of each maximum', () => {
    // 40 kg: bupivacaine max 80 mg, lidocaine max 120 mg. 30 ml 0.25% = 75 mg (94%), 5 ml 1% = 50 mg (42%).
    const r = doseCheck(40, [{ drug: 'bupi025', ml: 30 }, { drug: 'lido1', ml: 5 }]);
    assert.equal(r.lines[0].mg, 75);
    assert.equal(r.lines[0].percent, 94);
    assert.equal(r.lines[1].percent, 42);
    assert.equal(r.totalPercent, 135);
    assert.equal(r.tone, 'red');
});

test('40 ml bupivacaine plus 5 ml lidocaine at 70 kg is close to the maximum', () => {
    const r = doseCheck(70, [{ drug: 'bupi025', ml: 40 }, { drug: 'lido1', ml: 5 }]);
    assert.equal(r.totalPercent, 96); // 100/140 + 50/200 = 0.714 + 0.25
    assert.equal(r.tone, 'amber');
});

test('empty volumes are ignored', () => {
    const r = doseCheck(70, [{ drug: 'bupi025', ml: '' }]);
    assert.equal(r.lines.length, 0);
    assert.equal(r.totalPercent, null);
});

test('UHB dose table bands, with 50 kg not covered', () => {
    const tbl = LOCSSIPS.find((l) => l.id === 'uhb-fib').doseTable;
    assert.equal(trustBand(tbl, 45).band.volume, 30);
    assert.equal(trustBand(tbl, 51).band.volume, 40);
    assert.deepEqual(trustBand(tbl, 50), { gap: true });
    assert.equal(trustBand(tbl, ''), null);
});

test('ideal body weight (Devine)', () => {
    assert.equal(idealBodyWeight('M', 175), 70.6);
    assert.equal(idealBodyWeight('F', 160), 52.4);
    assert.equal(idealBodyWeight('M', 140), null);
});

test('lipid emulsion doses for 70 kg match the QRH worked example', () => {
    const l = lipidDoses(70);
    assert.equal(l.bolusMl, 105);
    assert.equal(l.infusionMlPerHour, 1050);
    assert.equal(l.maxCumulativeMl, 840);
});

test('B01: a volume or weight that is not a number is never repaired, and withholds the total', () => {
    for (const bad of ['3..0', '3.0.1', '30ml', '1e3', '-5', '3 0']) {
        const r = doseCheck('45', [{ drug: 'levo025', ml: bad }, { drug: 'lido1', ml: '5' }]);
        assert.equal(r.totalPercent, null, bad);
        assert.equal(r.tone, 'neutral', bad);
        assert.equal(r.invalid, true, bad);
    }
    assert.equal(doseCheck('4..5', [{ drug: 'lido1', ml: '5' }]).totalPercent, null);
});

test('B01: decimal commas and points are both read', () => {
    assert.equal(doseCheck('45,5', [{ drug: 'levo025', ml: '30,5' }]).lines[0].mg, 76.25);
    assert.equal(doseCheck('45.5', [{ drug: 'levo025', ml: '30.5' }]).lines[0].mg, 76.25);
});

test('B02: just under, at and just over the maximum are told apart', () => {
    const at75 = (ml) => doseCheck(75, [{ drug: 'bupi05', ml }]);
    assert.deepEqual([at75(29.9).tone, at75(29.9).over, at75(29.9).totalPercent], ['amber', false, 99.7]);
    assert.deepEqual([at75(30).tone, at75(30).over, at75(30).atLimit, at75(30).totalPercent], ['amber', false, true, 100]);
    assert.deepEqual([at75(30.1).tone, at75(30.1).over, at75(30.1).totalPercent], ['red', true, 100.3]);
    assert.ok(at75(30.001).totalPercent > 100);
});

test('B02: a displayed maximum volume or dose never exceeds the calculated maximum', () => {
    const rules = { levo025: [2, 150, 2.5], levo05: [2, 150, 5], bupi025: [2, 150, 2.5], bupi05: [2, 150, 5], lido1: [3, 200, 10], lido2: [3, 200, 20] };
    for (const [drug, [perKg, cap, mgPerMl]] of Object.entries(rules)) {
        for (let tenths = 350; tenths <= 1500; tenths++) {
            const exact = Math.min((perKg * tenths) / 10, cap);
            const m = maxDose(drug, tenths / 10);
            assert.ok(m.mg <= exact + 1e-6 && m.ml * mgPerMl <= exact + 1e-6, `${drug} ${tenths / 10} kg`);
        }
    }
    assert.equal(maxDose('bupi025', 50.2).ml, 40.1);
});

test('B02: the lipid emulsion ceiling is rounded down', () => {
    assert.equal(lipidDoses(53.3).maxCumulativeMl, 639);
    assert.equal(lipidDoses(70).maxCumulativeMl, 840);
});

test('dosing weight is the lower of actual and ideal, or actual when no height is given', () => {
    assert.deepEqual(dosingWeight('80', '160', 'F'), { actual: 80, ideal: 52.4, kg: 52.4, problem: '' });
    assert.equal(dosingWeight('80', '160', 'M').kg, 56.9);
    assert.equal(dosingWeight('45', '160', 'F').kg, 45);
    for (const none of [undefined, '', '  ']) assert.deepEqual(dosingWeight('80,5', none, 'F'), { actual: 80.5, ideal: null, kg: 80.5, problem: '' });
    assert.equal(dosingWeight('80', '152.4', 'F').kg, 45.5);
    assert.equal(dosingWeight('300', '250', 'M').kg, 138.8);
});

test('dosing weight never falls back to actual weight when the height cannot be used', () => {
    for (const bad of ['16o', '1.6.0', '-160', '5ft']) assert.deepEqual(dosingWeight('80', bad, 'M'), { actual: 80, ideal: null, kg: null, problem: 'number' }, bad);
    for (const out of ['0', '1.6', '152.3', '250.1']) assert.deepEqual(dosingWeight('80', out, 'M'), { actual: 80, ideal: null, kg: null, problem: 'range' }, out);
    assert.equal(maxDose('bupi025', dosingWeight('80', '150', 'F').kg), null);
    for (const p of ['number', 'range']) assert.match(HEIGHT_PROBLEMS[p], /^No maximum doses shown/);
    for (const noWeight of ['', '0', '8o']) assert.equal(dosingWeight(noWeight, '160', 'F').kg, null, noWeight);
});

test('dosing weight: no maximum when a height is given but no sex is chosen', () => {
    for (const sex of [undefined, '', 'X']) assert.deepEqual(dosingWeight('80', '160', sex), { actual: 80, ideal: null, kg: null, problem: 'sex' }, String(sex));
    assert.equal(dosingWeight('80', '', '').kg, 80, 'no height: actual weight, sex not needed');
    assert.equal(dosingWeight('80', '16o', '').problem, 'number');
    assert.match(HEIGHT_PROBLEMS.sex, /^No maximum doses shown: choose the sex/);
});

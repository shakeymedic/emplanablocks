// Wording and rules changed in docs/perplexity-clinical-fixes.md, by finding ID.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BLOCKS } from '../js/blocks.js';
import { genericChecklist, locssipFor } from '../js/checklists.js';
import { renderNote, contraindicationShown, afterInstructions, CONSENT_CONFLICT } from '../js/note.js';

const by = (id) => BLOCKS.find((b) => b.id === id);
const contraOf = (proto) => proto.sections.find((s) => s.id === 'contra');
const blank = () => ({ when: '2026-10-27T14:00', answers: {}, lists: {}, dose: { drug: 'levo025', skinDrug: 'lido1' }, procedure: {}, after: { obs: {} } });

test('C01: fascia iliaca volumes are always given with the 2 mg/kg and 150 mg limits', () => {
    const fib = by('fib');
    for (const text of [fib.goldenRule, fib.typicalVolume]) assert.match(text, /2 mg\/kg \(maximum 150 mg\)/);
    assert.ok(!/at least 30/.test(JSON.stringify(fib)));
});

test('C03: the note labels the percentage as this block and skin only', () => {
    const s = blank();
    Object.assign(s.dose, { weight: '70', ml: '30' });
    const { text } = renderNote(by('fib'), genericChecklist(by('fib')), s);
    assert.match(text, /This block and skin only: 54% .*last 4 hours is not included/);
});

test('C06: an absolute contraindication says stop, and only a relative one asks who agreed to continue', () => {
    const fib = by('fib');
    const proto = genericChecklist(fib);
    const contra = contraOf(proto);
    const s = blank();
    s.lists.contra = { 0: 'present' };
    assert.equal(contraindicationShown('absoluteContraindication', contra, s), true);
    assert.equal(contraindicationShown('relativeContraindication', contra, s), false);
    const asked = (st) => renderNote(fib, proto, st).missing.some((m) => /decision to continue/.test(m));
    assert.equal(asked(s), false);
    s.lists.contra = { 0: 'absent', 3: 'present' };
    assert.equal(contraindicationShown('absoluteContraindication', contra, s), false);
    assert.equal(asked(s), true);
    // The Trust form asks for any contraindication, as printed.
    const uhb = locssipFor('uhb', 'fib');
    s.lists.contra = { 2: 'present' };
    assert.ok(renderNote(fib, uhb, s).missing.some((m) => /decision to continue/.test(m)));
});

test('C07: the generic fascia iliaca list asks about bleeding risk and co-operation', () => {
    const items = contraOf(genericChecklist(by('fib'))).list.items.join('; ');
    assert.match(items, /Anticoagulants or coagulopathy/);
    assert.match(items, /Unable to co-operate/);
});

test('C08: every injection step repeats aspiration and says when to stop', () => {
    for (const b of BLOCKS.filter((x) => x.id !== 'axillary')) {
        const step = b.technique.find(([label]) => label === 'Injection')[1];
        assert.match(step, /aspirating again every 5ml/, b.id);
        assert.match(step, /Stop if there is pain/, b.id);
    }
    assert.match(by('axillary').goldenRule, /Aspirate before every 5ml/);
});

test('C10 and C12: nursing handover covers sedation, and compartment checks for the popliteal block only', () => {
    for (const b of BLOCKS) {
        const text = afterInstructions(b).join(' ');
        assert.match(text, /at least 1 hour.*increasing sedation \(especially after opioids\)/, b.id);
        assert.equal(/compartment syndrome/.test(text), b.id === 'popliteal', b.id);
    }
    const s = blank();
    s.after.instructions = true;
    assert.match(renderNote(by('popliteal'), genericChecklist(by('popliteal')), s).text, /compartment observations/);
    assert.match(by('popliteal').contraindications.relative.join(), /acute compartment syndrome/);
});

test('C11: pneumothorax is a consent risk for chest wall blocks only, and the leaflet has the red flags', () => {
    for (const b of BLOCKS) {
        const risks = genericChecklist(b).sections.find((x) => x.id === 'consentRisks').list.items.join();
        assert.equal(/Pneumothorax/.test(risks), b.region === 'Chest wall', b.id);
    }
    const leaflet = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    for (const p of ['unexplained breathlessness', 'severe pain that your painkillers do not control', 'getting worse, or that has not fully worn off after 48 hours']) assert.ok(leaflet.includes(p), p);
    assert.ok(!/without getting better|coming back quickly/.test(leaflet));
});

// Owner decisions, 26 December.
const noteFor = (id, s, proto = genericChecklist(by(id))) => renderNote(by(id), proto, s);

test('Dosing weight: the note records it and checks the dose against it', () => {
    const s = blank();
    Object.assign(s.dose, { weight: '80', height: '160', sex: 'F', ml: '45' }); // 112.5 mg: 75% at 80 kg (150 mg cap), 107% at 52.4 kg
    const { text } = noteFor('fib', s);
    assert.match(text, /- Weight: 80 kg\n- Dosing weight: 52\.4 kg \(the lower of actual 80 kg and ideal 52\.4 kg; ideal is for height 160 cm, female\)/);
    assert.match(text, /112\.5 mg, 2\.15 mg\/kg of dosing weight/);
    assert.match(text, /107% of the calculated maximum for the dosing weight \(OVER THE MAXIMUM\)/);
});

test('Dosing weight: actual weight is used, and said to be, when it is lower or there is no height', () => {
    const s = blank();
    Object.assign(s.dose, { weight: '45', height: '160', sex: 'F', ml: '30' });
    assert.match(noteFor('fib', s).text, /- Dosing weight: 45 kg \(the lower of actual 45 kg and ideal 52\.4 kg/);
    delete s.dose.height;
    const { text, missing } = noteFor('fib', s);
    assert.match(text, /- Dosing weight: 45 kg \(actual weight; no height entered\)/);
    assert.match(text, /30 ml \(75 mg, 1\.67 mg\/kg\)[\s\S]*83% of the calculated maximum for this weight/);
    assert.ok(!missing.some((m) => /height/.test(m)), 'height is optional');
    s.dose.weight = '';
    assert.ok(!/Dosing weight/.test(noteFor('fib', s).text));
});

test('Dosing weight: a height that cannot be used gives no percentage in the note', () => {
    for (const [height, reason] of [['16o', /height entered is not a valid number/], ['150', /does not cover a height of 150 cm/]]) {
        const s = blank();
        Object.assign(s.dose, { weight: '80', height, sex: 'F', ml: '45' });
        const { text, missing } = noteFor('fib', s);
        assert.match(text, reason);
        assert.match(text, /45 ml \(112\.5 mg\)/);
        assert.ok(!/of the calculated maximum|mg\/kg/.test(text), height);
        assert.equal(missing.includes('Dose: height (the entry is not a valid number)'), height === '16o');
    }
});

test('Dosing weight: the Trust table band still comes from the weight entered', () => {
    const s = blank();
    Object.assign(s.dose, { drug: 'bupi025', weight: '80', height: '155', sex: 'F', ml: '40' }); // ideal 47.9 kg
    const { text } = noteFor('fib', s, locssipFor('uhb', 'fib'));
    assert.match(text, /Trust dose table \(UHB465_V2\): >50kg: 40 mls/);
    assert.match(text, /OVER THE MAXIMUM/);
});

test('Consent conflict: the note says so when both consent and refusal are recorded, on every generic list', () => {
    for (const b of BLOCKS) {
        const proto = genericChecklist(b);
        const refusal = contraOf(proto).list.items.indexOf('Patient refusal (absolute)');
        assert.ok(refusal >= 0, b.id);
        const s = blank();
        const conflict = () => noteFor(b.id, s).text.split('\n').includes(CONSENT_CONFLICT);
        s.lists.contra = { [refusal]: 'present' };
        assert.equal(conflict(), false, 'refusal only');
        s.answers['pre.consent'] = true;
        assert.equal(conflict(), true, b.id);
        assert.equal(contraindicationShown('absoluteContraindication', contraOf(proto), s), true, 'the on-screen stop shows too');
        s.lists.contra = { [refusal]: 'absent', [refusal === 0 ? 1 : 0]: 'present' };
        assert.equal(conflict(), false, 'another contraindication is not a consent conflict');
    }
    assert.equal(CONSENT_CONFLICT, 'CONFLICT: both consent and refusal are recorded. Check before proceeding.');
});

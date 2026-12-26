// Wording and rules changed in docs/perplexity-clinical-fixes.md, by finding ID.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BLOCKS } from '../js/blocks.js';
import { genericChecklist, locssipFor } from '../js/checklists.js';
import { renderNote, contraindicationShown, afterInstructions } from '../js/note.js';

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

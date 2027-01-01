// Regression tests for the note: docs/perplexity-review-astra.md, findings B01 to B10.
process.env.TZ = 'Europe/London'; // observation times depend on the UK clock changes
import test from 'node:test';
import assert from 'node:assert/strict';
import * as note from '../js/note.js';
import { genericChecklist, locssipFor } from '../js/checklists.js';
import { BLOCKS } from '../js/blocks.js';

const fib = BLOCKS.find((b) => b.id === 'fib');
const generic = genericChecklist(fib);
const uhb = locssipFor('uhb', 'fib');
const blank = () => ({ when: '2026-10-27T14:00', answers: {}, lists: {}, dose: { drug: 'levo025', skinDrug: 'lido1' }, procedure: {}, after: { obs: {} } });
const render = (s, proto = generic) => note.renderNote(fib, proto, s);

test('B01: an invalid volume is listed as a gap', () => {
    const s = blank();
    Object.assign(s.dose, { weight: '45', ml: '3..0', skinMl: '5' });
    const { text, missing } = render(s);
    assert.ok(!/of the calculated maximum/.test(text));
    assert.ok(missing.includes('Dose: block volume (the entry is not a valid number)'));
});

test('B02: the note records the volumes given and works out no mg, mg/kg or share of the maximum', () => {
    const s = blank();
    Object.assign(s.dose, { drug: 'bupi05', weight: '75', ml: '30.1', skinMl: '5' });
    const { text } = render(s);
    assert.match(text, /- Weight: 75 kg\n- Bupivacaine 0\.5%: 30\.1 ml\n- Lidocaine 1% \(plain\): 5 ml/);
    assert.ok(!/\d mg\b|mg\/kg|%\s*of|MAXIMUM|Dosing weight/i.test(text.split('\n').filter((l) => /Weight|ml\b/.test(l)).join('\n')));
});

test('B03: changing side clears the confirmations tied to it, and nothing else', () => {
    const s = blank();
    s.answers = { 'pre.side': 'Right', 'sbyb.siteMarked': true, 'sbyb.sideSite': true, 'sbyb.sbybSigned': true, 'sbyb.monitoring': true };
    assert.deepEqual(note.clearSideChecks(s), ['sbyb.siteMarked', 'sbyb.sideSite', 'sbyb.sbybSigned']);
    assert.ok(!/needle insertion: yes/.test(render(s).text));
    assert.equal(s.answers['sbyb.monitoring'], true);
});

test('B04: the bulk shortcut leaves answered rows alone', () => {
    const marks = { 0: 'present', 2: '' };
    note.markUnansweredAbsent(marks, 4);
    assert.deepEqual(marks, { 0: 'present', 1: 'absent', 2: 'absent', 3: 'absent' });
});

test('B06: automatic times and a remembered operator name do not make a note', () => {
    const s = blank();
    assert.equal(render(s).empty, true);
    s.answers['pre.operator'] = s.prefilledOperator = 'Dr A Clinician, ST5';
    assert.equal(render(s).empty, true);
    s.answers['pre.side'] = 'Left';
    assert.equal(render(s).empty, false);
});

test('B06: a skin-only record with no weight, indication, procedure or baseline lists each gap', () => {
    const s = blank();
    s.answers = { 'pre.allergies': 'Yes' };
    s.dose.skinMl = '5';
    s.after.complications = 'yes';
    const { missing } = render(s);
    for (const gap of [
        'Details: indication', 'Before you start: Known allergies: details', 'Dose: weight', 'Dose: block drug and volume given',
        'Procedure: needle', 'Procedure: Negative aspiration before and during injection',
        'After the block: complications: details', 'After the block: Observations (BP, HR, SpO2, RR): before the block'
    ]) assert.ok(missing.includes(gap), gap);
});

test('B06: 0 ml records that no block drug was given, and landmark blocks need no ultrasound details', () => {
    const s = blank();
    s.answers['sbyb.guidance'] = 'Landmark guided';
    Object.assign(s.dose, { weight: '70', ml: '0' });
    const { text, missing } = render(s);
    assert.match(text, /Block local anaesthetic: none given \(0 ml\)/);
    assert.ok(!missing.some((m) => /block drug|ultrasound|probe/i.test(m)));
});

test('B06: a fully completed generic record has no gaps', () => {
    const s = blank();
    s.indication = 'Neck of femur fractures';
    for (const sec of generic.sections) {
        if (sec.list) s.lists[sec.id] = Object.fromEntries(sec.list.items.map((_, i) => [i, sec.list.kind === 'present' ? 'absent' : true]));
        for (const it of sec.items || []) s.answers[`${sec.id}.${it.id}`] = it.kind === 'choice' ? it.options.at(-1) : it.kind === 'text' ? 'Dr A' : true;
    }
    s.answers['sbyb.guidance'] = 'Ultrasound guided';
    Object.assign(s.dose, { weight: '70', ml: '30' });
    s.procedure = { machine: 'GE Venue', probe: 'Linear', needle: '80 mm echogenic', approach: 'In-plane', asepsis: true, target: true, aspiration: true, pressure: true, spread: true };
    s.after = { complications: 'none', obs: { pre: true } };
    assert.deepEqual(render(s).missing, []);
});

test('B08: the outgoing note is checked, including numbers typed in staff fields', () => {
    const s = blank();
    s.answers['pre.operator'] = 'Mr Jones';
    assert.deepEqual(note.noteIdentifiers(s, render(s).text), []);
    s.answers['pre.operator'] = 'Mr Jones 943 476 5919';
    assert.equal(note.noteIdentifiers(s, render(s).text).length, 1);
    s.answers = { 'pre.allergies': 'No', 'pre.allergies.details': 'Mrs Smith' }; // hidden, so not in the note
    assert.deepEqual(note.noteIdentifiers(s, render(s).text), []);
});

test('B09: due times follow the clock when it changes, and show the date after midnight', () => {
    assert.equal(note.addMinutes('2026-03-29T00:55', 5), '02:00');
    assert.equal(note.addMinutes('2026-10-27T14:00', 60), '15:00');
    assert.equal(note.addMinutes('2026-10-27T23:50', 15), '00:05 on 28/10/2026');
    const secondHalfPastOne = Date.UTC(2026, 9, 25, 1, 30);
    assert.equal(note.addMinutes('2026-10-25T01:30', 60, secondHalfPastOne), '02:30');
    assert.equal(note.addMinutes('2026-10-25T01:30', 60, secondHalfPastOne - 3600000), '01:30');
});

test('B09: the current time is right in the hour before the clocks go back', () => {
    assert.equal(note.localIso(Date.UTC(2026, 9, 25, 0, 30)), '2026-10-25T01:30');
    assert.equal(note.localIso(Date.UTC(2026, 6, 1, 23, 30)), '2026-07-02T00:30');
});

test('B09: ticks made against another block time are flagged until confirmed', () => {
    const s = blank();
    s.after.obs = { pre: true, m5: true };
    note.changeWhen(s, '2026-10-27T12:00', uhb.observations);
    const { text, missing } = render(s, uhb);
    assert.match(text, /5 mins \(ticked before the block time was changed\)/);
    assert.ok(missing.some((m) => /confirm the ticked observations/.test(m)));
    note.changeWhen(s, '2026-10-27T14:00', uhb.observations); // put back
    assert.ok(!render(s, uhb).missing.some((m) => /confirm the ticked/.test(m)));
});

test('B10: pain scores of 0 to 10 are written, anything else is listed as a gap', () => {
    const s = blank();
    for (const good of ['0', '10']) {
        s.after.painBefore = good;
        assert.match(render(s).text, new RegExp(`Pain score before block: ${good}/10`));
    }
    for (const bad of ['11', 'x', '5.']) {
        s.after.painBefore = bad;
        const { text, missing } = render(s);
        assert.ok(!/Pain score before block/.test(text));
        assert.ok(missing.some((m) => /pain score before/.test(m)), bad);
    }
});

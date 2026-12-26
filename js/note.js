// note.js - turns the guided checklist into a plain-text note for the record. Pure, unit tested.
// Nothing is written into the note unless the user recorded it. Unrecorded checklist items are
// listed at the end under "Not recorded" so gaps are visible rather than hidden.

import { DRUGS, doseCheck, dosingWeight, parseAmount } from './dose.js';
import { findIdentifiers } from './identifiers.js';

export const PROCEDURE_OPTIONS = {
    machine: ['Sonosite PX', 'Sonosite X-Porte', 'GE Venue', 'Mindray TE7', 'Butterfly iQ', 'Other'],
    probe: ['Linear', 'Curvilinear'],
    needle: ['50 mm echogenic', '80 mm echogenic', '100 mm echogenic', 'Other'],
    approach: ['In-plane', 'Out-of-plane'],
    checks: [
        ['asepsis', 'Aseptic technique, chlorhexidine skin preparation'],
        ['target', 'Target structures identified on ultrasound'],
        ['aspiration', 'Negative aspiration before and during injection'],
        ['pressure', 'Low injection pressure, no pain or paraesthesia on injection'],
        ['spread', 'Local anaesthetic spread seen in the intended plane']
    ]
};

export const COLD_OPTIONS = ['Normal sensation', 'Reduced sensation', 'Loss of cold sensation'];
export const COMPLICATIONS = [
    'Vascular puncture', 'Paraesthesia or pain on injection', 'Signs of local anaesthetic toxicity', 'Haematoma', 'Block abandoned', 'Other'
];

export const AFTER_INSTRUCTIONS = [
    'Protect the numb limb from heat, pressure and injury. No weight-bearing on a blocked leg.',
    'Monitor closely for at least 1 hour. Escalate to the ED medical team at once for increasing sedation (especially after opioids), peri-oral tingling, agitation, twitching, seizures, arrhythmia or an expanding haematoma.',
    'Give regular analgesia before the block wears off.'
];
const COMPARTMENT_INSTRUCTION = 'If there is a risk of acute compartment syndrome: repeat compartment observations at set times, and escalate at once for pain out of proportion to the injury or a firm, swollen compartment.';
export const afterInstructions = (block) => (block.id === 'popliteal' ? [...AFTER_INSTRUCTIONS, COMPARTMENT_INSTRUCTION] : AFTER_INSTRUCTIONS);

export const fmtDate = (iso) => {
    if (!iso) return '';
    const [d, t] = iso.split('T');
    const [y, m, day] = d.split('-');
    return `${day}/${m}/${y}${t ? ' ' + t.slice(0, 5) : ''}`;
};

// A moment as local date and time, in the format of a datetime-local input.
export function localIso(ms) {
    const d = new Date(ms);
    const two = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
}

// Clock time after `minutes` of real time, so it stays right when the clocks change. The date is added
// when it differs from the start. `exactMs` (the moment the time was filled in) settles which 01:30 is
// meant when the clocks go back; it is ignored if the user has changed the time.
export function addMinutes(iso, minutes, exactMs) {
    if (!iso || minutes === null || minutes === undefined) return '';
    const [d, t] = iso.split('T');
    const [y, m, day] = d.split('-').map(Number);
    const [hh, mm] = (t || '00:00').split(':').map(Number);
    const start = exactMs && localIso(exactMs) === iso.slice(0, 16) ? exactMs : new Date(y, m - 1, day, hh, mm).getTime();
    const due = localIso(start + minutes * 60000);
    return due.slice(0, 10) === d ? due.slice(11) : `${due.slice(11)} on ${fmtDate(due.slice(0, 10))}`;
}

// Confirmations that belong to the side they were made for. Changing the side clears them.
const SIDE_CHECKS = ['sbyb.siteMarked', 'sbyb.sideSite', 'sbyb.sbybSigned'];
export function clearSideChecks(state) {
    const cleared = SIDE_CHECKS.filter((k) => state.answers[k]);
    cleared.forEach((k) => { state.answers[k] = false; });
    return cleared;
}

// Marks only the rows nobody has answered, so an item already marked present is never overwritten.
export function markUnansweredAbsent(marks, count) {
    for (let i = 0; i < count; i++) if (!marks[i]) marks[i] = 'absent';
}

// A pain score is a whole number from 0 to 10, or blank.
export const painScoreValid = (v) => !answered(v) || /^(?:\d|10)$/.test(String(v).trim());

// Observations ticked against one block time are not carried silently onto another.
export const timedObsTicked = (state, obs) => obs.times.filter((t) => t.minutes !== null && state.after.obs && state.after.obs[t.id]);
export function changeWhen(state, when, obs) {
    const previous = state.when;
    state.when = when;
    if (!timedObsTicked(state, obs).length) { state.obsTickedFor = ''; return; }
    if (!state.obsTickedFor) state.obsTickedFor = previous;
    if (state.obsTickedFor === when) state.obsTickedFor = '';
}
export const obsNeedConfirming = (state, obs) => !!state.obsTickedFor && timedObsTicked(state, obs).length > 0;

const answered = (v) => v !== undefined && v !== null && v !== '' && v !== false;

function presentItems(section, state) {
    const marks = (state.lists && state.lists[section.id]) || {};
    return section.list.items.filter((_, i) => marks[i] === 'present');
}

// Whether an item with `showIf` applies. Generic list items ending "(absolute)" mean do not proceed, so
// they show a warning and never ask who agreed to continue.
export function contraindicationShown(showIf, section, state) {
    const present = presentItems(section, state);
    const absolute = present.filter((c) => c.endsWith('(absolute)'));
    if (showIf === 'absoluteContraindication') return absolute.length > 0;
    if (showIf === 'relativeContraindication') return present.length > absolute.length;
    return present.length > 0;
}

// Valid consent and patient refusal both recorded. Uses the same rule as the red stop warning on screen,
// narrowed to refusal. The UHB list has no refusal item, so this cannot arise from that checklist.
export const CONSENT_CONFLICT = 'CONFLICT: both consent and refusal are recorded. Check before proceeding.';
export function consentConflict(protocol, state) {
    const contra = protocol.sections.find((sec) => sec.id === 'contra');
    return !!state.answers['pre.consent'] && !!contra && contraindicationShown('absoluteContraindication', contra, state)
        && presentItems(contra, state).some((c) => /^patient refusal\b/i.test(c));
}

export function visibleItems(section, state) {
    return (section.items || []).filter((it) => !it.showIf || contraindicationShown(it.showIf, section, state));
}

function itemLine(item, state, key) {
    const v = state.answers[key];
    const label = item.noteLabel || item.label.replace(/[:?]\s*$/, '');
    if (item.kind === 'check' || item.kind === 'paper') return v ? `- ${label}: yes` : null;
    if (item.kind === 'text') return answered(v) ? `- ${label}: ${String(v).trim()}` : null;
    if (item.kind === 'choice') {
        if (!answered(v)) return null;
        const det = state.answers[key + '.details'];
        return `- ${label}: ${v}${item.details && item.details.includes(v) && answered(det) ? ` (${String(det).trim()})` : ''}`;
    }
    return null;
}

function listLines(section, state, missing) {
    const out = [];
    const marks = (state.lists && state.lists[section.id]) || {};
    const { kind, items } = section.list;
    if (kind === 'present') {
        const present = items.filter((_, i) => marks[i] === 'present');
        const absent = items.filter((_, i) => marks[i] === 'absent');
        const unchecked = items.filter((_, i) => !marks[i]);
        if (present.length) out.push(`- Present: ${present.join('; ')}`);
        if (absent.length) out.push(`- Checked and absent: ${absent.join('; ')}`);
        unchecked.forEach((c) => missing.push(`${section.title}: ${c}`));
    } else {
        const done = items.filter((_, i) => marks[i]);
        const notDone = items.filter((_, i) => !marks[i]);
        const word = kind === 'discussed' ? 'Discussed' : 'Prepared';
        if (done.length) out.push(`- ${word}: ${done.join('; ')}`);
        notDone.forEach((c) => missing.push(`${section.title}: ${c}`));
    }
    return out;
}

const NOT_A_NUMBER = '(the entry is not a valid number)';

function doseLines(protocol, section, state, missing) {
    const d = state.dose || {};
    const weight = parseAmount(d.weight);
    const w = weight.value;
    const blockMl = parseAmount(d.ml);
    const entries = [];
    if (d.drug && d.ml) entries.push({ drug: d.drug, ml: d.ml });
    if (d.skinDrug && d.skinMl) entries.push({ drug: d.skinDrug, ml: d.skinMl });
    const out = [];
    const dw = dosingWeight(d.weight, d.height, d.sex);
    const reduced = dw.kg !== null && dw.kg < dw.actual;
    if (w > 0) {
        out.push(`- Weight: ${w} kg${d.weightEstimated ? ' (estimated)' : ''}`);
        if (dw.problem) out.push(`- Dosing weight: not calculated (${dw.problem === 'number' ? 'the height entered is not a valid number' : dw.problem === 'sex' ? 'a height was entered but no sex was chosen' : `the ideal body weight formula does not cover a height of ${parseAmount(d.height).value} cm`}). Doses were not checked against a maximum`);
        else if (dw.ideal) out.push(`- Dosing weight: ${dw.kg} kg (the lower of actual ${dw.actual} kg and ideal ${dw.ideal} kg; ideal is for height ${parseAmount(d.height).value} cm, ${d.sex === 'F' ? 'female' : 'male'})`);
        else out.push(`- Dosing weight: ${dw.kg} kg (actual weight; no height entered)`);
    }
    const check = doseCheck(dw.kg ?? '', entries);
    if (blockMl.value === 0) out.push('- Block local anaesthetic: none given (0 ml)');
    for (const l of check.lines) {
        out.push(`- ${l.label}: ${l.ml} ml (${l.mg} mg${l.mgPerKg !== null ? `, ${l.mgPerKg} mg/kg${reduced ? ' of dosing weight' : ''}` : ''})`);
    }
    if (check.totalPercent !== null && check.lines.length) out.push(`- This block and skin only: ${check.totalPercent}% of the calculated maximum for ${reduced ? 'the dosing weight' : 'this weight'}${check.over ? ' (OVER THE MAXIMUM)' : check.atLimit ? ' (at the maximum)' : ''}. Other local anaesthetic in the last 4 hours is not included`);
    if (protocol.doseTable && w > 0) {
        const band = protocol.doseTable.bands.find((b) => b.test(w));
        out.push(`- Trust dose table (${protocol.reference}): ${band ? `${band.label}: ${band.text}` : 'weight not covered by the table'}`);
    }
    if (!(w > 0)) missing.push(`${section.title}: weight${weight.blank ? '' : ' ' + NOT_A_NUMBER}`);
    if (dw.problem === 'number') missing.push(`${section.title}: height ${NOT_A_NUMBER}`);
    if (blockMl.blank) missing.push(`${section.title}: block drug and volume given`);
    if (blockMl.invalid) missing.push(`${section.title}: block volume ${NOT_A_NUMBER}`);
    if (parseAmount(d.skinMl).invalid) missing.push(`${section.title}: skin volume ${NOT_A_NUMBER}`);
    return out;
}

// Ultrasound items are not expected when the block was landmark guided.
function procedureGaps(section, state, missing) {
    const p = state.procedure || {};
    const landmark = state.answers['sbyb.guidance'] === 'Landmark guided';
    const fields = [['needle', 'needle']];
    if (!landmark) fields.unshift(['machine', 'ultrasound machine'], ['probe', 'probe']);
    if (!landmark) fields.push(['approach', 'approach']);
    for (const [k, label] of fields) if (!answered(p[k])) missing.push(`${section.title}: ${label}`);
    for (const [k, label] of PROCEDURE_OPTIONS.checks) {
        if (!p[k] && !(landmark && (k === 'target' || k === 'spread'))) missing.push(`${section.title}: ${label}`);
    }
}

function procedureLines(state) {
    const p = state.procedure || {};
    const out = [];
    if (answered(p.machine)) out.push(`- Ultrasound machine: ${p.machine === 'Other' && p.machineOther ? p.machineOther : p.machine}`);
    if (answered(p.probe)) out.push(`- Probe: ${p.probe}`);
    if (answered(p.needle)) out.push(`- Needle: ${p.needle === 'Other' && p.needleOther ? p.needleOther : p.needle}`);
    if (answered(p.approach)) out.push(`- Approach: ${p.approach}`);
    for (const [k, label] of PROCEDURE_OPTIONS.checks) if (p[k]) out.push(`- ${label}`);
    if (answered(p.notes)) out.push(`- Notes: ${String(p.notes).trim()}`);
    return out;
}

function afterLines(block, protocol, state) {
    const a = state.after || {};
    const out = [];
    if (answered(a.painBefore) && painScoreValid(a.painBefore)) out.push(`- Pain score before block: ${a.painBefore}/10`);
    if (answered(a.painAfter) && painScoreValid(a.painAfter)) out.push(`- Pain score after block: ${a.painAfter}/10`);
    if (answered(a.cold15)) out.push(`- 15 minute cold sensation check: ${a.cold15}`);
    if (answered(a.cold30)) out.push(`- 30 minute cold sensation check: ${a.cold30}`);
    if (a.complications === 'none') out.push('- Complications: none observed at the time of this note');
    if (a.complications === 'yes') {
        const list = (a.complicationList || []).join('; ');
        out.push(`- Complications: ${list || 'yes'}${answered(a.complicationDetails) ? ` (${String(a.complicationDetails).trim()})` : ''}`);
    }
    const obs = protocol.observations;
    if (obs) {
        const done = obs.times.filter((t) => a.obs && a.obs[t.id]).map((t) => t.label.toLowerCase());
        const due = obs.times.filter((t) => !(a.obs && a.obs[t.id]) && t.minutes !== null);
        if (done.length) out.push(`- ${obs.label} completed: ${done.join(', ')}${obsNeedConfirming(state, obs) ? ' (ticked before the block time was changed)' : ''}`);
        if (due.length && state.when) out.push(`- ${obs.label} still due: ${due.map((t) => `${t.label.toLowerCase()} (${addMinutes(state.when, t.minutes, state.whenMs)})`).join(', ')}`);
    }
    if (a.instructions) {
        out.push('- Post-procedure instructions given to the nursing team:');
        afterInstructions(block).forEach((i) => out.push(`    - ${i}`));
    }
    return out;
}

function afterGaps(section, protocol, state, missing) {
    const a = state.after || {};
    const gap = (label) => missing.push(`${section.title}: ${label}`);
    if (!painScoreValid(a.painBefore)) gap('pain score before (the entry is not a whole number from 0 to 10)');
    if (!painScoreValid(a.painAfter)) gap('pain score after (the entry is not a whole number from 0 to 10)');
    if (!a.complications) gap('complications');
    if (a.complications === 'yes' && !(a.complicationList || []).length && !answered(a.complicationDetails)) gap('complications: details');
    const obs = protocol.observations;
    if (!obs) return;
    obs.times.filter((t) => t.minutes === null && !(a.obs && a.obs[t.id])).forEach((t) => gap(`${obs.label}: ${t.label.toLowerCase()}`));
    if (state.after && obsNeedConfirming(state, obs)) gap('confirm the ticked observations against the changed block time');
}

// Returns { text, missing, empty }. `empty` means the user has recorded nothing: times the app works
// out for itself, and an operator name it filled in, do not count.
export function renderNote(block, protocol, state, opts = {}) {
    const missing = [];
    const lines = [];
    const title = block.name.toUpperCase();
    lines.push(`${title}: PROCEDURE NOTE`);
    if (state.when) lines.push(`Date and time: ${fmtDate(state.when)}${state.retrospective ? ' (written retrospectively)' : ''}`);
    if (protocol.generic) lines.push('Checklist: generic checklist (no Trust LocSSIP loaded for this block)');
    else lines.push(`Checklist: ${opts.trustName ? opts.trustName + ' ' : ''}${protocol.reference} ${protocol.title} (last updated ${protocol.lastUpdated})`);
    const side = state.answers['pre.side'];
    if (answered(side)) lines.push(`Side: ${side.charAt(0) + side.slice(1).toLowerCase()}`);
    if (answered(state.indication)) lines.push(`Indication: ${state.indication === 'Other' && state.indicationOther ? state.indicationOther.trim() : state.indication}`);
    if (consentConflict(protocol, state)) lines.push('', CONSENT_CONFLICT);

    let recorded = (answered(side) ? 1 : 0) + (answered(state.indication) ? 1 : 0);
    if (!state.when) missing.push('Details: date and time of block');
    if (!answered(state.indication)) missing.push('Details: indication');
    else if (state.indication === 'Other' && !answered((state.indicationOther || '').trim())) missing.push('Details: other indication');
    for (const section of protocol.sections) {
        let body = [];
        if (section.step === 'dose') {
            body = doseLines(protocol, section, state, missing);
        } else if (section.step === 'procedure') {
            body = procedureLines(state);
            procedureGaps(section, state, missing);
        } else if (section.step === 'after') {
            body = afterLines(block, protocol, state);
            afterGaps(section, protocol, state, missing);
            if (protocol.observations) recorded -= body.filter((l) => l.startsWith(`- ${protocol.observations.label} still due: `)).length;
        } else {
            if (section.list) body.push(...listLines(section, state, missing));
            for (const item of visibleItems(section, state)) {
                if (section.id === 'pre' && item.id === 'side') continue;
                const key = `${section.id}.${item.id}`;
                const line = itemLine(item, state, key);
                if (line && item.staff === 'operator' && state.answers[key] === state.prefilledOperator) recorded -= 1;
                if (line && item.kind === 'choice' && item.details && item.details.includes(state.answers[key]) && !String(state.answers[key + '.details'] || '').trim()) {
                    missing.push(`${section.title}: ${item.noteLabel || item.label.replace(/[:?]\s*$/, '')}: details`);
                }
                if (line) body.push(line);
                else if (!item.optional) missing.push(`${section.title}: ${item.noteLabel || item.label.replace(/[:?]\s*$/, '')}`);
            }
        }
        if (section.id === 'pre' && !answered(side)) missing.push(`${section.title}: side`);
        if (body.length) {
            recorded += body.length;
            lines.push('', section.title.toUpperCase(), ...body);
        }
    }
    if (missing.length) {
        lines.push('', 'NOT RECORDED IN THIS NOTE', ...missing.map((m) => `- ${m}`));
    }
    return { text: lines.join('\n'), missing, empty: recorded === 0 };
}

// Free text the user typed, for the identifier check. Staff name fields are left out: staff names
// belong in the note, and titles such as "Mr" would otherwise trigger the warning.
const STAFF_KEYS = /\.(operator|supervisor|consultant|discussedWith)$/;
export function freeText(state) {
    const parts = [state.indicationOther];
    for (const [k, v] of Object.entries(state.answers || {})) if (typeof v === 'string' && !STAFF_KEYS.test(k)) parts.push(v);
    const p = state.procedure || {};
    parts.push(p.notes, p.machineOther, p.needleOther);
    parts.push((state.after || {}).complicationDetails);
    return parts.filter(Boolean).join('\n');
}

// Possible identifiers in the note that is about to leave the app. Staff names are expected, so the
// title check is skipped for staff fields, but a number or email typed there is still picked up.
export function noteIdentifiers(state, text) {
    const inNote = (v) => typeof v === 'string' && v.trim() && text.includes(v.trim());
    const free = freeText(state).split('\n').filter(inNote).join('\n');
    const staff = Object.entries(state.answers || {}).filter(([k, v]) => STAFF_KEYS.test(k) && inNote(v)).map(([, v]) => v).join('\n');
    return [...new Set([...findIdentifiers(free), ...findIdentifiers(staff).filter((k) => k !== 'a name with a title')])];
}

export { DRUGS };

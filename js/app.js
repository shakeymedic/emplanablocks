// app.js - Regional Anaesthesia Guide. Static app, no build step, no patient data stored or sent.
import { BLOCKS, REGIONS, blockById } from './blocks.js';
import { TRUSTS, locssipFor, genericChecklist, trustById, isPastReview } from './checklists.js';
import { DRUGS, BLOCK_DRUGS, SKIN_DRUGS, maxDose, doseCheck, trustBand, dosingWeight, HEIGHT_PROBLEMS, lipidDoses, parseAmount } from './dose.js';
import { renderNote, noteIdentifiers, contraindicationShown, addMinutes, localIso, fmtDate, clearSideChecks, markUnansweredAbsent, painScoreValid, changeWhen, obsNeedConfirming, timedObsTicked, PROCEDURE_OPTIONS, COLD_OPTIONS, COMPLICATIONS, afterInstructions } from './note.js';
import { sonoSVG, sonoNote } from './sonoanatomy.js';
import { mediaFor } from './learnmedia.js';
import { bodyMapSVG } from './bodymap.js';
import { icon } from './icons.js';

export const VERSION = '2.1.4';

const main = document.getElementById('main');
document.getElementById('version').textContent = VERSION;

// Preferences only (never patient details): theme, Trust, and the user's own name if they ask.
const prefs = {
    get(k) { try { return localStorage.getItem('ra-' + k) || ''; } catch (e) { return ''; } },
    set(k, v) { try { if (v) localStorage.setItem('ra-' + k, v); else localStorage.removeItem('ra-' + k); } catch (e) { /* ignore */ } }
};

// One in-memory record per block, so moving between tabs keeps what was entered.
// It is lost when the page is closed or reloaded, which is intended.
const sessions = {};
let openRecord = ''; // the record being worked on; opening any other one with entries asks first
let redrawObs = null; // re-labels observation due times when the block time changes

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------
function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (v === undefined || v === null || v === false) continue;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) {
        if (c === null || c === undefined || c === false) continue;
        node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
}

// The Trust is read once and then changed only from this tab's home page, so a change made in another
// tab cannot swap the checklist under a form that is already open.
const savedTrust = () => (trustById(prefs.get('trust')) ? prefs.get('trust') : '');
let activeTrust = savedTrust();
let trustChangedElsewhere = false;
const trustId = () => activeTrust;
const protocolFor = (block) => locssipFor(trustId(), block.id) || genericChecklist(block);

function newSession(block) {
    const now = Date.now();
    const s = {
        when: localIso(now), whenMs: now, started: localIso(now), touched: false, retrospective: false, indication: '', indicationOther: '',
        answers: {}, lists: {}, dose: {}, procedure: {}, after: { obs: {} }
    };
    const me = prefs.get('operator');
    if (me) { s.answers['pre.operator'] = me; s.prefilledOperator = me; }
    const proto = protocolFor(block);
    if (proto.doseTable) { s.dose.drug = proto.doseTable.drugKey; s.dose.skinDrug = proto.doseTable.skinDrug.key; }
    else { s.dose.drug = 'levo025'; s.dose.skinDrug = 'lido1'; }
    return s;
}

const recordKey = (block) => block.id + ':' + protocolFor(block).id;

function sessionFor(block) {
    const key = recordKey(block);
    if (!sessions[key]) sessions[key] = newSession(block);
    return sessions[key];
}

// Blocks with entries still held in memory, whichever checklist they were made with.
const heldBlocks = () => BLOCKS.filter((b) => Object.entries(sessions).some(([k, s]) => k.startsWith(b.id + ':') && s.touched));

function callout(tone, iconName, ...content) {
    return el('div', { class: 'callout ' + tone, role: tone === 'red' ? 'alert' : null }, icon(iconName, 18), el('div', {}, ...content));
}

function teach(title, ...content) {
    return el('details', { class: 'teach' },
        el('summary', {}, icon('graduation-cap', 18), el('span', { text: title || 'Teach me' })),
        el('div', { class: 'teach-body' }, ...content));
}

function bullets(items) {
    return el('ul', { class: 'bullets' }, items.map((i) => el('li', { text: i })));
}

// ---------------------------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------------------------
function blockCard(b) {
    const loc = locssipFor(trustId(), b.id);
    const t = trustById(trustId());
    return el('li', {},
        el('a', { class: 'block-card', href: `#/b/${b.id}`, 'data-id': b.id },
            el('span', { class: 'block-icon' }, icon(b.region === 'Chest wall' ? 'activity' : b.region === 'Upper limb' ? 'scan-line' : 'syringe', 22)),
            el('span', { class: 'block-text' },
                el('strong', { text: b.name }),
                el('span', { text: b.summary }),
                loc ? el('span', { class: 'chip green' }, icon('shield-check', 14), `${t.short} LocSSIP`) : el('span', { class: 'chip' }, 'Generic checklist')),
            el('span', { class: 'chev' }, icon('chevron-right', 18))));
}

function renderHome() {
    document.title = 'Regional Anaesthesia Guide';
    main.replaceChildren();
    const trustSelect = el('select', { id: 'trustSelect', 'aria-describedby': 'trustHint' },
        el('option', { value: '', text: 'No Trust selected: generic checklist' }),
        TRUSTS.map((t) => el('option', { value: t.id, text: t.name, selected: t.id === trustId() })));
    trustSelect.addEventListener('change', () => { activeTrust = trustSelect.value; trustChangedElsewhere = false; prefs.set('trust', activeTrust); renderHome(); });
    const t = trustById(trustId());
    const available = t ? BLOCKS.filter((b) => locssipFor(t.id, b.id)) : [];

    const held = heldBlocks();
    if (held.length) {
        main.append(callout('amber', 'triangle-alert',
            el('strong', { text: `Entries are still held in this tab for: ${held.map((b) => b.name).join(', ')}. ` }),
            'Clear them before you start with another patient. ',
            el('button', { type: 'button', class: 'btn secondary small', id: 'clearAll', onclick: () => {
                Object.keys(sessions).forEach((k) => delete sessions[k]);
                renderHome();
                main.focus({ preventScroll: true });
            } }, icon('trash-2', 16), el('span', { text: 'Clear all entries' }))));
    }
    main.append(
        el('section', { class: 'hero' },
            el('div', {},
                el('p', { class: 'eyebrow', text: 'Emergency department nerve blocks' }),
                el('h1', { text: 'Learn it, check it, document it' }),
                el('p', { class: 'lead', text: 'Pick a block to work through your Trust’s safety checklist (LocSSIP) step by step and build a note to copy into the record. Teaching notes are there when you want them.' })),
            el('div', { class: 'trust-card' },
                el('label', { class: 'label', for: 'trustSelect' }, icon('building-2', 18), ' Your Trust'),
                trustSelect,
                el('p', { class: 'hint', id: 'trustHint', text: t
                    ? (available.length ? `LocSSIP loaded for: ${available.map((b) => b.name).join(', ')}. Other blocks use the generic checklist.` : 'No LocSSIPs loaded yet for this Trust.')
                    : 'Choose your Trust to use its LocSSIPs where they have been loaded. Saved on this device only.' }))),
        el('div', { class: 'home-grid' },
            el('section', { class: 'card map-card', 'aria-label': 'Body map' },
                el('h2', { text: 'Tap a block site' }),
                el('div', { class: 'maps', id: 'maps' })),
            el('section', { class: 'block-groups' },
                REGIONS.map((r) => el('div', { class: 'group' },
                    el('h2', { text: r }),
                    el('ul', { class: 'block-grid' }, BLOCKS.filter((b) => b.region === r).map(blockCard)))))),
        quickRef(),
        el('p', { class: 'dose-strip' }, icon('shield-alert', 16),
            el('span', {}, el('strong', { text: 'Maximum doses (adults, single dose): ' }), 'bupivacaine and levobupivacaine 2 mg/kg (150 mg cap); lidocaine 3 mg/kg plain (200 mg cap), 7 mg/kg with adrenaline (500 mg cap). Doses of different local anaesthetics add together. For children, use the BNFc.')));

    const maps = document.getElementById('maps');
    const nameOf = (id) => blockById(id).name;
    maps.innerHTML = bodyMapSVG('front', nameOf) + bodyMapSVG('back', nameOf);
    maps.querySelectorAll('.zone').forEach((z) => {
        z.setAttribute('tabindex', '0');
        z.setAttribute('role', 'link');
        const go = () => { location.hash = `#/b/${z.dataset.block}`; };
        z.addEventListener('click', go);
        z.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
        z.addEventListener('mouseenter', () => highlight(z.dataset.block, true));
        z.addEventListener('mouseleave', () => highlight(z.dataset.block, false));
    });
}

function highlight(id, on) {
    document.querySelectorAll(`.zone[data-block="${id}"]`).forEach((z) => z.classList.toggle('active', on));
    const card = document.querySelector(`.block-card[data-id="${id}"]`);
    if (card) card.classList.toggle('hover', on);
}

function quickRef() {
    return el('details', { class: 'card quickref' },
        el('summary', {}, icon('list-checks', 18), el('span', { text: 'Quick reference: targets, equipment and typical volumes' })),
        el('div', { class: 'table-wrap' },
            el('table', {},
                el('thead', {}, el('tr', {}, ['Block', 'Target', 'Equipment', 'Typical volume'].map((h) => el('th', { text: h })))),
                el('tbody', {}, BLOCKS.map((b) => el('tr', {},
                    el('td', {}, el('a', { href: `#/b/${b.id}`, text: b.name })), el('td', { text: b.target }), el('td', { text: b.equipment }), el('td', { text: b.typicalVolume })))))),
        el('p', { class: 'hint', text: 'Typical volumes are teaching figures. Always check the maximum dose for the patient’s weight and follow your Trust’s LocSSIP.' }));
}

// ---------------------------------------------------------------------------------------------
// Block page
// ---------------------------------------------------------------------------------------------
function renderBlock(block, tab) {
    redrawObs = null;
    document.title = `${block.name} · Regional Anaesthesia Guide`;
    main.replaceChildren();
    const proto = protocolFor(block);
    const t = trustById(trustId());

    main.append(
        el('a', { class: 'back', href: '#/' }, icon('arrow-left', 18), 'All blocks'),
        el('div', { class: 'page-head' },
            el('div', {},
                el('p', { class: 'eyebrow', text: block.region }),
                el('h1', { text: block.name }),
                el('p', { class: 'lead', text: `Target: ${block.target}` }))),
        checklistStatus(proto, t),
        el('div', { class: 'callout amber', id: 'trustNotice', role: 'status', hidden: true }),
        el('nav', { class: 'tabs', 'aria-label': 'Sections' },
            [['do', 'Do the block', 'clipboard-check'], ['learn', 'Learn', 'book-open'], ['safety', 'Safety', 'shield-alert']].map(([id, label, ic]) =>
                el('a', { href: `#/b/${block.id}${id === 'do' ? '' : '/' + id}`, class: 'tab', 'aria-current': tab === id ? 'page' : null }, icon(ic, 18), label))));

    if (tab === 'learn') main.append(renderLearn(block));
    else if (tab === 'safety') main.append(renderSafety(block));
    else renderDo(block, proto, t);
    showTrustNotice();
}

function showTrustNotice() {
    const notice = document.getElementById('trustNotice');
    if (!notice) return;
    const t = trustById(trustId());
    notice.hidden = !trustChangedElsewhere;
    notice.textContent = notice.hidden ? '' : `The Trust was changed in another tab. This tab is still using ${t ? t.name : 'the generic checklist'}. To change it here, choose the Trust on the home page.`;
}

function checklistStatus(proto, t) {
    if (proto.generic) {
        return callout('amber', 'triangle-alert',
            el('strong', { text: 'No Trust LocSSIP loaded for this block. ' }),
            t ? `${t.name} has not had a LocSSIP for this block added yet. ` : 'Choose your Trust on the home page to use its LocSSIPs. ',
            'This generic checklist is not a Trust document: follow your Trust’s LocSSIP.');
    }
    const past = isPastReview(proto);
    return callout(past ? 'red' : 'green', past ? 'triangle-alert' : 'shield-check',
        el('strong', { text: `${t.name}: ${proto.title} (${proto.reference}). ` }),
        `Last updated ${proto.lastUpdated}. Review date ${proto.reviewLabel}. `,
        past ? el('strong', { text: 'The review date has passed: check the current version on your Trust intranet before relying on this. ' })
            : 'Check this is still the current version on your Trust intranet. ',
        'The paper checklist remains the official record. ',
        el('span', { class: 'muted', text: proto.scopeNote + '.' }));
}

// ---------- Do the block ----------
function renderDo(block, proto, trust) {
    const key = recordKey(block);
    if (openRecord !== key && sessions[key]) {
        if (sessions[key].touched) { main.append(resumePrompt(block, key)); return; }
        delete sessions[key]; // nothing was entered, so start again with the current time
    }
    openRecord = key;
    const s = sessionFor(block);
    const steps = proto.sections;
    const nav = el('nav', { class: 'section-nav', 'aria-label': 'Checklist steps' },
        el('a', { href: '#sec-0', 'data-sec': 'details' }, el('span', { class: 'num', text: '0' }), 'Details'),
        steps.map((sec, i) => el('a', { href: `#sec-${i + 1}`, 'data-sec': sec.id }, el('span', { class: 'num', text: String(i + 1) }), sec.title)));
    nav.addEventListener('click', (e) => {
        const a = e.target.closest('a');
        if (!a) return;
        e.preventDefault();
        const target = document.getElementById(a.getAttribute('href').slice(1));
        if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); target.focus({ preventScroll: true }); }
    });

    const form = el('form', { class: 'note-form', autocomplete: 'off', novalidate: true });
    form.addEventListener('submit', (e) => e.preventDefault());
    form.append(detailsCard(block, s));
    steps.forEach((sec, i) => form.append(sectionCard(block, proto, sec, i + 1, s)));

    const preview = el('aside', { class: 'preview', 'aria-label': 'Note preview' },
        el('div', { class: 'preview-head' },
            el('h2', {}, icon('file-text', 18), 'Note for the record'),
            el('span', { class: 'chip', id: 'missingChip' })),
        el('div', { class: 'callout red', id: 'idWarning', role: 'alert', tabindex: '-1', hidden: true },
            el('div', {},
                el('span', { id: 'idWarningText' }), ' ',
                el('button', { type: 'button', class: 'btn secondary small', id: 'copyAnyway', onclick: () => copyNote(block, true) }, 'I have checked: copy anyway'))),
        el('pre', { class: 'note-text', id: 'noteText', tabindex: '0', 'aria-live': 'polite' }),
        el('div', { class: 'preview-foot' },
            el('span', { class: 'muted', text: 'Check the note before you file it.' }),
            el('div', { class: 'preview-actions' },
                el('button', { type: 'button', class: 'btn ghost small', id: 'printAdvice', onclick: printAdvice }, icon('printer', 16), el('span', { text: 'Patient advice' })),
                el('button', { type: 'button', class: 'btn secondary small', onclick: () => clearSession(block) }, icon('trash-2', 16), el('span', { text: 'Clear this block' })),
                el('button', { type: 'button', class: 'btn primary small', id: 'copyBtn', onclick: () => copyNote(block) }, icon('copy', 16), el('span', { text: 'Copy note' })))),
        el('p', { class: 'status', id: 'copyStatus', role: 'status' }));

    const copyBar = el('div', { class: 'copy-bar' },
        el('a', { class: 'btn secondary wide', href: '#noteText', onclick: (e) => { e.preventDefault(); document.getElementById('noteText').scrollIntoView({ behavior: 'smooth' }); } }, icon('file-text', 16), 'View note'),
        el('button', { type: 'button', class: 'btn primary wide', onclick: () => copyNote(block) }, icon('copy', 16), el('span', { text: 'Copy note' })));

    main.append(nav, el('div', { class: 'layout' }, el('div', {}, form, copyBar), preview));
    const edited = () => { s.touched = true; update(block); };
    form.addEventListener('input', edited);
    form.addEventListener('change', edited);
    update(block);
}

// Shown instead of the form, so one patient's entries are never mistaken for the next patient's.
function resumePrompt(block, key) {
    const open = () => { openRecord = key; renderBlock(block, 'do'); main.focus({ preventScroll: true }); };
    return el('section', { class: 'card', id: 'resumePrompt' },
        el('h2', { text: 'Continue the earlier entries?' }),
        el('p', { text: `This block already has entries from ${fmtDate(sessions[key].started)}. Continue only if they are for the same patient.` }),
        el('div', { class: 'row wrap' },
            el('button', { type: 'button', class: 'btn primary', id: 'startNew', onclick: () => { delete sessions[key]; open(); } }, 'Start a new note'),
            el('button', { type: 'button', class: 'btn secondary', id: 'resumeNote', onclick: open }, 'Continue the earlier note')),
        el('p', { class: 'hint after', text: 'Starting a new note clears the earlier entries for this block.' }));
}

function card(num, title, id, ...children) {
    return el('fieldset', { class: 'card', id, tabindex: '-1' },
        el('legend', {}, el('span', { class: 'num', text: String(num) }), el('span', { text: title }), el('span', { class: 'count', 'data-count': id, hidden: true })),
        ...children);
}

function detailsCard(block, s) {
    const when = el('input', { type: 'datetime-local', id: 'f-when', value: s.when });
    const obs = protocolFor(block).observations;
    const obsPrompt = el('div', { class: 'callout amber', id: 'obsPrompt', role: 'status', hidden: true });
    const drawObsPrompt = () => {
        obsPrompt.hidden = !obsNeedConfirming(s, obs);
        if (obsPrompt.hidden) { obsPrompt.replaceChildren(); return; }
        const settle = (keep) => {
            if (!keep) timedObsTicked(s, obs).forEach((t) => { s.after.obs[t.id] = false; });
            s.obsTickedFor = '';
            drawObsPrompt();
            if (redrawObs) redrawObs(true);
            update(block);
            when.focus();
        };
        obsPrompt.replaceChildren(el('div', {},
            el('p', { text: `The block time has changed, so the observation times have moved. Already ticked: ${timedObsTicked(s, obs).map((t) => t.label.toLowerCase()).join(', ')}. Do these ticks still apply?` }),
            el('div', { class: 'row wrap' },
                el('button', { type: 'button', class: 'btn secondary small', id: 'obsKeep', onclick: () => settle(true) }, 'Keep the ticks'),
                el('button', { type: 'button', class: 'btn secondary small', id: 'obsClear', onclick: () => settle(false) }, 'Clear the ticks'))));
    };
    drawObsPrompt();
    when.addEventListener('input', () => { changeWhen(s, when.value, obs); drawObsPrompt(); });
    const retro = el('input', { type: 'checkbox', id: 'f-retro', checked: s.retrospective });
    retro.addEventListener('change', () => { s.retrospective = retro.checked; });
    const ind = el('select', { id: 'f-indication' },
        el('option', { value: '', text: 'Choose an indication' }),
        block.indications.map((i) => el('option', { value: i, text: i, selected: s.indication === i })),
        el('option', { value: 'Other', text: 'Other', selected: s.indication === 'Other' }));
    const other = el('input', { type: 'text', id: 'f-indicationOther', value: s.indicationOther, placeholder: 'Describe the indication (no patient details)' });
    const otherWrap = el('div', { class: 'field-wrap', hidden: s.indication !== 'Other' }, el('label', { class: 'label', for: 'f-indicationOther', text: 'Other indication' }), other);
    ind.addEventListener('change', () => { s.indication = ind.value; otherWrap.hidden = ind.value !== 'Other'; });
    other.addEventListener('input', () => { s.indicationOther = other.value; });
    return card(0, 'Details', 'sec-0',
        el('div', { class: 'row wrap' },
            el('div', { class: 'grow field' }, el('label', { class: 'label', for: 'f-when', text: 'Date and time of block' }), when,
                el('p', { class: 'hint after', text: 'Filled in with the time you opened this page. Change it if the block was given at another time.' })),
            el('div', { class: 'grow field' }, el('label', { class: 'label', for: 'f-indication', text: 'Indication' }), ind)),
        obsPrompt,
        otherWrap,
        el('label', { class: 'flag' }, retro, el('span', { text: 'I am writing this note after the event' })));
}

function sourceLine(proto, sec) {
    if (proto.generic) return el('p', { class: 'source app' }, icon('info', 14), 'Generic checklist (not a Trust document)');
    if (!sec.sourceHeading) return el('p', { class: 'source app' }, icon('info', 14), 'App prompts: not part of the LocSSIP');
    return el('p', { class: 'source' }, icon('shield-check', 14), `From ${proto.reference}: ${sec.sourceHeading}`);
}

function sectionCard(block, proto, sec, num, s) {
    const id = `sec-${num}`;
    if (sec.step === 'dose') return card(num, sec.title, id, sourceLine(proto, proto.doseTable ? { sourceHeading: proto.doseTable.heading } : {}), doseStep(block, proto, s));
    if (sec.step === 'procedure') return card(num, sec.title, id, sourceLine(proto, {}), procedureStep(block, s));
    if (sec.step === 'after') return card(num, sec.title, id, sourceLine(proto, proto.observations && proto.observations.heading ? { sourceHeading: proto.observations.heading } : {}), afterStep(block, proto, s));

    const body = [sourceLine(proto, sec)];
    if (sec.list) body.push(listField(sec, s));
    for (const item of sec.items) body.push(itemField(sec, item, s));
    body.push(teachFor(block, sec));
    return card(num, sec.title, id, ...body);
}

function teachFor(block, sec) {
    switch (sec.id) {
        case 'pre': return teach('Teach me: before you start',
            el('p', { text: 'A LocSSIP (local safety standard for invasive procedures) puts the national NatSSIPs standards into a checklist for one procedure. The team stops, introduces itself, confirms the patient, the consent and the side, and checks allergies before anything is drawn up.' }),
            el('p', { text: 'Wrong-side blocks are a recognised never event. Confirm the side against imaging, and again immediately before the needle goes in (Stop Before You Block).' }));
        case 'contra': return teach('Teach me: contraindications for this block',
            el('p', {}, el('strong', { text: 'Absolute: ' }), block.contraindications.absolute.join(', ') + '.'),
            el('p', {}, el('strong', { text: 'Relative: ' }), block.contraindications.relative.join(', ') + '.'),
            el('p', { class: 'muted', text: 'From the app’s teaching notes. Your Trust’s list, where loaded, is the one to follow.' }));
        case 'consentRisks': return teach('Teach me: explaining the block',
            el('p', { text: `Explain what the block does (${block.effects.join('; ').toLowerCase()}), how long the numbness may last, and that the limb must be protected while numb. Give the patient the advice sheet afterwards.` }));
        case 'equipment': return teach('Teach me: equipment and set-up',
            el('p', { text: block.equipment }),
            bullets(['Put the screen directly in your line of sight so you do not twist your neck.', 'Anchor your scanning hand on the patient so the probe does not slide.', `Patient position: ${block.position}.`]));
        case 'sbyb': return teach('Teach me: Stop Before You Block',
            el('p', { text: 'Stop Before You Block is a pause immediately before needle insertion. The operator and assistant confirm the side and site again, even if it was checked at sign in. Repeat it before every further block.' }));
        case 'signout': return teach('Teach me: sign out',
            el('p', { text: 'Sign out closes the loop: count the sharps, record the dose, hand over concerns for recovery and make sure the note and prescription are complete.' }));
        default: return null;
    }
}

// Arrow keys move between the options of a radio group, and only one option is in the tab order.
function radioKeys(wrap) {
    wrap.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        const radios = [...wrap.querySelectorAll('[role="radio"]')];
        const at = radios.indexOf(e.target.closest('[role="radio"]'));
        if (!step || at < 0) return;
        e.preventDefault();
        const next = radios[(at + step + radios.length) % radios.length];
        next.focus();
        if (next.getAttribute('aria-checked') !== 'true') next.click();
    });
}

function markRadio(wrap, isPicked) {
    const radios = [...wrap.querySelectorAll('[role="radio"]')];
    radios.forEach((r) => r.setAttribute('aria-checked', String(isPicked(r))));
    const inTabOrder = radios.find(isPicked) || radios[0];
    radios.forEach((r) => { r.tabIndex = r === inTabOrder ? 0 : -1; });
}

// `label` is the question, read out with the group. Pressing the chosen option again clears it.
function choiceButtons(name, label, options, current, onPick) {
    const wrap = el('div', { class: 'options', role: 'radiogroup', 'aria-label': label, 'data-field': name });
    options.forEach((o) => {
        const b = el('button', { type: 'button', class: 'option choice', role: 'radio', text: o });
        b.addEventListener('click', () => {
            const next = b.getAttribute('aria-checked') === 'true' ? '' : o;
            markRadio(wrap, (x) => x.textContent === next);
            onPick(next);
            wrap.dispatchEvent(new Event('change', { bubbles: true }));
        });
        wrap.append(b);
    });
    markRadio(wrap, (x) => x.textContent === current);
    radioKeys(wrap);
    return wrap;
}

// Shows or clears the message under a field whose entry cannot be used.
function fieldError(id) { return el('p', { class: 'field-error', id: id + '-error', role: 'alert', hidden: true }); }
function setFieldError(id, message) {
    const input = document.getElementById(id);
    const box = document.getElementById(id + '-error');
    if (!input || !box) return;
    box.hidden = !message;
    if (box.textContent !== message) box.textContent = message;
    if (message) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', box.id); }
    else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
}
const NUMBER_ERROR = 'Not a valid number. Use digits and one decimal point.';

function checkTile(id, label, checked, onChange, extraClass = '') {
    const input = el('input', { type: 'checkbox', id, checked });
    input.addEventListener('change', () => onChange(input.checked));
    return el('label', { class: 'option check ' + extraClass, for: id }, input, el('span', { class: 'tick' }, icon('check', 14)), el('span', { text: label }));
}

// Shown with both dose calculators.
const DOSE_SCOPE = 'Adults only: for children under 16, use the BNFc and your Trust’s paediatric guideline. These are upper limits for the average adult: reduce the dose in frail, elderly or acutely unwell patients. In obesity, use lean body weight, not actual weight.';

function appNote(text) {
    return text ? el('p', { class: 'app-note' }, el('strong', { text: 'App note: ' }), text) : null;
}

function itemField(sec, item, s) {
    const key = `${sec.id}.${item.id}`;
    const domId = 'f-' + key.replace('.', '-');
    const wrap = el('div', { class: 'field-wrap', 'data-key': key });
    if (item.showIf) wrap.dataset.showIf = item.showIf;

    if (item.kind === 'check') {
        wrap.append(el('div', { class: 'options' }, checkTile(domId, item.label, !!s.answers[key], (v) => { s.answers[key] = v; })));
        if (item.hint) wrap.append(el('span', { class: 'hint after', text: item.hint }));
    } else if (item.kind === 'stop') {
        wrap.append(callout('red', 'triangle-alert', el('strong', { text: item.label })));
    } else if (item.kind === 'paper') {
        wrap.append(el('div', { class: 'options' }, checkTile(domId, item.label, !!s.answers[key], (v) => { s.answers[key] = v; }, 'paper')));
    } else if (item.kind === 'text') {
        const input = el('input', { type: 'text', id: domId, value: s.answers[key] || '', placeholder: 'Staff name and designation' });
        input.addEventListener('input', () => {
            s.answers[key] = input.value;
            if (item.staff === 'operator' && prefs.get('remember')) prefs.set('operator', input.value.trim());
        });
        wrap.append(el('label', { class: 'label', for: domId }, item.label, item.optional ? el('span', { class: 'muted', text: ' (if applicable)' }) : null), input);
        if (item.staff === 'operator') {
            const rem = el('input', { type: 'checkbox', id: 'f-remember', checked: !!prefs.get('remember') });
            rem.addEventListener('change', () => {
                prefs.set('remember', rem.checked ? '1' : '');
                prefs.set('operator', rem.checked ? (s.answers[key] || '').trim() : '');
            });
            wrap.append(el('label', { class: 'flag small' }, rem, el('span', { text: 'Remember my name and designation on this device' })));
        }
    } else if (item.kind === 'choice') {
        const detKey = key + '.details';
        const det = el('input', { type: 'text', id: domId + '-details', value: s.answers[detKey] || '', placeholder: 'Details (no patient identifiers)' });
        det.addEventListener('input', () => { s.answers[detKey] = det.value; });
        const detWrap = el('div', { class: 'details-wrap', hidden: !(item.details && item.details.includes(s.answers[key])) },
            el('label', { class: 'label small', for: domId + '-details', text: item.detailsLabel || 'Details' }), det);
        const sideNote = item.sets === 'side' ? el('div', { class: 'callout amber', id: 'sideNotice', role: 'status', hidden: true }) : null;
        wrap.append(el('span', { class: 'label', text: item.label }),
            choiceButtons(key, item.label, item.options, s.answers[key] || '', (v) => {
                s.answers[key] = v;
                detWrap.hidden = !(item.details && item.details.includes(v));
                if (sideNote) {
                    const cleared = clearSideChecks(s);
                    cleared.forEach((k) => { document.getElementById('f-' + k.replace('.', '-')).checked = false; });
                    if (cleared.length) sideNote.textContent = 'The side has changed, so the Stop Before You Block ticks for site, side and signature have been cleared. Confirm them again for this side.';
                    if (cleared.length) sideNote.hidden = false;
                }
            }), detWrap, sideNote || '');
    }
    const n = appNote(item.appNote);
    if (n) wrap.append(n);
    return wrap;
}

function listField(sec, s) {
    const { kind, items, footnote, spellingNote, appNote: listNote } = sec.list;
    s.lists[sec.id] = s.lists[sec.id] || {};
    const marks = s.lists[sec.id];
    const wrap = el('div', { class: 'field-wrap' });
    if (kind === 'present') {
        wrap.append(el('p', { class: 'hint', text: 'Mark each one as absent or present.' }));
        const rows = el('div', { class: 'contra-rows' });
        items.forEach((label, i) => {
            rows.append(el('div', { class: 'contra-row' },
                el('span', { class: 'contra-label', text: label }),
                choiceButtons(`${sec.id}-${i}`, label, ['Absent', 'Present'], marks[i] === 'absent' ? 'Absent' : marks[i] === 'present' ? 'Present' : '', (v) => {
                    marks[i] = v ? v.toLowerCase() : '';
                })));
        });
        wrap.append(rows);
        const allAbsent = el('button', { type: 'button', class: 'link-btn', text: 'Mark unanswered as absent' });
        allAbsent.addEventListener('click', () => {
            markUnansweredAbsent(marks, items.length);
            rows.querySelectorAll('.options').forEach((r, i) => markRadio(r, (x) => x.textContent.toLowerCase() === marks[i]));
            wrap.dispatchEvent(new Event('change', { bubbles: true }));
        });
        wrap.append(allAbsent);
    } else {
        const opts = el('div', { class: 'options stack' });
        items.forEach((label, i) => opts.append(checkTile(`f-${sec.id}-${i}`, label, !!marks[i], (v) => { marks[i] = v; })));
        const all = el('button', { type: 'button', class: 'link-btn', text: kind === 'discussed' ? 'Tick all discussed' : 'Tick all prepared' });
        all.addEventListener('click', () => {
            items.forEach((_, i) => { marks[i] = true; });
            opts.querySelectorAll('input').forEach((x) => { x.checked = true; });
            wrap.dispatchEvent(new Event('change', { bubbles: true }));
        });
        wrap.append(el('div', { class: 'label-row' }, el('span', { class: 'label', text: kind === 'discussed' ? 'Discussed with the patient' : 'Ready' }), all), opts);
    }
    if (footnote) wrap.append(el('p', { class: 'hint after', text: footnote }));
    if (spellingNote) wrap.append(appNote(spellingNote));
    if (listNote) wrap.append(appNote(listNote));
    return wrap;
}

// ---------- Dose step ----------
function numberInput(id, value, attrs = {}) {
    return el('input', { type: 'text', inputmode: 'decimal', id, value: value || '', class: 'num-input', ...attrs });
}

function drugSelect(id, keys, current) {
    return el('select', { id }, keys.map((k) => el('option', { value: k, text: DRUGS[k].label, selected: current === k })));
}

function doseStep(block, proto, s) {
    const d = s.dose;
    const wrap = el('div', {});
    const weight = numberInput('f-weight', d.weight);
    const height = numberInput('f-height', d.height);
    const sex = el('select', { id: 'f-sex' }, el('option', { value: '', text: 'Choose' }), el('option', { value: 'M', text: 'Male', selected: d.sex === 'M' }), el('option', { value: 'F', text: 'Female', selected: d.sex === 'F' }));
    const est = el('input', { type: 'checkbox', id: 'f-weightEst', checked: !!d.weightEstimated });
    const drug = drugSelect('f-drug', BLOCK_DRUGS, d.drug);
    const ml = numberInput('f-ml', d.ml);
    const skin = drugSelect('f-skinDrug', SKIN_DRUGS, d.skinDrug);
    const skinMl = numberInput('f-skinMl', d.skinMl);
    const result = el('div', { id: 'doseResult', 'aria-live': 'polite' });

    weight.addEventListener('input', () => { d.weight = weight.value; refreshDose(block, proto, s); });
    height.addEventListener('input', () => { d.height = height.value; refreshDose(block, proto, s); });
    sex.addEventListener('change', () => { d.sex = sex.value; refreshDose(block, proto, s); });
    est.addEventListener('change', () => { d.weightEstimated = est.checked; });
    drug.addEventListener('change', () => { d.drug = drug.value; refreshDose(block, proto, s); });
    ml.addEventListener('input', () => { d.ml = ml.value; refreshDose(block, proto, s); });
    skin.addEventListener('change', () => { d.skinDrug = skin.value; refreshDose(block, proto, s); });
    skinMl.addEventListener('input', () => { d.skinMl = skinMl.value; refreshDose(block, proto, s); });

    wrap.append(
        el('div', { class: 'field-wrap' }, appNote(DOSE_SCOPE)),
        el('div', { class: 'row wrap' },
            el('div', { class: 'field' }, el('label', { class: 'label', for: 'f-weight', text: 'Actual weight' }), el('div', { class: 'input-unit number' }, weight, el('span', { class: 'unit', text: 'kg' })), fieldError('f-weight')),
            el('label', { class: 'flag inline' }, est, el('span', { text: 'Estimated weight' }))),
        el('div', { class: 'row wrap field-wrap' },
            el('div', { class: 'field' }, el('label', { class: 'label', for: 'f-height', text: 'Height (optional)' }), el('div', { class: 'input-unit number' }, height, el('span', { class: 'unit', text: 'cm' })), fieldError('f-height')),
            el('div', { class: 'field' }, el('label', { class: 'label', for: 'f-sex', text: 'Sex (for ideal body weight)' }), sex)),
        el('div', { id: 'trustDose' }),
        el('div', { class: 'row wrap' },
            el('div', { class: 'grow field' }, el('label', { class: 'label', for: 'f-drug', text: 'Block local anaesthetic' }), drug),
            el('div', { class: 'field' }, el('label', { class: 'label', for: 'f-ml', text: 'Volume given' }), el('div', { class: 'input-unit number' }, ml, el('span', { class: 'unit', text: 'ml' })), fieldError('f-ml'))),
        el('div', { class: 'row wrap' },
            el('div', { class: 'grow field' }, el('label', { class: 'label', for: 'f-skinDrug', text: 'Skin local anaesthetic' }), skin),
            el('div', { class: 'field' }, el('label', { class: 'label', for: 'f-skinMl', text: 'Volume given' }), el('div', { class: 'input-unit number' }, skinMl, el('span', { class: 'unit', text: 'ml' })), fieldError('f-skinMl'))),
        el('p', { class: 'hint', text: 'Enter the volumes actually given (the total for both sides if bilateral). Leave the skin volume empty if it was not used. If no block drug was injected, enter 0.' }),
        result,
        teach('Teach me: why doses add up',
            el('p', { text: 'Local anaesthetics have additive toxicity. If you give lidocaine for the skin and bupivacaine for the block, each uses up part of the patient’s safe total. The app shows each drug as a share of its own maximum and adds them together.' }),
            el('p', { text: 'Frail, older and low-weight patients reach toxic levels sooner. Hip fracture patients are often all three.' })));
    queueMicrotask(() => refreshDose(block, proto, s));
    return wrap;
}

function refreshDose(block, proto, s) {
    const d = s.dose;
    const w = parseAmount(d.weight).value; // as entered: finds the Trust table band
    const dw = dosingWeight(d.weight, d.height, d.sex); // for every maximum
    const reduced = dw.kg !== null && dw.kg < dw.actual;
    const forWeight = `${reduced ? 'a dosing weight of ' : ''}${dw.kg} kg`;
    const trustBox = document.getElementById('trustDose');
    const result = document.getElementById('doseResult');
    if (!trustBox || !result) return;
    [['f-weight', d.weight], ['f-height', d.height], ['f-ml', d.ml], ['f-skinMl', d.skinMl]].forEach(([id, v]) => setFieldError(id, parseAmount(v).invalid ? NUMBER_ERROR : ''));
    trustBox.replaceChildren();
    if (proto.doseTable) {
        const tbl = proto.doseTable;
        const table = el('table', { class: 'mini' },
            el('thead', {}, el('tr', {}, el('th', { text: 'Weight' }), el('th', { text: tbl.drug }))),
            el('tbody', {}, tbl.bands.map((b) => el('tr', { class: w > 0 && b.test(w) ? 'hit' : '' }, el('td', { text: b.label }), el('td', { text: b.text })))));
        const band = trustBand(tbl, w);
        const parts = [el('p', { class: 'source' }, icon('shield-check', 14), `${proto.reference} dose table`), table];
        if (band && band.gap) parts.push(callout('amber', 'triangle-alert', tbl.gapNote));
        if (band && band.band) {
            const use = el('button', { type: 'button', class: 'btn secondary small', text: `Use ${band.band.volume} ml` });
            use.addEventListener('click', () => {
                d.ml = String(band.band.volume);
                document.getElementById('f-ml').value = d.ml;
                const drug = document.getElementById('f-drug');
                drug.value = tbl.drugKey; d.drug = tbl.drugKey;
                s.touched = true; refreshDose(block, proto, s); update(block);
            });
            const over = !dw.problem && doseCheck(dw.kg, [{ drug: tbl.drugKey, ml: band.band.volume }]).over;
            const cap = maxDose(tbl.drugKey, dw.kg);
            parts.push(el('div', { class: 'row wrap' }, el('span', { text: `Trust table for ${w} kg: ${band.band.text}` }), over || dw.problem ? null : use));
            if (dw.problem) parts.push(el('p', { class: 'hint', text: 'App check: this volume has not been checked against a maximum dose. See the app dose check below.' }));
            if (over) parts.push(callout('amber', 'triangle-alert', `App check: ${band.band.volume} ml is over the ${DRUGS[tbl.drugKey].maxMgKg} mg/kg maximum for ${forWeight} (${cap.mg} mg = ${cap.ml} ml). Do not give the full table volume.`));
        }
        parts.push(el('p', { class: 'hint', text: `Equipment list includes ${tbl.skinDrug.volume} ml ${tbl.skinDrug.label}. Enter only the volume injected.` }));
        trustBox.append(el('div', { class: 'trust-dose' }, ...parts));
    }

    result.replaceChildren();
    if (!(w > 0)) { result.append(el('p', { class: 'hint', text: 'Enter the weight to see the maximum doses.' })); return; }
    const mx = maxDose(d.drug, dw.kg);
    const entries = [{ drug: d.drug, ml: d.ml }, { drug: d.skinDrug, ml: d.skinMl }];
    const chk = doseCheck(dw.kg ?? '', entries);
    const rows = chk.lines.map((l) => el('li', { text: `${l.label}: ${l.ml} ml = ${l.mg} mg${mx ? ` (${l.mgPerKg} mg/kg${reduced ? ' of dosing weight' : ''}), ${l.percent}% of its maximum ${l.maxMg} mg` : ''}` }));
    result.append(el('div', { class: 'computed-value', 'data-tone': chk.tone },
        el('p', { class: 'calc-title' }, icon('scale', 16), 'App dose check (not part of the LocSSIP)'),
        el('p', { text: dw.problem ? HEIGHT_PROBLEMS[dw.problem] : dw.ideal ? `Dosing weight ${dw.kg} kg (the lower of actual ${dw.actual} kg and ideal ${dw.ideal} kg).` : `Dosing weight ${dw.kg} kg (actual weight; add a height to compare with ideal body weight).` }),
        mx ? el('p', { text: `Maximum ${DRUGS[d.drug].label} for ${forWeight}: ${mx.mg} mg = ${mx.ml} ml${mx.capped ? ' (150 mg cap applies)' : ''}, if nothing else is given.` }) : null,
        rows.length ? el('ul', { class: 'bullets' }, rows) : null,
        chk.invalid ? el('p', {}, el('strong', { text: 'No total shown: ' }), 'one of the volumes is not a valid number. Correct it first.') : null,
        chk.totalPercent !== null && rows.length ? el('p', {}, el('strong', { text: `This block and skin: ${chk.totalPercent}% of the calculated maximum.` }),
            chk.tone === 'red' ? ' This is over the maximum. Stop and recheck before giving any more.' : chk.atLimit ? ' This is at the maximum.' : chk.tone === 'amber' ? ' Close to the maximum.' : '') : null,
        rows.length ? el('p', { text: 'Not included: any other local anaesthetic given in the last 4 hours (other blocks, wounds, chest drain). It counts towards the same maximum.' }) : null,
        el('p', { class: 'muted small', text: (dw.problem ? '' : dw.ideal ? 'Based on the lower of actual and ideal body weight. ' : 'Based on actual body weight because no height was entered, so the maximum shown will be too high in obesity. ') + 'Plain solutions: bupivacaine and levobupivacaine 2 mg/kg (150 mg cap), lidocaine 3 mg/kg (200 mg cap). Follow your Trust’s guidance where it differs.' })));
}

// ---------- Procedure step ----------
function procedureStep(block, s) {
    const p = s.procedure;
    const machine = el('select', { id: 'f-machine' }, el('option', { value: '', text: 'Choose' }), PROCEDURE_OPTIONS.machine.map((m) => el('option', { value: m, text: m, selected: p.machine === m })));
    const machineOther = el('input', { type: 'text', id: 'f-machineOther', value: p.machineOther || '', placeholder: 'Machine' });
    const mOtherWrap = el('div', { class: 'details-wrap', hidden: p.machine !== 'Other' }, machineOther);
    machine.addEventListener('change', () => { p.machine = machine.value; mOtherWrap.hidden = p.machine !== 'Other'; });
    machineOther.addEventListener('input', () => { p.machineOther = machineOther.value; });
    const needleOther = el('input', { type: 'text', id: 'f-needleOther', value: p.needleOther || '', placeholder: 'Needle' });
    const nOtherWrap = el('div', { class: 'details-wrap', hidden: p.needle !== 'Other' }, needleOther);
    needleOther.addEventListener('input', () => { p.needleOther = needleOther.value; });
    const notes = el('textarea', { id: 'f-procNotes', rows: '3', placeholder: 'Anything else about the procedure (no patient details)' }, p.notes || '');
    notes.addEventListener('input', () => { p.notes = notes.value; });

    return el('div', {},
        el('div', { class: 'field-wrap' }, el('label', { class: 'label', for: 'f-machine', text: 'Ultrasound machine' }), machine, mOtherWrap),
        el('div', { class: 'field-wrap' }, el('span', { class: 'label', text: 'Probe' }), choiceButtons('probe', 'Probe', PROCEDURE_OPTIONS.probe, p.probe || '', (v) => { p.probe = v; })),
        el('div', { class: 'field-wrap' }, el('span', { class: 'label', text: 'Needle' }), choiceButtons('needle', 'Needle', PROCEDURE_OPTIONS.needle, p.needle || '', (v) => { p.needle = v; nOtherWrap.hidden = v !== 'Other'; }), nOtherWrap),
        el('div', { class: 'field-wrap' }, el('span', { class: 'label', text: 'Approach' }), choiceButtons('approach', 'Approach', PROCEDURE_OPTIONS.approach, p.approach || '', (v) => { p.approach = v; })),
        el('div', { class: 'field-wrap' }, el('span', { class: 'label', text: 'Tick what you did and saw' }),
            el('div', { class: 'options stack' }, PROCEDURE_OPTIONS.checks.map(([k, label]) => checkTile('f-p-' + k, label, !!p[k], (v) => { p[k] = v; })))),
        el('div', { class: 'field-wrap' }, el('label', { class: 'label', for: 'f-procNotes', text: 'Procedure notes' }), notes),
        teach('Teach me: technique',
            callout('amber', 'star', el('strong', { text: 'Golden rule: ' }), block.goldenRule),
            el('ol', { class: 'steps' }, block.technique.map(([label, text]) => el('li', {}, el('strong', { text: label + ': ' }), text))),
            el('p', {}, el('strong', { text: 'Probe: ' }), block.probePosition, ' ', el('strong', { text: 'Needle: ' }), `in-plane, ${block.needleAngle.toLowerCase()}.`),
            el('p', {}, el('strong', { text: 'High-risk structures: ' }), block.highRiskStructures.join(', ') + '.'),
            el('p', {}, el('a', { href: `#/b/${block.id}/learn` }, 'Open the ultrasound guide'))));
}

// ---------- After step ----------
function afterStep(block, proto, s) {
    const a = s.after;
    a.obs = a.obs || {};
    const pain = (k, label) => {
        const inp = numberInput('f-' + k, a[k], { maxlength: '2' });
        const check = () => setFieldError('f-' + k, painScoreValid(a[k]) ? '' : 'Enter a whole number from 0 to 10.');
        inp.addEventListener('input', () => { a[k] = inp.value.trim(); check(); });
        queueMicrotask(check);
        return el('div', { class: 'field' }, el('label', { class: 'label', for: 'f-' + k, text: label }), el('div', { class: 'input-unit number' }, inp, el('span', { class: 'unit', text: '/ 10' })), fieldError('f-' + k));
    };
    const compDetails = el('input', { type: 'text', id: 'f-compDetails', value: a.complicationDetails || '', placeholder: 'What happened and what was done (no patient details)' });
    compDetails.addEventListener('input', () => { a.complicationDetails = compDetails.value; });
    const compList = el('div', { class: 'options stack' }, COMPLICATIONS.map((c, i) => checkTile('f-comp-' + i, c, (a.complicationList || []).includes(c), (v) => {
        const set = new Set(a.complicationList || []);
        if (v) set.add(c); else set.delete(c);
        a.complicationList = COMPLICATIONS.filter((x) => set.has(x));
    })));
    const compWrap = el('div', { class: 'details-wrap', hidden: a.complications !== 'yes' }, compList, el('label', { class: 'label small', for: 'f-compDetails', text: 'Details' }), compDetails);

    const obs = proto.observations;
    const obsList = el('div', { class: 'options stack', id: 'obsList' });
    let drawnFor = null;
    const drawObs = (force) => {
        if (drawnFor === s.when && !force) return;
        drawnFor = s.when;
        obsList.replaceChildren(...obs.times.map((t) => checkTile('f-obs-' + t.id, `${t.label}${t.minutes !== null && s.when ? ` · due ${addMinutes(s.when, t.minutes, s.whenMs)}` : ''}`, !!a.obs[t.id], (v) => { a.obs[t.id] = v; })));
    };
    drawObs();
    redrawObs = drawObs;

    const instr = checkTile('f-instructions', 'Post-procedure instructions given to the nursing team', !!a.instructions, (v) => { a.instructions = v; });

    return el('div', {},
        el('div', { class: 'row wrap' }, pain('painBefore', 'Pain score before'), pain('painAfter', 'Pain score after')),
        el('div', { class: 'field-wrap' }, el('span', { class: 'label', text: 'Cold sensation at 15 minutes' }), choiceButtons('cold15', 'Cold sensation at 15 minutes', COLD_OPTIONS, a.cold15 || '', (v) => { a.cold15 = v; })),
        el('div', { class: 'field-wrap' }, el('span', { class: 'label', text: 'Cold sensation at 30 minutes' }), choiceButtons('cold30', 'Cold sensation at 30 minutes', COLD_OPTIONS, a.cold30 || '', (v) => { a.cold30 = v; })),
        el('div', { class: 'field-wrap' }, el('span', { class: 'label', text: 'Complications' }),
            choiceButtons('complications', 'Complications', ['None observed', 'Yes'], a.complications === 'none' ? 'None observed' : a.complications === 'yes' ? 'Yes' : '', (v) => {
                a.complications = v === 'None observed' ? 'none' : v === 'Yes' ? 'yes' : '';
                compWrap.hidden = a.complications !== 'yes';
            }), compWrap,
            el('p', { class: 'hint after', text: 'Nothing is written about complications until you choose.' })),
        el('div', { class: 'field-wrap' },
            el('span', { class: 'label', text: obs.label }),
            obs.heading ? el('p', { class: 'source' }, icon('shield-check', 14), `From ${proto.reference}: ${obs.heading}. The form asks for each set to be completed and signed.`) : null,
            el('p', { class: 'hint', text: 'Due times are worked out from the time of the block. Unticked ones appear in the note as still due.' }),
            obsList),
        el('div', { class: 'field-wrap' }, el('div', { class: 'options' }, instr), bullets(afterInstructions(block)),
            appNote('These instructions are from the app, not the LocSSIP. The LocSSIP asks for post-procedure instructions to be in the note.')),
        teach('Teach me: if the block is not working',
            el('p', {}, el('strong', { text: 'Expected effect: ' }), block.effects.join('; ') + '.'),
            bullets(block.troubleshooting)));
}

// ---------- Note ----------
function update(block) {
    const proto = protocolFor(block);
    const s = sessionFor(block);
    const t = trustById(trustId());
    // Conditional items
    const contra = proto.sections.find((sec) => sec.id === 'contra');
    document.querySelectorAll('[data-show-if]').forEach((w) => { w.hidden = !contraindicationShown(w.dataset.showIf, contra, s); });
    if (redrawObs) redrawObs();

    const { text, missing, empty } = renderNote(block, proto, s, { trustName: t ? t.name : '' });
    const pre = document.getElementById('noteText');
    if (!pre) return;
    pre.textContent = text;
    pre.dataset.empty = String(empty);
    const chip = document.getElementById('missingChip');
    chip.textContent = missing.length ? `${missing.length} not recorded` : 'No gaps listed';
    chip.className = 'chip ' + (missing.length ? 'amber' : 'green');

    const ids = noteIdentifiers(s, text);
    document.getElementById('idWarning').hidden = ids.length === 0;
    document.getElementById('idWarningText').textContent = ids.length ? `This looks like it may contain ${ids.join(', ')}. Please remove patient details before copying.` : '';

    // Step nav progress
    proto.sections.forEach((sec, i) => {
        const a = document.querySelector(`.section-nav a[data-sec="${sec.id}"]`);
        if (a) a.classList.toggle('done', !missing.some((m) => m.startsWith(sec.title + ':')) && sectionTouched(sec, s));
    });
}

function sectionTouched(sec, s) {
    if (sec.step === 'dose') return !!(s.dose.ml || s.dose.skinMl);
    if (sec.step === 'procedure') return Object.values(s.procedure).some(Boolean);
    if (sec.step === 'after') return !!s.after.complications;
    if (sec.list) return Object.keys(s.lists[sec.id] || {}).length > 0;
    return (sec.items || []).some((it) => s.answers[`${sec.id}.${it.id}`]);
}

async function copyNote(block, reviewed = false) {
    const proto = protocolFor(block);
    const s = sessionFor(block);
    const t = trustById(trustId());
    const { text, empty } = renderNote(block, proto, s, { trustName: t ? t.name : '' });
    const status = document.getElementById('copyStatus');
    if (empty) { status.textContent = 'Nothing to copy yet: work through the checklist first.'; return; }
    if (!reviewed && noteIdentifiers(s, text).length) {
        const warn = document.getElementById('idWarning');
        status.textContent = 'Not copied: check the warning about patient details first.';
        warn.scrollIntoView({ block: 'center' });
        warn.focus({ preventScroll: true });
        return;
    }
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
        const range = document.createRange();
        range.selectNodeContents(document.getElementById('noteText'));
        const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
    }
    status.textContent = ok ? 'Copied. Paste it into the record and check it there.' : 'Copy was blocked: the note is selected, so copy it by hand.';
}

function clearSession(block) {
    delete sessions[recordKey(block)];
    renderBlock(block, 'do');
    const others = heldBlocks();
    const st = document.getElementById('copyStatus');
    if (st) st.textContent = 'Cleared for this block.' + (others.length ? ` Entries are still held for: ${others.map((b) => b.name).join(', ')}. Clear them on the home page.` : '');
}

function printAdvice() {
    document.getElementById('printDate').textContent = new Date().toLocaleDateString('en-GB');
    document.body.classList.add('printing-advice');
    window.print();
    setTimeout(() => document.body.classList.remove('printing-advice'), 500);
}

// ---------------------------------------------------------------------------------------------
// Learn tab
// ---------------------------------------------------------------------------------------------
function creditLine(c) {
    return el('p', { class: 'credit' },
        `Image: ${c.authors.replace(/\.$/, '')}. ${c.journal} ${c.year}, ${c.figure}${c.cropped ? ` (${c.cropped.toLowerCase()})` : ''}. `,
        el('a', { href: `https://doi.org/${c.doi}`, target: '_blank', rel: 'noopener noreferrer' }, `doi:${c.doi}`),
        '. Licence ',
        el('a', { href: c.licence[1], target: '_blank', rel: 'noopener noreferrer' }, c.licence[0]),
        '.');
}

function renderLearn(block) {
    let val = 50;
    const media = mediaFor(block.id);
    const stage = el('div', { class: 'us-stage' });
    const range = el('input', { type: 'range', min: '0', max: '100', value: String(val), class: 'us-range', 'aria-label': 'Slide between the anatomy drawing and the ultrasound view' });
    const handle = el('div', { class: 'us-handle', 'aria-hidden': 'true' }, icon('sliders-horizontal', 16));
    const labels = el('div', { class: 'us-labels', 'aria-hidden': 'true' }, el('span', { text: 'Anatomy' }), el('span', { text: 'Ultrasound' }));
    const wrap = el('div', { class: 'us-wrap' }, stage, range, handle, labels);
    const draw = () => {
        stage.innerHTML = sonoSVG(block.id, val);
        handle.style.left = `calc(${val}% - 16px)`;
    };
    range.addEventListener('input', () => {
        val = Number(range.value);
        const w = (val / 100) * 600;
        const rect = stage.querySelector('#sliderRect'); const line = stage.querySelector('#sliderLine');
        if (rect) rect.setAttribute('width', w);
        if (line) { line.setAttribute('x1', w); line.setAttribute('x2', w); }
        handle.style.left = `calc(${val}% - 16px)`;
    });
    const hideBox = el('input', { type: 'checkbox', id: 'f-hideLabels' });
    hideBox.addEventListener('change', () => wrap.classList.toggle('no-labels', hideBox.checked));
    const replay = el('button', { type: 'button', class: 'btn ghost small', onclick: draw }, icon('rotate-ccw', 16), 'Replay');

    const diagramPane = el('div', { class: 'us-pane', id: 'pane-diagram' },
        wrap,
        el('div', { class: 'us-tools' }, el('label', { class: 'flag inline small' }, hideBox, el('span', { text: 'Hide labels (test yourself)' })), replay),
        el('p', { class: 'us-note', text: sonoNote(block.id) }),
        el('p', { class: 'hint', text: 'Drag across the picture to compare the anatomy with the ultrasound view. A simplified teaching drawing, not to scale and not a real scan.' }));
    const scanPane = media ? el('figure', { class: 'us-pane scan-fig', id: 'pane-scan', hidden: true },
        el('img', { src: media.scan.src, alt: media.scan.alt, width: String(media.scan.w), height: String(media.scan.h), loading: 'lazy', decoding: 'async' }),
        el('figcaption', {}, el('p', { text: media.scan.legend }), creditLine(media.scan.credit))) : null;
    const segBtn = (id, label, ic, on) => el('button', { type: 'button', class: 'seg', role: 'radio', 'aria-checked': on ? 'true' : 'false', 'data-pane': id }, icon(ic, 16), label);
    const seg = el('div', { class: 'segmented', role: 'radiogroup', 'aria-label': 'Ultrasound view' },
        segBtn('diagram', 'Diagram', 'pen-tool', true), media ? segBtn('scan', 'Real scan', 'image', false) : null);
    seg.addEventListener('click', (e) => {
        const b = e.target.closest('.seg');
        if (!b) return;
        markRadio(seg, (x) => x === b);
        diagramPane.hidden = b.dataset.pane !== 'diagram';
        if (scanPane) scanPane.hidden = b.dataset.pane !== 'scan';
        if (b.dataset.pane === 'diagram') draw();
    });
    markRadio(seg, (x) => x.dataset.pane === 'diagram');
    radioKeys(seg);

    const probeFig = media ? el('figure', { class: 'probe-fig' },
        el('img', { src: media.probe.src, alt: media.probe.alt, width: String(media.probe.w), height: String(media.probe.h), loading: 'lazy', decoding: 'async' }),
        el('figcaption', { text: 'AI-generated illustration, checked for patient and probe position. Not a photograph: find the exact spot on the scan, not on the skin.' })) : null;

    const view = el('div', { class: 'learn' },
        el('div', { class: 'learn-grid' },
            el('section', { class: 'card' },
                el('div', { class: 'label-row' }, el('h2', { text: 'Ultrasound view' }), seg),
                diagramPane, scanPane),
            el('section', { class: 'card' },
                el('h2', {}, icon('ruler', 18), ' Probe placement'),
                probeFig,
                el('dl', { class: 'facts' },
                    el('dt', { text: 'Patient position' }), el('dd', { text: block.position }),
                    el('dt', { text: 'Probe position' }), el('dd', { text: block.probePosition }),
                    el('dt', { text: 'Needle' }), el('dd', { text: `In-plane, ${block.needleAngle.toLowerCase()}` }),
                    el('dt', { text: 'Equipment' }), el('dd', { text: block.equipment }),
                    el('dt', { text: 'Typical volume' }), el('dd', { text: block.typicalVolume })))),
        callout('amber', 'star', el('strong', { text: 'Golden rule: ' }), block.goldenRule),
        el('div', { class: 'learn-grid' },
            el('section', { class: 'card' },
                el('h2', { text: 'Step-by-step technique' }),
                el('ol', { class: 'steps' }, block.technique.map(([label, text]) => el('li', {}, el('strong', { text: label + ': ' }), text))),
                el('h2', { text: 'Tips' }), bullets(block.tips)),
            el('section', { class: 'card' },
                el('h2', { text: 'Indications' }), bullets(block.indications),
                el('h2', { text: 'Contraindications' }),
                el('p', {}, el('strong', { text: 'Absolute: ' }), block.contraindications.absolute.join(', ') + '.'),
                el('p', {}, el('strong', { text: 'Relative: ' }), block.contraindications.relative.join(', ') + '.'),
                el('h2', { text: 'Effect' }), bullets(block.effects),
                el('h2', {}, 'High-risk structures'), bullets(block.highRiskStructures),
                el('h2', { text: 'Troubleshooting and variations' }), bullets([...block.troubleshooting, ...block.variations]))),
        el('section', { class: 'card' },
            el('h2', { text: 'Needle visibility' }),
            bullets(['Alignment: keep the needle directly under the long axis of the probe footprint.', 'Tilt: use the heel-toe manoeuvre to keep the beam perpendicular to the needle shaft.', 'Hydrolocate: inject 1 ml of saline to find the tip if you lose it.']),
            el('p', {}, el('a', { href: block.link, target: '_blank', rel: 'noopener noreferrer' }, 'NYSORA technique page', icon('external-link', 14)))));
    queueMicrotask(draw);
    return view;
}

// ---------------------------------------------------------------------------------------------
// Safety tab
// ---------------------------------------------------------------------------------------------
function renderSafety() {
    const weight = numberInput('c-weight', '');
    const height = numberInput('c-height', '');
    const sex = el('select', { id: 'c-sex' }, el('option', { value: '', text: 'Choose' }), el('option', { value: 'M', text: 'Male' }), el('option', { value: 'F', text: 'Female' }));
    const out = el('div', { id: 'calcOut', 'aria-live': 'polite' });
    const calc = () => {
        const w = parseAmount(weight.value).value;
        setFieldError('c-weight', parseAmount(weight.value).invalid ? NUMBER_ERROR : '');
        setFieldError('c-height', parseAmount(height.value).invalid ? NUMBER_ERROR : '');
        out.replaceChildren();
        if (!(w > 0)) { out.append(el('p', { class: 'hint', text: 'Enter a weight.' })); return; }
        const dw = dosingWeight(weight.value, height.value, sex.value);
        const rows = dw.problem ? [] : ['levo025', 'levo05', 'bupi025', 'bupi05', 'lido1', 'lido2'].map((k) => {
            const m = maxDose(k, dw.kg);
            return el('tr', {}, el('td', { text: DRUGS[k].label }), el('td', { text: `${m.mg} mg` }), el('td', { text: `${m.ml} ml` }));
        });
        const lip = lipidDoses(w);
        out.append(
            el('p', { text: dw.problem ? HEIGHT_PROBLEMS[dw.problem] : dw.ideal ? `Ideal body weight ${dw.ideal} kg. Dosing weight used: ${dw.kg} kg (the lower of actual and ideal).` : `Dosing weight used: ${dw.kg} kg (actual weight; add a height to compare with ideal body weight).` }),
            dw.problem ? '' : el('div', { class: 'table-wrap' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { text: 'Drug (plain)' }), el('th', { text: 'Maximum' }), el('th', { text: 'Volume' }))), el('tbody', {}, rows))),
            el('p', { class: 'hint', text: 'Each maximum assumes no other local anaesthetic is given. Doses of different drugs add together.' }),
            el('div', { class: 'computed-value', 'data-tone': 'red' },
                el('p', { class: 'calc-title' }, icon('circle-alert', 16), `Lipid emulsion 20% for ${w} kg (actual weight)`),
                bullets([`Bolus ${lip.bolusMl} ml (1.5 ml/kg) over 2 to 3 minutes`, `Then infusion ${lip.infusionMlPerHour} ml/h (15 ml/kg/h)`,
                    `Cardiac arrest with no ROSC at 5 minutes: double the infusion to ${lip.doubledMlPerHour} ml/h (30 ml/kg/h) and repeat the bolus, up to two more, 5 minutes apart, until ROSC`,
                    `Not in arrest but unstable or deteriorating: repeat the bolus at 5 and 10 minutes, and double the infusion to ${lip.doubledMlPerHour} ml/h at any time after 5 minutes`,
                    `Continue the infusion until the patient is stable. Do not exceed ${lip.maxCumulativeMl} ml in total (12 ml/kg)`])));
    };
    [weight, height].forEach((i) => i.addEventListener('input', calc));
    sex.addEventListener('change', calc);
    queueMicrotask(calc);

    return el('div', { class: 'learn' },
        el('section', { class: 'card' },
            el('h2', {}, icon('scale', 18), ' Maximum dose calculator (adults)'),
            el('p', { class: 'hint', text: DOSE_SCOPE }),
            el('div', { class: 'row wrap' },
                el('div', { class: 'field' }, el('label', { class: 'label', for: 'c-weight', text: 'Actual weight' }), el('div', { class: 'input-unit number' }, weight, el('span', { class: 'unit', text: 'kg' })), fieldError('c-weight')),
                el('div', { class: 'field' }, el('label', { class: 'label', for: 'c-height', text: 'Height (optional)' }), el('div', { class: 'input-unit number' }, height, el('span', { class: 'unit', text: 'cm' })), fieldError('c-height')),
                el('div', { class: 'field' }, el('label', { class: 'label', for: 'c-sex', text: 'Sex (for ideal body weight)' }), sex)),
            out),
        el('section', { class: 'card last' },
            el('h2', {}, icon('shield-alert', 18), ' Local anaesthetic systemic toxicity (LAST)'),
            el('div', { class: 'learn-grid' },
                el('div', {}, el('h3', { text: 'Signs' }), bullets(['Peri-oral tingling, metallic taste, tinnitus', 'Agitation, confusion, slurred speech, loss of consciousness', 'Muscle twitching and seizures', 'Early tachycardia and hypertension; later bradycardia, arrhythmia, hypotension and cardiac arrest', 'Onset can be delayed. Rarely, cardiac arrest comes without earlier neurological signs'])),
                el('div', {}, el('h3', { text: 'Immediate management' }), bullets(['Stop injecting. Call for help, the arrest trolley and the lipid rescue pack.', 'Airway: 100% oxygen, ventilate, avoid hypercarbia. Hyperventilate if there is metabolic acidosis. Confirm IV access.', 'Seizures: small incremental doses of a benzodiazepine.', 'Cardiac arrest: start CPR, give lipid emulsion, use adrenaline 1 microgram/kg or less, avoid vasopressin. Recovery can take over an hour: consider prolonged resuscitation and ECPR.', 'No cardiac arrest: treat hypotension and arrhythmias conventionally, and consider lipid emulsion.', 'Lipid emulsion 20%: 1.5 ml/kg over 2 to 3 minutes, then 15 ml/kg/h (see the calculator above).', 'Afterwards: monitor for pancreatitis and report the incident.']))),
            el('p', { class: 'hint', text: 'Summarised from the Association of Anaesthetists Quick Reference Handbook 3-10 (local anaesthetic toxicity, version 2, June 2023) and the Resuscitation Council UK 2025 special circumstances guidelines. Use your department’s copy in an emergency.' })),
        el('section', { class: 'card' },
            el('h2', { text: 'Sources for the dose figures' }),
            bullets(['Bupivacaine: summary of product characteristics (medicines.org.uk): 2 mg/kg in any 4 hours, single doses up to 150 mg.', 'Lidocaine: BNF: 3 mg/kg plain up to 200 mg; with adrenaline 7 mg/kg up to 500 mg.', 'Lipid emulsion: Association of Anaesthetists QRH 3-10, v2, June 2023; Resuscitation Council UK 2025, special circumstances.'])));
}

// ---------------------------------------------------------------------------------------------
// Routing and theme
// ---------------------------------------------------------------------------------------------
function route() {
    const m = location.hash.match(/^#\/b\/([a-z]+)(?:\/(learn|safety))?$/);
    const block = m && blockById(m[1]);
    if (block) renderBlock(block, m[2] || 'do');
    else { openRecord = ''; renderHome(); }
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
}

function themeIcon() {
    const btn = document.getElementById('themeBtn');
    const dark = document.documentElement.dataset.theme === 'dark' ||
        (!document.documentElement.dataset.theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    btn.replaceChildren(icon(dark ? 'sun' : 'moon', 20));
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    return dark;
}

document.getElementById('themeBtn').addEventListener('click', () => {
    const dark = themeIcon();
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    prefs.set('theme', next);
    themeIcon();
});

// Only handle in-app routes; plain "#sec-n" anchors are scroll targets.
window.addEventListener('hashchange', () => { if (location.hash === '' || location.hash.startsWith('#/')) route(); });
window.addEventListener('storage', () => { trustChangedElsewhere = savedTrust() !== trustId(); showTrustNotice(); });
themeIcon();
route();

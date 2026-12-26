// dose.js - local anaesthetic dose arithmetic. Pure functions, unit tested.
//
// Maximum doses (plain solutions, single injection, adults):
//   bupivacaine and levobupivacaine 2 mg/kg, and no more than 150 mg (bupivacaine SmPC, medicines.org.uk)
//   lidocaine plain 3 mg/kg, up to 200 mg; with adrenaline 7 mg/kg, up to 500 mg (BNF)
// Toxicity of different local anaesthetics is treated as additive: each drug's share of its own
// maximum is added up, and the total should stay under 100%.

export const DRUGS = {
    levo025: { label: 'Levobupivacaine 0.25%', mgPerMl: 2.5, maxMgKg: 2, capMg: 150, family: 'bupivacaine' },
    levo05: { label: 'Levobupivacaine 0.5%', mgPerMl: 5, maxMgKg: 2, capMg: 150, family: 'bupivacaine' },
    bupi025: { label: 'Bupivacaine 0.25%', mgPerMl: 2.5, maxMgKg: 2, capMg: 150, family: 'bupivacaine' },
    bupi05: { label: 'Bupivacaine 0.5%', mgPerMl: 5, maxMgKg: 2, capMg: 150, family: 'bupivacaine' },
    lido1: { label: 'Lidocaine 1% (plain)', mgPerMl: 10, maxMgKg: 3, capMg: 200, family: 'lidocaine' },
    lido2: { label: 'Lidocaine 2% (plain)', mgPerMl: 20, maxMgKg: 3, capMg: 200, family: 'lidocaine' }
};

export const BLOCK_DRUGS = ['levo025', 'levo05', 'bupi025', 'bupi05'];
export const SKIN_DRUGS = ['lido1', 'lido2'];

const round1 = (n) => Math.round(n * 10) / 10;
const round2 = (n) => Math.round(n * 100) / 100;
const EPS = 1e-9; // tolerance for floating point only, not a clinical margin
// Maximum figures are rounded down, so a displayed maximum never exceeds the calculated one.
const floor1 = (n) => Math.floor(n * 10 + 1e-6) / 10;

// Reads a typed number: digits with at most one decimal point or comma. Anything else is invalid,
// never repaired, so a typing error cannot turn into a different dose.
export function parseAmount(input) {
    const s = String(input ?? '').trim();
    if (!s) return { blank: true, invalid: false, value: NaN };
    if (!/^(?:\d+[.,]?\d*|[.,]\d+)$/.test(s)) return { blank: false, invalid: true, value: NaN };
    return { blank: false, invalid: false, value: Number(s.replace(',', '.')) };
}

const exactMaxMg = (d, weightKg) => Math.min(d.maxMgKg * weightKg, d.capMg);

// Whole percent, except next to 100%, where rounding would hide which side of the maximum it is.
function percentOf(fraction) {
    const whole = Math.round(fraction * 100);
    if (whole !== 100 || Math.abs(fraction - 1) <= EPS) return whole;
    return fraction > 1 ? Math.max(100.1, round1(fraction * 100)) : Math.min(99.9, round1(fraction * 100));
}

// Maximum dose in mg and ml for one drug at a given weight.
export function maxDose(drugKey, weightKg) {
    const d = DRUGS[drugKey];
    if (!d || !(weightKg > 0)) return null;
    const mg = exactMaxMg(d, weightKg);
    return { mg: floor1(mg), ml: floor1(mg / d.mgPerMl), capped: d.maxMgKg * weightKg > d.capMg };
}

// Devine ideal body weight. Height in cm. Returns null if height is missing or too short.
export function idealBodyWeight(sex, heightCm) {
    if (!(heightCm >= 152.4 && heightCm <= 250)) return null;
    return round1((sex === 'F' ? 45.5 : 50) + 0.91 * (heightCm - 152.4));
}

// The weight that maximum doses are worked out from, used by both calculators: the lower of actual and
// ideal body weight, or actual weight when no height is given. When a height is given but cannot be
// used, `kg` is null and `problem` says why: it never falls back to actual weight.
export function dosingWeight(weight, height, sex) {
    const w = parseAmount(weight).value;
    const h = parseAmount(height);
    const actual = w > 0 ? w : null;
    const ideal = h.blank || h.invalid || (sex !== 'M' && sex !== 'F') ? null : idealBodyWeight(sex, h.value);
    const noSex = sex !== 'M' && sex !== 'F';
    const problem = h.invalid ? 'number' : !h.blank && noSex ? 'sex' : !h.blank && !ideal ? 'range' : '';
    const kg = !actual || problem ? null : ideal ? Math.min(actual, ideal) : actual;
    return { actual, ideal, kg, problem };
}

// Shown in place of the maximum doses when the height cannot be used.
export const HEIGHT_PROBLEMS = {
    number: 'No maximum doses shown: the height is not a valid number. Correct it or clear it.',
    sex: 'No maximum doses shown: choose the sex for ideal body weight, or clear the height to use actual weight.',
    range: 'No maximum doses shown: the ideal body weight formula used here does not cover this height (152.4 to 250 cm only). In obesity, work from lean body weight and get senior or pharmacy advice. If the patient is not obese, clear the height to use actual weight.'
};

// Adds up a list of { drug, ml } entries and compares with the maximum for this weight.
// If the weight or any volume is not a valid number, `invalid` is true and no total is given.
export function doseCheck(weight, entries) {
    const w = parseAmount(weight);
    const weightKg = w.value;
    let invalid = w.invalid;
    const lines = [];
    let fraction = 0;
    for (const e of entries) {
        const d = DRUGS[e.drug];
        const amount = parseAmount(e.ml);
        if (amount.invalid) invalid = true;
        const ml = amount.value;
        if (!d || !(ml > 0)) continue;
        const mg = ml * d.mgPerMl;
        const max = maxDose(e.drug, weightKg);
        const share = max ? mg / exactMaxMg(d, weightKg) : null;
        if (share !== null) fraction += share;
        lines.push({
            drug: e.drug, label: d.label, ml, mg: round2(mg),
            mgPerKg: weightKg > 0 ? round2(mg / weightKg) : null,
            maxMg: max ? max.mg : null,
            percent: share !== null ? percentOf(share) : null
        });
    }
    const totalPercent = !invalid && weightKg > 0 && lines.length ? percentOf(fraction) : null;
    const over = totalPercent !== null && fraction > 1 + EPS;
    const atLimit = totalPercent !== null && Math.abs(fraction - 1) <= EPS;
    let tone = 'neutral';
    if (totalPercent !== null) tone = over ? 'red' : totalPercent >= 80 ? 'amber' : 'green';
    return { lines, totalPercent, tone, over, atLimit, invalid };
}

// The Trust table band for a weight, or a gap/none result.
export function trustBand(table, weightKg) {
    if (!table || !(weightKg > 0)) return null;
    const band = table.bands.find((b) => b.test(weightKg));
    return band ? { band } : { gap: true };
}

// Lipid emulsion 20% doses (Association of Anaesthetists QRH 3-10, v2 June 2023). Actual weight.
export function lipidDoses(weightKg) {
    if (!(weightKg > 0)) return null;
    return {
        bolusMl: Math.round(1.5 * weightKg),
        infusionMlPerHour: Math.round(15 * weightKg),
        doubledMlPerHour: Math.round(30 * weightKg),
        maxCumulativeMl: Math.floor(12 * weightKg + 1e-6) // a ceiling, so rounded down
    };
}

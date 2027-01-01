// dose.js - local anaesthetic reference data and number parsing. Pure functions, unit tested.
// The app shows these maximums per kg. It does not work out doses for a patient (Jan 2027: a
// patient-specific dose calculation is likely to make software a medical device, MHRA v1.10g).
//
// Maximum doses (plain solutions, single injection, adults):
//   bupivacaine and levobupivacaine 2 mg/kg, and no more than 150 mg (bupivacaine SmPC, medicines.org.uk)
//   lidocaine plain 3 mg/kg, up to 200 mg; with adrenaline 7 mg/kg, up to 500 mg (BNF)
// Toxicity of different local anaesthetics is additive.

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

// Reads a typed number: digits with at most one decimal point or comma. Anything else is invalid,
// never repaired, so a typing error cannot turn into a different dose.
export function parseAmount(input) {
    const s = String(input ?? '').trim();
    if (!s) return { blank: true, invalid: false, value: NaN };
    if (!/^(?:\d+[.,]?\d*|[.,]\d+)$/.test(s)) return { blank: false, invalid: true, value: NaN };
    return { blank: false, invalid: false, value: Number(s.replace(',', '.')) };
}

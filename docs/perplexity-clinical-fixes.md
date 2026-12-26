# Clinical wording fixes

26 December 2026. EM Evidence Regional Anaesthesia Guide, version 2.1.4 plus uncommitted changes. **Draft for review by the owner. Nothing has been committed, pushed or deployed.**

Findings come from `docs/perplexity-review-astra.md`. Only those marked CONFIRMED or REAL BUT OVERSTATED in `docs/perplexity-clinical-adjudication-gemini.md` were worked on. No finding was marked WRONG or CANNOT VERIFY.

- **Changed:** 11 (C01 to C04, C06 to C12). Parts of C02, C06, C07 and C11 are left for you to decide.
- **Not changed:** 19 (C05, C13 to C16, B01 to B14).
- **Sources:** every source linked in the table was opened and read for this work. BNF and BNFc could not be opened (UK access only), so no change relies on them.
- **How sure:** each row says how sure I am that the new words match the source. This is not clinical approval.

## Please decide first

1. **C02, one weight for both calculators.** The dose step still calculates from the weight typed in. The Safety tab uses the lower of actual and ideal weight. The guidance says lean body weight, which neither calculates. I added warnings but did not choose a formula: that needs you and pharmacy.
2. **C07, unable to co-operate.** RCEM calls this a contraindication without saying absolute or relative. I listed it as relative, so the app asks who agreed to continue. Move it if you want it to mean stop.
3. **C06, conflicting note.** A note can still record both valid consent and patient refusal. The app now shows a red stop warning, but the note does not flag the conflict. Fixing that is a logic change, not wording.
4. **C11, contact number.** The leaflet has a blank line for a local number. Someone must fill it in on each printed copy, or you can give me a number to print.

## Clinical findings

### C01. Fascia iliaca volumes above the patient's maximum: changed

| Where | Old words | New words |
|---|---|---|
| Golden rule | Volume is key. You need at least 30ml to push the anaesthetic high enough to work effectively. | Volume is key, typically 30-40ml of 0.25%, but never exceed 2 mg/kg (maximum 150 mg). Reduce the dose in low-weight patients. |
| Typical volume | 30-40ml of 0.25% Levobupivacaine | 30-40ml of 0.25% Levobupivacaine, up to 2 mg/kg (maximum 150 mg) |
| Dose step, Trust table | "Use 30 ml" button, even when over the maximum | No button when over the maximum. Example at 35 kg: App check: 30 ml is over the 2 mg/kg maximum for 35 kg (70 mg = 28 ml). Do not give the full table volume. |
| Dose step, skin lidocaine | Equipment list includes 5 ml 1% Lidocaine solution: use it (button) | Equipment list includes 5 ml 1% Lidocaine solution. Enter only the volume injected. |

- **Sources:** [RCEM Fascia Iliaca Block guideline, p. 5 (improving safety), p. 8 (Appendix 2) and p. 10 (Appendix 3)](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf) for 2 mg/kg and lower doses at low weight. [Levobupivacaine 2.5 mg/ml SmPC, section 4.2](https://www.medicines.org.uk/emc/product/13642/smpc) for the 150 mg single-dose maximum. [French and Sharp 2012, "What happens if I mix different LA preparations"](https://pmc.ncbi.nlm.nih.gov/articles/PMC3954146/) for adding drugs together.
- **How sure:** high.
- **Left alone:** the Trust table and equipment list keep their printed wording. I did not add dilution with saline: it is in a Scottish local protocol, not the RCEM guideline, and would be a new procedure.

### C02. Conflicting weights and missing dose reductions: changed in part

| Where | Old words | New words |
|---|---|---|
| Dose step and Safety tab | None | Adults only: for children under 16, use the BNFc and your Trust's paediatric guideline. These are upper limits for the average adult: reduce the dose in frail, elderly or acutely unwell patients. In obesity, use lean body weight, not actual weight. |
| Dose step, under the result | Based on actual body weight, plain solutions: ... | Based on the weight entered, so the maximum shown will be too high in obesity if that is actual body weight. Plain solutions: ... |
| Safety tab, height below 152.4 cm or above 250 cm | Dosing weight used: 100 kg (actual weight; add a height to compare with ideal body weight). Maximum doses were shown for actual weight. | No maximum doses shown: the ideal body weight formula used here does not cover this height (152.4 to 250 cm only). In obesity, work from lean body weight and get senior or pharmacy advice. If the patient is not obese, clear the height to use actual weight. |

- **Sources:** [Association of Anaesthetists and SOBA obesity guideline 2015, summary recommendation 11, Table 3 and the regional anaesthesia section](https://pmc.ncbi.nlm.nih.gov/articles/PMC5029585/) for lean body weight. [Levobupivacaine SmPC, section 4.2, special populations](https://www.medicines.org.uk/emc/product/13642/smpc) and [bupivacaine 2.5 mg/ml SmPC, section 4.2](https://www.medicines.org.uk/emc/product/11611/smpc) for reduced doses.
- **How sure:** high for the warnings. The height limits are the app's own existing limits, not from a guideline.
- **Not done:** see decision 1. Lipid emulsion doses still use actual weight and still show at any height.

### C03. One block shown as the total dose: changed

| Where | Old words | New words |
|---|---|---|
| Dose result | Total: 54% of the calculated maximum. | This block and skin: 54% of the calculated maximum. |
| Dose result, new line | None | Not included: any other local anaesthetic given in the last 4 hours (other blocks, wounds, chest drain). It counts towards the same maximum. |
| Volume hint | Enter the volumes actually given. | Enter the volumes actually given (the total for both sides if bilateral). |
| Copied note | Total local anaesthetic: 54% of the calculated maximum for this weight | This block and skin only: 54% of the calculated maximum for this weight. Other local anaesthetic in the last 4 hours is not included |

- **Sources:** [Bupivacaine 2.5 mg/ml SmPC (emc 38243), section 4.2](https://www.medicines.org.uk/emc/medicine/38243/spc) for the four-hour limit ("2mg/kg should not be exceeded in any four-hour period"). [Bupivacaine 2.5 mg/ml SmPC (emc 11611), section 4.5](https://www.medicines.org.uk/emc/product/11611/smpc) for additive toxicity. [RCEMLearning serratus anterior block, Pitfalls and Pearls](https://www.rcemlearning.co.uk/reference/ultrasound-guided-serratus-anterior-plane-block/) for counting chest drain doses.
- **How sure:** high. The four-hour figure is from the bupivacaine SmPC; the app applies it to every drug as a prompt.

### C04. Adult limits not labelled as adult: changed

| Where | Old words | New words |
|---|---|---|
| Home page | Maximum doses: | Maximum doses (adults, single dose): ... For children, use the BNFc. |
| Safety tab heading | Maximum dose calculator | Maximum dose calculator (adults) |
| Dose step and Safety tab | None | Adults only: for children under 16, use the BNFc and your Trust's paediatric guideline. |

- **Sources:** [Levobupivacaine SmPC, section 4.2, paediatric population](https://www.medicines.org.uk/emc/product/13642/smpc). [RCoA GPAS Chapter 8, 8.7](https://rcoa.ac.uk/gpas/chapter-8) for the higher risk in infants. [NICE NG38, 1.1.11](https://www.nice.org.uk/guidance/ng38/chapter/recommendations) for "under 16" and for the use of these blocks in children.
- **How sure:** high for the adult label. The BNFc is a signpost only: I could not open it and took no dose from it.

### C06. Absolute contraindications treated as a discussion: changed

| Where | Old words | New words |
|---|---|---|
| Generic list, absolute item present | Decision to continue discussed with (name and designation) | Absolute contraindication present: do not proceed with the block. |
| Generic list, relative item present | Decision to continue discussed with (name and designation) | Relative contraindication: decision to continue discussed with (name and designation) |
| Generic list, app note | None | Levobupivacaine is also contraindicated in severe hypotension, such as cardiogenic or hypovolaemic shock. |
| UHB list, app note | None | Competent patient refusal, local anaesthetic allergy and infection at the injection site are absolute contraindications: do not proceed. |

- **Sources:** [RCEMLearning fascia iliaca block, Absolute contraindications](https://www.rcemlearning.co.uk/modules/fascia-iliaca-block/lessons/definition-20/). [RCEM guideline, Appendix 2, p. 8](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf). [Levobupivacaine SmPC, section 4.3](https://www.medicines.org.uk/emc/product/101731/smpc).
- **How sure:** high.
- **Left alone:** the UHB list, its footnote and its question about who agreed to continue are Trust wording. They still appear for allergy or infection, now with the app note beside them.

### C07. Generic fascia iliaca list missed bleeding risk and co-operation: changed

| Where | Old words | New words |
|---|---|---|
| Relative contraindications | Previous femoral bypass grafting | Unchanged, plus: Anticoagulants or coagulopathy: follow local policy. Unable to co-operate with the procedure. Known peripheral neuropathy in the affected limb. Significant swelling around the fracture site. |

- **Sources:** [RCEM guideline, pp. 5 to 6, Controversies regarding FIB](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf) for co-operation and local policy on anticoagulants. [RCEMLearning, Relative contra-indications](https://www.rcemlearning.co.uk/modules/fascia-iliaca-block/lessons/definition-20/) for the others.
- **How sure:** high that these belong on the list. Moderate that "relative" is right for co-operation (decision 2).
- **Left alone:** the UHB platelet threshold (below 80) differs from the RCEM example (below 100). The Trust needs to confirm it. RCEMLearning also lists a recent failed block as relative; I have not added it.

### C08. Injection steps lacked repeat aspiration and stop rules: changed

| Where | Old words | New words |
|---|---|---|
| Serratus, erector spinae, femoral and popliteal injection steps | Aspirate. Inject [volume] ... | Aspirate, then slowly inject [same volume] ..., aspirating again every 5ml. Stop if there is pain, paraesthesia, high pressure or no visible spread. |
| Fascia iliaca injection step | Aspirate. Inject 30-40ml of local anaesthetic and watch the fluid spread medially. | Aspirate, then slowly inject 30-40ml of local anaesthetic (within the 2 mg/kg maximum), aspirating again every 5ml, and watch the fluid spread medially. Stop if there is pain, paraesthesia, high pressure or no visible spread. |
| Fascia iliaca troubleshooting | Resistance to injection: You are likely intramuscular. Withdraw 1mm and re-attempt. | Resistance to injection: Stop. The needle tip may be in muscle or nerve. Check its position, reposition it under ultrasound and aspirate again before injecting. |

- **Sources:** [RCEM guideline, p. 5](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf) and [RCEMLearning serratus block, Pitfalls and Pearls](https://www.rcemlearning.co.uk/reference/ultrasound-guided-serratus-anterior-plane-block/) for aspiration every 5 ml. [RA-UK lower limb poster, Needling tips](https://ra-uk.org/media/aebib1pg/plan-a-blocks-lower-limb.pdf) for pain, pressure and spread. [NHS Scotland protocol v1.4, steps 13 and 14](https://www.rightdecisions.scot.nhs.uk/media/rdbiwbrq/fascioiliac_block_protocol-v14-2026.pdf) for paraesthesia and resistance.
- **How sure:** high for aspiration and stopping. Moderate for "in muscle or nerve": the sources say to stop, but do not give both causes in one place. No source specific to the erector spinae block gives the 5 ml interval; I used the general RCEMLearning statement about all blocks.
- **Left alone:** the axillary block already says to aspirate before every 5ml. Volumes are unchanged.

### C09. Local anaesthetic toxicity: arrest step and end point: changed

| Where | Old words | New words |
|---|---|---|
| Lipid doses (70 kg example) | At 5 and 10 minutes, if not stable: repeat the bolus (up to two more), and the rate can be doubled to 2100 ml/h (30 ml/kg/h) at any time after 5 minutes | Cardiac arrest with no ROSC at 5 minutes: double the infusion to 2100 ml/h (30 ml/kg/h) and repeat the bolus, up to two more, 5 minutes apart, until ROSC |
| Lipid doses, new line | None | Not in arrest but unstable or deteriorating: repeat the bolus at 5 and 10 minutes, and double the infusion to 2100 ml/h at any time after 5 minutes |
| Lipid doses, limit | Do not exceed 840 ml in total (12 ml/kg) | Continue the infusion until the patient is stable. Do not exceed 840 ml in total (12 ml/kg) |
| Signs, new line | None | Onset can be delayed. Rarely, cardiac arrest comes without earlier neurological signs |
| Airway | ... avoid hypercarbia. Confirm IV access. | ... avoid hypercarbia. Hyperventilate if there is metabolic acidosis. Confirm IV access. |
| Cardiac arrest | Recovery can take over an hour. | Recovery can take over an hour: consider prolonged resuscitation and ECPR. |
| Management, new line | None | No cardiac arrest: treat hypotension and arrhythmias conventionally, and consider lipid emulsion. |
| Source lines | Association of Anaesthetists QRH 3-10 only | Also names the Resuscitation Council UK 2025 special circumstances guidelines |

- **Sources:** [Resuscitation Council UK 2025, Special circumstances, Local anaesthetic systemic toxicity](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/special-circumstances-guidelines). [Association of Anaesthetists QRH 3-10 v2, Box A and step 6](https://ra-uk.org/media/u3bpwtgs/qrh_3-10_local_anaesthetic_toxicity_v2_june_2023.pdf). [Levobupivacaine SmPC, section 4.8](https://www.medicines.org.uk/emc/product/13642/smpc) for arrest without warning signs.
- **How sure:** high. No dose, rate or limit changed.
- **Note:** the example form in the RCEM guideline (p. 8) gives the bolus over one minute. The app keeps 2 to 3 minutes, from QRH 3-10.

### C10. Safety checks and monitoring after the block: changed

| Where | Old words | New words |
|---|---|---|
| Nursing instructions and copied note | Escalate to the ED medical team at once for peri-oral tingling, ... | Monitor closely for at least 1 hour. Escalate to the ED medical team at once for increasing sedation (especially after opioids), peri-oral tingling, ... |
| UHB monitoring item, app note | None | Also confirm that lipid emulsion (Intralipid 20%) and resuscitation equipment are readily available. |
| UHB guidance item, app note | The form has "Ultrasound guided Yes No" and "Landmark guided Yes No". | Unchanged, plus: RCEM prefers ultrasound where training and equipment allow and it does not delay the block. |

- **Sources:** [RCEM guideline, recommendations 4, 5 and 8, p. 2](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf). [RCoA GPAS Chapter 8, 8.28 and 8.29](https://rcoa.ac.uk/gpas/chapter-8), which covers all nerve and fascial plane blocks in the ED.
- **How sure:** high.
- **Left alone:** the Trust items and observation times. I did not add a competency prompt, which is a governance check.

### C11. Consent and patient leaflet missed red flags: changed

| Where | Old words | New words |
|---|---|---|
| Consent risks, serratus and erector spinae only | Infection, Bleeding, Nerve injury, Local anaesthetic systemic toxicity, Block failure | Unchanged, plus: Pneumothorax (collapsed lung) |
| Leaflet, new red flag | None | unexplained breathlessness |
| Leaflet, pain | severe pain coming back quickly that your tablets do not control | severe pain that your painkillers do not control |
| Leaflet, numbness | numbness lasting more than 48 hours without getting better | numbness, tingling or weakness that is getting worse, or that has not fully worn off after 48 hours |
| Leaflet, duration | The numbness usually wears off within 6 to 18 hours. | The numbness usually wears off within 6 to 18 hours, but can last up to 48 hours. |
| Leaflet, new line | None | Contact number for advice about your block: ____ |

- **Sources:** [RCoA "Your nerve block", 7th edition, September 2026, pp. 3 to 5](https://ra-uk.org/media/bdnacl4p/yournerveblock2026.pdf). [RCoA GPAS Chapter 8, 4.15 and 6.3](https://rcoa.ac.uk/gpas/chapter-8). [RCEMLearning serratus block, Complications](https://www.rcemlearning.co.uk/reference/ultrasound-guided-serratus-anterior-plane-block/) for pneumothorax.
- **How sure:** high for the red flags, consent item and 48 hours. The existing "6 to 18 hours" is not in the sources I opened; I left it alone.
- **Note:** the RCoA leaflet sends worsening or prolonged numbness to the anaesthetic department. The app keeps its existing, more cautious advice to tell staff or come back to the ED. I did not add chest pain, because the RCoA leaflet does not list it.

### C12. Lower-leg injury and compartment syndrome: changed

| Where | Old words | New words |
|---|---|---|
| Popliteal, relative contraindications | Pre-existing peripheral neuropathy | Unchanged, plus: Risk of acute compartment syndrome: agree a surveillance plan first, and use low-concentration local anaesthetic without adjuncts |
| Popliteal nursing instructions and copied note | None | If there is a risk of acute compartment syndrome: repeat compartment observations at set times, and escalate at once for pain out of proportion to the injury or a firm, swollen compartment. |

- **Sources:** [Association of Anaesthetists 2021, recommendations 1, 2, 7 and 8, and Diagnosis](https://pmc.ncbi.nlm.nih.gov/articles/PMC9292897/). [RCoA GPAS Chapter 8, 4.7 and 8.26](https://rcoa.ac.uk/gpas/chapter-8).
- **How sure:** high for surveillance. Moderate for calling it a relative contraindication: the guideline does not prohibit blocks, and says all trauma patients should be offered effective pain relief.

## Not changed

| ID | Finding | Why |
|---|---|---|
| C05 | Maximum dose shown as a volume for any route | Not changed: not covered by the second check (Medium severity). |
| C13 | Axillary block name and coverage | Not changed: not covered by the second check. |
| C14 | Erector spinae spread and anatomy | Not changed: not covered by the second check. |
| C15 | One pain scale, untimed | Not changed: not covered by the second check. |
| C16 | Site marking and the final stop | Not changed: not covered by the second check. |
| B01 to B13 | Software faults | Not changed here: not clinical wording. Fixed earlier; see `docs/perplexity-fixes.md`. |
| B14 | Drawn needle angles differ from captions | Not changed: not covered by the second check. Still awaiting your decision. |

## Your settled decision: atropine after heart transplant

**Not changed: owner's settled decision, and it does not arise here.** A search found no mention of atropine or heart transplant in the app, so there is no bradycardia card on which to state it. The new toxicity line says only to treat arrhythmias conventionally. If you want "no atropine after heart transplant" added there, that is a one-line change. How sure: high.

## Tests

- **Unit tests:** 44 of 44 passed, including seven new ones in `tests/clinical.test.mjs`. Two older checks in `tests/note.test.mjs` were updated to the new wording.
- **Build:** passed. There is no build step; the Netlify command `node scripts/smoke-test.js` succeeds.
- **Browser tests:** 158 of 160 passed at 360, 320 and 1280 px, including new checks for C01, C02 to C04, C06 and C09.
- **The two failures are not from these changes.** Both are in B07 (returning to a block). The committed version fails the same two here. The test reads the page before it has finished changing; after a 0.3 second wait the app shows the right screen. I left that test alone.
- **Checked by eye:** the dose step, contraindications and Safety tab at phone size, and the leaflet in print layout.
- **Not tested:** real phones, screen readers or a real printer.

## Before release

The README asks for the version to be raised in `js/app.js` and `sw.js` at each release. I left it at 2.1.4 because this is a draft.

## Owner decisions applied (26 Dec)

These replace decisions 1 to 4 under "Please decide first". No dose, threshold or Trust wording changed.

### Dosing weight (C02): both calculators use the lower of actual and ideal body weight

- **Fields:** the Dose step now has optional Height (cm) and Sex (for ideal body weight) boxes. They are held in memory only, like the weight. The weight box is now labelled "Actual weight", as on the Safety tab.
- **Which weight is used:** both calculators share one function, `dosingWeight` in `js/dose.js`.

| Height | Dosing weight |
|---|---|
| Valid, 152.4 to 250 cm | The lower of actual and ideal body weight |
| Left blank | Actual weight |
| Not a number, or outside that range | None: no maximum is shown, with the same wording as the Safety tab |

- **Where it applies:** the maximum dose, the percentage total, mg/kg, and the check on the Trust table button. The button is also hidden when no maximum can be worked out. The Trust table band still comes from the weight entered.
- **On screen:** for example "Dosing weight 52.4 kg (the lower of actual 80 kg and ideal 52.4 kg)". The warning that the maximum will be too high in obesity now appears only when no height was entered.
- **In the note:** a "Dosing weight" line follows the weight, with the height and sex used.
- **Safety tab:** a height of 0 used to be ignored, so maximum doses were shown for actual weight. It now counts as outside the range.
- **Sex starts blank** (changed later the same day). If a height is entered and no sex is chosen, no maximum is shown until the sex is chosen or the height is cleared. The note shows the sex used.
- **Unchanged:** lipid emulsion doses use actual weight. The advice to use lean body weight in obesity stays; ideal body weight is not the same measure.

### Consent conflict (C06): now flagged in the note

- **New line, near the top of the note:** "CONFLICT: both consent and refusal are recorded. Check before proceeding."
- **When it appears:** "Valid consent" is ticked and "Patient refusal (absolute)" is marked present. It reuses the rule behind the red stop warning on screen (`contraindicationShown` in `js/note.js`), narrowed to refusal.
- **Limit:** the UHB checklist has no refusal item to mark, so this line cannot appear in a UHB note. Refusal typed as free text is not detected.

### Decisions that need no change

- **C07, unable to co-operate:** stays RELATIVE (owner's decision).
- **C11, contact number:** stays a blank line on the leaflet (owner's decision).

### Tests for these changes

- **Unit tests:** 51 of 51 passed, including seven new ones in `tests/dose.test.mjs` and `tests/clinical.test.mjs`.
- **Browser tests:** 186 of 186 passed, twice in a row, including three new scenarios.
- **Two older browser checks were unreliable (B05 and B07).** They failed before these changes too. The tests did not wait for the page to change, or clicked in a background tab. Only the tests were changed; what they check is the same.

## Source check by Claude (26 Dec 2026, before release)

Every source cited above was opened and read again before publishing (RCEM guideline and RCoA GPAS Chapter 8 through Chrome). Every change C01 to C04 and C06 to C12 matches its source. Nothing was dropped.

- **One source link was wrong (C03).** The bupivacaine SmPC first cited (emc 11611) does not state the four-hour limit. Another bupivacaine 2.5 mg/ml SmPC (emc 38243, section 4.2) does: "A maximum dose of 2mg/kg should not be exceeded in any four-hour period." The link above is corrected. The app wording is unchanged.
- **Confirmed:** levobupivacaine 150 mg single dose, reduced doses in debilitated, elderly or acutely ill patients, contraindicated in cardiogenic or hypovolaemic shock, rare arrest without CNS signs (SmPC); 2 mg/kg, lower doses at low weight, aspiration every 5 ml, co-operation as a contraindication, local decision on anticoagulants, recommendations 4, 5 and 8 (RCEM, pp. 2, 5, 6, 8, 10); lean body weight in obesity (Association of Anaesthetists 2015); NICE NG38 1.1.11; GPAS 4.7, 4.15, 6.3, 8.7, 8.26, 8.28, 8.29; lipid regime, hyperventilation for acidosis, prolonged resuscitation and ECPR (RCUK 2025); QRH 3-10 v2; RCoA leaflet 2026 red flags; compartment syndrome guideline 2021; RA-UK needling tips; NHS Scotland protocol steps 13 and 14; RCEMLearning lists.
- **Version:** raised to 2.2.0 for release.

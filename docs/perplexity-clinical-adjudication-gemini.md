# Independent Clinical Adjudication of `docs/perplexity-review-astra.md`

Adjudicated on 26 December 2026 against the current repository files (`js/app.js` version 2.1.4; note that `docs/perplexity-review-astra.md` reviewed version 2.1.3, revision `d71c8fc`, so line numbers in `js/app.js`, `js/dose.js` and `js/note.js` have shifted following software fixes).

Scope: every clinical finding rated Critical or High in `docs/perplexity-review-astra.md` (11 findings: `C01`, `C02`, `C03`, `C04`, `C06`, `C07`, `C08`, `C09`, `C10`, `C11`, `C12`; none were rated Critical). The five Medium clinical findings (`C05`, `C13`–`C16`) are outside scope.

Context and standard: EM Evidence Regional Anaesthesia Guide is an educational aid for trained clinicians, not a medical device (`index.html:40`). Severity reflects plausible clinical risk to a patient when used by a trained clinician in a UK emergency department (ED): `urgent` (could plausibly harm a patient now), `important`, or `minor`.

Source access limitations: `bnf.nice.org.uk` returned a UK geographical access restriction, so BNF and BNFc monographs could not be verified directly; UK eMC Summaries of Product Characteristics (SmPCs), Resuscitation Council UK (RCUK) 2025, NICE, RCEM, RCoA, RA-UK and Association of Anaesthetists guidelines were opened and checked directly. No public copy of University Hospitals Birmingham `UHB465_V2` was available, so verbatim Trust wording could not be checked against the signed Trust original.

## Summary

| Verdict | Count | Finding IDs |
|---|---|---|
| CONFIRMED | 3 | C01, C02, C11 |
| REAL BUT OVERSTATED | 8 | C03, C04, C06, C07, C08, C09, C10, C12 |
| WRONG | 0 | None |
| CANNOT VERIFY | 0 | None |

| UK ED Severity | Count | Finding IDs |
|---|---|---|
| urgent | 3 | C01, C02, C11 |
| important | 8 | C03, C04, C06, C07, C08, C09, C10, C12 |
| minor | 0 | None |

### Urgent items (could plausibly harm a patient now)

- **C01**: Unqualified "at least 30ml" teaching and one-tap volume buttons (`Use 30 ml`, `use it` for 5 ml 1% lidocaine) can push frail, low-weight (<52 kg) hip-fracture patients over their maximum local anaesthetic dose.
- **C02**: The Do and Safety calculators use conflicting weights for obese patients, and entering a valid adult female height below 152.4 cm (for example 150 cm) in Safety silently fails upwards to actual body weight while falsely prompting the user to add a height.
- **C11**: The printable patient-facing discharge leaflet (`index.html:47–65`) omits unexplained breathlessness (delayed pneumothorax risk after chest-wall blocks), narrows uncontrolled pain to pain "coming back quickly", and delays neurological review to >48 hours "without getting better", while generic consent omits pneumothorax for chest blocks.

---

## C01. FIB minimum and one-tap volumes can exceed the patient's ceiling

1. **Code verification (certainty: high):** Confirmed in the current files (`js/blocks.js:223,260,278`; `js/checklists.js:32–41,128–129`; `js/app.js:602–644`, shifted from `490–531`).
   - `js/blocks.js:223` states: `Volume is key. You need at least 30ml to push the anaesthetic high enough to work effectively.`
   - `js/blocks.js:260` states `Inject 30-40ml of local anaesthetic` and `js/blocks.js:278` lists `30-40ml of 0.25% Levobupivacaine`, with no weight ceiling or dilution note.
   - `js/checklists.js:36–41` encodes the UHB table (`<50kg`: `30mls of 0.25%`; `>50kg`: `40 mls of 0.25%`) and `skinDrug` volume `5` ml of 1% lidocaine (matching the equipment list at `js/checklists.js:128–129`).
   - `js/app.js:611` renders `Use 30 ml` even at 35 kg (75 mg vs 70 mg ceiling, 107%), and `js/app.js:621` renders `Equipment list includes 5 ml 1% Lidocaine solution: use it`. Arithmetic verified: adding 5 ml 1% lidocaine (50 mg) to 30 ml 0.25% bupivacaine at 45 kg yields 120%, and to 40 ml at 51 kg yields 131%. As Astra noted, the Do calculator immediately turns red (`This is over the maximum. Stop and recheck before giving any more.`) once clicked, which partially mitigates the button in Do but does not protect clinicians reading the Learn tab or Teach me drawer.

2. **Source verification (certainty: high):** Opened directly and confirmed.
   - The [RCEM Fascia Iliaca Block guideline (October 2025)](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf) states on p. 5 that toxicity risk is reduced by "dose reduction in patients with lower body weight", caps its Appendix 2 example bands (p. 8) with "Do not exceed maximum dose of 2mg/kg", and gives an Appendix 3 weight-based option of `0.5ml/kg (ideal bodyweight)` capped at 2 mg/kg (p. 10).
   - [French and Sharp (Ann R Coll Surg Engl 2012)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3954146/) advise "not to exceed 100% of the combined maximum dose" when combining agents.
   - Consistent UK practice for low-weight patients is illustrated by the [NHS Scotland FIB protocol (v1.4, April 2026)](https://www.rightdecisions.scot.nhs.uk/media/rdbiwbrq/fascioiliac_block_protocol-v14-2026.pdf), which dilutes 2 mg/kg with 0.9% saline to 40 ml rather than exceeding the mg/kg cap.
   - Signed original `UHB465_V2` could not be inspected.

3. **Verdict (certainty: high):** `CONFIRMED`

4. **UK ED severity (certainty: high):** `urgent`. Frail 35–51 kg hip-fracture patients present daily to UK EDs and have narrow margins for local anaesthetic systemic toxicity (LAST). An unqualified "at least 30ml" teaching rule paired with 0.25% concentration and active one-tap shortcuts that exceed 100–131% of the safe ceiling could plausibly lead to overdose.

5. **Smallest correct wording change (certainty: high):**
   - In `js/blocks.js:223` and `278`, qualify volume with weight limits and dilution: `Volume is key (typically 30–40 ml), but never exceed 2 mg/kg total local anaesthetic; dilute with 0.9% saline in low-weight patients per local policy.`
   - In `js/app.js:611` and `621`, disable or remove `Use 30 ml` / `Use 40 ml` when the band volume exceeds `maxDose` for the entered weight, and replace `Equipment list includes 5 ml 1% Lidocaine solution: use it` with `Equipment list includes 5 ml 1% lidocaine (ampoule size — enter only the volume injected, typically 1–2 ml).`
   - Sources: [RCEM FIB guideline (2025)](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf), [French and Sharp (2012)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3954146/), [NHS Scotland FIB protocol (2026)](https://www.rightdecisions.scot.nhs.uk/media/rdbiwbrq/fascioiliac_block_protocol-v14-2026.pdf).

---

## C02. The calculators use conflicting weights and miss dose reductions

1. **Code verification (certainty: high):** Confirmed in the current files (`js/dose.js:53–57`, shifted from `32–36`; `js/app.js:587–589,631–645,922–931`, shifted from `476–478,521–531,791–806`).
   - `js/app.js:633–644` (Do tab) always uses actual body weight (`Based on actual body weight, plain solutions`). For a 100 kg patient, 40 ml of 0.25% levobupivacaine (100 mg) displays `67%` (green) against the 150 mg cap.
   - `js/app.js:922–931` (Safety tab) uses `Math.min(w, ibw)` via `idealBodyWeight` (`js/dose.js:54–57`). For a 100 kg, 155 cm woman, Devine IBW is 47.9 kg (95.8 mg ceiling), making 100 mg 104% of the Safety maximum — contradicting the Do tab.
   - `js/dose.js:55` returns `null` whenever `heightCm < 152.4`. Entering `150` cm for a 100 kg woman silently drops IBW, reverts `dw` to `100` kg (150 mg cap), and displays the misleading text `Dosing weight used: 100 kg (actual weight; add a height to compare with ideal body weight).` (`js/app.js:930`).
   - Frailty/age warning appears only inside a collapsed `<details>` block in Do (`js/app.js:589`: `Frail, older and low-weight patients reach toxic levels sooner.`), with no visible reduction prompt in either calculator output.

2. **Source verification (certainty: high):** Opened directly and confirmed.
   - [AAGBI / SOBA Peri-operative management of the obese surgical patient (2015)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5029585/) recommends "Drug dosing should generally be based upon lean body weight", lists bupivacaine and lidocaine under lean body weight (Table 3), and states "It is safer to calculate local anaesthetic drug dose using lean body weight."
   - [RCEMLearning SAPB reference (reviewed July 2024)](https://www.rcemlearning.co.uk/reference/ultrasound-guided-serratus-anterior-plane-block/) specifies "2mg/kg (based on lean body weight)". (Note that [RCEM FIB Appendix 3](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf) uses ideal body weight for its 0.5 ml/kg example, confirming UK ED practice uses a non-obese weight scalar rather than total body weight in obesity.)
   - [Levobupivacaine 2.5 mg/ml SmPC §4.2](https://www.medicines.org.uk/emc/product/13642/smpc) states "Debilitated, elderly or acutely ill patients should be given reduced doses", echoed by [Bupivacaine 0.5% SmPC §4.2](https://www.medicines.org.uk/emc/product/5763/smpc) ("For young, elderly or debilitated patients, these doses should be reduced").

3. **Verdict (certainty: high):** `CONFIRMED`

4. **UK ED severity (certainty: high):** `urgent`. Silent upward failure on a realistic adult female height (<152.4 cm / 5 ft 0 in) jumps the displayed ceiling from ~87–98 mg to 150 mg (>150% of lean body weight) while falsely claiming no height was entered, and the Do and Safety calculators contradict each other on the same patient. That could plausibly cause a toxic dose to be administered now.

5. **Smallest correct wording change (certainty: high):**
   - Harmonise both calculators on one weight scalar (lean body weight, or lower of actual and lean/ideal weight per local pharmacy policy) and, when height is <152.4 cm (if retaining Devine IBW), never silently revert to actual weight; instead display: `Height is below 152.4 cm (5 ft): ideal body weight formula does not apply — calculate lean body weight and check senior/pharmacy advice.`
   - Add a visible line beneath both calculator outputs: `Healthy-adult upper limits only; reduce doses in frail, elderly, debilitated, or acutely ill patients, and use lean body weight in obesity.`
   - Sources: [AAGBI / SOBA Obesity guideline (2015)](https://pmc.ncbi.nlm.nih.gov/articles/PMC5029585/), [Levobupivacaine SmPC §4.2](https://www.medicines.org.uk/emc/product/13642/smpc), [Bupivacaine SmPC §4.2](https://www.medicines.org.uk/emc/product/5763/smpc).

---

## C03. A single-block subtotal is presented as the total exposure

1. **Code verification (certainty: high):** Confirmed in the current files (`js/app.js:69–75,580–585,633–645,959`, shifted from `69–73,522–531,833`; `js/checklists.js:211`; `js/note.js:134–153`, shifted from `93–105`).
   - `js/app.js:71–75` isolates each block in its own session, so doses from two different blocks are never summed.
   - `js/app.js:642` displays `Total: 54% of the calculated maximum.` and `js/note.js:149` writes `- Total local anaesthetic: 54% of the calculated maximum for this weight`, even if other local anaesthetic was given within 4 hours. (Note that `js/app.js:639` does qualify the maximum line immediately above with `if nothing else is given`, and Safety line 932 says `Each maximum assumes no other local anaesthetic is given`, which Astra did not highlight.)
   - `js/checklists.js:211` offers `Side: Bilateral`, yet `js/app.js:581` shows a single `Volume given` box without specifying whether to enter the combined volume for both sides.
   - `js/app.js:959` cites `2 mg/kg in any 4 hours, single doses up to 150 mg.` Arithmetic verified: two 30 ml doses of 0.25% bupivacaine in a 70 kg patient each show `54%` green, totalling 150 mg (107% of the 140 mg 4-hour ceiling).

2. **Source verification (certainty: high):** Opened directly and confirmed.
   - [Bupivacaine 2.5 mg/ml SmPC §4.2](https://www.medicines.org.uk/emc/product/11611/smpc) states "A maximum dose of 2mg/kg should not be exceeded in any four-hour period", and footnote 5 warns that if additional bupivacaine is given by other techniques "an overall dose limit of 150 mg should not be exceeded."
   - [Nottingham University Hospitals adult local anaesthetic guidance (May 2022)](https://www.nuh.nhs.uk/download/local-anaesthetic-doses-guidance-qmc-onlypdf.pdf?ver=26821&doc=docm93jijm4n5743) states that local anaesthetic given into different body areas "contribute to an overall maximum dose."
   - [RCEMLearning SAPB](https://www.rcemlearning.co.uk/reference/ultrasound-guided-serratus-anterior-plane-block/) similarly warns to account for local anaesthetic given for other procedures such as chest drain insertion.

3. **Verdict (certainty: high):** `REAL BUT OVERSTATED` (real gap, lower severity: `important`). The Do calculator already prints `if nothing else is given` (`js/app.js:639`), and trained clinicians know a single-block form only calculates values entered into it. The genuine remaining risks are the ambiguous `Volume given` label when `Bilateral` is selected, the absence of a prior-4-hour local anaesthetic prompt, and the exported note labelling a single-block subtotal as `Total local anaesthetic`.

4. **UK ED severity (certainty: high):** `important`. Multi-site local anaesthetic (for example chest drain plus SAPB, bilateral rib blocks, or repeat FIB) is common in UK EDs, and relabelling the output as a subtotal plus clarifying bilateral combined volume eliminates an avoidable cognitive trap.

5. **Smallest correct wording change (certainty: high):**
   - Change `js/app.js:581` label to `Total volume given (combined if bilateral)` and add a prompt above the result: `Check all local anaesthetic given in the last 4 hours (other blocks, skin, chest drain, wounds) before proceeding.`
   - Change `js/app.js:642` and `js/note.js:149` from `Total:` / `Total local anaesthetic:` to `This block + skin subtotal:` / `Recorded for this block (excluding any other local anaesthetic in the last 4 hours):`.
   - Sources: [Bupivacaine 2.5 mg/ml SmPC §4.2](https://www.medicines.org.uk/emc/product/11611/smpc), [NUH adult LA guidance (2022)](https://www.nuh.nhs.uk/download/local-anaesthetic-doses-guidance-qmc-onlypdf.pdf?ver=26821&doc=docm93jijm4n5743).

---

## C04. Adult dose limits are not identified as adult-only

1. **Code verification (certainty: high):** Confirmed in the current files (`js/dose.js:3–16,46–51`, shifted from `3–15,24–29`; `js/app.js:152–153,556–645,909–960`, shifted from `137–138,444–478,786–824`; `js/learnmedia.js:32–33`).
   - `js/dose.js:3` restricts the rules to `adults` only in a code comment (`// Maximum doses (plain solutions, single injection, adults):`).
   - Neither the home dose strip (`js/app.js:152–153`), the Do dose step (`js/app.js:556–645`), the Safety calculator (`js/app.js:909–960`), nor `index.html` states "Adults only". Entering `20` kg (or even `4` kg for a neonate) calmly returns `2 mg/kg` levobupivacaine/bupivacaine and `3 mg/kg` lidocaine with no age warning.
   - `js/learnmedia.js:33` notes `These scans are from preschool-age children`, which describes the image only and does not qualify the calculators.

2. **Source verification (certainty: high for opened sources; BNF/BNFc unavailable):**
   - [NICE NG38 §1.1.11](https://www.nice.org.uk/guidance/ng38/chapter/recommendations) confirms ED paediatric use: "Consider a femoral nerve block or fascia iliaca block" for children under 16 with suspected displaced femoral fractures.
   - [Levobupivacaine 2.5 mg/ml SmPC §4.1–4.2](https://www.medicines.org.uk/emc/product/13642/smpc) licenses paediatric analgesia only for ilioinguinal/iliohypogastric blocks (`1.25 mg/kg/each side`), states no data exist under 6 months, and states "safety and efficacy of levobupivacaine in children for other indications have not been established."
   - [Bupivacaine 2.5 mg/ml SmPC §4.2, §4.4](https://www.medicines.org.uk/emc/product/11611/smpc) covers acute pain >1 year up to 2 mg/kg, notes safety under 1 year is not established and "major nerve block in children 1 to 12 years of age has not been documented", and [Bupivacaine 0.5% SmPC §5.2](https://www.medicines.org.uk/emc/product/5763/smpc) notes "diminished clearance in neonates and infants less than 3 months of age."
   - [RCoA GPAS Chapter 8 §8.7](https://rcoa.ac.uk/gpas/chapter-8) warns that "infants and neonates are at increased risk of LAST."
   - BNFc could not be opened due to geoblocking and was not guessed.

3. **Verdict (certainty: high):** `REAL BUT OVERSTATED` (real omission, lower severity: `important`). Astra's 20 kg example (40 mg = 2 mg/kg) is not itself grossly toxic in older children (>1 year) in UK paediatric trauma practice (albeit off-label for levobupivacaine FIB), and trained UK clinicians routinely use BNFc and local paediatric pathways for children rather than adult LocSSIPs. The genuine risk is in infants/neonates (<1 year) and if an adult table (such as UHB `<50kg: 30 ml`) were consulted for a child without an explicit adult-only scope banner.

4. **UK ED severity (certainty: high):** `important`. Clearly stating "Adults only" on the dose strip and both calculators is an essential scope boundary.

5. **Smallest correct wording change (certainty: high):**
   - Prefix the home dose strip (`js/app.js:152`), Do dose check (`js/app.js:638`) and Safety calculator heading (`js/app.js:945`) with `Adults only (single injection):` and add `For children (<16 years), use BNFc and your Trust's paediatric regional anaesthesia guideline.`
   - Sources: [NICE NG38 §1.1.11](https://www.nice.org.uk/guidance/ng38/chapter/recommendations), [Levobupivacaine SmPC §4.2](https://www.medicines.org.uk/emc/product/13642/smpc), [RCoA GPAS Chapter 8 §8.7](https://rcoa.ac.uk/gpas/chapter-8).

---

## C06. Contraindications are treated as discussion prompts, including refusal

1. **Code verification (certainty: high):** Confirmed in the current files (`js/checklists.js:87–102,215–224`; `js/app.js:64–65,738–739`, shifted from `623–634`; `js/note.js:89–96,115–121`, shifted from `50–56,76–82`).
   - In the generic checklist (`js/checklists.js:215–224`), absolute items (`Patient refusal (absolute)`, `Infection at site (absolute)`, `LA allergy (absolute)`) share the same `showIf: 'anyContraindication'` trigger as relative items, displaying `Decision to continue discussed with (name and designation)`.
   - `js/note.js:101,119` permits a note to record both `- Valid consent: yes` and `- Present: Patient refusal (absolute)` without conflict warning.
   - In the UHB checklist (`js/checklists.js:88–100`), `(Note not absolute contraindication, seek senior input where necessary).` sits below all five items including `Known sensitivity/allergy to local anaesthetic` and `Signs of inflammation/ infection over injection site`. (Per `js/checklists.js:4`, this wording is copied from `UHB465_V2`, whose original could not be verified.)
   - Default generic drug is `levo025` (`js/app.js:65`), and no contraindication list checks severe hypotension or shock.

2. **Source verification (certainty: high):** Opened directly and confirmed.
   - [RCEMLearning FIB Indications and Contraindications](https://www.rcemlearning.co.uk/modules/fascia-iliaca-block/lessons/definition-20/) lists "Competent patient refusal", "Allergy to local anaesthetic", and "Infection over the proposed injection site" as absolute contraindications.
   - [RCEM FIB guideline Appendix 2 (p. 8)](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf) states "Are there any contraindications? If Yes then do not proceed".
   - [Levobupivacaine 0.25% SmPC §4.3](https://www.medicines.org.uk/emc/product/101731/smpc) and [0.5% SmPC §4.3](https://www.medicines.org.uk/emc/product/101732/smpc) contraindicate hypersensitivity to amide local anaesthetics and "severe hypotension such as cardiogenic or hypovolaemic shock." [Bupivacaine 2.5 mg/ml SmPC §4.3](https://www.medicines.org.uk/emc/product/11611/smpc) also contraindicates hypersensitivity and "injection into inflamed or infected areas."

3. **Verdict (certainty: high):** `REAL BUT OVERSTATED` (real defect, lower severity: `important`). A trained UK clinician will not override competent refusal or known amide local anaesthetic anaphylaxis solely because an optional text field appears, and the SmPC severe-hypotension contraindication primarily concerns neuraxial sympathectomy and shock haemodynamics rather than peripheral blocks. However, prompting `Decision to continue discussed with` for absolute contraindications, allowing contradictory `Valid consent: yes` plus `Patient refusal (absolute)` notes, and leaving the UHB footnote unqualified beneath allergy/site infection are clear safety-design and governance flaws.

4. **UK ED severity (certainty: high):** `important`. Separating absolute stop criteria from relative discussion items and flagging consent/refusal contradictions improves clinical governance and record integrity.

5. **Smallest correct wording change (certainty: high):**
   - In the generic checklist (`js/checklists.js:215–224`), when any absolute item (`Patient refusal`, `Infection at site`, `LA allergy`) is marked `Present`, display a red alert: `Absolute contraindication present: do not proceed with the block` (and flag if `Valid consent` is also ticked), reserving `Decision to continue discussed with` for relative contraindications only; add `Severe hypotension / shock (levobupivacaine SmPC contraindication)` to relative/agent cautions.
   - On UHB (`js/checklists.js:95`), retain the verbatim Trust footnote and add an `appNote`: `App note: competent refusal, amide local anaesthetic allergy, and infection at the injection site are absolute contraindications — do not proceed.`
   - Sources: [RCEMLearning FIB](https://www.rcemlearning.co.uk/modules/fascia-iliaca-block/lessons/definition-20/), [Levobupivacaine 0.25% SmPC §4.3](https://www.medicines.org.uk/emc/product/101731/smpc), [Bupivacaine 2.5 mg/ml SmPC §4.3](https://www.medicines.org.uk/emc/product/11611/smpc).

---

## C07. Generic FIB screening misses co-operation and bleeding risk

1. **Code verification (certainty: high):** Confirmed in the current files (`js/blocks.js:228–236`; `js/checklists.js:72–79,87–95,215–224`; `js/app.js:379–382`, shifted from `310–313`).
   - `js/blocks.js:228–236` lists only `Previous femoral bypass grafting` under FIB `relative` contraindications — omitting coagulopathy and anticoagulants altogether (despite SAP, ESP and Axillary listing coagulopathy at `js/blocks.js:28,98,168`).
   - Neither Generic FIB (`js/checklists.js:215–224`) nor UHB FIB (`js/checklists.js:72–79,87–95`) asks whether the patient can co-operate with the procedure (UHB checks capacity/consent only).
   - UHB FIB (`js/checklists.js:93`) lists `Known clotting disorder, INR >1.5, Platelets <80`, whereas Generic FIB has no bleeding-risk item.

2. **Source verification (certainty: high):** Opened directly and confirmed.
   - [RCEM FIB guideline (October 2025)](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf) states on pp. 5–6 that "inability to cooperate should be considered a contraindication, rather than the ability to communicate symptoms", notes debate on anticoagulation requiring "a local safety and governance decision", and gives an Appendix 3 example (p. 10) of `Coagulopathy (anticoagulants*, INR>1.5, platelets<100)`.
   - [RCEMLearning FIB](https://www.rcemlearning.co.uk/modules/fascia-iliaca-block/lessons/definition-20/) lists relative contraindications including anticoagulation ("no longer an absolute contraindication" with ultrasound and training), significant swelling around the fracture site, known peripheral neuropathy, and recent failed block.
   - [Association of Anaesthetists / OAA / RA-UK Coagulation Guideline (2013)](https://onlinelibrary.wiley.com/doi/full/10.1111/anae.12359) confirms "An abnormality of coagulation – however severe – is always a relative contraindication", requiring individualised senior risk–benefit assessment.
   - As Astra rightly noted, UHB's `<80` platelet threshold versus RCEM's `<100` example is a local governance difference, not proof that the Trust document is wrong (and signed `UHB465_V2` could not be verified).

3. **Verdict (certainty: high):** `REAL BUT OVERSTATED` (real omission, lower severity: `important`). Generic FIB explicitly warns it is not a Trust LocSSIP (`js/app.js:228`), anticoagulation is a relative contraindication for ultrasound-guided FIB in current UK practice, and trained operators assess patient co-operation clinically before needling. Nevertheless, omitting anticoagulation/coagulopathy and inability to co-operate from Generic FIB — when elderly hip-fracture patients are frequently anticoagulated or delirious — is an important screening gap.

4. **UK ED severity (certainty: high):** `important`. Adding anticoagulants/coagulopathy and inability to co-operate to Generic FIB aligns it with national RCEM guidance and the app's own other blocks.

5. **Smallest correct wording change (certainty: high):**
   - In `js/blocks.js:234–236` (FIB relative contraindications), expand the list to: `["Previous femoral bypass grafting", "Anticoagulants or coagulopathy (follow local Trust policy)", "Inability to co-operate with positioning/procedure", "Pre-existing peripheral neuropathy or significant local swelling"]`.
   - Leave verbatim UHB text unchanged until confirmed with the Trust owner.
   - Sources: [RCEM FIB guideline (2025), pp. 5–6](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf), [RCEMLearning FIB](https://www.rcemlearning.co.uk/modules/fascia-iliaca-block/lessons/definition-20/).

---

## C08. Injection instructions omit repeated aspiration and safe reassessment

1. **Code verification (certainty: high):** Confirmed in the current files (`js/blocks.js:54,124,260,270,327,395`; `js/app.js:666–675,898–901`, shifted from `556–561,761–777`; `js/note.js:13–19`, shifted from `15–17`).
   - Five of six blocks instruct single aspiration followed by the full volume: SAP (`js/blocks.js:54`: `Aspirate. Inject 20-30ml`), ESP (`124`: `Aspirate. Inject 20-30ml`), FIB (`260`: `Aspirate. Inject 30-40ml`), Femoral (`327`: `Aspirate. Inject 15-20ml`), and Popliteal (`395`: `Aspirate. Inject 15-20ml`). Only Axillary teaches 5 ml increments (`js/blocks.js:154`: `Aspirate before every 5ml injection`).
   - FIB troubleshooting (`js/blocks.js:270`) reads: `Resistance to injection: You are likely intramuscular. Withdraw 1mm and re-attempt.` — omitting stopping to reassess tip/plane, pain/paraesthesia, and repeat aspiration.
   - Mitigation present in code: `js/note.js:16–17` (procedure checklist) does include `Negative aspiration before and during injection` and `Low injection pressure, no pain or paraesthesia on injection`, and Femoral `goldenRule` (`js/blocks.js:289`) says `Never inject if the patient feels sharp pain or if the injection requires high pressure. Stop immediately.`

2. **Source verification (certainty: high):** Opened directly and confirmed.
   - [RCEM FIB guideline (October 2025), p. 5 & p. 10](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf) specifies "aspiration every 5mls" and "Stop injecting if adverse effects occur."
   - [RCEMLearning SAPB, Pitfalls and Pearls](https://www.rcemlearning.co.uk/reference/ultrasound-guided-serratus-anterior-plane-block/) mandates "repeated negative aspiration (at least every 5mls)".
   - [RA-UK Plan A Blocks Lower Limb](https://ra-uk.org/media/aebib1pg/plan-a-blocks-lower-limb.pdf) instructs "Observe injection – if you can't see spread of LA – STOP" and "Injection should be low pressure and painless – if not – STOP."
   - [NHS Scotland FIB protocol (2026), steps 13–14](https://www.rightdecisions.scot.nhs.uk/media/rdbiwbrq/fascioiliac_block_protocol-v14-2026.pdf) specifies "stopping each 5ml to aspirate" and "Stop if there is pain, paraesthesia or excessive resistance."
   - [Levobupivacaine SmPC §4.2](https://www.medicines.org.uk/emc/product/13642/smpc) directs "Aspiration should be repeated before and during administration of a bolus dose" with slow incremental injection and verbal contact.

3. **Verdict (certainty: high):** `REAL BUT OVERSTATED` (real teaching defect, lower severity: `important`). Because the procedure checklist already prompts aspiration during injection and low pressure/no pain (`js/note.js:16–17`), and trained clinicians learn incremental aspiration during formal sign-off, immediate harm from this phrasing alone is less likely than Astra's High rating implies. Still, teaching `Aspirate. Inject 30-40ml` and a fixed `Withdraw 1mm and re-attempt` on resistance in an educational guide is a meaningful clinical-content error that should be corrected.

4. **UK ED severity (certainty: high):** `important`. Especially for trainees refreshing technique before a supervised block, every active injection step should reinforce slow 5 ml incremental aspiration and stopping to reassess on resistance, pain, or absent spread.

5. **Smallest correct wording change (certainty: high):**
   - Across `js/blocks.js:54,124,260,327,395`, replace `Aspirate. Inject [X]ml` with `Aspirate, then inject [X] ml slowly in 5 ml increments, re-aspirating every 5 ml and stopping immediately for pain, paraesthesia, high pressure or absent spread.`
   - Replace `js/blocks.js:270` with `Resistance to injection: Stop immediately (may be intraneural or intramuscular). Reassess needle tip, plane and patient symptoms, reposition under view, and re-aspirate before injecting.`
   - Sources: [RCEM FIB guideline (2025), p. 5](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf), [RA-UK Lower Limb Plan A poster](https://ra-uk.org/media/aebib1pg/plan-a-blocks-lower-limb.pdf), [Levobupivacaine SmPC §4.2](https://www.medicines.org.uk/emc/product/13642/smpc).

---

## C09. LAST guidance lacks the five-minute arrest instruction and stopping rule

1. **Code verification (certainty: high):** Confirmed in the current files (`js/app.js:933–938,952–956`, shifted from `807–811,826–830`).
   - `js/app.js:936–937` states: `At 5 and 10 minutes, if not stable: repeat the bolus (up to two more), and the rate can be doubled to [X] ml/h (30 ml/kg/h) at any time after 5 minutes` and `Do not exceed [Y] ml in total (12 ml/kg)`. There is no instruction to stop the infusion once the patient is stable.
   - `js/app.js:954–955` lists `Early tachycardia and hypertension; later bradycardia, arrhythmia, hypotension and cardiac arrest` (without stating that onset can be delayed or arrest can occur without CNS prodrome) and gives a `Cardiac arrest:` bullet without a non-arrest management branch or ECPR/cardiopulmonary bypass prompt.
   - All core arrest items and numbers are present and accurate (`1.5 ml/kg over 2 to 3 minutes`, `15 ml/kg/h`, `30 ml/kg/h`, `12 ml/kg`, `adrenaline 1 microgram/kg or less, avoid vasopressin`, `Recovery can take over an hour`, `small incremental doses of a benzodiazepine`, `monitor for pancreatitis`), and line 956 explicitly states `Use your department's copy in an emergency.`

2. **Source verification (certainty: high):** Opened directly — and reveals an important nuance Astra missed.
   - The app explicitly cites [Association of Anaesthetists QRH 3-10 v2 (June 2023)](https://ra-uk.org/media/u3bpwtgs/qrh_3-10_local_anaesthetic_toxicity_v2_june_2023.pdf). In QRH 3-10 Box A, the wording literally IS `"At any time after 5 minutes: Double the rate to 30 ml.kg-1.h-1"` if stability is not restored — and QRH 3-10 Box A itself does not include an `"until stable"` sentence. Thus the app's phrasing faithfully reflects its cited QRH 3-10 source rather than misquoting it.
   - However, the app DID omit three elements from QRH 3-10 itself: Step 6's `"If no circulatory arrest"` branch (conventional therapies for hypotension/arrhythmia; `"Consider intravenous lipid emulsion"`), the note that `"Local anaesthetic toxicity may occur some time after an initial injection"`, and cardiopulmonary bypass consideration.
   - Furthermore, the newer [Resuscitation Council UK 2025 Special circumstances guidelines (October 2025)](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/special-circumstances-guidelines) specifically state: `"If ROSC has not been achieved at 5 min, double the rate of lipid infusion"`, `"Continue the infusion until the patient is stable"` (or a maximum of 12 ml/kg), `"Hyperventilate the patient to increase plasma pH if metabolic acidosis is present"`, and `"Consider prolonged resuscitation (> 1 h) and ECPR."`
   - [Levobupivacaine SmPC §4.8](https://www.medicines.org.uk/emc/product/13642/smpc) confirms "in rare cases, cardiac arrest may occur without prodromal CNS effects."

3. **Verdict (certainty: high):** `REAL BUT OVERSTATED` (real omissions against RCUK 2025 and QRH 3-10 step 6, lower severity: `important`). Astra overstated the flaw in `"at any time after 5 minutes"`, which matches Association of Anaesthetists QRH 3-10 v2. Because all core emergency interventions and lipid doses are numerically accurate and the page directs clinicians to their department's crisis copy, immediate patient harm from the current text is unlikely; updating it to incorporate RCUK 2025 and the QRH non-arrest branch is nevertheless important.

4. **UK ED severity (certainty: high):** `important`. Adding the stopping endpoint (`until stable or 12 ml/kg`), the 5-minute no-ROSC escalation and ECPR prompt (RCUK 2025), the non-arrest branch (QRH 3-10), and abrupt/delayed presentation brings the crisis reference fully up to current UK 2025 standards.

5. **Smallest correct wording change (certainty: high):**
   - In `js/app.js:936–937`, update the two bullets to: `In cardiac arrest without ROSC at 5 minutes: double the infusion to [X] ml/h (30 ml/kg/h) and give up to two further boluses 5 minutes apart until ROSC (in non-arrest instability, repeat bolus at 5 and 10 minutes and double rate after 5 minutes if needed).` and `Continue the infusion until the patient is stable or a maximum cumulative dose of [Y] ml (12 ml/kg) is reached.`
   - In `js/app.js:954–955`, add to Signs: `Toxicity may be delayed or present abruptly with cardiac arrest without CNS warning.` Add to Immediate management: `If no circulatory arrest: use conventional therapy for hypotension/arrhythmias and consider lipid emulsion.` and append `Consider ECPR/cardiopulmonary bypass; hyperventilate if metabolic acidosis is present.` to the cardiac arrest bullet; cite both RCUK 2025 and QRH 3-10 v2.
   - Sources: [RCUK 2025 Special circumstances](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/special-circumstances-guidelines), [Association of Anaesthetists QRH 3-10 v2 (2023)](https://ra-uk.org/media/u3bpwtgs/qrh_3-10_local_anaesthetic_toxicity_v2_june_2023.pdf), [Levobupivacaine SmPC §4.8](https://www.medicines.org.uk/emc/product/13642/smpc).

---

## C10. FIB safety checks and post-block monitoring are incomplete

1. **Code verification (certainty: high):** Confirmed in the current files (`js/checklists.js:43–55,145–160,190–201,237–246`; `js/app.js:720–726`, shifted from `605–614`; `js/note.js:27–31`, shifted from `26–30`).
   - Generic `sbyb` (`js/checklists.js:243`) checks `Resuscitation equipment and lipid emulsion (Intralipid 20%) available`, whereas UHB `sbyb` (`js/checklists.js:145–160`) omits any lipid-availability item (copied from `UHB465_V2`, without an `appNote`).
   - Both routes schedule observations through at least 1 hour (UHB `Full Observations on NEWS2` at pre, 5, 10, 15, 30 min, 1 h, 4 h; Generic `Observations (BP, HR, SpO2, RR)` at pre, 5, 10, 15, 30, 45 min, 1 h), and UHB checks `Continuous monitoring in place (oxygen sats, BP cuff, 3 lead ECG)` pre-procedure (`js/checklists.js:150`).
   - However, `AFTER_INSTRUCTIONS` (`js/note.js:27–31`, copied verbatim into the clinical note as nursing handover) mentions only limb protection, LAST/haematoma escalation, and regular analgesia — it completely omits **post-block sedation / respiratory depression from prior analgesia (especially opioids)** and does not specify close continuous monitoring for a minimum of 1 hour. Neither route prompts competency sign-off or ultrasound preference.

2. **Source verification (certainty: high):** Opened directly and confirmed.
   - [RCEM FIB guideline (October 2025), Recommendations 3–5 & 8 (p. 2) and p. 5](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf) state: perform only by clinicians with "a competency assessment"; monitor closely "for a minimum of 1 hour" for both LAST and "potential sedation effects of other analgesia" (especially strong opioids); "Intralipid® should be readily available"; and "Ultrasound-guided FIB is the preferred technique" where training and equipment allow without delaying the block.
   - [RCoA GPAS Chapter 8 §8.28–8.29](https://rcoa.ac.uk/gpas/chapter-8) independently reiterates immediate Intralipid availability and close monitoring "for a minimum of 1 hour" for both LAST and "sedation effects of other analgesia."
   - [RA-UK Supervision Guideline (2023/2024), §3.4](https://ra-uk.org/media/d0xhhpa4/guidelines_for_supervision_of_patients_during_peripheral_regional_anaesthesia.pdf) advises NIBP, pulse oximetry and ECG "continued for at least 30 minutes" (note: theatre-focused; RCEM/RCoA ED guidance sets the stricter 1-hour minimum).

3. **Verdict (certainty: high):** `REAL BUT OVERSTATED` (real omissions, lower severity: `important`). Both pathways already schedule observations through 1 hour (with NEWS2 in UHB capturing consciousness and SpO2), UHB already checks continuous ECG/BP/SpO2 monitoring pre-procedure, and competency/ultrasound-preference prompts are governance items rather than acute bedside hazards. Nevertheless, omitting **post-block opioid sedation** from the nursing escalation handover and omitting an Intralipid availability prompt on the UHB route are genuine, clinically important gaps directly backed by RCEM 2025 and RCoA GPAS §8.29.

4. **UK ED severity (certainty: high):** `important`. Unmasking of opioid-induced sedation once a FIB removes hip-fracture pain is a recognised UK ED safety alert and belongs explicitly in the nursing handover.

5. **Smallest correct wording change (certainty: high):**
   - In `js/note.js:29` (`AFTER_INSTRUCTIONS`), amend the escalation line to: `Monitor closely (continuous SpO2/ECG/NIBP where indicated and timed observations) for at least 1 hour; escalate to the ED medical team at once for increasing sedation or respiratory depression (especially if opioids were given), peri-oral tingling, agitation, twitching, seizures, arrhythmia or an expanding haematoma.`
   - On UHB `sbyb` (`js/checklists.js:150`), add an `appNote`: `App note: confirm resuscitation equipment and Intralipid 20% are immediately available; ultrasound guidance is preferred where trained and available without delay.`
   - Sources: [RCEM FIB guideline (2025), Recs 4–5 & 8](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf), [RCoA GPAS Chapter 8 §8.28–8.29](https://rcoa.ac.uk/gpas/chapter-8).

---

## C11. Chest block consent and discharge advice omit important red flags

1. **Code verification (certainty: high):** Confirmed in the current files (`js/checklists.js:227–232`; `js/blocks.js:68–70,137–139`; `index.html:47–65`).
   - Generic `consentRisks` (`js/checklists.js:227–232`) is fixed for all six blocks (`Infection`, `Bleeding`, `Nerve injury`, `Local anaesthetic systemic toxicity`, `Block failure`) and omits **pneumothorax** for SAP and ESP, even though `js/blocks.js:69` (`Pleura (Pneumothorax)`) and `138` (`Pleura (Deep to intercostal space)`) identify it as a high-risk structure.
   - The printable patient advice leaflet (`index.html:47–65`) states:
     - `The numbness usually wears off within 6 to 18 hours.` (`index.html:57`)
     - Return/tell staff for `numbness lasting more than 48 hours without getting better` (`index.html:62`)
     - Return/tell staff for `severe pain coming back quickly that your tablets do not control` (`index.html:63`)
   - It completely omits **unexplained breathlessness** (or chest pain/shortness of breath), omits **worsening numbness/weakness before 48 hours**, narrows severe uncontrolled pain with `coming back quickly`, narrows persistent numbness with `without getting better`, and gives no non-emergency follow-up contact line.

2. **Source verification (certainty: high):** Opened directly and confirmed.
   - [RCoA GPAS Chapter 8 §4.15 & §6.3](https://rcoa.ac.uk/gpas/chapter-8) require consent to cover "All common risks and side effects of the intended block ... together with serious risks", and written discharge advice specifying expected duration and "who to contact should they experience any issues".
   - [RCoA / Association of Anaesthetists "Your nerve block" (7th edition, September 2026), pp. 3–5](https://ra-uk.org/media/bdnacl4p/yournerveblock2026.pdf) directs patients to seek emergency help for "unexplained breathlessness" or "severe pain that is not controlled by pain killers", and to contact the anaesthetic department if numbness or tingling "is worsening" or "has not fully worn off two days after", noting chest/neck blocks can rarely cause "a collapsed lung".
   - [RA-UK / BOA Peripheral Nerve Block Follow-up Guideline](https://www.bssh.ac.uk/_userfiles/pages/files/professionals/Guidelines/RAUK-BOA-peripheral-nerve-guidelines-Final.pdf) flags "NEW ONSET neurological deficits" (especially motor deficit, progressive symptoms, or painful deficit) or block effect `>48h` for prompt/urgent assessment.
   - [RCEMLearning SAPB](https://www.rcemlearning.co.uk/reference/ultrasound-guided-serratus-anterior-plane-block/) lists "Pneumothorax – due to puncture of the pleura" as the primary complication.

3. **Verdict (certainty: high):** `CONFIRMED`

4. **UK ED severity (certainty: high):** `urgent`. Unlike clinician-only teaching notes, `index.html:47–65` is a **patient-facing discharge leaflet** handed directly to patients. Omitting unexplained breathlessness after chest-wall blocks (delayed pneumothorax) and inserting restrictive qualifiers (`coming back quickly`, `without getting better`) that can delay presentation for progressive nerve compression, haematoma, or acute compartment syndrome could plausibly harm a discharged patient now.

5. **Smallest correct wording change (certainty: high):**
   - In `js/checklists.js:227–232`, append `Pneumothorax (collapsed lung)` to `consentRisks` when `block.region === 'Chest wall'`.
   - In `index.html:59–65`, add `unexplained breathlessness or chest pain (especially after a chest-wall block)` as an emergency red flag; change line 63 to `severe pain that your painkillers do not control`; change line 62 to `worsening numbness, tingling or weakness at any time, or numbness/weakness that has not fully worn off after 48 hours` (with a line for the local ED/anaesthetic follow-up contact number).
   - Sources: [RCoA Your nerve block (2026)](https://ra-uk.org/media/bdnacl4p/yournerveblock2026.pdf), [RCoA GPAS Chapter 8 §4.15 & §6.3](https://rcoa.ac.uk/gpas/chapter-8), [RA-UK / BOA PNB Follow-up Guideline](https://www.bssh.ac.uk/_userfiles/pages/files/professionals/Guidelines/RAUK-BOA-peripheral-nerve-guidelines-Final.pdf).

---

## C12. Lower-leg trauma pathway omits compartment syndrome surveillance

1. **Code verification (certainty: high):** Confirmed in the current files (`js/blocks.js:357–375`; `js/checklists.js:190–200,215–232`; `js/note.js:27–31`, shifted from `26–30`).
   - `js/blocks.js:358–372` lists `Ankle fractures`, `Foot injuries` and `Achilles tendon ruptures` as popliteal indications, with only `Pre-existing peripheral neuropathy` as a relative contraindication. Acute compartment syndrome (ACS) is not mentioned anywhere in `js/blocks.js`, `js/checklists.js`, `js/note.js`, `js/app.js` or `index.html`.
   - `js/checklists.js:191` monitors only `BP, HR, SpO2, RR`, and `js/note.js:27–31` (`AFTER_INSTRUCTIONS`) includes no neurovascular or compartment-syndrome surveillance handover.

2. **Source verification (certainty: high):** Opened directly and confirmed.
   - [Association of Anaesthetists Guideline: Regional analgesia for lower leg trauma and the risk of acute compartment syndrome (2021)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9292897/) recommends: "Patients at risk of acute compartment syndrome (ACS) should be identified on admission" and managed in multidisciplinary protocols (Rec 1); "ward observations and surveillance should be able to identify the signs and symptoms of ACS" by trained staff using objective charts (Rec 2); full explanation and documented verbal consent for analgesic choices (Rec 5); avoiding dense, long-duration blocks (Rec 7), while noting low-concentration peripheral nerve blocks without adjuncts are not associated with delayed diagnosis "provided post-injury and postoperative surveillance is appropriate and effective" (Rec 8).
   - [RCoA GPAS Chapter 8 §4.7 & §8.26](https://rcoa.ac.uk/gpas/chapter-8) directly endorses and mandates following this Association of Anaesthetists guideline.

3. **Verdict (certainty: high):** `REAL BUT OVERSTATED` (real omission, lower severity: `important`). The app's default 0.25% levobupivacaine is already a lower analgesic concentration (not a dense 0.5% block with adjuncts), popliteal indications focus on ankle/foot/Achilles rather than tibial shaft fractures, and trained UK ED clinicians already perform baseline limb neurovascular examinations. However, omitting ACS risk identification, shared decision-making/orthopaedic agreement, and structured compartment-surveillance handover in lower-leg trauma is a clear, important gap against national UK guidance.

4. **UK ED severity (certainty: high):** `important`. High-energy ankle, pilon and foot crush injuries carry genuine ACS risk; prompting baseline risk assessment and structured compartment surveillance protects patients without inappropriately prohibiting effective analgesia.

5. **Smallest correct wording change (certainty: high):**
   - In `js/blocks.js:369–371` (Popliteal relative contraindications), add `High risk of acute compartment syndrome (requires agreed orthopaedic/ED surveillance plan and low-concentration local anaesthetic without adjuncts; discuss with patient)`.
   - In `js/note.js:27–31` (`AFTER_INSTRUCTIONS`, conditional on limb trauma or added as a limb-trauma bullet), add: `If the injury carries compartment-syndrome risk, perform documented serial neurovascular and compartment observations using the Trust chart and escalate breakthrough pain or limb tension immediately.`
   - Sources: [Association of Anaesthetists ACS Guideline (2021)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9292897/), [RCoA GPAS Chapter 8 §4.7 & §8.26](https://rcoa.ac.uk/gpas/chapter-8).

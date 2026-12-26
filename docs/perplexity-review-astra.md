# EM Evidence | Regional Anaesthesia Guide review

| ID | Finding | Type | Severity | Confidence |
|---|---|---|---|---|
| B01 | Invalid volume silently drops a drug from the total | Bug | High | High |
| B02 | Rounding hides an excess and can raise a displayed maximum | Bug | High | High |
| B03 | Changing side preserves the completed wrong-side check | Bug | High | High |
| B04 | Bulk absence can erase a contraindication and defeat the next selection | Bug | High | High |
| B05 | Changing Trust in another tab switches the record under a live form | Bug | High | High |
| B06 | A blank note copies and a skin-only record can show ‘All recorded’ | Bug | High | High |
| B07 | Previous case details return without warning when revisiting a block | Bug | High | High |
| B08 | Sticky Copy bypasses an off-screen identifier warning | Bug | High | High |
| B09 | Observation times can be wrong or retain obsolete ticks | Bug | Medium | High |
| B10 | Invalid pain score remains visible but disappears from the note | Bug | Medium | High |
| B11 | A server error blanks an already cached app | Bug | Medium | High |
| B12 | Repeated radio groups have no accessible question | Bug | Medium | High |
| B13 | The ultrasound slider has invisible keyboard focus | Bug | Low | High |
| B14 | Three illustrated needle angles disagree with their captions | Bug | Low | High |
| C01 | FIB minimum and one-tap volumes can exceed the patient's ceiling | Clinical | High | High |
| C02 | The calculators use conflicting weights and miss dose reductions | Clinical | High | High |
| C03 | A single-block subtotal is presented as the total exposure | Clinical | High | High |
| C04 | Adult dose limits are not identified as adult-only | Clinical | High | High |
| C05 | A mass ceiling is converted into a route-independent volume | Clinical | Medium | High |
| C06 | Contraindications are treated as discussion prompts, including refusal | Clinical | High | High |
| C07 | Generic FIB screening misses co-operation and bleeding risk | Clinical | High | High |
| C08 | Injection instructions omit repeated aspiration and safe reassessment | Clinical | High | High |
| C09 | LAST guidance lacks the five-minute arrest instruction and stopping rule | Clinical | High | High |
| C10 | FIB safety checks and post-block monitoring are incomplete | Clinical | High | High |
| C11 | Chest block consent and discharge advice omit important red flags | Clinical | High | High |
| C12 | Lower-leg trauma pathway omits compartment syndrome surveillance | Clinical | High | High |
| C13 | Axillary block name and promised coverage are misleading | Clinical | Medium | High |
| C14 | ESP teaching treats variable spread and anatomy as predictable | Clinical | Medium | High |
| C15 | A single pain scale and untimed reassessment do not fit every fracture | Clinical | Medium | High |
| C16 | Site marking and the final stop are not distinguished from local policy | Clinical | Medium | Moderate |

Reviewed 26 December 2026, version 2.1.3, revision `d71c8fc`. This is an educational safety review, not clinical approval. Severity reflects the potential consequence if the displayed teaching or copied note is relied upon, not evidence of an adverse incident. Confidence is in the observed discrepancy, not the probability of harm. High means reproduced, directly visible in code or directly supported by guidance; moderate means applicability depends on the local workflow.

**First fixes:** prevent false reassurance about doses, preserve laterality and record integrity, and correct the emergency and contraindication prompts. Retain a way to document what actually happened, including an excessive dose or an abandoned block. Do not silently rewrite attributed Trust text.

## Verification

- **Repository tests, high confidence:** ran both commands from the test script. The smoke check passed (34 precache entries; matching versions); 17/17 Node tests passed. Static app, no build script.
- **Browser tests, high confidence:** ran `tests/e2e.mjs` in Chromium at 360 × 740, 320 × 640 and 1280 × 860 with the repository CSP and external networking blocked. Three console checks failed, one per size. The external logo at `index.html:23` failed in local request tracing. The test filters message text for the hostname at `tests/e2e.mjs:33`, but the browser errors contained only network error codes. A second run with the logo fulfilled locally and service workers blocked passed 85/85 checks. That is not an unmodified clean run.
- **Separate service-worker test, high confidence:** with the real worker controlling the page, a warm offline reload worked for all six blocks across Do, Learn and Safety at 320 × 640 in touch-enabled mobile Chromium. All six scans and six probe images loaded; no page-level horizontal overflow in those views. A failed HTTP response behaved differently (B11). No production endpoint was used.
- **Arithmetic, high confidence:** independently compared all six drugs at 35.0–150.0 kg in 0.1 kg steps. All 6,906 mass ceilings matched the configured mg/kg and cap formulae. The displayed volumes and the risk classification did not always respect those ceilings (B02). All clinical examples below are synthetic.

## Reproduced software findings

### B01. Invalid volume silently drops a drug from the total

Bug | High severity | High confidence | `js/app.js:436–437,455–461,519–531`; `js/dose.js:42–49`; `js/note.js:93–110`

At 45 kg, enter `3..0` ml of 0.25% levobupivacaine and 5 ml of 1% lidocaine. The malformed value stays visible, but the result is green at 37%, the block drug is absent from the note and no missing-dose warning appears. Correcting it to 30 ml gives 120% and red. The sanitiser can also join digits around an invalid character.

**Fix:** use one strict finite decimal parser, accept a single decimal comma or point, distinguish blank from invalid and never show a reassuring subtotal for incomplete input. Mark the field and withhold a final dose statement until corrected.

### B02. Rounding hides an excess and can raise a displayed maximum

Bug | High severity | High confidence | `js/dose.js:21–29,47–59,71–78`; `js/app.js:525–531,805–811`; `js/note.js:105`

At 75 kg, 30.1 ml of 0.5% bupivacaine is 150.5 mg against 150 mg. The app says 100%, amber, ‘Close to the maximum’ rather than over. At 50.2 kg the displayed 0.25% maximum is 40.2 ml, which gives 100.5 mg against 100.4 mg. In the sweep, 959 displayed volumes exceeded the corresponding calculated mass when converted back. Lipid ceilings also round upwards: 53.3 kg gives ‘Do not exceed 640 ml’ for 639.6 ml. These small differences are boundary errors, not evidence of toxicity.

**Fix:** compare unrounded values with an appropriate numerical tolerance; distinguish at-limit from over-limit in both screen and note. Round maximum deliverable volumes down to the supported increment, keep sufficient precision in administered amounts and test both sides of each boundary.

### B03. Changing side preserves the completed wrong-side check

Bug | High severity | High confidence | `js/app.js:353–389`; `js/checklists.js:78,155–159,211,245`; `js/note.js:160–161,178–183`

Select Left, tick the final side/site check, then change to Right. The note says ‘Side: Right’ and still says the immediate check was performed. The confirmation is a Boolean with no association to the side checked.

**Fix:** invalidate the linked site, final-stop and signature confirmations on a side change, explain why and require reconfirmation. Keep an explicit correction path for retrospective notes.

### B04. Bulk absence can erase a contraindication and defeat the next selection

Bug | High severity | High confidence | `js/app.js:327–336,401–418`; `js/note.js:76–82`

Mark patient refusal Present, choose ‘Mark all absent’, then press Present once to restore refusal. The result is unanswered, not Present. Bulk update overwrites positive answers and changes the ARIA state but not the button handler's private previous value. The copied note lists refusal only as a gap.

**Fix:** restrict bulk actions to unanswered rows or require confirmation before changing positives. Render and handle input from a single state object; regression-test both directions after the shortcut.

### B05. Changing Trust in another tab switches the record under a live form

Bug | High severity | High confidence | `js/app.js:53–73,112,178–195,618–629,656–675`

Open generic FIB and enter answers. In a second tab select UHB. Back in the first, edit weight. The generic banner and calculator stay visible but the note now names UHB465_V2 and uses a different session, losing the visible answers from the preview. Copy resolves the Trust afresh too.

**Fix:** bind checklist, Trust, session and copy/clear actions to the same immutable case context. Notify on preference changes and apply them only when starting or explicitly switching case.

### B06. A blank note copies and a skin-only record can show ‘All recorded’

Bug | High severity | High confidence | `js/app.js:56–60,632–634,656–664`; `js/note.js:93–110,137–142,164–195`

Copy on a newly opened generic FIB page succeeds: automatic observation times count as user-entered content. Separately, completing the ordinary checklists with allergies ‘Yes’ but no details, only 5 ml of skin lidocaine, no weight, no indication, no procedure and no baseline observations produced ‘All recorded’. The unticked baseline is neither listed as due nor flagged as missing.

**Fix:** count explicit user entries separately from derived timings. Define mandatory and conditional fields by pathway, distinguish omitted/abandoned block from skin-only data, and separate future observations from missing baseline checks. Label partial notes honestly without forcing invented answers.

### B07. Previous case details return without warning when revisiting a block

Bug | High severity | High confidence | `js/app.js:23–25,56–73,174–195,672–677`

Enter a right FIB, 45 kg and 30 ml, go to femoral, clear there and reopen FIB. The previous side, weight and volume reappear without a resume prompt. Switching tabs within one case is useful; returning from the block list for another patient is indistinguishable from resuming the old one.

**Fix:** offer ‘New case’ and ‘Resume’ with the previous time, make the scope of Clear explicit and provide an end-case action that clears all related block records. Do not add patient identifiers.

### B08. Sticky Copy bypasses an off-screen identifier warning

Bug | High severity | High confidence | `js/app.js:239–251,636–639,656–669`; `styles.css:349–354`

At 320 × 640, entering the synthetic marker `DOB` in procedure notes triggered the warning about 2,449 px from the top of the viewport. The visible sticky Copy button still put the flagged text on the clipboard without showing that warning beside the action. This is a local clipboard risk, not evidence of network disclosure.

**Fix:** check the actual outgoing note on both copy paths; bring any warning into view, focus it and require correction or explicit review. Avoid echoing the suspected identifier.

### B09. Observation times can be wrong or retain obsolete ticks

Bug | Medium severity | High confidence | `js/app.js:56–59,266–267,583–591`; `js/note.js:39–45,139–142`

The default time is when the session opened, not a confirmed injection time. At 00:55 on 29 March 2026 the app schedules the five-minute check at 01:00; the UK clock moved to 02:00, verified with `Europe/London`. Changing the block date/time after ticking five minutes also retained ‘completed’ against the new schedule.

**Fix:** confirm the actual time, calculate elapsed intervals on an unambiguous timestamp, format in local time with the date across midnight and ask before carrying completed observations onto a revised schedule.

### B10. Invalid pain score remains visible but disappears from the note

Bug | Medium severity | High confidence | `js/app.js:568–571`; `js/note.js:128–129`

Entering 11 leaves ‘11 / 10’ on screen but silently clears the model. The note omits the score without indicating a validation failure.

**Fix:** reject invalid scores visibly, associate the error with the field and keep displayed and exported values consistent. Test zero, ten, eleven and non-numeric input.

### B11. A server error blanks an already cached app

Bug | Medium severity | High confidence | `sw.js:66–79`; `index.html:36,68–69`

After installation, returning HTTP 503 for only `/js/app.js` on a local reload left the main element with zero children even though the module was in Cache Storage. A 503 resolves the fetch promise, bypassing the offline exception handler.

**Fix:** on temporary server failures use a known-good, version-consistent cached app shell and indicate stale/offline use. Keep deliberate withdrawals distinct from transient errors. Test 503 as well as disconnection.

### B12. Repeated radio groups have no accessible question

Bug | Medium severity | High confidence | `js/app.js:327–339,385–389,405–409,550–552,597–603`

Chromium's accessibility snapshot shows separate text followed by unnamed radio groups containing repeated ‘Absent’ and ‘Present’ choices. Navigating by controls alone does not identify which contraindication is being answered. The custom radios also lack arrow-key handling.

**Fix:** use native radio groups with legends, or label each group from its question and implement the expected arrow keys and focus behaviour. Include an explicit clear option where needed.

### B13. The ultrasound slider has invisible keyboard focus

Bug | Low severity | High confidence | `js/app.js:703–717`; `styles.css:493–499`

The range receives focus but has computed opacity zero and there is no focus outline on the visible wrapper. The handle does not change on focus.

**Fix:** give the wrapper or handle an obvious focus-visible indicator when the range has keyboard focus.

### B14. Three illustrated needle angles disagree with their captions

Bug | Low severity | High confidence | `js/blocks.js:211,345,413`; `js/sonoanatomy.js:56,84,158,220–223,243`; `styles.css:493`

From the SVG endpoints relative to the horizontal skin surface, popliteal is 10.6° versus ‘steep 30–45°’, axillary 26.9° versus 10–20°, and femoral 16.8° versus 20–30°. The viewBox and display both use 3:2. These are schematic drawings, not evidence of a clinically correct fixed angle.

**Fix:** reconcile drawings and captions or remove false precision and emphasise the visible tip and target depth.

## Clinical findings

### C01. FIB minimum and one-tap volumes can exceed the patient's ceiling

Clinical | High severity | High confidence | `js/blocks.js:223,260,278`; `js/checklists.js:32–41,128–129`; `js/app.js:490–515,525–531`

At 35 kg the app offers ‘Use 30 ml’ of 0.25% bupivacaine (75 mg) against 70 mg. It correctly warns at 107% only after selection. Adding the equipment-list 5 ml of 1% lidocaine to the two suggested block volumes gives 120% at 45 kg and 131% at 51 kg by the app's own additive calculation. A quantity prepared is not a dose given. The ‘at least 30 ml’ rule disregards this distinction. [RCEM FIB guideline, pp. 5, 8 and 10](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf) explicitly limits its example bands to 2 mg/kg and also gives a weight-based example. [UK combined-dose guidance](https://pmc.ncbi.nlm.nih.gov/articles/PMC3954146/) explains the fraction method.

**Fix:** retain the attributed table, including the unresolved 50 kg gap, but show combined exposure before offering any shortcut. Remove ‘use it’ for stock volumes, separate planned from administered amounts and make effective volume conditional on an individualised safe dose and local protocol.

### C02. The calculators use conflicting weights and miss dose reductions

Clinical | High severity | High confidence | `js/app.js:476–478,521–531,791–806`; `js/dose.js:32–36`

For a 100 kg woman, 155 cm, Safety uses Devine ideal weight 47.9 kg (95.8 mg ceiling). Do uses 100 kg (150 mg cap): 40 ml of 0.25% levobupivacaine is green at 67% but 104% of the Safety ceiling. Changing height to 150 cm silently reverts Safety to 150 mg. Neither ideal nor actual weight is synonymous with lean weight. [RCEMLearning, SAP dose](https://www.rcemlearning.co.uk/reference/ultrasound-guided-serratus-anterior-plane-block/) specifies lean weight, as does [Association guidance on obesity, local anaesthetics](https://pmc.ncbi.nlm.nih.gov/articles/PMC5029585/). [Levobupivacaine SmPC §4.2](https://www.medicines.org.uk/emc/product/13642/smpc) and [bupivacaine SmPC §4.2](https://www.medicines.org.uk/emc/product/5763/smpc) also require reductions in relevant elderly or debilitated patients; a collapsed teaching hint is not a reduction.

**Fix:** agree a drug- and block-specific weight policy with pharmacy, share it across Do, Safety and the note, and flag missing or unsupported measurements rather than failing upwards. Show when individual reduction is required. Keep lipid rescue calculations separate.

### C03. A single-block subtotal is presented as the total exposure

Clinical | High severity | High confidence | `js/app.js:69–73,522–531,833`; `js/note.js:93–105`

Only the current block and skin entries count. Two 30 ml doses of 0.25% bupivacaine in different blocks in a 70 kg patient each display 54% green. Together within four hours they are 150 mg against 140 mg (107%). There is no preceding-dose prompt, and bilateral entry has no per-side versus combined label. The app itself cites the four-hour rule. See [bupivacaine 2.5 mg/ml SmPC §4.2](https://www.medicines.org.uk/emc/product/11611/smpc) and [Nottingham adult guidance, notes on multiple sites](https://www.nuh.nhs.uk/download/local-anaesthetic-doses-guidance-qmc-onlypdf.pdf?ver=26821&doc=docm93jijm4n5743).

**Fix:** ask explicitly about earlier, contralateral and other-operator doses, with times and all agents. Sum only confirmed same-case exposure. If history is unknown label this a subtotal, not clearance to give more.

### C04. Adult dose limits are not identified as adult-only

Clinical | High severity | High confidence | `js/dose.js:3–15,24–29`; `js/app.js:137–138,444–478,786–824`; `js/learnmedia.js:32–33`

Only a code comment limits the rules to adult single injections. At 20 kg the calculator returns 40 mg of levobupivacaine without an age or scope warning. A child scan is labelled as such, but that does not qualify the calculators. [NICE NG38, femoral blocks in children](https://www.nice.org.uk/guidance/ng38/chapter/recommendations) includes ED paediatric use of these procedures; the [levobupivacaine SmPC §4.2](https://www.medicines.org.uk/emc/product/13642/smpc) does not establish paediatric efficacy and safety for these other indications.

**Fix:** state adult single-injection scope at entry and beside both tools. Require confirmation rather than guessing age from weight; signpost a separately governed paediatric pathway.

### C05. A mass ceiling is converted into a route-independent volume

Clinical | Medium severity | High confidence | `js/dose.js:10–11,24–29`; `js/app.js:527,798–806`

At 75 kg the calculator presents 60 ml of 0.25% levobupivacaine as the maximum even on a peripheral nerve block page. The [UK levobupivacaine SmPC §4.2 dose table](https://www.medicines.org.uk/emc/product/101731/smpc) gives 1–40 ml for peripheral nerve block and 1–60 ml for infiltration. The mass conversion is correct; it is not a route-specific recommendation. The table is guidance, not evidence that every larger fascial-plane volume is prohibited.

**Fix:** distinguish the theoretical mass-equivalent volume from the product and technique guide. Do not present the former alone as a usable block volume.

### C06. Contraindications are treated as discussion prompts, including refusal

Clinical | High severity | High confidence | `js/checklists.js:87–101,215–224`; `js/app.js:64–65,623–634`; `js/note.js:50–56,76–82`

Generic refusal, infection and LA allergy all lead to ‘Decision to continue discussed with’. A note can say both ‘Valid consent: yes’ and ‘Present: Patient refusal (absolute)’. The UHB blanket footnote can read as applying to allergy too. Default levobupivacaine has no severe hypotension check. [RCEMLearning FIB contraindications](https://www.rcemlearning.co.uk/modules/fascia-iliaca-block/lessons/definition-20/) lists competent refusal, LA allergy and site infection as absolute. The [0.25%](https://www.medicines.org.uk/emc/product/101731/smpc) and [0.5% levobupivacaine SmPCs, §4.3](https://www.medicines.org.uk/emc/product/101732/smpc) contraindicate relevant hypersensitivity and severe hypotension such as hypovolaemic or cardiogenic shock.

**Fix:** clearly separate stop/abandon, resolve discrepancy and relative-risk review. Check agent-specific exclusions when the drug changes. Add separate safety text beside local wording and retain truthful retrospective recording.

### C07. Generic FIB screening misses co-operation and bleeding risk

Clinical | High severity | High confidence | `js/blocks.js:228–236`; `js/checklists.js:72–79,87–95,215–224`; `js/app.js:310–313`

The only generic relative item is previous bypass. Neither FIB list explicitly tests ability to co-operate, which is different from capacity. Generic FIB has no anticoagulant/coagulopathy question. [RCEM FIB, pp. 5–6 and appendix 3](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf) treats inability to co-operate as a contraindication and requires local anticoagulation governance. Its example uses INR >1.5 and platelets <100, not the displayed UHB <80. That is a protocol discrepancy, not proof that the Trust threshold is wrong.

**Fix:** add explicit app prompts for co-operation, pre-existing neurology, swelling and anticoagulants, including the applicable local decision. [RCEMLearning's relative cautions](https://www.rcemlearning.co.uk/modules/fascia-iliaca-block/lessons/definition-20/) include swelling, neuropathy and recent failed block. Confirm the Trust thresholds and platelet units with its owner before changing anything. Do not automatically exclude cognitive impairment.

### C08. Injection instructions omit repeated aspiration and safe reassessment

Clinical | High severity | High confidence | `js/blocks.js:54,124,260,270,327,395`; `js/app.js:556–561,761–777`; `js/note.js:15–17`

Five step sequences say ‘Aspirate. Inject’ followed by 15–40 ml. The procedure tick mentions aspiration during injection, but the instructions do not teach the increments. FIB resistance is called likely intramuscular and followed by a fixed 1 mm retreat and retry. [RCEM FIB p. 5](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf) and [RCEMLearning SAP, Pitfalls and Pearls](https://www.rcemlearning.co.uk/reference/ultrasound-guided-serratus-anterior-plane-block/) specify repeat aspiration every 5 ml. [RA-UK lower-limb poster](https://ra-uk.org/media/aebib1pg/plan-a-blocks-lower-limb.pdf) requires stopping for pain, high pressure or absent spread; [NHS FIB protocol, steps 13–14](https://www.rightdecisions.scot.nhs.uk/media/rdbiwbrq/fascioiliac_block_protocol-v14-2026.pdf) agrees.

**Fix:** put slow incremental injection, repeat aspiration, patient contact and stop criteria in each active sequence. Stop, reassess tip and plane, then re-aspirate before any restart. Clarify that hydrolocation is not permission to advance blindly.

### C09. LAST guidance lacks the five-minute arrest instruction and stopping rule

Clinical | High severity | High confidence | `js/app.js:807–811,826–830`

‘Can be doubled ... at any time after 5 minutes’ misses the specific arrest rule. [RCUK 2025, Special circumstances: local anaesthetic systemic toxicity](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/special-circumstances-guidelines) directs doubling at five minutes without ROSC, up to two further boluses five minutes apart until ROSC, and infusion until stable or 12 ml/kg. It also addresses metabolic acidosis and consideration of prolonged resuscitation and ECPR. The app gives no stable-patient stop instruction. Its summary also omits the [Association QRH 3-10, step 6](https://ra-uk.org/media/u3bpwtgs/qrh_3-10_local_anaesthetic_toxicity_v2_june_2023.pdf) non-arrest branch. The apparent early/late symptom sequence is not obligatory: [levobupivacaine SmPC §4.8](https://www.medicines.org.uk/emc/product/13642/smpc) describes arrest without CNS warning.

**Fix:** split arrest and non-arrest management, show the five-minute action and both endpoints prominently, include the RCUK escalation prompts and link to the full current aid. State that presentation can be delayed or abrupt.

### C10. FIB safety checks and post-block monitoring are incomplete

Clinical | High severity | High confidence | `js/checklists.js:43–54,122–160,190–200,235–245`; `js/app.js:605–614`; `js/note.js:26–30`

The generic route checks lipid availability, but the UHB route loses that prompt. Both have timed observations, but neither explicitly hands over close monitoring for at least an hour for LAST and sedation from earlier analgesia, especially opioids. [RCEM FIB recommendations 3–5 and 8](https://rcem.ac.uk/wp-content/uploads/2026/08/Fascia-Iliaca-Block-in-the-Emergency-Department.pdf) also specify competency assessment and preference for ultrasound where trained, equipped and without delay. [RA-UK §3.4](https://ra-uk.org/media/d0xhhpa4/guidelines_for_supervision_of_patients_during_peripheral_regional_anaesthesia.pdf) describes continued ECG, NIBP and oximetry monitoring for peripheral blocks, not just intermittent recording.

**Fix:** add separately labelled readiness prompts for competence, guidance choice and immediate lipid/resuscitation access. Identify who monitors, for how long and what to escalate, keeping Trust observation times intact.

### C11. Chest block consent and discharge advice omit important red flags

Clinical | High severity | High confidence | `js/checklists.js:227–232`; `js/blocks.js:68–70,137–139`; `index.html:47–65`

‘Tick all discussed’ excludes pneumothorax even for chest blocks. The leaflet omits unexplained breathlessness, restricts uncontrolled pain to pain returning ‘quickly’, and only flags numbness beyond 48 hours ‘without getting better’. [RCoA guidance §4](https://rcoa.ac.uk/gpas/chapter-8) covers serious block-specific risks. [Your nerve block, pp. 3–4 and risks](https://ra-uk.org/media/bdnacl4p/yournerveblock2026.pdf) distinguishes emergency help for breathlessness or uncontrolled severe pain from contacting anaesthesia for worsening symptoms or incomplete resolution at two days. See also the [RA-UK/BOA neurological follow-up algorithm](https://www.bssh.ac.uk/_userfiles/pages/files/professionals/Guidelines/RAUK-BOA-peripheral-nerve-guidelines-Final.pdf).

**Fix:** include chest-specific risks before consent, use block-specific duration ranges, give clear emergency and follow-up routes with a local contact, and remove both restrictive qualifiers. Do not wait 48 hours for worsening symptoms.

### C12. Lower-leg trauma pathway omits compartment syndrome surveillance

Clinical | High severity | High confidence | `js/blocks.js:357–375`; `js/checklists.js:190–200,215–232`; `js/note.js:26–30`

The popliteal pathway includes traumatic ankle and foot injuries but has no assessment or handover for patients at risk of acute compartment syndrome. Routine vital signs alone do not provide that surveillance. [Association of Anaesthetists, lower-leg trauma recommendations 1–3 and 5–7](https://pmc.ncbi.nlm.nih.gov/articles/PMC9292897/) advise identifying risk, trained serial assessments and avoiding dense blocks that substantially outlast surgery, not a blanket prohibition.

**Fix:** add a conditional trauma-risk question, baseline limb findings, agreed surveillance and urgent escalation plan for at-risk injuries. Include the patient in the choice where possible.

### C13. Axillary block name and promised coverage are misleading

Clinical | Medium severity | High confidence | `js/blocks.js:148–154,171–193`; `js/sonoanatomy.js:87`; `js/app.js:314–315`

The four targets describe an axillary brachial plexus block, not an isolated axillary nerve block. ‘Complete motor and sensory block of arm below shoulder’ is repeated in consent teaching. Upper-arm coverage is not assured. [RA-UK upper-limb poster](https://ra-uk.org/media/x5fe4qun/plan-a-blocks-upper-limb.pdf) stresses variable anatomy, tracing nerves and a radial-first approach rather than the app's musculocutaneous-first sequence. Compare [axillary plexus distribution](https://nerveblock.co.uk/education/axillary-brachial-plexus/) with the [Cambridge selective axillary nerve technique](https://www.cambridgeorthopaedics.com/cambridgeanaesthetics/advancednerveblocks/AXNSSN.htm).

**Fix:** rename the procedure including the copied heading. Describe expected elbow/distal territories and possible sparing, check each distribution and teach variable nerve positions rather than a fixed map. Do not imply only one injection order is safe.

### C14. ESP teaching treats variable spread and anatomy as predictable

Clinical | Medium severity | High confidence | `js/blocks.js:84–85,102–116,124–128`; `js/sonoanatomy.js:132–139`

The app presents both dorsal and ventral rami as targets, promises somatic and visceral analgesia and expects rhomboid major irrespective of level. [BJA Education, anatomy and mechanisms](https://pmc.ncbi.nlm.nih.gov/articles/PMC13494406/) describes inconsistent anterior spread and level-dependent muscle layers. [RA-UK ESP technique](https://ra-uk.org/media/x5fe4qun/plan-a-blocks-upper-limb.pdf) uses the transverse process as a backstop and confirms the plane with a small injection.

**Fix:** identify the plane deep to erector spinae as the target, describe variable coverage, label the illustrated level and teach visible separation before the full volume. Bone contact alone does not confirm the plane.

### C15. A single pain scale and untimed reassessment do not fit every fracture

Clinical | Medium severity | High confidence | `js/app.js:568–571,596–598,612–614`; `js/note.js:128–131`

The only pain fields are before/after out of ten. Cold sensation at 15 and 30 minutes is not a timed analgesia assessment. [NICE NG38 §1.1.2–3](https://www.nice.org.uk/guidance/ng38/chapter/recommendations) requires a suitable scale and continuity where used pre-hospital. [NICE CG124 §1.3.1](https://www.nice.org.uk/guidance/cg124/chapter/Recommendations) specifies reassessment within 30 minutes of initial analgesia and hourly until settled on the ward. [RCEM adult acute pain recommendations](https://rcem.ac.uk/wp-content/uploads/2024/10/Management_of_Acute_Pain_in_Adults_2024_v1.pdf) call for earlier review of severe pain.

**Fix:** record scale, result and actual assessment time, including an alternative for cognitive impairment. Distinguish initial analgesia from block time and prompt rescue analgesia/review if ineffective.

### C16. Site marking and the final stop are not distinguished from local policy

Clinical | Medium severity | Moderate confidence | `js/checklists.js:237–245`; `js/app.js:307–309,319–320`

The generic list unconditionally requires ‘Site marked’. [RCEM invasive procedures guidance, ED adaptation](https://rcem.ac.uk/wp-content/uploads/2023/10/RCEM_Best_Practice_Invasive_Procedures_in_the_Emergency_Department.pdf) explains why a separate FIB mark can be confused with surgical marking and requires organisational agreement for the local approach. The immediate two-person check is taught correctly, but [RA-UK Prep Stop Block](https://ra-uk.org/resources/prep-stop-block) also specifies restarting after delay, not just before another block.

**Fix:** require side/site verification in all cases, distinguish local marking policy from that verification and prompt a fresh joint stop after interruption. Do not remove a locally required mark.

## Other checks and limits of the evidence

- **Dose figures, high confidence:** 0.25% = 2.5 mg/ml, 0.5% = 5 mg/ml, 1% = 10 mg/ml and 2% = 20 mg/ml. The adult reference values for (levo)bupivacaine 2 mg/kg capped at 150 mg and lidocaine plain 3 mg/kg capped at 200 mg or with adrenaline 7 mg/kg capped at 500 mg match [Nottingham's adult tables](https://www.nuh.nhs.uk/download/local-anaesthetic-doses-guidance-qmc-onlypdf.pdf?ver=26821&doc=docm93jijm4n5743) and the weight factors match [NHS Highland](https://www.rightdecisions.scot.nhs.uk/tam-treatments-and-medicines-nhs-highland/formularies/highland-formulary/anaesthesia-formulary/local-anaesthesia-formulary-anaesthesia/local-anaesthesia-formulary-anaesthesia/). They are not universally safe patient-specific limits. Adrenaline-containing lidocaine appears in text only. The app's 80% amber cut-off is a UI heuristic, not a verified toxicity threshold.
- **LAST, high confidence:** 20% lipid, 1.5 ml/kg over 2–3 minutes, 15 then 30 ml/kg/h, two possible repeat boluses at five-minute intervals and 12 ml/kg cumulative limit agree numerically with [QRH 3-10](https://ra-uk.org/media/u3bpwtgs/qrh_3-10_local_anaesthetic_toxicity_v2_june_2023.pdf) and the applicable [RCUK recommendations](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/special-circumstances-guidelines). At 70 kg the outputs were 105 ml, 1,050 ml/h, 2,100 ml/h and 840 ml. Reduced adrenaline ≤1 microgram/kg, oxygenation, ventilation, benzodiazepines, avoiding vasopressin and pancreatitis follow-up are supported. Neither cited passage resolves the weight scalar for extreme obesity. The older one-minute wording in the RCEM example record was not used to override QRH.
- **Teaching volumes, moderate confidence:** at 0.25% levobupivacaine, SAP and ESP 20–30 ml = 50–75 mg, axillary/femoral/popliteal 15–20 ml = 37.5–50 mg and FIB 30–40 ml = 75–100 mg. Compared indications, positioning, scanning, targets, needle approach and spread against [RA-UK upper](https://ra-uk.org/media/x5fe4qun/plan-a-blocks-upper-limb.pdf) and [lower limb](https://ra-uk.org/media/aebib1pg/plan-a-blocks-lower-limb.pdf), [FIB review](https://pmc.ncbi.nlm.nih.gov/articles/PMC7808109/), [femoral](https://nerveblock.co.uk/education/femoral/), [popliteal](https://nerveblock.co.uk/education/popliteal-sciatic/) and [sciatic anatomy](https://pmc.ncbi.nlm.nih.gov/articles/PMC7807968/). RA-UK illustrates 20 ml popliteal. [RCEMLearning SAP](https://www.rcemlearning.co.uk/reference/ultrasound-guided-serratus-anterior-plane-block/) describes 40 ml, whereas [other UK teaching](https://nerveblock.co.uk/education/serratus-anterior/) uses 20–30 ml. These are examples, not a reason to increase a dose automatically.
- **Weight and technique, moderate confidence:** the 155 cm female Devine example rounds to 48 kg, in line with the [NHS Lothian IBW chart](https://www.rightdecisions.scot.nhs.uk/antimicrobial-prescribing-nhs-lothian/useful-information/ideal-body-weight-chart/). Agreement on arithmetic does not validate IBW as the dose basis. The 80 mm needle falls within [infra-inguinal FIB teaching](https://nerveblock.co.uk/education/infrainguinal-fascia-iliaca/). The 1 ml hydrolocation quantity is consistent with a small test injection, but [needling guidance](https://nerveblock.co.uk/education/basics/needling/) first advises stopping and recovering the view. [BJA Education on ultrasound](https://academic.oup.com/bjaed/article/7/1/20/509195) supports optimising the beam angle, not a mandatory skin angle for every patient.
- **Checklist and aftercare, moderate confidence:** [RCEMLearning](https://www.rcemlearning.co.uk/modules/fascia-iliaca-block/lessons/management-36/) includes 20% FIB failure in its consent example, not as a universal measured rate. The first 5/10/15/30 minute entries match [RCEMLearning aftercare](https://www.rcemlearning.co.uk/modules/fascia-iliaca-block/lessons/aftercare/); the newer RCEM minimum monitoring period is addressed in C10. NEWS2 is named but not calculated. Checked chlorhexidine precautions against the [MHRA alert](https://www.gov.uk/drug-safety-update/chlorhexidine-reminder-of-potential-for-hypersensitivity), and heat protection, support, analgesia before resolution and variable duration against [UK patient advice](https://ra-uk.org/media/bdnacl4p/yournerveblock2026.pdf). The printed 6–18 hours is not an upper limit.

## Areas not checked or not independently verified

- **Local authority:** no public original of UHB465_V2 was located. Its exact wording, approval, applicability beyond neck-of-femur fracture, equipment counts, BMI >40, platelet threshold/units, 50 kg gap and late observation schedule remain unverified against the signed document. Local policy was not inferred from an RCEM example.
- **Source access:** the [BNF lidocaine page](https://bnf.nice.org.uk/drugs/lidocaine-hydrochloride/) returned a geographical access notice. I could not verify the app's exact BNF attribution or perform a direct line-by-line BNF/BNFc, CKS or restricted TOXBASE comparison. No diabetes-specific algorithm was present for JBDS review. Public UK guidance, product information and specialist material were used where available.
- **Clinical coverage:** no independent confirmation of every fine technical instruction, including fixed angles, 90° bevel rotation, all vascular variants, universal cold-test timings, every off-label indication (notably undifferentiated back pain/vertebral fracture) or exact concentration/volume pair for every approach. No expert validation of the images, case-specific prescriptions, paediatric regimens or universal Devine height cut-offs. Unverified details are not findings of error or a clinical sign-off.
- **Device and integration:** no physical Android phone, TalkBack user test, native print/clipboard integration, actual EPR, live hosting, embedded production page, browser storage eviction, first-ever offline install or real service-worker upgrade between releases. No live patient data or production services were used.

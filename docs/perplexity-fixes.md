# Fixes for the Perplexity review findings

26 December 2026. Covers `docs/perplexity-review-astra.md`, the only review report in `docs/`. There is no `perplexity-security-*.md` file, so no security findings were worked on.

**Nothing has been committed, pushed or deployed.** All changes are in the working tree.

- **Fixed:** 13 (B01 to B13)
- **Not real:** 0
- **Needs owner decision:** 17 (B14 and C01 to C16)
- **Database security rules:** none exist in this repository, so nothing needs publishing separately.
- **Clinical content:** no dose rule, threshold, triage rule, Trust checklist text or guideline wording was changed. `js/blocks.js` and `js/checklists.js` are untouched.

The review has no critical findings. Every B finding was reproduced on the original code before any change.

## Fixed

Confidence is high for each unless stated: the fault was reproduced first, and the new tests fail on the original code and pass now. Unit tests are in `tests/*.test.mjs`; browser checks are the scenarios named by finding ID in `tests/e2e.mjs`.

| ID | Severity | What changed | Files | Tests |
|---|---|---|---|---|
| B01 | High | One strict number reader. An invalid weight or volume is marked, never repaired, and no total appears on screen or in the note. An invalid height on the Safety tab withholds the maximum doses but keeps the lipid doses. | `js/dose.js`, `js/note.js`, `js/app.js`, `styles.css` | `dose.test.mjs`, `note.test.mjs`, browser B01 (two scenarios) |
| B02 | High | Limits are compared unrounded. Over, at and just under the maximum are told apart on screen and in the note (for example 100.3%). Displayed maximum doses, maximum volumes and the lipid ceiling round down. | `js/dose.js`, `js/note.js`, `js/app.js` | `dose.test.mjs` (all six drugs, 35 to 150 kg), `note.test.mjs`, browser B02 |
| B03 | High | Changing side clears the site marked, side and site, and Stop Before You Block signature ticks, and says why. They can be ticked again. | `js/note.js`, `js/app.js`, `styles.css` | `note.test.mjs`, browser B03 |
| B04 | High | The shortcut fills only unanswered rows and is now called "Mark unanswered as absent". Buttons read their state from one place. | `js/note.js`, `js/app.js` | `note.test.mjs`, browser B04 |
| B05 | High | Each browser tab keeps the Trust it started with until it is changed on that tab's home page or the page is reloaded. A notice appears if another tab changes it. | `js/app.js` | Browser B05 |
| B06 | High | Automatic times and a remembered operator name no longer count as a note. Missing weight, block dose, indication, procedure details, baseline observations and "Yes" answers without details are listed as gaps. "All recorded" now reads "No gaps listed". Entering 0 ml records that no block drug was given. | `js/note.js`, `js/app.js` | `note.test.mjs`, `checklists.test.mjs`, browser B06 |
| B07 | High | Returning to a block with entries asks whether to continue or start a new note. The home page lists held entries and can clear them all. Clear says which block it covers. | `js/app.js`, `styles.css` | Browser B07 |
| B08 | High | Both Copy buttons check the outgoing note. If it is flagged, nothing is copied: the warning comes into view with focus and offers "I have checked: copy anyway". Numbers and email addresses typed in staff fields are now checked too. | `js/note.js`, `js/app.js` | `note.test.mjs`, browser B08 |
| B09 | Medium | Due times use real elapsed time, so they are right when the clocks change, and show the date after midnight. Changing the block time asks whether existing ticks still apply. A hint says where the default time comes from. | `js/note.js`, `js/app.js`, `styles.css` | `note.test.mjs`, browser B09 |
| B10 | Medium | A score that is not a whole number from 0 to 10 is marked on screen and listed as a gap in the note. | `js/note.js`, `js/app.js`, `styles.css` | `note.test.mjs`, browser B10 |
| B11 | Medium | A 5xx server error uses the cached file. A 404 is still passed through, so a deliberate withdrawal works. | `sw.js` | `sw.test.mjs` (new), browser B11 |
| B12 | Medium | Every radio group is named by its question, has one tab stop and responds to arrow keys. Not tested with a real screen reader. | `js/app.js` | Browser B12 |
| B13 | Low | The ultrasound slider shows a focus outline when reached by keyboard. | `styles.css` | Browser B13 |

Also changed:

- **Extra fault fixed with B09, high confidence:** the default block time was an hour ahead if the page was opened in the hour before the clocks go back. A unit test covers it.
- **Version:** raised to 2.1.4 in `js/app.js`, `sw.js` and `package.json`, as the README asks for each release.
- **Existing test corrected:** `checklists.test.mjs` expected a blank note to count as not empty, which was the B06 fault. It now expects empty.
- **Existing browser test updated:** it uses the new B04 button name.

### What the fixes do not cover

- **B09:** if someone types a time in the repeated hour when the clocks go back, the first of the two is assumed.
- **B11:** the app does not say that it is showing a cached copy, and files are still cached one at a time, so a partial server failure during a release could briefly mix versions.
- **B02:** the Safety tab still rounds ideal body weight to the nearest 0.1 kg before using it, which can raise a maximum by up to about 0.15 mg. This belongs with the weight policy in C02.

## Needs owner decision

"Confirmed" means the app behaves as the review describes, checked in the code (high confidence). **I did not re-check the review's clinical sources**, so whether each proposed change is clinically right is for you, pharmacy or the Trust.

| ID | Severity | Confirmed in the code | Decision needed |
|---|---|---|---|
| C01 | High | Yes. "Use 30 ml" at 35 kg gives 107%. The two suggested volumes together give 120% at 45 kg and 131% at 51 kg. | Whether to keep the one-tap volumes, and how to word the "at least 30ml" rule. |
| C02 | High | Yes. For a 100 kg, 155 cm woman, Safety uses 47.9 kg while the dose step uses 100 kg. A height of 150 cm falls back to actual weight. | One weight policy, agreed with pharmacy, and how to show dose reductions. |
| C03 | High | Yes. Only the current block and skin doses are counted. | Whether to ask about earlier, other-side and other-operator doses. |
| C04 | High | Yes. 20 kg returns 40 mg with no adult-only warning. | Adult-only wording and any paediatric signpost. |
| C05 | Medium | Yes. 75 kg shows 60 ml of 0.25% levobupivacaine. | Whether to show product volume limits for each route. |
| C06 | High | Yes. Refusal leads to "Decision to continue discussed with". | Which items mean stop, and the wording beside Trust text. |
| C07 | High | Yes. The generic fascia iliaca list has no co-operation or bleeding question. | Which prompts to add. The Trust must confirm its platelet threshold. |
| C08 | High | Yes. Five techniques say "Aspirate. Inject" with no increments. | Technique wording. |
| C09 | High | Yes. There is no separate cardiac arrest branch or point at which to stop the infusion. | Emergency wording. I suggest reviewing this one first. |
| C10 | High | Yes. The UHB route has no lipid prompt, and neither route names who monitors or for how long. | App prompts beside the Trust checklist. |
| C11 | High | Yes. Pneumothorax is not in the consent list, and the leaflet omits breathlessness. | Consent items and leaflet wording. |
| C12 | High | Yes. There is no compartment syndrome prompt. | Whether to add one, and the surveillance plan. |
| C13 | Medium | Yes. It is named "Axillary Nerve Block" but targets four plexus nerves. | Name and coverage wording. |
| C14 | Medium | Yes. Coverage and muscle layers are described as fixed. | Teaching wording. |
| C15 | Medium | Yes. There is one untimed 0 to 10 pain scale. | Which scales and reassessment times to record. |
| C16 | Medium | Yes. "Site marked" is always expected in the generic list. | Local marking policy and restarting the stop after a delay. |
| B14 | Low | Yes. Drawn against captioned angles: popliteal 10.6° (30 to 45°), axillary 26.9° (10 to 20°), femoral 16.8° (20 to 30°). | Whether the drawing or the technique caption is right. |

Please also check two choices I made:

1. **Which blanks count as gaps (B06).** I listed the fields named in the review plus the rest of the procedure step. Pain scores, cold checks and nursing instructions stay optional. Landmark-guided blocks do not expect ultrasound details.
2. **Asking before resuming (B07).** The question appears each time someone returns to a block from the home page or another block, not when switching between Do, Learn and Safety.

## Final results

- **`npm test`:** passed. Smoke test passed (34 precached files, version 2.1.4) and 37 of 37 unit tests passed. There were 17 before.
- **Build:** passed. The site has no build step; the Netlify build command, `node scripts/smoke-test.js`, exits 0.
- **Browser tests (`tests/e2e.mjs`, Chromium at 360, 320 and 1280 px):** passed, 139 of 139 checks.
- **New tests on the original code:** 19 unit tests failed, including the corrected one, and every browser scenario from B01 to B13 had at least one failure.
- **Dependencies:** there is no lock file and nothing was installed. The browser tests used the copy of Playwright already on this machine.
- **Not tested:** real phones, screen readers, printing, and upgrading an installed copy from 2.1.3.

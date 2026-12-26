// End-to-end check in Chromium at phone and desktop sizes, served with the live CSP header.
// Run: node tests/e2e.mjs [screenshotDir]
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const root = new URL('..', import.meta.url).pathname;
const csp = readFileSync(join(root, 'netlify.toml'), 'utf8').match(/Content-Security-Policy = "([^"]+)"/)[1];
const types = { '.woff2': 'font/woff2', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let failing = ''; // a path that answers 503, for the service worker check
const server = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    if (failing && p === failing) { res.writeHead(503); return res.end(); }
    const f = join(root, p);
    if (!existsSync(f) || !statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[extname(f)] || 'application/octet-stream', 'Content-Security-Policy': csp });
    res.end(readFileSync(f));
}).listen(0);
const base = `http://localhost:${server.address().port}/`;
const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });

let failures = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); if (!ok) failures++; };

const browser = await chromium.launch();
for (const [name, viewport] of [['phone', { width: 360, height: 740 }], ['small-phone', { width: 320, height: 640 }], ['desktop', { width: 1280, height: 860 }]]) {
    const ctx = await browser.newContext({ viewport, permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/raw\.githubusercontent/.test(m.text())) errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    const noSideways = async (where) => check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${name}: no sideways scroll on ${where}`);

    await page.goto(base);
    check(await page.locator('.block-card').count() === 6, `${name}: 6 blocks on home`);
    await noSideways('home');
    if (shots) await page.screenshot({ path: `${shots}/${name}-home.png`, fullPage: true });
    check(await page.locator('.bodymap .zone').count() === 6, `${name}: 6 body map markers`);
    await page.click('.bodymap .zone[data-block="popliteal"]');
    await page.waitForSelector('#noteText');
    check(page.url().endsWith('#/b/popliteal'), `${name}: body map marker opens the block`);
    await page.goto(base);

    // Generic checklist without a Trust
    await page.click('.block-card[data-id="fib"]');
    await page.waitForSelector('#noteText');
    check((await page.textContent('.callout')).includes('No Trust LocSSIP loaded'), `${name}: generic warning without a Trust`);

    // Choose UHB
    await page.goto(base);
    await page.selectOption('#trustSelect', 'uhb');
    check((await page.textContent('.block-card[data-id="fib"]')).includes('UHB LocSSIP'), `${name}: FIB shows UHB LocSSIP`);
    await page.click('.block-card[data-id="fib"]');
    await page.waitForSelector('#noteText');
    check((await page.textContent('.callout')).includes('UHB465_V2'), `${name}: UHB LocSSIP banner`);

    let note = await page.textContent('#noteText');
    check(!/consent: yes|complications: none/i.test(note), `${name}: blank note makes no claims`);

    await page.selectOption('#f-indication', 'Neck of femur fractures');
    await page.click('label[for="f-pre-intros"]');
    await page.fill('#f-pre-operator', 'Dr A Clinician, ST5');
    await page.click('label[for="f-pre-consent"]');
    await page.click('[data-field="pre.side"] >> text=LEFT');
    await page.click('[data-field="pre.allergies"] >> text=No');
    await page.click('text=Mark unanswered as absent');
    await page.click('text=Tick all discussed');
    await page.fill('#f-weight', '45');
    check((await page.textContent('#trustDose')).includes('30mls of 0.25%'), `${name}: Trust table picks <50kg band`);
    await page.click('#trustDose >> text=Use 30 ml');
    check((await page.inputValue('#f-ml')) === '30', `${name}: Use Trust volume fills 30 ml`);
    await page.fill('#f-skinMl', '5');
    check((await page.getAttribute('#doseResult .computed-value', 'data-tone')) === 'red', `${name}: 30 ml bupivacaine + 5 ml lidocaine at 45 kg flagged over maximum`);
    await page.fill('#f-weight', '50');
    check((await page.textContent('#trustDose')).includes('not covered'), `${name}: 50 kg gap warning`);
    await page.click('[data-field="sbyb.guidance"] >> text=Ultrasound guided');
    await page.click('[data-field="complications"] >> text=None observed');
    await page.click('[data-field="contra-3"] >> text=Present');
    check(await page.isVisible('#f-contra-discussedWith'), `${name}: discussed-with appears when a contraindication is present`);
    await page.fill('#f-contra-discussedWith', 'Dr B Consultant');

    note = await page.textContent('#noteText');
    check(note.includes('Side: Left'), `${name}: note has side`);
    check(note.includes('Present: High BMI (>40)'), `${name}: note has contraindication`);
    check(note.includes('Bupivacaine 0.25%: 30 ml (75 mg'), `${name}: note has dose`);
    check(note.includes('Complications: none observed'), `${name}: note has complications`);
    check(note.includes('NOT RECORDED IN THIS NOTE'), `${name}: note lists gaps`);

    await page.fill('#f-p-notes'.replace('f-p-notes', 'f-procNotes'), 'Mrs Smith tolerated well');
    check(await page.isVisible('#idWarning'), `${name}: identifier warning shown`);
    await page.fill('#f-procNotes', '');
    check(!(await page.isVisible('#idWarning')), `${name}: identifier warning clears`);

    await noSideways('guided FIB');
    if (shots) await page.screenshot({ path: `${shots}/${name}-fib-do.png`, fullPage: true });

    await page.click('.copy-bar >> text=Copy note').catch(() => page.click('#copyBtn'));
    if (name === 'desktop') {
        const clip = await page.evaluate(() => navigator.clipboard.readText());
        check(clip.startsWith('FASCIA ILIACA BLOCK (FIB): PROCEDURE NOTE'), `${name}: copied to clipboard`);
    }

    // Tabs keep what was entered
    await page.click('.tab >> text=Learn');
    await page.waitForSelector('.us-svg');
    await noSideways('learn');
    await page.click('.seg[data-pane="scan"]');
    await page.waitForFunction(() => { const i = document.querySelector('.scan-fig img'); return i && i.complete && i.naturalWidth > 0; });
    check(await page.isVisible('.scan-fig .credit'), `${name}: real scan shown with credit`);
    await page.click('.seg[data-pane="diagram"]');
    if (shots) await page.screenshot({ path: `${shots}/${name}-fib-learn.png`, fullPage: true });
    await page.click('.tab >> text=Do the block');
    check((await page.textContent('#noteText')).includes('Side: Left'), `${name}: entries kept across tabs`);

    await page.click('.tab >> text=Safety');
    await page.fill('#c-weight', '70');
    check((await page.textContent('#calcOut')).includes('Bolus 105 ml'), `${name}: lipid bolus for 70 kg`);
    await noSideways('safety');
    if (shots) await page.screenshot({ path: `${shots}/${name}-safety.png`, fullPage: true });

    // Nothing about the patient in local storage
    const stored = await page.evaluate(() => JSON.stringify(Object.assign({}, localStorage)));
    check(!/Smith|Clinician|LEFT|45/.test(stored), `${name}: no entries in local storage (${stored})`);

    check(errors.length === 0, `${name}: no console errors ${errors.join(' | ')}`);
    await ctx.close();
}

// Regression checks for docs/perplexity-review-astra.md, each in a fresh context at the smallest size.
async function scenario(name, hash, fn, options = {}) {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 640 }, permissions: ['clipboard-read', 'clipboard-write'], timezoneId: 'Europe/London', serviceWorkers: 'block', ...options });
    ctx.setDefaultTimeout(4000);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const ok = (value, msg) => check(value, `${name}: ${msg}`);
    try {
        await page.goto(base + hash);
        await fn(page, ok, ctx);
        ok(errors.length === 0, `no page errors ${errors.join(' | ')}`);
    } catch (e) { ok(false, e.message.split('\n')[0]); }
    await ctx.close();
}
const noteOf = (page) => page.textContent('#noteText');
const checkedIn = (page, field) => page.$$eval(`[data-field="${field}"] [aria-checked="true"]`, (x) => x.map((o) => o.textContent).join());

await scenario('B01 invalid volume', '#/b/femoral', async (page, ok) => {
    await page.fill('#f-weight', '45');
    await page.fill('#f-ml', '3..0');
    await page.fill('#f-skinMl', '5');
    ok(!/of the calculated maximum/.test(await page.textContent('#doseResult')), 'no total on screen');
    ok(!/of the calculated maximum/.test(await noteOf(page)), 'no total in the note');
    ok(await page.isVisible('#f-ml-error') && await page.getAttribute('#f-ml', 'aria-invalid') === 'true', 'field marked');
    await page.fill('#f-ml', '30');
    ok(!(await page.isVisible('#f-ml-error')) && /This block and skin: 120%/.test(await page.textContent('#doseResult')), 'total returns once corrected');
});

await scenario('B01 invalid height', '#/b/femoral/safety', async (page, ok) => {
    await page.fill('#c-weight', '100');
    await page.fill('#c-height', '15o');
    const out = await page.textContent('#calcOut');
    ok(!/Levobupivacaine/.test(out) && /Bolus 150 ml/.test(out), 'maximum doses withheld, lipid doses kept');
});

await scenario('B02 just over the maximum', '#/b/femoral', async (page, ok) => {
    await page.selectOption('#f-drug', 'bupi05');
    await page.fill('#f-weight', '75');
    await page.fill('#f-ml', '30.1');
    ok(await page.getAttribute('#doseResult .computed-value', 'data-tone') === 'red', '150.5 mg against 150 mg is red');
    ok(/100\.3%/.test(await page.textContent('#doseResult')), 'percentage shows the excess');
    await page.fill('#f-ml', '30');
    ok(/This is at the maximum/.test(await page.textContent('#doseResult')), 'exactly at the maximum is said separately');
});

await scenario('B03 side change', '#/b/femoral', async (page, ok) => {
    await page.click('[data-field="pre.side"] >> text=Left');
    await page.click('label[for="f-sbyb-siteMarked"]');
    await page.click('label[for="f-sbyb-sideSite"]');
    await page.click('[data-field="pre.side"] >> text=Right');
    ok(!(await page.isChecked('#f-sbyb-sideSite')) && !(await page.isChecked('#f-sbyb-siteMarked')), 'side and site ticks cleared');
    ok(await page.isVisible('#sideNotice'), 'reason shown');
    ok(/Side: Right/.test(await noteOf(page)) && !/needle insertion: yes/.test(await noteOf(page)), 'note makes no claim about the new side');
    await page.click('label[for="f-sbyb-sideSite"]');
    ok(/needle insertion: yes/.test(await noteOf(page)), 'can be confirmed again');
});

await scenario('B04 bulk absent', '#/b/femoral', async (page, ok) => {
    await page.click('[data-field="contra-0"] >> text=Present');
    await page.click('#sec-2 .link-btn');
    ok(await checkedIn(page, 'contra-0') === 'Present' && await checkedIn(page, 'contra-1') === 'Absent', 'present answer kept, others marked absent');
    await page.click('[data-field="contra-1"] >> text=Present');
    ok(await checkedIn(page, 'contra-1') === 'Present', 'Present works after the shortcut');
    await page.click('[data-field="contra-2"] >> text=Absent');
    ok(await checkedIn(page, 'contra-2') === '', 'pressing the chosen answer clears it after the shortcut');
});

await scenario('B05 Trust changed in another tab', '#/b/fib', async (page, ok, ctx) => {
    await page.fill('#f-weight', '60');
    const other = await ctx.newPage();
    await other.goto(base);
    await other.selectOption('#trustSelect', 'uhb');
    await page.bringToFront(); // a tab in the background is not drawn, so clicks in it can time out
    await page.waitForSelector('#trustNotice');
    await page.fill('#f-ml', '20');
    const note = await noteOf(page);
    ok(/generic checklist/.test(note) && /Weight: 60 kg/.test(note) && !/UHB465/.test(note), 'open form keeps its checklist and entries');
    ok(await page.isVisible('#trustNotice'), 'told about the change');
    await page.click('.tab >> text=Learn');
    await page.click('.tab >> text=Do the block');
    ok(await page.inputValue('#f-weight') === '60', 'entries kept across tabs');
});

await scenario('B06 blank note', '#/b/fib', async (page, ok) => {
    await page.evaluate(() => navigator.clipboard.writeText('before'));
    await page.click('.copy-bar >> text=Copy note');
    ok(await page.evaluate(() => navigator.clipboard.readText()) === 'before', 'blank note is not copied');
    ok(await page.$eval('.preview', (p) => [...p.querySelectorAll('.preview-actions .btn')].every((b) => b.getBoundingClientRect().right <= p.getBoundingClientRect().right)), 'note buttons stay inside the card');
});

await scenario('B07 returning to a block', '#/b/femoral', async (page, ok) => {
    await page.click('[data-field="pre.side"] >> text=Right');
    await page.fill('#f-weight', '45');
    await page.click('.back');
    await page.waitForSelector('#clearAll'); // the page changes just after the click
    ok(/Femoral Nerve Block/.test(await page.textContent('#main > .callout')), 'home page says entries are held');
    await page.click('.block-card[data-id="femoral"]');
    await page.waitForSelector('#resumePrompt');
    ok(await page.isVisible('#resumePrompt') && await page.locator('#noteText').count() === 0, 'asked before earlier entries are shown');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scroll on the question');
    await page.click('#resumeNote');
    ok(await page.inputValue('#f-weight') === '45', 'can continue');
    await page.click('.back');
    await page.click('.block-card[data-id="femoral"]');
    await page.click('#startNew');
    ok(await page.inputValue('#f-weight') === '' && !/Side: Right/.test(await noteOf(page)), 'can start a new note');
    await page.fill('#f-weight', '50');
    await page.click('.back');
    await page.click('#clearAll');
    await page.click('.block-card[data-id="femoral"]');
    await page.waitForSelector('#f-weight, #resumePrompt');
    ok(await page.locator('#resumePrompt').count() === 0 && await page.inputValue('#f-weight') === '', 'clear all removes every entry');
});

await scenario('B08 identifier warning', '#/b/femoral', async (page, ok) => {
    await page.evaluate(() => navigator.clipboard.writeText('before'));
    await page.fill('#f-procNotes', 'DOB');
    await page.click('.copy-bar >> text=Copy note');
    ok(await page.evaluate(() => navigator.clipboard.readText()) === 'before', 'sticky Copy does not copy flagged text');
    ok(await page.$eval('#idWarning', (w) => { const r = w.getBoundingClientRect(); return document.activeElement === w && r.top >= 0 && r.bottom <= innerHeight; }), 'warning in view and focused');
    await page.click('#copyAnyway');
    ok(/DOB/.test(await page.evaluate(() => navigator.clipboard.readText())), 'copies after an explicit review');
});

await scenario('B09 observation times', '#/b/femoral', async (page, ok) => {
    await page.fill('#f-when', '2026-03-29T00:55');
    ok(/5 minutes \(02:00\)/.test(await noteOf(page)), 'due time allows for the clocks going forward');
    await page.click('label[for="f-obs-m5"]');
    await page.fill('#f-when', '2026-03-28T10:00');
    ok(await page.isVisible('#obsPrompt') && /confirm the ticked observations/.test(await noteOf(page)), 'asks about ticks after a time change');
    await page.click('#obsClear');
    ok(!(await page.isChecked('#f-obs-m5')) && !(await page.isVisible('#obsPrompt')), 'ticks can be cleared');
});

await scenario('B10 pain score', '#/b/femoral', async (page, ok) => {
    await page.fill('#f-painBefore', '11');
    ok(await page.isVisible('#f-painBefore-error') && /pain score before \(the entry/.test(await noteOf(page)), 'invalid score flagged on screen and in the note');
    await page.fill('#f-painBefore', '10');
    ok(!(await page.isVisible('#f-painBefore-error')) && /before block: 10\/10/.test(await noteOf(page)), 'ten accepted');
});

await scenario('B11 server error', '', async (page, ok) => {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForSelector('.block-card');
    failing = '/js/app.js';
    await page.reload();
    await page.waitForTimeout(500);
    ok(await page.locator('.block-card').count() === 6, 'cached app opens when the server answers 503');
}, { serviceWorkers: 'allow' });
failing = '';

await scenario('B12 radio groups', '#/b/femoral', async (page, ok) => {
    ok(await page.$$eval('[role="radiogroup"]', (g) => g.length > 0 && g.every((x) => x.getAttribute('aria-label'))), 'every group is named');
    ok(await page.getByRole('radiogroup', { name: 'Patient refusal (absolute)' }).count() === 1, 'contraindication is the group name');
    await page.focus('[data-field="contra-0"] [role="radio"]');
    await page.keyboard.press('ArrowRight');
    ok(await checkedIn(page, 'contra-0') === 'Present' && await page.evaluate(() => document.activeElement.textContent) === 'Present', 'arrow key moves and selects');
    ok(await page.$$eval('[data-field="contra-0"] [role="radio"]', (r) => r.filter((x) => x.tabIndex === 0).length) === 1, 'one tab stop per group');
});

await scenario('B13 slider focus', '#/b/femoral/learn', async (page, ok) => {
    await page.focus('.seg');
    await page.keyboard.press('Tab');
    ok(await page.evaluate(() => document.activeElement.className) === 'us-range' && await page.$eval('.us-wrap', (w) => getComputedStyle(w).outlineStyle) === 'solid', 'keyboard focus is visible');
});

// Clinical wording changed in docs/perplexity-clinical-fixes.md.
const noScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
await scenario('C01 Trust volume over the maximum', '', async (page, ok) => {
    await page.selectOption('#trustSelect', 'uhb');
    await page.click('.block-card[data-id="fib"]');
    await page.fill('#f-weight', '37.4');
    ok(await page.locator('#trustDose >> text=Use 30 ml').count() === 0 && /30 ml is over the 2 mg\/kg maximum for 37.4 kg/.test(await page.textContent('#trustDose')), 'no shortcut, and the reason is given');
    await page.fill('#f-weight', '37.5');
    ok(await page.locator('#trustDose >> text=Use 30 ml').count() === 1, 'shortcut kept at the maximum');
    ok(await noScroll(page), 'no sideways scroll');
});

await scenario('C02 short height', '#/b/fib/safety', async (page, ok) => {
    await page.fill('#c-weight', '100');
    await page.selectOption('#c-sex', 'F');
    await page.fill('#c-height', '150');
    const out = await page.textContent('#calcOut');
    ok(!/Levobupivacaine/.test(out) && /does not cover this height/.test(out) && /Bolus 150 ml/.test(out), 'no fall back to actual weight, lipid doses kept');
    await page.fill('#c-height', '155');
    ok(/Dosing weight used: 47.9 kg/.test(await page.textContent('#calcOut')), 'ideal weight still used when it applies');
    await page.fill('#c-height', '');
    ok(/Dosing weight used: 100 kg/.test(await page.textContent('#calcOut')), 'actual weight when no height is given');
});

await scenario('C02 to C04 dose scope', '#/b/femoral', async (page, ok) => {
    ok(/Adults only.*lean body weight/.test(await page.textContent('#sec-4')), 'scope shown before a weight is entered');
    await page.fill('#f-weight', '70');
    await page.fill('#f-ml', '30');
    ok(/last 4 hours/.test(await page.textContent('#doseResult')), 'other local anaesthetic mentioned with the result');
    ok(/too high in obesity/.test(await page.textContent('#doseResult')), 'obesity warning beside the result');
    await page.click('.tab >> text=Safety');
    ok(/Adults only/.test(await page.textContent('.learn')), 'scope shown on Safety');
});

await scenario('C06 absolute contraindication', '#/b/fib', async (page, ok) => {
    ok(!(await page.isVisible('[data-key="contra.stop"]')), 'no warning at first');
    await page.click('[data-field="contra-0"] >> text=Present');
    ok(await page.isVisible('[data-key="contra.stop"]') && !(await page.isVisible('#f-contra-discussedWith')), 'absolute: stop, no decision to continue');
    await page.click('[data-field="contra-0"] >> text=Absent');
    await page.click('[data-field="contra-4"] >> text=Present');
    ok(!(await page.isVisible('[data-key="contra.stop"]')) && await page.isVisible('#f-contra-discussedWith'), 'relative: asks who agreed');
    ok(await noScroll(page), 'no sideways scroll');
});

await scenario('C09 lipid instructions', '#/b/fib/safety', async (page, ok) => {
    await page.fill('#c-weight', '70');
    const out = await page.textContent('#calcOut');
    ok(/no ROSC at 5 minutes: double the infusion to 2100 ml\/h/.test(out) && /until the patient is stable. Do not exceed 840 ml/.test(out), 'arrest step, end point and limit');
    ok(await noScroll(page), 'no sideways scroll');
});

// Owner decisions, 26 December.
await scenario('Dosing weight on the Dose step', '#/b/femoral', async (page, ok) => {
    const result = () => page.textContent('#doseResult');
    await page.fill('#f-weight', '80');
    await page.fill('#f-ml', '45');
    ok(/Dosing weight 80 kg \(actual weight/.test(await result()) && /75% of the calculated/.test(await result()), 'actual weight when no height is given');
    await page.fill('#f-height', '160');
    ok((await result()).includes('choose the sex for ideal body weight') && !/% of the calculated/.test(await result()), 'sex starts blank: no maximum until it is chosen');
    await page.selectOption('#f-sex', 'F');
    ok(/Dosing weight 52.4 kg \(the lower of actual 80 kg and ideal 52.4 kg\)/.test(await result()), 'says which weight was used');
    ok(/for a dosing weight of 52.4 kg: 104.8 mg = 41.9 ml/.test(await result()) && /107% of the calculated/.test(await result()), 'maximum and total use it');
    ok(!/too high in obesity/.test(await result()) && await page.getAttribute('#doseResult .computed-value', 'data-tone') === 'red', 'over the maximum, without the actual weight warning');
    ok(/Dosing weight: 52.4 kg/.test(await noteOf(page)), 'in the note');
    ok(await noScroll(page), 'no sideways scroll');
    for (const [height, words] of [['16o', 'the height is not a valid number'], ['150', 'does not cover this height (152.4 to 250 cm only)'], ['0', 'does not cover this height']]) {
        await page.fill('#f-height', height);
        ok((await result()).includes(words) && !/Maximum Levo|% of/.test(await result()) && !/calculated maximum/.test(await noteOf(page)), `no maximum for height ${height}`);
        ok(await page.isVisible('#f-height-error') === (height === '16o'), `field error for height ${height}`);
    }
    await page.fill('#f-height', '160');
    await page.click('.tab >> text=Learn');
    await page.click('.tab >> text=Do the block');
    ok(await page.inputValue('#f-height') === '160' && await page.inputValue('#f-sex') === 'F' && /Dosing weight 52.4 kg/.test(await result()), 'height and sex kept across tabs');
    await page.click('.tab >> text=Safety');
    await page.fill('#c-weight', '80');
    await page.selectOption('#c-sex', 'F');
    await page.fill('#c-height', '160');
    ok(/Dosing weight used: 52.4 kg/.test(await page.textContent('#calcOut')), 'Safety tab gives the same weight');
    await page.fill('#c-height', '0');
    ok(!/Levobupivacaine/.test(await page.textContent('#calcOut')), 'Safety tab gives no maximum for height 0');
});

await scenario('Dosing weight and the Trust table', '', async (page, ok) => {
    await page.selectOption('#trustSelect', 'uhb');
    await page.click('.block-card[data-id="fib"]');
    const use = page.locator('#trustDose >> text=Use 40 ml');
    await page.fill('#f-weight', '80');
    ok(await use.count() === 1, 'shortcut offered at 80 kg actual weight');
    await page.fill('#f-height', '155');
    await page.selectOption('#f-sex', 'F');
    const box = await page.textContent('#trustDose');
    ok(/Trust table for 80 kg: 40 mls/.test(box), 'band still from the weight entered');
    ok(await use.count() === 0 && /40 ml is over the 2 mg\/kg maximum for a dosing weight of 47.9 kg \(95.8 mg = 38.3 ml\)/.test(box), 'no shortcut when over the maximum for the dosing weight');
    await page.fill('#f-height', '150');
    ok(await use.count() === 0 && /has not been checked against a maximum/.test(await page.textContent('#trustDose')), 'no shortcut when no maximum can be worked out');
    ok(await noScroll(page), 'no sideways scroll');
});

await scenario('Consent conflict', '#/b/femoral', async (page, ok) => {
    const row = await page.$$eval('.contra-row', (rows) => rows.findIndex((r) => /Patient refusal/.test(r.textContent)));
    await page.click('label[for="f-pre-consent"]');
    ok(!/CONFLICT/.test(await noteOf(page)), 'consent alone is not a conflict');
    await page.click(`[data-field="contra-${row}"] >> text=Present`);
    ok(await page.isVisible('[data-key="contra.stop"]') && /CONFLICT: both consent and refusal are recorded/.test(await noteOf(page)), 'red stop on screen and a conflict line in the note');
    await page.click('.copy-bar >> text=Copy note');
    await page.waitForFunction(() => document.getElementById('copyStatus').textContent);
    ok(/CONFLICT: both consent and refusal are recorded/.test(await page.evaluate(() => navigator.clipboard.readText())), 'conflict line is copied');
});

await browser.close();
server.close();
console.log(failures ? `${failures} check(s) failed` : 'All e2e checks passed');
process.exit(failures ? 1 : 0);

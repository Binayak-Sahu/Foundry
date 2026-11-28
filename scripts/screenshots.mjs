// Gate 6 + browser checks. Needs `npm run preview:pages` running (default http://localhost:4173/Foundry/).
// Usage: node scripts/screenshots.mjs [baseUrl]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { AxeBuilder } = await import('@axe-core/playwright');

const BASE = process.argv[2] ?? 'http://localhost:4173/Foundry/';
const OUT = 'screenshots';
mkdirSync(OUT, { recursive: true });
const VIEWPORTS = [{ name: '390x844', width: 390, height: 844 }, { name: '1440x900', width: 1440, height: 900 }];
const THEMES = ['light', 'dark'];
const ROUTES = [['design-system', '#/design-system'], ['settings', '#/settings'], ['home', '#/']];
const problems = [];
const fail = (m) => { problems.push(m); console.log('  FAIL', m); };

const browser = await chromium.launch();

async function newPage(vp, theme, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, colorScheme: theme, ...extra });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('blocked by Playwright')) errors.push(`${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return { ctx, page, errors };
}
async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
}
async function boxes(page, sel) {
  return page.$$eval(sel, (els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y + window.scrollY), Math.round(r.width), Math.round(r.height)].join(','); }));
}

for (const vp of VIEWPORTS) for (const theme of THEMES) {
  console.log(`== ${vp.name} ${theme}`);
  const { ctx, page, errors } = await newPage(vp, theme);
  for (const [name, hash] of ROUTES) {
    await page.goto(BASE + hash);
    await settle(page);
    const t = await page.evaluate(() => document.documentElement.dataset.theme);
    if (t !== theme) fail(`${name} ${vp.name}: theme is ${t}, expected ${theme}`);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 0) fail(`${name} ${vp.name} ${theme}: horizontal overflow ${over}px`);
    await page.screenshot({ path: `${OUT}/${name}-${vp.name}-${theme}.png`, fullPage: true });
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    for (const v of axe.violations) fail(`${name} ${vp.name} ${theme} axe ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')} ${v.nodes[0]?.failureSummary?.split('\n')[1] ?? ''}`);
  }

  // Layout-shift checks on /design-system
  await page.goto(BASE + '#/design-system');
  await settle(page);
  const optSel = '#ds-options ~ .ds-options .option, #ds-options ~ p';
  const before = await boxes(page, `${optSel}, #ds-chips`);
  await page.locator('.option').nth(2).click();
  await page.waitForTimeout(400);
  const after = await boxes(page, `${optSel}, #ds-chips`);
  if (JSON.stringify(before) !== JSON.stringify(after)) fail(`${vp.name} ${theme}: option select moved layout`);

  // Button press: hold mouse down, compare layout of the following element
  const btn = page.locator('#ds-buttons ~ .stack .btn').first();
  const next = await boxes(page, '#ds-buttons ~ .stack > *');
  await btn.scrollIntoViewIfNeeded();
  const bb = await btn.boundingBox();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(300);
  const pressed = await boxes(page, '#ds-buttons ~ .stack > *');
  await page.screenshot({ path: `${OUT}/press-${vp.name}-${theme}.png`, clip: { x: 0, y: bb.y - 20, width: vp.width, height: 120 } });
  await page.mouse.up();
  if (JSON.stringify(next) !== JSON.stringify(pressed)) fail(`${vp.name} ${theme}: button press moved layout`);

  // FeedbackSheet overlays: page content must not move
  const pageBoxes = await boxes(page, '.ds-section');
  await page.getByRole('button', { name: 'Incorrect', exact: true }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/sheet-${vp.name}-${theme}.png` });
  const withSheet = await boxes(page, '.ds-section');
  if (JSON.stringify(pageBoxes) !== JSON.stringify(withSheet)) fail(`${vp.name} ${theme}: FeedbackSheet moved content`);
  const axeSheet = await new AxeBuilder({ page }).include('.sheet').withTags(['wcag2a', 'wcag2aa']).analyze();
  for (const v of axeSheet.violations) fail(`sheet ${vp.name} ${theme} axe ${v.id}`);
  await page.getByRole('button', { name: 'Continue' }).last().click();

  const emoji = await page.evaluate(() => /\p{Extended_Pictographic}/u.test(document.body.innerText));
  if (emoji) fail(`${vp.name} ${theme}: emoji found in page text`);

  if (errors.length) fail(`${vp.name} ${theme}: console: ${errors.join(' || ')}`);
  await ctx.close();
}


// ---------- The Run (Phase 3A) on real content ----------
// The PYQ pool is narrowed by a route stub to a 4-statement PYQ (Q63), a match-the-list PYQ (Q41) and a quote PYQ (Q1),
// so all three show up across 3 Runs. Cards are the real polity.json.
const PYQ_ALL = JSON.parse(readFileSync('public/content/pyq/2026.json', 'utf8'));
const CARDS = JSON.parse(readFileSync('public/content/cards/polity.json', 'utf8'));
const PYQ_PICK = PYQ_ALL.filter((q) => [63, 41, 1].includes(q.qNo));

async function axeCheck(page, label) {
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  for (const v of axe.violations) fail(`${label} axe ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')} ${v.nodes[0]?.failureSummary?.split('\n')[1] ?? ''}`);
}
async function overflow(page, label) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (over > 0) fail(`${label}: horizontal overflow ${over}px`);
}
const shot = async (page, name, full = false) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });

/** Plays one item. Cards: right answer except every 3rd card (to exercise in-run relearning). */
async function playItem(page, tag, seen, n) {
  await page.waitForSelector('.question');
  await page.waitForTimeout(150);
  const source = await page.locator('.stage-head .t-meta').first().innerText();
  const isPyq = source.startsWith('UPSC');
  const watch = '.match-head, .stage-card, .option, .confidence';
  const b0 = await boxes(page, watch);
  if (isPyq) {
    const qNo = Number(/Q(\d+)/.exec(source)[1]);
    const key = qNo === 41 ? 'match' : qNo === 63 ? 'four' : 'quote';
    if (!seen[key]) {
      await settle(page);
      await shot(page, `run-pyq-${key}-${tag}`);
      await shot(page, `run-pyq-${key}-full-${tag}`, true);
      if (key === 'match') {
        const labels = await page.locator('.q-group-label').allInnerTexts();
        if (labels.join('|') !== 'List I|List II') fail(`${tag}: match-the-list labels were ${labels.join('|')}`);
        const mono = await page.locator('.option-code').count();
        if (mono !== 4) fail(`${tag}: expected 4 match-code options, got ${mono}`);
      }
      if (key === 'four') {
        const markers = await page.locator('.q-statements .q-marker').allInnerTexts();
        if (markers.join(' ') !== '1. 2. 3. 4.') fail(`${tag}: 4-statement markers were ${markers.join(' ')}`);
      }
      if (key === 'quote' && (await page.locator('.q-quote em').count()) !== 1) fail(`${tag}: quote not rendered in italics`);
      await axeCheck(page, `run pyq ${key} ${tag}`);
    }
    if (n % 2 === 0) {
      await page.getByRole('button', { name: 'Skip' }).click();
    } else {
      await page.locator('.option').nth(1).click();
      await page.getByRole('radio', { name: '50-50' }).click();
      await page.getByRole('button', { name: 'Submit' }).click();
    }
    await page.waitForSelector('.sheet');
    if (!seen[key]) {
      await page.waitForTimeout(700);
      await shot(page, `run-pyq-${key}-sheet-${tag}`);
      const chips = await page.locator('.sheet-chips').innerText();
      if (!chips.includes('2026')) fail(`${tag}: PYQ sheet has no year chip`);
      seen[key] = true;
    }
    if (n % 2 === 0 && (await page.locator('.sheet-marks').innerText()) !== '0') fail(`${tag}: skip did not give 0`);
  } else {
    const prompt = await page.locator('.stage-card .q-stem').innerText();
    const card = CARDS.find((c) => c.check.prompt === prompt);
    if (!card) { fail(`${tag}: card prompt not found in polity.json: ${prompt.slice(0, 40)}`); return; }
    if ((await page.locator('.stage-card .chip-ai').count()) !== 1) fail(`${tag}: card question lacks the AI chip`);
    const texts = await page.locator('.option .option-text').allInnerTexts();
    const right = texts.indexOf(card.check.options[card.check.answer]);
    const retry = source.startsWith('Try again');
    const wrong = !retry && seen.cards++ % 3 === 2;
    const pick = wrong ? (right + 1) % 4 : right;
    if (!seen.cardQ) { await settle(page); await shot(page, `run-card-q-${tag}`); await axeCheck(page, `run card q ${tag}`); seen.cardQ = true; }
    await page.locator('.option').nth(pick).click();
    if (await page.getByRole('button', { name: 'Submit' }).isEnabled()) fail(`${tag}: Submit enabled without confidence`);
    await page.getByRole('radio', { name: wrong ? 'Sure' : 'Guess' }).click();
    const b1 = await boxes(page, watch);
    if (JSON.stringify(b0) !== JSON.stringify(b1)) fail(`${tag}: selecting moved layout`);
    await page.getByRole('button', { name: 'Submit' }).click();
    await page.waitForSelector('.sheet');
    await page.waitForTimeout(700);
    const b2 = await boxes(page, watch);
    if (JSON.stringify(b1) !== JSON.stringify(b2)) fail(`${tag}: reveal sheet moved layout`);
    const sheet = await page.locator('.sheet').innerText();
    const cite = `NCERT Class ${card.source.class}, Ch ${card.source.chapter}, p. ${card.source.page}`;
    if (!sheet.includes(cite)) fail(`${tag}: reveal lacks "${cite}"`);
    if (source.startsWith('New card') && !sheet.includes(card.text.slice(0, 40))) fail(`${tag}: Ore reveal does not show the card text`);
    if (wrong && !sheet.includes('comes back later')) fail(`${tag}: wrong card has no relearning note`);
    if (!seen.reveal && source.startsWith('New card') && !wrong) { await shot(page, `run-card-reveal-${tag}`); await axeCheck(page, `run reveal ${tag}`); seen.reveal = true; }
    if (!seen.wrongReveal && wrong) { await shot(page, `run-card-wrong-${tag}`); seen.wrongReveal = true; }
    if (retry) seen.retries++;
    if (!seen.maint && source.startsWith('Review')) {
      await shot(page, `run-card-maint-${tag}`);
      const showCard = page.getByRole('button', { name: 'Show card' });
      if (await showCard.count()) { await showCard.click(); await page.waitForTimeout(200); await shot(page, `run-card-maint-open-${tag}`); }
      seen.maint = true;
    }
  }
  await page.locator('.sheet .btn').last().click();
}

for (const theme of THEMES) for (const vp of VIEWPORTS) {
  const tag = `${vp.name}-${theme}`;
  const runs = vp.name === '390x844' ? 3 : 1;
  console.log(`== run x${runs} ${tag}`);
  const { ctx, page, errors } = await newPage(vp, theme, { serviceWorkers: 'block' });
  await page.route('**/content/pyq/2026.json', (r) => r.fulfill({ json: PYQ_PICK }));
  await page.goto(BASE + '#/');
  await page.waitForSelector('.home-machines');
  await settle(page);
  await shot(page, `home-${tag}`);
  const homeText = await page.locator('main').innerText();
  if (/sample/i.test(homeText)) fail(`${tag}: Home still mentions sample data`);
  if (!/New cards today/.test(homeText) || !/(^|\D)0 \/ 50/.test(homeText)) fail(`${tag}: Home lacks "New cards today 0 / 50"`);
  await page.getByRole('button', { name: 'Start shift' }).click();
  const seen = { cards: 0, retries: 0 };
  let total = 0;
  for (let r = 1; r <= runs; r++) {
    let n = 0;
    while (!(await page.locator('.result-hero').count())) {
      await playItem(page, tag, seen, n++);
      await page.waitForFunction(() => document.querySelector('.result-hero') || (document.querySelector('.question') && !document.querySelector('.sheet')));
      if (n > 30) { fail(`${tag}: Run ${r} never ended`); break; }
    }
    total += n;
    await settle(page);
    const resultText = await page.locator('main').innerText();
    console.log(`  run ${r}: ${n} items; ${resultText.split('\n').slice(0, 3).join(' ')}`);
    if (!/Cards assembled/.test(resultText) || !/Rating/.test(resultText)) fail(`${tag}: Results lack cards assembled / Rating`);
    if (r === 1) { await shot(page, `run-results-${tag}`); await shot(page, `run-results-full-${tag}`, true); await axeCheck(page, `results ${tag}`); await overflow(page, `results ${tag}`); }
    if (r < runs) await page.getByRole('button', { name: 'Next run' }).click();
  }
  if (seen.retries < 1) fail(`${tag}: no in-run retry seen`);
  if (vp.name === '390x844') for (const k of ['four', 'match', 'quote']) if (!seen[k]) fail(`${tag}: never saw the ${k} PYQ`);
  await page.getByRole('button', { name: 'End shift' }).click();
  await page.waitForSelector('.home-machines');
  await page.reload();
  await page.waitForSelector('.home-machines');
  await settle(page);
  const after = await page.locator('main').innerText();
  console.log(`  ${total} items, ${seen.retries} retries; home after reload: ${after.replace(/\n+/g, ' · ').slice(0, 220)}`);
  if (/(^|\D)0 \/ 50/.test(after)) fail(`${tag}: new-card count did not persist`);
  await shot(page, `home-after-${tag}`);
  await axeCheck(page, `home after ${tag}`);
  await overflow(page, `home after ${tag}`);
  if (vp.name === '390x844') {
    // Next IST day (fake clock): the cards come back as Maintenance with the short reveal + "Show card".
    await page.clock.install({ time: Date.now() + 26 * 3600_000 });
    await page.reload();
    await page.waitForSelector('.home-machines');
    await settle(page);
    const due = Number(await page.locator('.result-stat .t-h2').first().innerText());
    if (!(due > 0)) fail(`${tag}: nothing due the next day`);
    await shot(page, `home-nextday-${tag}`);
    await page.getByRole('button', { name: 'Start shift' }).click();
    await page.waitForSelector('.question');
    const src = await page.locator('.stage-head .t-meta').first().innerText();
    if (!src.startsWith('Review')) fail(`${tag}: next day's first item is not a Review (${src})`);
    seen.maint = false;
    await playItem(page, tag, seen, 1);
    if (!seen.maint) fail(`${tag}: no Maintenance reveal captured`);
  }
  if (errors.length) fail(`run ${tag}: console: ${errors.join(' || ')}`);
  await ctx.close();
}

// Repair app keeps IndexedDB
console.log('== repair keeps IndexedDB');
{
  const { ctx, page, errors } = await newPage(VIEWPORTS[0], 'light');
  await page.goto(BASE + '#/settings');
  await page.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker.ready.then(() => true), null, { timeout: 15000 });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await settle(page);
  const putRow = () => new Promise((res, rej) => {
    const r = indexedDB.open('foundry');
    r.onsuccess = () => { const tx = r.result.transaction('machines', 'readwrite'); tx.objectStore('machines').put({ topicId: 'test.repair-row', status: 'built' }); tx.oncomplete = () => { r.result.close(); res(true); }; tx.onerror = rej; };
    r.onerror = rej;
  });
  await page.evaluate(putRow);
  const cachesBefore = await page.evaluate(async () => (await caches.keys()).length);
  const swBefore = await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length);
  await page.getByRole('button', { name: 'Repair app' }).click();
  await page.waitForEvent('load', { timeout: 10000 });
  await settle(page);
  const row = await page.evaluate(() => new Promise((res) => {
    const r = indexedDB.open('foundry');
    r.onsuccess = () => { const g = r.result.transaction('machines').objectStore('machines').get('test.repair-row'); g.onsuccess = () => { res(g.result ?? null); r.result.close(); }; };
  }));
  console.log(`  caches before=${cachesBefore} sw before=${swBefore}; row after repair:`, JSON.stringify(row));
  if (!row) fail('Repair app lost the IndexedDB test row');
  if (cachesBefore < 1 || swBefore < 1) fail('Service worker/cache never installed, so repair was not really exercised');
  if (errors.length) fail(`repair: console: ${errors.join(' || ')}`);
  await ctx.close();
}

await browser.close();
console.log(problems.length ? `\n${problems.length} problem(s)` : '\nAll browser checks passed.');
process.exit(problems.length ? 1 : 0);

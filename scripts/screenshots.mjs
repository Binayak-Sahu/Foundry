// Gate 6 + browser checks. Needs `npm run preview:pages` running (default http://localhost:4173/Foundry/).
// Usage: node scripts/screenshots.mjs [baseUrl]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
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

async function newPage(vp, theme) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, colorScheme: theme });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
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

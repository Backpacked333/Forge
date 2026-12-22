import {fileURLToPath} from 'node:url';
import {test, expect, openWorld} from './app.js';

const example = name => fileURLToPath(new URL('../../src/assets/examples/' + name, import.meta.url));
const tab = (page, name) => page.locator('#pxTabs').getByRole('button', {name, exact: true});

async function openLab(page) {
  await openWorld(page, 'cad');
  await expect(page.locator('#pxSide .pxFile')).toContainText('BM-110.step');
}

test('an uploaded STEP file is measured and routed', async ({page}) => {
  await openLab(page);
  await page.locator('#pxFile').setInputFiles(example('RX-5-base.step'));
  await expect(page.locator('#pxSide .pxFile')).toContainText('RX-5-base.step');
  await expect(page.locator('#pxSide .pxFile')).toContainText('Loaded file');
  await tab(page, 'Route').click();
  await expect(page.locator('#pxSide h2')).toHaveText('CNC milling');
});

test('an unreadable file is refused and keeps the current part', async ({page}) => {
  await openLab(page);
  await page.locator('#pxFile').setInputFiles({name: 'notes.step', mimeType: 'text/plain', buffer: Buffer.from('not a model')});
  await expect(page.locator('#pxHint')).toHaveText('Choose an uncompressed STEP or STP file.');
  await expect(page.locator('#pxSide .pxFile')).toContainText('BM-110.step');
});

for (const [choice, verdict] of [['Part defect', 'Quarantine'], ['Gauge error', 'Released']]) {
  test(`${choice.toLowerCase()} ends in ${verdict.toLowerCase()}`, async ({page}) => {
    await openLab(page);
    await tab(page, 'Inspect').click();
    await page.locator('#pxSide').getByRole('button', {name: choice}).click();
    await expect(tab(page, 'Ship')).toBeDisabled();
    // Inspect runs from 76 to 102 of 119 seconds. Seek past the repeat scan at 99.
    await page.locator('#pxRange').fill(String(Math.round(100 / 119 * 10000)));
    await expect(page.locator('#pxSide h2')).toHaveText(verdict);
    if (verdict === 'Released') await expect(tab(page, 'Ship')).toBeEnabled();
    else await expect(tab(page, 'Ship')).toBeDisabled();
  });
}

test('a CAD part takes its slots on the production floor', async ({page}) => {
  await openLab(page);
  await tab(page, 'Capacity').click();
  await expect(page.locator('#pxSide h2')).toContainText('wins the slot');
  const cell = (await page.locator('#pxSide h2').textContent()).slice(0, 3);
  await page.getByRole('button', {name: 'Follow it on the production floor'}).click();
  await expect(page.locator('header nav [aria-current=true]')).toHaveText('Live factory');
  await expect(page.locator('#pdSide h2')).toHaveText('Follow your part');
  await expect(page.locator('#pdSide')).toContainText('BM-110.step');
  await expect(page.locator('#pdSide .pdTag')).toContainText(cell);
  await expect(page.locator('.pdMini button')).toHaveCount(4);
  await page.locator('#pdSide').getByRole('button', {name: 'All halls'}).click();
  await expect(page.locator('#pdSide')).toContainText('Your part · BM-110.step');
  await page.locator('#pdSide').getByRole('button', {name: 'Your part'}).click();
  await page.locator('#pdSide').getByRole('button', {name: 'Back to CAD lab'}).click();
  await expect(page.locator('#pxSide h2')).toContainText('wins the slot');
});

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

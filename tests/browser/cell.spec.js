import {test, expect, openWorld} from './app.js';

const side = page => page.locator('#cellSide');
const seek = (page, minute) => page.locator('#cellSeek').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); }, minute);
const press = (page, name) => page.locator('#cell').getByRole('button', {name, exact: true}).click();

test('a night runs from order to result', async ({page}) => {
  await openWorld(page, 'cell');
  const ready = side(page).locator('.cellQuote div:first-child b'), first = await ready.textContent();
  await press(page, '4');
  await expect(ready).not.toHaveText(first);
  await page.locator('#cellQty').fill('80');
  await expect(side(page).locator('output')).toHaveText('80');
  await press(page, 'Start the night');
  await expect(side(page).locator('.cellClock')).toHaveText(/^17:0/);
  await expect(page.locator('#cellNames span')).toHaveCount(5);
  await seek(page, 1e5);
  await expect(side(page).locator('h2')).toHaveText(/^80 good parts by \d\d:\d\d$/);
  const download = page.waitForEvent('download');
  await press(page, 'Download readings');
  expect((await download).suggestedFilename()).toBe('overnight-readings.csv');
});

const nightAt22 = async page => {
  await openWorld(page, 'cell');
  await press(page, 'Start the night');
  await seek(page, 300);
  // The panel redraws with the next frame, which can be slow without a graphics card.
  await expect(side(page).locator('.cellClock')).toHaveText(/^22:/);
};

test('meddling moves the finish and leaves the past alone', async ({page}) => {
  await nightAt22(page);
  const count = await side(page).locator('.cellCount b').textContent();
  expect(Number(count)).toBeGreaterThan(0);
  await press(page, 'Break a cutter');
  await page.locator('#cellPlay').click();
  await expect(side(page)).toContainText('stops itself');
  await expect(side(page).locator('.cellShift')).toContainText('Finish moves');
  await expect(side(page).locator('.cellCount b')).toHaveText(count);
});

test('a changed design and a stopped correction show in the night', async ({page}) => {
  await nightAt22(page);
  await press(page, 'Change the design');
  await press(page, '0.5 mm larger');
  await expect(side(page)).toContainText('Version B arrives');
  await expect(page.locator('#cellLanes .recut').first()).toBeVisible();
  await press(page, 'Stop it correcting');
  await expect(side(page)).toContainText('Correction is off');
  await press(page, 'Decisions');
  await expect(side(page).locator('.cellLog button').first()).toBeVisible();
});

test('a part from the CAD view can be made overnight', async ({page}) => {
  await openWorld(page, 'cad');
  const name = 'Make a batch overnight';
  await page.getByRole('button', {name}).click();
  await expect(side(page).locator('h2')).toContainText('Order tonight.');
  await expect(side(page).locator('.cellFile b')).toHaveText(/\.st/);
  await expect(page.getByRole('button', {name: 'Start the night'})).toBeEnabled();
});

for (const [width, height] of [[1440, 810], [1200, 675], [390, 844]]) {
  test(`the order fits ${width} by ${height}`, async ({page}) => {
    await page.setViewportSize({width, height});
    await openWorld(page, 'cell');
    await page.locator('#cell').getByRole('button', {name: '4', exact: true}).click();
    await expect(page.getByRole('button', {name: 'Start the night'})).toBeInViewport({ratio: 1});
    const start = await page.getByRole('button', {name: 'Start the night'}).boundingBox(), bar = await page.locator('#cellBar').boundingBox();
    expect(start.y + start.height).toBeLessThanOrEqual(bar.y + 2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

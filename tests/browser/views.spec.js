import {test, expect, openWorld, contrast} from './app.js';

// Each deep link, the navigation tab it selects and the heading it shows.
const views = [
  ['story', 'Story', '#taleText h1', 'One order. Eight hours.'],
  ['', 'Story', '#taleText h1', 'One order. Eight hours.'],
  ['order', 'Order', '#svStory h1', '60 µm too small.'],
  ['factory', 'Order', '#svStory h1', 'The order fits.'],
  ['handoff', 'Order', '#svStory h1', 'Take custody.'],
  ['measure', 'Order', '#svStory h1', 'Check the stylus.'],
  ['rework', 'Order', '#svStory h1', 'Recut on C1.'],
  ['spring', 'Order', '#svStory h1', 'Open the jaws.'],
  ['bench', 'Order', '#svStory h1', 'Test under load.'],
  ['cad', 'Your part', '#pxSide h2', 'From CAD to part'],
  ['batch', 'Factory', '#pdSide h2', 'A rush order for robot wrists'],
  ['production', 'Factory', '#pdSide h2', 'A factory already at work'],
  ['surge', 'Factory', '#pdSide h2', 'WR-204 × 2,400'],
  ['explore', 'Factory', '#fTitle', 'Production floor'],
  ['flow', 'Factory', '#fTitle', 'Robot wrist'],
  ['aisle', 'Factory', '#fTitle', 'Inside the hall'],
  ['campus', 'Factory', '#fTitle', 'Nine connected halls'],
  ['cell', 'Factory', '#cellSide h2', 'Order tonight. Parts by morning.'],
  ['network', 'Factory', '#head', /./],
  ['tour', null, '#head', 'The factory that learns.']
];

for (const [hash, tab, selector, heading] of views) {
  test(`#${hash} opens and draws its scene`, async ({page}) => {
    await openWorld(page, hash);
    await expect(page.locator(selector)).toHaveText(heading);
    // The concept tour lives in the menu, so no tab is selected for it.
    await expect(page.locator('header nav [aria-current=true]')).toHaveText(tab ? [tab] : []);
    await expect.poll(() => contrast(page, '#scene')).toBeGreaterThan(40);
  });
}

test('the planning simulator opens and draws its scene', async ({page}) => {
  await page.goto('/planning/');
  await expect(page.getByRole('heading', {name: 'Camera adapter'})).toBeVisible();
  await expect(page.locator('#loading')).toBeHidden();
  await expect.poll(() => contrast(page, '#view')).toBeGreaterThan(40);
});

test('the factory tab switches between hall, campus and network', async ({page}) => {
  await openWorld(page, 'explore');
  const where = page.getByRole('group', {name: 'Factory view'});
  await where.getByRole('button', {name: 'Campus'}).click();
  await expect(page.locator('#pdSide h2')).toHaveText('A factory already at work');
  await where.getByRole('button', {name: 'Network'}).click();
  await expect(where.locator('[aria-current=true]')).toHaveText('Network');
  await where.getByRole('button', {name: 'Main hall'}).click();
  await expect(page.locator('#fTitle')).toHaveText('Production floor');
});

test('the order view fits a phone screen', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await openWorld(page, 'order');
  await expect(page.locator('#svStory h1')).toBeInViewport();
  await expect(page.getByRole('button', {name: 'Trace the fault'})).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

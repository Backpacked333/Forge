import {test, expect, openWorld, contrast} from './app.js';

// Each deep link, the navigation tab it selects and the heading it shows.
const views = [
  ['order', 'Order', '#svStory h1', '60 µm too small.'],
  ['factory', 'Order', '#svStory h1', 'The order fits.'],
  ['handoff', 'Order', '#svStory h1', 'Take custody.'],
  ['measure', 'Order', '#svStory h1', 'Check the stylus.'],
  ['rework', 'Order', '#svStory h1', 'Recut on C1.'],
  ['spring', 'Order', '#svStory h1', 'Open the jaws.'],
  ['bench', 'Order', '#svStory h1', 'Test under load.'],
  ['cad', 'CAD lab', '#pxSide h2', 'From CAD to part'],
  ['batch', 'Production', '#pdSide h2', 'A rush order for robot wrists'],
  ['production', 'Production', '#pdSide h2', 'A factory already at work'],
  ['surge', 'Production', '#pdSide h2', 'WR-204 × 2,400'],
  ['explore', 'Explore', '#fTitle', 'Production floor'],
  ['flow', 'Explore', '#fTitle', 'Robot wrist'],
  ['aisle', 'Explore', '#fTitle', 'Inside the hall'],
  ['campus', 'Explore', '#fTitle', 'Nine connected halls'],
  ['network', 'Network', '#head', /./],
  ['tour', 'Tour', '#head', 'The factory that learns.']
];

for (const [hash, tab, selector, heading] of views) {
  test(`#${hash} opens and draws its scene`, async ({page}) => {
    await openWorld(page, hash);
    await expect(page.locator(selector)).toHaveText(heading);
    await expect(page.locator('header nav [aria-current=true]')).toHaveText(tab);
    await expect.poll(() => contrast(page, '#scene')).toBeGreaterThan(40);
  });
}

test('the planning simulator opens and draws its scene', async ({page}) => {
  await page.goto('/planning/');
  await expect(page.getByRole('heading', {name: 'Camera adapter'})).toBeVisible();
  await expect(page.locator('#loading')).toBeHidden();
  await expect.poll(() => contrast(page, '#view')).toBeGreaterThan(40);
});

test('the order view fits a phone screen', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await openWorld(page, 'order');
  await expect(page.locator('#svStory h1')).toBeInViewport();
  await expect(page.getByRole('button', {name: 'Trace the fault'})).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

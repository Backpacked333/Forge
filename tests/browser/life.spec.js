import {test, expect, openWorld} from './app.js';

const life = page => page.locator('.lLife');
const day = (page, v) => life(page).locator('[data-life]').evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); }, v);
const count = (page, n) => life(page).locator('.lCounts > div').nth(n).locator('b');
const fits = page => page.evaluate(() => { const e = document.querySelector('#vision'); return e.scrollWidth - e.clientWidth; });

test('the valley shows life now beside life after', async ({page}) => {
  await openWorld(page, '');
  await page.getByRole('button', {name: 'See life before and after'}).click();
  await expect(life(page).locator('canvas')).toBeInViewport({ratio: .35});
  // It plays by itself once it is on screen, and stops when a day is chosen.
  await expect(life(page).getByRole('button', {name: 'Pause'})).toBeVisible();
  await day(page, 90);
  await expect(life(page).getByRole('button', {name: 'Live it again'})).toBeVisible();
  await expect(count(page, 1)).toHaveText(['225', '14']);
  await expect(count(page, 2)).toHaveText(['6', '28']);
  await expect(count(page, 3)).toHaveText(['29%', '100%']);
  await expect(life(page)).not.toHaveClass(/flat/);
  await day(page, 24);
  await expect(life(page).locator('.lTags .bad:visible')).toHaveCount(4);
  await life(page).getByRole('button', {name: 'Farm', exact: true}).click();
  await expect(life(page).locator('.lPair b')).toHaveText(['21 days standing still', '1 day standing still']);
  await life(page).getByRole('button', {name: 'Back to the whole valley'}).click();
  await expect(life(page).locator('.lHint')).toBeVisible();
});

test('each stage of FORGE reaches more of the valley', async ({page}) => {
  await openWorld(page, 'vision');
  await day(page, 90);
  await life(page).getByRole('button', {name: 'Hospital'}).click();
  for (const [name, lost] of [['Software', '134'], ['Cells', '118'], ['First factory', '69'], ['Everywhere', '14']]) {
    await life(page).locator('.lSeg').getByRole('button', {name}).click();
    await expect(count(page, 1).last()).toHaveText(lost);
    const story = life(page).locator('.lPair .after');
    if (name === 'Everywhere') await expect(story).toContainText('The nearest hall makes another one overnight');
    else await expect(story).toContainText('doesn’t reach the nurse in full yet');
  }
  // A first step can be seen at work in the valley.
  await page.locator('.rWedges article').nth(1).getByRole('button', {name: 'See it in the valley'}).click();
  await expect(life(page).locator('.lSide.after')).toContainText('With cells');
  await expect(life(page).locator('.lSide.after')).toBeInViewport();
});

test('someone who asked for less motion starts it by hand', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'});
  await openWorld(page, 'vision');
  await page.getByRole('button', {name: 'See life before and after'}).click();
  await expect(life(page).locator('canvas')).toBeInViewport({ratio: .35});
  await page.waitForTimeout(500);
  await expect(life(page).getByRole('button', {name: 'Carry on'})).toBeVisible();
});

test('the value follows its two sliders', async ({page}) => {
  await openWorld(page, 'vision');
  const sums = page.locator('[data-worth] b');
  await expect(sums).toHaveText(['$247,000 a year', '$15,000 a year']);
  await page.locator('[data-k=stops], .rSum input').last().evaluate(e => { e.value = 6; e.dispatchEvent(new Event('input', {bubbles: true})); });
  await expect(sums).toHaveText(['$494,000 a year', '$31,000 a year']);
});

test('every working model on the page opens', async ({page}) => {
  for (const [button, hash] of [['See it plan a part', 'part'], ['Rebuild a broken part', 'repair'], ['Run the overnight cell', 'cell'], ['Walk the main hall', 'explore'], ['Run the network', 'network']]) {
    await openWorld(page, 'vision');
    await page.locator('.rTry').getByRole('button', {name: button}).click();
    await expect(page, button).toHaveURL(new RegExp('#' + hash));
    if (['part', 'repair'].includes(hash)) {
      await page.getByRole('button', {name: 'Back to the vision'}).click();
      await expect(page.locator('#vPage')).toBeVisible();
    }
  }
});

test('the valley fits a phone', async ({page}) => {
  await page.setViewportSize({width: 390, height: 664});
  await openWorld(page, '');
  await expect(page.locator('.vCover h1')).toBeInViewport({ratio: 1});
  await expect(page.getByRole('button', {name: 'See life before and after'})).toBeInViewport({ratio: 1});
  await day(page, 24);
  await life(page).getByRole('button', {name: 'Wind turbines'}).click();
  await expect(life(page).locator('.lPair .now')).toBeVisible();
  expect(await fits(page)).toBeLessThanOrEqual(0);
});

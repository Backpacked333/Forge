import {readFileSync} from 'node:fs';
import {test, expect, openWorld} from './app.js';

const next = page => page.locator('#fPage [data-v=fixOn]');
const title = page => page.locator('#fPage h1');
const fits = page => page.evaluate(() => { const e = document.querySelector('#vision'); return e.scrollWidth - e.clientWidth; });

test('a broken part becomes a new one, step by step', async ({page}) => {
  await openWorld(page, '');
  await page.locator('.vCover').getByRole('button', {name: 'Fix a broken part'}).click();
  await expect(page).toHaveURL(/#repair$/);
  await expect(title(page)).toHaveText('A part breaks. Nobody makes it any more.');
  await next(page).click();
  await expect(title(page)).toBeFocused();
  await page.locator('.rPaper').getByRole('button', {name: /PIVOT BORE/}).click();
  await expect(page.locator('[data-v="size.B"]')).toHaveAttribute('aria-pressed', 'true');
  await next(page).click();
  await expect(page.locator('#fPage .dSums')).toContainText('9,000');
  await next(page).click();
  await expect(page.locator('.rKind h2')).toHaveText([/Broken off 4/, /Worn 1/, /Changed on purpose 1/, /Never written down 2/, /Still right 6/]);
  await next(page).click();
  await page.getByRole('button', {name: /Copy what arrived/}).click();
  await expect(page.locator('.rBad')).toContainText('The sheet allows 25.021');
  await page.getByRole('button', {name: /^Rebuild it/}).click();
  await page.getByRole('button', {name: /Go back to 6 mm/}).click();
  await expect(page.locator('.rFrom')).not.toContainText('from the owner');
  await page.getByRole('button', {name: /Keep 8\.5 mm/}).click();
  await expect(page.locator('.rFrom')).toContainText('from the owner');
  await next(page).click();
  await expect(page.locator('#fPage .dSums')).toContainText('$');
  await next(page).click();
  await expect(page.locator('[data-score]')).toHaveText('12 of 12 sizes are inside their limits.', {timeout: 20_000});
  // Leaving in the middle of a measuring round must not upset the next step.
  await page.locator('[data-v="fix.6"]').click();
  await next(page).click();
  await expect(title(page)).toHaveText('Back in the post, with its paperwork.');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', {name: 'Download the new sheet'}).click()]);
  expect(file.suggestedFilename()).toBe('PK-207 rev C.txt');
  expect(readFileSync(await file.path(), 'utf8')).toContain('WAS 6.00');
  await expect(page.locator('#fPage')).not.toHaveClass(/flat/);
});

test('the damage a visitor chooses changes what is found', async ({page}) => {
  await openWorld(page, 'repair');
  await page.locator('[data-fixr=worn]').fill('0');
  await expect(page.locator('[data-out=worn]')).toHaveText('None');
  await page.waitForTimeout(900);
  await page.locator('[data-v="fix.3"]').click();
  await expect(page.locator('.rKind h2')).toHaveText([/Broken off 4/, /Changed on purpose 1/, /Never written down 2/, /Still right 7/]);
});

test('the rebuilt arm opens in the planner, and Back returns to the repair', async ({page}) => {
  await openWorld(page, 'repair');
  await page.locator('[data-v="fix.5"]').click();
  await page.getByRole('button', {name: 'Open the new arm in the planner'}).click();
  await expect(page.locator('#dPage .dFile')).toHaveText(/^PK-207 rebuilt\.stl/);
  await page.goBack();
  await expect(title(page)).toHaveText('Cut one, from solid metal.');
});

test('the repair demo fits a phone', async ({page}) => {
  await page.setViewportSize({width: 390, height: 664});
  await openWorld(page, 'repair');
  for (let i = 0; i < 8; i++) {
    await page.locator(`[data-v="fix.${i}"]`).click();
    await expect(title(page)).toBeInViewport({ratio: 1});
    await expect(next(page)).toBeInViewport({ratio: 1});
    expect(await fits(page)).toBeLessThanOrEqual(0);
  }
});

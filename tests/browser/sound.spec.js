import {test, expect, openWorld} from './app.js';

test.use({launchOptions: {args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']}});

test('the guide speaks about what is on screen and goes deeper on request', async ({page}) => {
  const files = [];
  page.on('response', r => { const m = r.url().match(/assets\/(sound|voice)\/(.+)\.mp3$/); if (m) files.push(m.slice(1)); });
  await openWorld(page, 'surge');
  const line = page.locator('#transcript11');
  await page.locator('#sound').click();
  await expect(page.locator('#now11')).toHaveText('Narrating');
  const first = await line.textContent();
  expect(first.length).toBeGreaterThan(40);
  await page.locator('#mixer11').click();
  await page.locator('#more12').click();
  await expect(line).not.toHaveText(first);
  await expect(page.locator('#now11')).toHaveText('Narrating');
  // Selecting a hall moves the guide to that hall.
  const deeper = await line.textContent();
  await page.locator('#xMix').click();
  await page.locator('[data-hall="0"]').click();
  await expect(line).not.toHaveText(deeper);
  await page.locator('#mixer11').click();
  await page.locator('#phones12').click();
  await expect(page.locator('#phones12')).toHaveAttribute('aria-pressed', 'true');
  expect(files.filter(f => f[0] === 'sound').length).toBeGreaterThan(20);
  expect(files.filter(f => f[0] === 'voice').length).toBeGreaterThan(1);
});

test('the guide starts with the opening line and follows the loop', async ({page}) => {
  await openWorld(page, '');
  const line = page.locator('#transcript11');
  await page.locator('#sound').click();
  await expect(line).toContainText('three in the morning');
  await page.locator('#vision [data-v="to.loop"]').click();
  await expect(line).toContainText('Start with the file');
  // The page is still gliding there, and a real click would make the test scroll it somewhere else.
  await page.locator('#vision [data-v="step.2"]').dispatchEvent('click');
  await expect(line).toContainText('The plan needs the top open');
  await page.locator('#phaseTab').click();
  await page.locator('#pPage').getByRole('tab', {name: 'Factory'}).click();
  await expect(line).toContainText('Here we own everything');
});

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

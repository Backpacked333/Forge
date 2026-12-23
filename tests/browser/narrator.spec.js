import {test, expect, openWorld} from './app.js';

const status = page => page.locator('#now11');
const seconds = async page => {
  const [m, s] = (await page.locator('#duration11').textContent()).split(' / ')[0].split(':').map(Number);
  return m * 60 + s;
};

test.use({viewport: {width: 480, height: 320}});

test('the narrator starts, stops and holds with the step on screen', async ({page}) => {
  await openWorld(page, 'walk/scan');
  await page.locator('#walkPlay').dispatchEvent('click');
  await page.locator('#listen11 button').first().dispatchEvent('click');
  await expect(status(page)).toHaveText('Narrating');
  await expect.poll(() => seconds(page)).toBeGreaterThan(3);
  // The same step again is the same line again, from its first word.
  await page.evaluate(() => {
    const steps = [...document.querySelectorAll('#walk .walkPart > div button')];
    steps.find(b => b.getAttribute('aria-current') === 'true').click();
  });
  await expect.poll(() => seconds(page)).toBeLessThan(3);
  await expect(status(page)).toHaveText('Narrating');
  // Pausing the step holds the line where it is.
  await page.locator('#walkPlay').dispatchEvent('click');
  await expect(status(page)).toHaveText('Paused');
  const held = await seconds(page);
  // Settings opened while the step is running hold it too, and closing them carries on.
  await page.locator('#walkPlay').dispatchEvent('click');
  await expect(status(page)).toHaveText('Narrating');
  await page.locator('#more').dispatchEvent('click');
  await expect(page.locator('#panel')).toBeVisible();
  await expect(status(page)).toHaveText('Paused');
  const waiting = await seconds(page);
  expect(waiting).toBeGreaterThanOrEqual(held);
  await page.keyboard.press('Escape');
  await expect(status(page)).toHaveText('Narrating');
  expect(await seconds(page)).toBeGreaterThanOrEqual(waiting);
});

test('sound stays on when the walkthrough starts, and a paused step can still be heard', async ({page}) => {
  await openWorld(page, 'walk');
  // Sound that is already on stays on, whichever button starts the walkthrough.
  await page.locator('#listen11 button').first().dispatchEvent('click');
  await page.locator('#walkPlay').dispatchEvent('click');
  await expect(status(page)).toHaveText('Narrating');
  await page.locator('#walkPlay').dispatchEvent('click');
  // The first line is short, so on a slow machine it may already be over.
  await expect(status(page)).toHaveText(/Paused|Complete/);
  await page.locator('#again11').dispatchEvent('click');
  await expect(status(page)).toHaveText('Narrating');
  expect(await page.evaluate(() => document.getElementById('walk').state.playing)).toBe(false);
});

test('a page picks up the line it shares with a step, and the step starts it again', async ({page}) => {
  await openWorld(page, 'walk/seats');
  await page.locator('#walkPlay').dispatchEvent('click');
  await page.locator('#listen11 button').first().dispatchEvent('click');
  await expect.poll(() => seconds(page)).toBeGreaterThan(1);
  await page.locator('#walkPlay').dispatchEvent('click');
  await expect(status(page)).toHaveText('Paused');
  // The page about the team uses the same recording, and has no pause button of its own.
  await page.locator('#walkText').getByRole('button', {name: 'Read about each role'}).dispatchEvent('click');
  await expect(status(page)).toHaveText('Narrating');
  await expect.poll(() => seconds(page)).toBeGreaterThan(4);
  await page.locator('#frontBack').dispatchEvent('click');
  await expect.poll(() => seconds(page)).toBeLessThan(4);
  await expect(status(page)).toHaveText('Narrating');
});

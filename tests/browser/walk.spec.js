import {test, expect, openWorld, contrast} from './app.js';
import {parts, steps} from '../../src/walk16.js';

const heading = page => page.locator('#walkText h1');
const step = (page, key) => page.locator('#walkMap').getByRole('button', {name: `Step ${steps.findIndex(b => b.key === key) + 1}:`});
const words = key => steps.find(b => b.key === key).title;
const state = page => page.evaluate(() => { const {n, pick, playing, result} = document.getElementById('walk').state; return {n, pick, playing, say: result?.say}; });
// Buttons share a small window with the text, so press them directly.
const press = (page, name) => page.locator('#walkText').getByRole('button', {name}).dispatchEvent('click');

test.use({viewport: {width: 960, height: 600}});

test.describe('steps', () => {
  test.use({viewport: {width: 480, height: 320}});
  for (const [part, [name]] of parts.entries()) {
    test(`every step in "${name}" opens, draws and answers`, async ({page}) => {
      const own = steps.filter(b => b.part === part);
      await openWorld(page, 'walk/' + own[0].key);
      for (const b of own) {
        await step(page, b.key).dispatchEvent('click');
        await expect(heading(page)).toHaveText(b.title);
        await expect(step(page, b.key)).toHaveAttribute('aria-current', 'true');
        await expect.poll(() => contrast(page, '#scene')).toBeGreaterThan(30);
        if (!b.choice) continue;
        for (const button of await page.locator('#walkText .walkTry button').all()) {
          await button.dispatchEvent('click');
          await expect(button).toHaveAttribute('aria-pressed', 'true');
          await expect.poll(async () => (await state(page)).say, {timeout: 20000}).toBeTruthy();
          await expect(page.locator('#walkText .walkSaid')).toHaveText((await state(page)).say);
        }
      }
    });
  }
});

test('playing moves the factory clock, and a closer look pauses it', async ({page}) => {
  await openWorld(page, 'walk');
  await expect(heading(page)).toHaveText('See how it would work.');
  await page.getByRole('button', {name: 'Start silently'}).click();
  await expect(heading(page)).toHaveText(words('stuck'));
  await expect(page.locator('#walkClock b')).toHaveText(/^14:0\d$/);
  const bar = step(page, 'stuck').locator('i');
  await expect.poll(() => bar.evaluate(e => parseFloat(e.style.width))).toBeGreaterThan(1);
  await press(page, 'How it works');
  await expect(page.locator('#walkText')).toContainText('What can go wrong');
  expect((await state(page)).playing).toBe(false);
  await press(page, 'Back');
  expect((await state(page)).playing).toBe(true);
  await page.locator('#walkText .walkNext').dispatchEvent('click');
  await expect(heading(page)).toHaveText(words('gap'));
});

test('taking over a step opens the simulator and comes back to the same step', async ({page}) => {
  await openWorld(page, 'walk/scan');
  await expect(page.locator('#walkClock b')).toHaveText(/^19:4\d$/);
  await press(page, 'Inspect each touch');
  await expect(page.locator('#svStory h1')).toBeVisible();
  await expect(page.locator('#walk')).toBeHidden();
  await page.getByRole('button', {name: 'Back to the walkthrough'}).click();
  await expect(heading(page)).toHaveText(words('scan'));
});

test('a choice never leaks into the rest of the order', async ({page}) => {
  await openWorld(page, 'walk/decide');
  await press(page, 'Too big');
  await expect(page.locator('#walkText .walkSaid')).toContainText('Metal can’t be put back');
  await step(page, 'recut').dispatchEvent('click');
  await expect(heading(page)).toHaveText(words('recut'));
  await press(page, 'C1');
  await expect(page.locator('#walkText dl')).toContainText('48 of 48');
});

test('the walkthrough and the simulators leave each other as they were', async ({page}) => {
  await openWorld(page, 'walk/network');
  await press(page, 'Change the demand');
  await page.locator('#outage').dispatchEvent('click');
  await expect(page.locator('#outage')).toHaveText('Restore Austin');
  await page.getByRole('button', {name: 'Back to the walkthrough'}).click();
  await expect(heading(page)).toHaveText(words('network'));
  await expect(page.locator('#pins')).toContainText('350');
  await expect(page.locator('#pins')).not.toContainText('Offline');
  // The hundred imagined halls belong to the walkthrough only.
  await step(page, 'beyond').dispatchEvent('click');
  await expect(heading(page)).toHaveText(words('beyond'));
  await expect(page.locator('#pins')).toBeEmpty();
  await press(page, 'See the three phases');
  await expect(page.locator('.vNav [aria-current=true]')).toHaveText('What follows');
  await page.goto('/#network');
  await expect(page.locator('#pins')).toContainText('Phoenix');
});

test('Escape and the cell’s own page do what a visitor expects', async ({page}) => {
  await openWorld(page, 'walk/stuck');
  await page.keyboard.press('Escape');
  await expect(heading(page)).toHaveText(words('stuck'));
  await step(page, 'cell').dispatchEvent('click');
  await press(page, 'Stop correcting');
  await expect(page.locator('#walkText .walkSaid')).toContainText('sizes drift');
  await press(page, 'Plan your own night');
  await expect(page.locator('#cellSide h2')).toHaveText('Order tonight. Parts by morning.');
});

test('the walkthrough narrates the step on screen', async ({page}) => {
  await openWorld(page, 'walk');
  await page.getByRole('button', {name: 'Start with sound'}).click();
  await expect(page.locator('#now11')).toHaveText('Narrating');
  await expect(page.locator('#transcript11')).toContainText('It is two in the afternoon.');
  await step(page, 'scan').dispatchEvent('click');
  await expect(page.locator('#transcript11')).toContainText('The probe touches the bore 16 times');
});

test('the Vision page starts the walkthrough, and the end leads back to the plan', async ({page}) => {
  await page.goto('/');
  await page.getByRole('button', {name: 'Start the walkthrough'}).click();
  await expect(heading(page)).toHaveText('See how it would work.');
  await expect(page.locator('header nav [aria-current=true]')).toHaveText('Walkthrough');
  await step(page, 'seats').dispatchEvent('click');
  await press(page, 'Read the plan');
  await expect(page.locator('header nav [aria-current=true]')).toHaveText('Vision');
});

test('the walkthrough fits a phone screen', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await openWorld(page, 'walk');
  await expect(page.getByRole('button', {name: 'Start with sound'})).toBeInViewport();
  for (const key of ['scan', 'cell', 'pick', 'seats']) {
    await step(page, key).dispatchEvent('click');
    await expect(heading(page)).toHaveText(words(key));
    await expect(heading(page)).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  }
});

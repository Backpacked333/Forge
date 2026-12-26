import {test, expect, openWorld, contrast} from './app.js';
import {steps} from '../../src/walk16.js';

const heading = page => page.locator('#walkText h1');
const step = (page, key) => page.locator('#walkMap').getByRole('button', {name: `Step ${steps.findIndex(b => b.key === key) + 1}:`});
const words = key => steps.find(b => b.key === key).title;
const state = page => page.evaluate(() => { const {n, pick, playing, result} = document.getElementById('walk').state; return {n, pick, playing, say: result?.say}; });
// Buttons share a small window with the text, so press them directly.
const press = (page, name) => page.locator('#walkText').getByRole('button', {name}).dispatchEvent('click');

test.use({viewport: {width: 960, height: 600}});

test.describe('steps', () => {
  test.use({viewport: {width: 480, height: 320}});
  // One step per test. A slow runner takes a minute just to open the hall or the cell,
  // so a whole part in one test ran out of time.
  for (const b of steps) {
    test(`step "${b.key}" opens, draws and answers`, async ({page}) => {
      await openWorld(page, 'walk/' + b.key);
      await step(page, b.key).dispatchEvent('click');
      await expect(heading(page)).toHaveText(b.title);
      await expect(step(page, b.key)).toHaveAttribute('aria-current', 'true');
      await expect.poll(() => contrast(page, '#scene')).toBeGreaterThan(30);
      if (!b.choice) return;
      for (const button of await page.locator('#walkText .walkTry button').all()) {
        await button.dispatchEvent('click');
        await expect(button).toHaveAttribute('aria-pressed', 'true');
        await expect.poll(async () => (await state(page)).say).toBeTruthy();
        await expect(page.locator('#walkText .walkSaid')).toHaveText((await state(page)).say);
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
  await press(page, 'See the road there');
  await expect(page.locator('.vNav [aria-current=true]')).toHaveText('The road');
  await page.goto('/#network');
  await expect(page.locator('#pins')).toContainText('Phoenix');
});

test.describe('what a visitor set up', () => {
  test.use({viewport: {width: 480, height: 320}});

  test('their network waits while the walkthrough runs', async ({page}) => {
    await openWorld(page, 'network');
    await page.locator('#size').dispatchEvent('click');
    await page.locator('#qty').evaluate(e => { e.value = 1300; e.dispatchEvent(new Event('input', {bubbles: true})); });
    await page.locator('#close').dispatchEvent('click');
    await expect(page.locator('#story')).toContainText('1,300');
    await page.locator('#walkTab').dispatchEvent('click');
    await step(page, 'network').dispatchEvent('click');
    await press(page, 'Austin goes dark');
    await expect(page.locator('#pins')).toContainText('Offline');
    await expect(page.locator('#pins')).toContainText('500');
    await page.evaluate(() => document.getElementById('network').click());
    await expect(page.locator('#outage')).toHaveText('Take Austin offline');
    await expect(page.locator('#story')).toContainText('1,300');
  });

  test('a machine stopped in the walkthrough is running again in the hall', async ({page}) => {
    await openWorld(page, 'walk/factory');
    await press(page, 'Stop a machine');
    await expect(page.locator('#walkText .walkSaid')).toContainText('takes its work');
    await page.evaluate(() => document.getElementById('explore').click());
    await expect(page.locator('#fStress')).toHaveText('Disable machine');
    await expect(page.locator('#fCopy')).toBeEmpty();
  });

  test('their night is still there after the walkthrough borrows the cell', async ({page}) => {
    await openWorld(page, 'cell');
    const two = page.locator('[data-cell="mills.2"]');
    await two.dispatchEvent('click');
    await expect(two).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#walkTab').dispatchEvent('click');
    await step(page, 'cell').dispatchEvent('click');
    await expect(page.locator('#cellNames')).toContainText('Mill 3');
    await press(page, 'Break a cutter');
    await expect(page.locator('#walkText .walkSaid')).toContainText('The rest of the cell takes over');
    await press(page, 'Plan your own night');
    await expect(page.locator('#cellSide h2')).toHaveText('Order tonight. Parts by morning.');
    await expect(two).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#cellNames')).not.toContainText('Mill 3');
  });
});

// These read words, not pictures, so a small window saves a slow runner minutes.
test.describe('words', () => {
  test.use({viewport: {width: 480, height: 320}});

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
    await page.locator('.vCover').getByRole('button', {name: 'Start the walkthrough'}).click();
    await expect(heading(page)).toHaveText('See how it would work.');
    await expect(page.locator('header nav [aria-current=true]')).toHaveText('Walkthrough');
    await step(page, 'seats').dispatchEvent('click');
    // Someone who has reached the end still comes back to the last step, not to the cover.
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#walkPlay')).toHaveAttribute('aria-label', 'Start again');
    await press(page, 'Read the plan');
    await expect(page.locator('header nav [aria-current=true]')).toHaveText('Vision');
    await page.getByRole('button', {name: 'Back to the walkthrough'}).click();
    await expect(heading(page)).toHaveText(words('seats'));
  });
});

// The strip of the concept tour holds 14 small pictures. They come one to a frame.
const previews = page => page.evaluate(() => [...document.querySelectorAll('#film canvas')]
  .filter(c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(Boolean)).length);

test('the previews of the concept tour are drawn on the tour', async ({page}) => {
  await openWorld(page, 'tour');
  await expect.poll(() => previews(page)).toBeGreaterThan(2);
});

test('the previews of the concept tour are never drawn behind another view', async ({page}) => {
  await openWorld(page, 'walk/scan');
  await page.locator('#walkPlay').dispatchEvent('click');
  await page.waitForFunction(() => document.getElementById('walk').state.u > .03);
  expect(await previews(page)).toBe(0);
  await page.evaluate(() => { location.hash = '#network'; });
  await expect(page.locator('#outage')).toBeVisible();
  await page.evaluate(() => new Promise(done => { let n = 6; (function next() { n-- ? requestAnimationFrame(next) : done(); })(); }));
  expect(await previews(page)).toBe(0);
});

for (const keys of [['scan', 'cell'], ['pick', 'seats']]) {
  test(`the walkthrough fits a phone screen: ${keys.join(' and ')}`, async ({page}) => {
    await page.setViewportSize({width: 390, height: 844});
    await openWorld(page, 'walk');
    await expect(page.getByRole('button', {name: 'Start with sound'})).toBeInViewport();
    for (const key of keys) {
      await step(page, key).dispatchEvent('click');
      await expect(heading(page)).toHaveText(words(key));
      await expect(heading(page)).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    }
  });
}

import {test, expect, openWorld} from './app.js';
import {acts, beats} from '../../src/story13.js';

const heading = page => page.locator('#taleText h1');
const scene = (page, key) => page.locator('#taleMap').getByRole('button', {name: `Scene ${beats.findIndex(b => b.key === key) + 1}:`});
const words = key => beats.find(b => b.key === key).title.replace('<br>', ' ').replace(/\s+/g, ' ');
const play = page => page.locator('#talePlay');

// Long software-rendered scenes. A small window keeps them quick.
test.use({viewport: {width: 960, height: 600}});

test.describe('scenes', () => {
  test.use({viewport: {width: 480, height: 320}});
  for (const [act, [, name]] of acts.entries()) {
    test(`every scene in "${name}" opens`, async ({page}) => {
      await openWorld(page, 'story');
      for (const {key} of beats.filter(b => b.act === act)) {
        // Buttons share the small window with the text, so click them directly.
        await scene(page, key).dispatchEvent('click');
        await expect(heading(page)).toHaveText(words(key));
        await expect(scene(page, key)).toHaveAttribute('aria-current', 'true');
      }
      if (act < acts.length - 1) return;
      await page.locator('#taleKeys [data-tale=next]').dispatchEvent('click');
      await expect(heading(page)).toHaveText('That was one order.');
      await page.getByRole('button', {name: 'Try your own part'}).dispatchEvent('click');
      await expect(page.locator('#pxSide h2')).toHaveText('From CAD to part');
    });
  }
});

test('playing moves the factory clock and the deeper layer pauses it', async ({page}) => {
  await openWorld(page, 'story');
  await page.getByRole('button', {name: 'Play silently'}).click();
  await expect(heading(page)).toHaveText(words('call'));
  const bar = scene(page, 'call').locator('i');
  await expect.poll(() => bar.evaluate(e => parseFloat(e.style.width))).toBeGreaterThan(1);
  await page.getByRole('button', {name: 'How it works'}).click();
  await expect(page.locator('#taleText')).toContainText('What could go wrong');
  await expect(play(page)).toHaveAttribute('aria-label', 'Play story');
  await page.getByRole('button', {name: 'Back to the story'}).click();
  await expect(play(page)).toHaveAttribute('aria-label', 'Pause story');
});

test('taking over a scene opens the live view and the story keeps its place', async ({page}) => {
  await openWorld(page, 'story');
  await scene(page, 'scan').click();
  await expect(page.locator('#taleClock b')).toHaveText(/^19:4\d$/);
  await page.locator('#taleText [data-tale=take]').click();
  await expect(page.locator('#svStory h1')).toBeVisible();
  await expect(page.locator('header nav [aria-current=true]')).toHaveText('Order');
  await expect(page.locator('#tale')).toBeHidden();
  await page.locator('#taleBack').click();
  await expect(heading(page)).toHaveText(words('scan'));
});

test('the story narrates the scene on screen', async ({page}) => {
  await openWorld(page, 'story');
  await page.getByRole('button', {name: 'Play with sound'}).click();
  await expect(page.locator('#now11')).toHaveText('Narrating');
  await expect(page.locator('#transcript11')).toHaveText(beats[0].text);
  await scene(page, 'scan').click();
  await expect(page.locator('#transcript11')).toHaveText(beats.find(b => b.key === 'scan').text);
});

test('the story fits a phone screen', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await openWorld(page, 'story');
  await expect(page.getByRole('button', {name: 'Play with sound'})).toBeInViewport();
  await scene(page, 'scan').click();
  await expect(page.getByRole('button', {name: 'How it works'})).toBeInViewport();
  await expect(page.locator('header nav').getByRole('button', {name: 'Your part'})).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

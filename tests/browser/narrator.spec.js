import {test, expect, openWorld} from './app.js';

const status = page => page.locator('#now11');
const click = (page, selector) => page.locator(selector).first().dispatchEvent('click');
const listen = '#listen11 button', play = '#walkPlay', here = '#walk .walkPart > div button[aria-current=true]';

// A line lasts about fifteen seconds, and on a slow machine one question to the page
// can take longer than that. So these watch the narrator from inside the page and
// press the button on the very frame the line gets there.
//   at least: wait for the line to be spoken at this second or later, then press.
//   below:    wait for it to be spoken again from before this second.
const speaking = (page, {least = 0, below = Infinity, press = ''} = {}) => page.evaluate(o => new Promise((done, fail) => {
  const end = performance.now() + 90_000, text = id => document.getElementById(id).textContent;
  const look = () => {
    const [m, s] = text('duration11').split(' / ')[0].split(':').map(Number), at = m * 60 + s;
    if (text('now11') === 'Narrating' && at >= o.least && at < (o.below ?? Infinity)) {
      if (o.press) document.querySelector(o.press).click();
      return done(at);
    }
    if (performance.now() > end) return fail(Error(`Narrator: ${text('now11')} ${text('duration11')}, wanted ${JSON.stringify(o)}`));
    requestAnimationFrame(look);
  };
  look();
}), {least, below: below === Infinity ? null : below, press});
const seconds = async page => Number((await page.locator('#duration11').textContent()).split(' / ')[0].split(':')[1]);

test.use({viewport: {width: 480, height: 320}});

test('the narrator starts, stops and holds with the step on screen', async ({page}) => {
  await openWorld(page, 'walk/scan');
  await click(page, play);
  await click(page, listen);
  // The same step again is the same line again, from its first word.
  await speaking(page, {least: 3, press: here});
  await speaking(page, {below: 3});
  // Pausing the step holds the line where it is.
  await speaking(page, {least: 2, press: play});
  await expect(status(page)).toHaveText('Paused');
  const held = await seconds(page);
  expect(held).toBeGreaterThanOrEqual(2);
  // Settings opened while the step is running hold it too, and closing them carries on.
  await click(page, play);
  expect(await speaking(page, {press: '#more'})).toBeGreaterThanOrEqual(held);
  await expect(page.locator('#panel')).toBeVisible();
  await expect(status(page)).toHaveText('Paused');
  const waiting = await seconds(page);
  expect(waiting).toBeGreaterThanOrEqual(held);
  await page.keyboard.press('Escape');
  expect(await speaking(page)).toBeGreaterThanOrEqual(waiting);
});

test('sound stays on when the walkthrough starts, and a paused step can still be heard', async ({page}) => {
  await openWorld(page, 'walk');
  // Sound that is already on stays on, whichever button starts the walkthrough.
  await click(page, listen);
  await click(page, play);
  await speaking(page, {least: 1, press: play});
  await expect(status(page)).toHaveText('Paused');
  await click(page, '#again11');
  await speaking(page);
  expect(await page.evaluate(() => document.getElementById('walk').state.playing)).toBe(false);
});

test('a page picks up the line it shares with a step, and the step starts it again', async ({page}) => {
  await openWorld(page, 'walk/seats');
  await click(page, play);
  await click(page, listen);
  await speaking(page, {least: 2, press: play});
  await expect(status(page)).toHaveText('Paused');
  // The page about the team uses the same recording, and has no pause button of its own.
  await page.locator('#walkText').getByRole('button', {name: 'Read about each role'}).dispatchEvent('click');
  await speaking(page, {least: 4, press: '#frontBack'});
  await speaking(page, {below: 4});
});

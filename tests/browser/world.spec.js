import {test, expect} from './app.js';

// The 3D world is a page of its own. ?still lets a test move time by hand.
const open = async (page, id) => {
  await page.goto(`/world/?still&scene=${id}`);
  await page.waitForFunction(() => window.forge?.ready);
  expect(await page.evaluate(() => window.forge.id)).toBe(id);
};
const step = (page, frames) => page.evaluate(n => window.forge.step(n), frames);
// How much the picture varies. A black or empty canvas scores close to nothing.
const contrast = page => page.evaluate(() => {
  window.forge.step(1);
  const from = document.getElementById('world'), c = document.createElement('canvas');
  c.width = 96; c.height = 54;
  const g = c.getContext('2d'); g.drawImage(from, 0, 0, 96, 54);
  const d = g.getImageData(0, 0, 96, 54).data, v = [];
  for (let i = 0; i < d.length; i += 4) v.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11);
  v.sort((a, b) => a - b);
  return v[Math.floor(v.length * .98)] - v[Math.floor(v.length * .02)];
});

const scenes = ['ridge', 'weeks', 'read', 'hold', 'cut', 'check', 'night', 'turn', 'doors', 'software', 'cells', 'hall', 'near', 'copy', 'moon'];
for (const id of scenes) {
  test(`the world opens on ${id} and draws it`, async ({page}) => {
    await open(page, id);
    await step(page, 30);
    expect(await contrast(page)).toBeGreaterThan(id === 'ridge' ? 12 : 30);
    // Some scenes open on a silent beat, but nobody should wait five seconds for words.
    for (let i = 0; i < 6 && !(await page.locator('#line').textContent()); i++) await step(page, 15);
    await expect(page.locator('#line')).not.toBeEmpty({timeout: 1000});
    // The same acts have to be there for a keyboard.
    expect(await page.locator('#hands input, #hands button').count()).toBeGreaterThan(0);
    // The back of the card explains the scene.
    await page.locator('#turnCard').click();
    await expect(page.locator('#card .face')).toContainText('How it works');
    await expect(page.locator('#card .face')).toContainText("What's hard");
    await expect(page.locator('#card .face')).toContainText("What it's worth");
  });
}

test('turning the dial by hand takes the cutter from screaming to quiet', async ({page}) => {
  await open(page, 'cut');
  await page.evaluate(() => { window.forge.s.begin(); window.forge.eye.cut(window.forge.s.shots.seat); });
  await step(page, 100);
  const want = () => page.evaluate(() => window.forge.s.st.want), before = await want();
  const box = page.viewportSize(), x = box.width * .69, y = box.height * .17;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 80, y, {steps: 5});
  await page.mouse.up();
  expect(await want()).toBeGreaterThan(before);
  await page.locator('#c-speed').evaluate(e => { e.value = 11900; e.dispatchEvent(new Event('input', {bubbles: true})); });
  await step(page, 90);
  await expect(page.locator('#rows')).toContainText('Quiet');
  await page.locator('#turnCard').click();
  await expect(page.locator('#card .face')).toContainText('Cut quietly');
});

test('breaking a cutter at night moves the finish time and shows which mill stopped', async ({page}) => {
  await open(page, 'night');
  await page.evaluate(() => window.forge.eye.cut?.(window.forge.s.shots.cell));
  await expect(page.locator('#rows')).toContainText('05:53');
  // A mill has to be cutting before its cutter can break.
  const words = async () => await page.locator('#line').textContent() + ' ' + await page.locator('#hint').textContent();
  for (let i = 0; i < 12 && !/breaks a cutter/.test(await words()); i++) {
    await page.getByRole('button', {name: 'Break a cutter'}).click();
    await step(page, 30);
  }
  // It stops itself first, then the plan moves its work to the other mills.
  for (let i = 0; i < 12 && !/not 05:53/.test(await words()); i++) await step(page, 30);
  await expect(page.locator('#hint')).toContainText('not 05:53');
  await expect(page.locator('#rows')).not.toContainText('05:53');
  await expect(page.locator('#rows')).toContainText('of 50');
});

test('a slider stays under the finger while the buttons beside it change', async ({page}) => {
  await open(page, 'weeks');
  await step(page, 60);
  const day = page.locator('#c-day'), box = await day.boundingBox(), y = box.y + box.height / 2;
  await day.evaluate(e => { window.held = e; });
  await page.mouse.move(box.x + 12, y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) {
    await page.mouse.move(box.x + 12 + (box.width - 24) * .9 * i / 6, y);
    await step(page, 3);
    await page.waitForTimeout(130);
  }
  const end = await day.evaluate(e => ({same: e === window.held, at: (e.value - e.min) / (e.max - e.min)}));
  await page.mouse.up();
  expect(end.same).toBe(true);
  expect(end.at).toBeGreaterThan(.75);
});

test('Next and Back walk the scenes in order', async ({page}) => {
  await open(page, 'hold');
  await page.locator('#next').click();
  await expect.poll(() => page.evaluate(() => window.forge.id)).toBe('cut');
  await page.locator('#back').click();
  await expect.poll(() => page.evaluate(() => window.forge.id)).toBe('hold');
});

test('the landing page leads into the world, and the world leads back', async ({page}) => {
  await page.goto('/');
  await expect(page.getByRole('link', {name: 'Start the walkthrough'})).toHaveAttribute('href', 'world/');
  await expect(page.locator('#worldTab')).toHaveAttribute('href', 'world/');
  await page.goto('/world/?still&scene=cut');
  await expect(page.locator('.brand')).toHaveAttribute('href', '../');
});

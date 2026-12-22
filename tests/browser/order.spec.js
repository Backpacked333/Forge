import {test, expect, openWorld} from './app.js';

// The scenes a visitor should see, in order. These lists are written out so a
// change to the story, or a way around an inspection, has to be deliberate.
const intro = ['order', 'design', 'stock', 'floor', 'outage', 'cut', 'unload', 'clean', 'deliver'];
const measure = ['master', 'align', 'scan', 'cross', 'decide'];
const recut = ['routing', 'back', 'locate', 'recut', 'verify'];
const reseat = ['wash2', 'clean2', 'seat2'];
const retest = ['master2', 'datum2', 'scan2', 'verdict'];
const release = ['fit', 'assembly', 'bench', 'ship'];

// A replacement body finishes its lot at 22:04, so six drives miss the 22:00 truck.
const faults = {
  small: ['48 of 48 on time.', ...measure, ...recut, 'spring', ...reseat, ...retest, ...release],
  drift: ['48 of 48 on time.', ...measure, ...retest, ...release],
  large: ['42 of 48 on time.', ...measure, 'routing', 'isolate', 'remake', ...reseat, ...retest, ...release],
  pass: ['48 of 48 on time.', ...measure, ...release],
  repeat: ['Engineering hold.', ...measure, ...recut, ...reseat, ...retest, 'block']
};

// Long walks through software-rendered scenes. A small window keeps them quick.
test.use({viewport: {width: 480, height: 320}});

async function walk(page, path) {
  const story = page.locator('#sv');
  await expect(story).toHaveAttribute('data-key', path[0]);
  // Record every scene the page enters, including any that advance on their own.
  await page.evaluate(() => {
    const root = document.getElementById('sv');
    window.scenes = [root.dataset.key];
    new MutationObserver(() => {
      if (window.scenes.at(-1) !== root.dataset.key) window.scenes.push(root.dataset.key);
    }).observe(root, {attributes: true, attributeFilter: ['data-key']});
  });
  for (let i = 1; i < path.length; i++) {
    await page.evaluate(i => {
      // A slow frame may already have advanced the story by itself.
      if (window.scenes.length <= i) document.querySelector('#svBase [data-sv=next]').click();
    }, i);
    await page.waitForFunction(i => window.scenes.length > i, i);
  }
  expect(await page.evaluate(() => window.scenes)).toEqual(path);
}

test('the full order runs from the brief to the first measurement', async ({page}) => {
  await openWorld(page, 'order');
  await page.getByRole('button', {name: 'Full order'}).click();
  await walk(page, [...intro, 'master']);
});

for (const [fault, [outcome, ...path]] of Object.entries(faults)) {
  test(`inspection result "${fault}" ends at ${path.at(-1)}`, async ({page}) => {
    await openWorld(page, 'order');
    await page.locator('#svBase [data-sv=faults]').click();
    await page.locator(`#svDialog [data-led="fault.${fault}"]`).click();
    await walk(page, path);
    await expect(page.locator('#svStory h1')).toHaveText(outcome);
  });
}

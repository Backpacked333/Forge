import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {test, expect, openWorld} from './app.js';

const example = name => fileURLToPath(new URL('../../src/assets/examples/' + name, import.meta.url));
const answer = page => page.locator('#dPage [data-answer]');
const fits = page => page.evaluate(() => { const e = document.querySelector('#vision'); return e.scrollWidth - e.clientWidth; });

// A block w × d × h with a square window a × b through it, as an OBJ file.
function frame(w, d, a, b, h) {
  const ring = (x, y, z) => [[x, y], [-x, y], [-x, -y], [x, -y]].map(([p, q]) => `v ${p / 2} ${q / 2} ${z}`);
  const points = [...ring(w, d, 0), ...ring(a, b, 0), ...ring(w, d, h), ...ring(a, b, h)], faces = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, quad = (...q) => faces.push('f ' + q.map(v => v + 1).join(' '));
    quad(i, j, j + 8, i + 8);
    quad(i + 4, i + 12, j + 12, j + 4);
    quad(i + 8, j + 8, j + 12, i + 12);
    quad(i, i + 4, j + 4, j);
  }
  return [...points, ...faces].join('\n') + '\n';
}

test('a visitor hands over a part on the front page and gets an answer', async ({page}) => {
  await openWorld(page, '');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.vCover').getByRole('button', {name: 'Choose your part'}).click()]);
  await chooser.setFiles(example('RX-5-base.step'));
  await expect(answer(page).locator('h1')).toHaveText('FORGE could make this in two grips.');
  await expect(answer(page).locator('h1')).toBeFocused();
  await expect(answer(page).locator('.dFile')).toHaveText(/^RX-5-base\.step/);
  await expect(page).toHaveURL(/#part$/);
  await expect(page.locator('header nav [aria-current=true]')).toHaveText('Vision');
  expect(await fits(page)).toBeLessThanOrEqual(0);
  // The answer needs nothing from the factory behind it.
  await page.goBack();
  await expect(page.locator('.vCover h1')).toBeInViewport();
});

test('dropping a file anywhere on the page opens it', async ({page}) => {
  await openWorld(page, 'vision');
  const data = readFileSync(example('LP-240.stl')).toString('base64');
  const transfer = await page.evaluateHandle(data => {
    const t = new DataTransfer();
    t.items.add(new File([Uint8Array.from(atob(data), c => c.charCodeAt(0))], 'my plate.stl'));
    return t;
  }, data);
  await page.locator('.vNav').dispatchEvent('dragover', {dataTransfer: transfer});
  await expect(page.locator('.dDrop')).toBeVisible();
  await page.locator('.vNav').dispatchEvent('drop', {dataTransfer: transfer});
  await expect(page.locator('.dDrop')).toBeHidden();
  await expect(answer(page).locator('.dFile')).toHaveText(/^my plate\.stl/);
  await expect(answer(page)).toContainText('Would a laser do?');
  await expect(answer(page)).toContainText('Is it in millimeters?');
});

test('the choices change the price and the steps turn the part', async ({page}) => {
  await openWorld(page, '');
  await page.getByRole('button', {name: 'Try a sample'}).click();
  const each = page.locator('[data-each]');
  await expect(each).toHaveText('$92.66');
  await answer(page).getByRole('button', {name: '± 0.01'}).click();
  await expect(each).not.toHaveText('$92.66');
  await expect(answer(page).getByRole('button', {name: '± 0.01'})).toBeFocused();
  await answer(page).getByRole('button', {name: '± 0.05'}).click();
  await expect(each).toHaveText('$92.66');
  await answer(page).getByRole('button', {name: /Turn it over/}).click();
  await expect(answer(page).getByRole('button', {name: /Turn it over/})).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#dPage')).not.toHaveClass(/flat/);
});

test('a file that can’t be read says why and leaves a way on', async ({page}) => {
  await openWorld(page, 'part');
  await expect(answer(page).locator('.dFile')).toHaveText(/^Our sample: BM-110\.step/);
  await page.locator('[data-file]').setInputFiles({name: '<b>notes.step', mimeType: 'text/plain', buffer: Buffer.from('not a model')});
  await expect(page.locator('[data-read]')).toContainText('Choose an uncompressed STEP or STP file.');
  await page.getByRole('button', {name: 'Back to the last part'}).click();
  await expect(answer(page).locator('h1')).toBeVisible();
});

test('a part that can’t be made gets a reason, and no price or demo', async ({page}) => {
  await openWorld(page, 'part');
  await expect(page.getByRole('button', {name: 'Watch it being made'})).toBeVisible();
  // One triangle has no inside, so there is nothing to plan.
  await page.locator('[data-file]').setInputFiles({name: 'sheet.obj', mimeType: 'text/plain', buffer: Buffer.from('v 0 0 0\nv 40 0 0\nv 0 40 5\nf 1 2 3\n')});
  await expect(answer(page).locator('h1')).toHaveText('This shape isn’t closed.');
  await expect(page.locator('[data-each]')).toHaveCount(0);
  await expect(page.getByRole('button', {name: 'Watch it being made'})).toHaveCount(0);
});

test('the machinist checks point at what they found', async ({page}) => {
  await openWorld(page, 'part');
  const checks = page.locator('.dChecks');
  await expect(checks.locator('li')).toHaveCount(4);
  await expect(checks).toContainText('The inside corners are round enough.');
  await expect(checks).toContainText('Do those holes need threads?');
  await expect(checks.getByRole('button')).toHaveCount(0);
  // An open frame with a square window: four corners a round cutter can't make.
  await page.locator('[data-file]').setInputFiles({name: 'frame.obj', mimeType: 'text/plain', buffer: Buffer.from(frame(80, 60, 40, 30, 20))});
  await expect(answer(page).locator('h1')).toHaveText('FORGE could make this with one change.');
  await expect(checks).toContainText('Four inside corners are sharp.');
  const show = checks.getByRole('button', {name: 'Show it on the part'});
  await show.click();
  await expect(show).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-key]')).toHaveText('The corners we mean');
  await answer(page).getByRole('button', {name: /Cut from above/}).click();
  await expect(show).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-key]')).toHaveText('Drag to turn it');
  await expect(page.locator('#dPage')).not.toHaveClass(/flat/);
});

test('a sample with mistakes shows what the checks catch', async ({page}) => {
  await openWorld(page, 'part');
  await page.getByRole('button', {name: 'See a part with mistakes in it'}).click();
  await expect(answer(page).locator('.dFile')).toHaveText(/^Our sample: SB-112\.stl/);
  await expect(page.locator('.dChecks').getByRole('button', {name: 'Show it on the part'})).toHaveCount(3);
  await expect(page.getByRole('button', {name: 'See a part with mistakes in it'})).toHaveCount(0);
});

test('the part goes on to the CAD lab with its metal, and back', async ({page}) => {
  await openWorld(page, 'part');
  await answer(page).getByRole('button', {name: '316L stainless'}).click();
  await page.getByRole('button', {name: 'Watch it being made'}).click();
  await expect(page.locator('#pxSide .pxFile')).toContainText('BM-110.step');
  await expect(page.locator('#pxSide [data-px="metal.ss"]')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', {name: 'Back to the answer'}).click();
  await expect(answer(page).getByRole('button', {name: '316L stainless'})).toHaveAttribute('aria-pressed', 'true');
});

test('the front door fits a phone', async ({page}) => {
  await page.setViewportSize({width: 390, height: 664});
  await openWorld(page, '');
  await expect(page.locator('.vCover h1')).toBeInViewport({ratio: 1});
  await expect(page.locator('.vCover').getByRole('button', {name: 'Choose your part'})).toBeInViewport({ratio: 1});
  await page.getByRole('button', {name: 'Try a sample'}).click();
  await expect(answer(page).locator('h1')).toBeInViewport();
  expect(await fits(page)).toBeLessThanOrEqual(0);
});

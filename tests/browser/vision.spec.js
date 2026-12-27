import {test, expect, openWorld} from './app.js';

// Vision and Phase 1 are two pages in one element. Only one shows at a time.
const vision = page => page.locator('#vision > :not([hidden])');
const press = (page, name) => vision(page).getByRole('button', {name, exact: true}).click();
const slide = (locator, value) => locator.evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); }, value);
const fits = page => page.evaluate(() => { const e = document.querySelector('#vision'); return e.scrollWidth - e.clientWidth; });

test('the site opens on the vision and leads to Phase 1', async ({page}) => {
  await openWorld(page, '');
  await expect(vision(page).locator('h1')).toHaveText(/Design it today/);
  await expect(vision(page).locator('.vNote')).toContainText('not a product');
  await expect(page.locator('header nav [aria-current=true]')).toHaveText('Vision');
  await press(page, 'Go to Phase 1');
  await expect(page.locator('header nav [aria-current=true]')).toHaveText('Phase 1');
  await expect(vision(page).locator('h1')).toHaveText(/three ways to start/);
  // Every photo arrives, at whatever size the screen asked for.
  await openWorld(page, 'vision');
  const broken = await vision(page).evaluate(async root => {
    const all = [...root.querySelectorAll('img')];
    for (const i of all) i.loading = 'eager';
    await Promise.all(all.map(i => i.decode().catch(() => {})));
    return all.filter(i => !i.naturalWidth).map(i => i.src);
  });
  expect(broken).toEqual([]);
});

test('each step of the loop starts with what the last one handed on', async ({page}) => {
  await openWorld(page, 'vision');
  const pass = vision(page).locator('.vPass b');
  let handed = null;
  for (let i = 0; i < 7; i++) {
    await vision(page).locator(`[data-v="step.${i}"]`).click();
    await expect(vision(page).locator(`[data-v="step.${i}"]`)).toHaveAttribute('aria-selected', 'true');
    const [from, to] = [await pass.first().textContent(), await pass.last().textContent()];
    if (handed) expect(from).toBe(handed);
    handed = to;
  }
});

test('handing over the work removes the waiting', async ({page}) => {
  await openWorld(page, 'vision');
  const days = vision(page).locator('[data-days]');
  await expect(days).toHaveText('15');
  await vision(page).locator('[data-v="auto.program"]').click();
  await expect(days).toHaveText('13');
  await press(page, 'Hand over all six');
  await expect(days).toHaveText('31');
  await expect(vision(page).locator('[data-days-unit]')).toHaveText(/^hours/);
  await press(page, 'Start again');
  await expect(days).toHaveText('15');
});

test('software plans the queue and stops where it is unsure', async ({page}) => {
  await openWorld(page, 'phase1/software');
  const demo = vision(page).locator('#demo'), send = demo.getByRole('button', {name: 'Approve and send'});
  await demo.getByRole('button', {name: 'Plan all four'}).click();
  await expect(demo.locator('.vQueue')).toContainText('Ready');
  await expect(demo.getByText('Needs you')).toHaveCount(2);
  await demo.locator('[data-p="req.2"]').click();
  await expect(send).toBeDisabled();
  await demo.locator('[data-p="ans.0"]').click();
  await send.click();
  await expect(demo.locator('[data-p="req.2"]')).toContainText('Sent');
  await press(page, 'Ultimate customers');
  await expect(demo.locator('h2')).toHaveText(/four\s*plants/);
});

test('the cell survives a broken mill and not a stopped robot', async ({page}) => {
  await openWorld(page, 'phase1/cell');
  const demo = vision(page).locator('#demo'), sums = demo.locator('[data-cell-sums]'), title = demo.locator('[data-cell-title]');
  await demo.getByRole('button', {name: 'Break mill 02 at 01:00'}).click();
  await slide(demo.locator('[data-t]'), 930);
  await expect(sums).toContainText('50 of 50');
  await expect(sums).toContainText('08:26');
  await demo.getByRole('button', {name: 'Stop the robot at 01:00'}).click();
  await slide(demo.locator('[data-t]'), 930);
  await expect(sums).toContainText('28 of 50');
  await expect(title).toHaveText('08:30. 22 parts are missing.');
  await vision(page).getByRole('button', {name: 'Open the live 3D cell'}).click();
  await expect(page.locator('#cellSide h2')).toBeVisible();
  await page.locator('#frontBack').click();
  await expect(vision(page).getByRole('tab', {name: 'Cells'})).toHaveAttribute('aria-selected', 'true');
});

test('the factory absorbs a surprise only when it has room', async ({page}) => {
  await openWorld(page, 'phase1/factory');
  const says = vision(page).locator('.vSays');
  await vision(page).locator('[data-p=urgent]').click();
  await expect(says).toContainText('Nothing else is late');
  await press(page, 'Ultimate customers');
  if (await vision(page).locator('[data-p=urgent]').getAttribute('aria-pressed') !== 'true') await vision(page).locator('[data-p=urgent]').click();
  await expect(says).toContainText('Late');
});

test('each card opens its own demo', async ({page}) => {
  for (const [button, tab] of [['Try the desk', 'Software'], ['Run the night', 'Cells'], ['Plan the week', 'Factory']]) {
    await openWorld(page, 'vision');
    await openWorld(page, 'phase1');
    await vision(page).locator('.vWays').getByRole('button', {name: button}).click();
    await expect(vision(page).getByRole('tab', {name: tab})).toHaveAttribute('aria-selected', 'true');
    await expect(vision(page).locator('#demo h2')).toBeInViewport();
  }
});

test('Back returns to the same place, and arrow keys move between tabs', async ({page}) => {
  await openWorld(page, 'vision');
  const top = () => page.locator('#vision').evaluate(e => Math.round(e.scrollTop));
  await page.locator('#vision').evaluate(e => e.scrollTo({top: 2400, behavior: 'instant'}));
  await expect.poll(top).toBe(2400);
  await page.locator('#phaseTab').click();
  await expect(page).toHaveTitle('FORGE, Phase 1');
  await expect.poll(top).toBe(0);
  await vision(page).getByRole('tab', {name: 'Software'}).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/#phase1\/cell$/);
  await expect(vision(page).getByRole('tab', {name: 'Cells'})).toBeFocused();
  await page.goBack();
  await expect(vision(page).getByRole('tab', {name: 'Software'})).toHaveAttribute('aria-selected', 'true');
  await page.goBack();
  await expect(page.locator('header nav [aria-current=true]')).toHaveText('Vision');
  await expect.poll(top).toBe(2400);
});

test('the vision and Phase 1 fit a phone', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await openWorld(page, 'vision');
  expect(await fits(page)).toBeLessThanOrEqual(0);
  await expect(page.locator('header nav')).toBeInViewport();
  for (const [option, tab] of [['software', 'Software'], ['cell', 'Cells'], ['factory', 'Factory'], ['compare', 'Compare']]) {
    await openWorld(page, 'phase1/' + option);
    await expect(vision(page).getByRole('tab', {name: tab, exact: true})).toHaveAttribute('aria-selected', 'true');
    // A link to one option lands on that option and not on the page heading.
    if (option !== 'software') await expect(vision(page).locator('.vPitch, .vTable').first()).toBeInViewport();
    expect(await fits(page), option).toBeLessThanOrEqual(0);
    // Stacked, each answer still says which option it belongs to.
    if (option === 'compare') await expect(vision(page).getByRole('row', {name: /Money needed first/}).getByRole('cell')).toHaveCount(3);
  }
});

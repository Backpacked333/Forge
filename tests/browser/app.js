import {test as base, expect} from '@playwright/test';

// Every test fails on a script error, a console error, a failed request or
// any request that leaves the site. FORGE must keep working offline.
export const test = base.extend({
  page: async ({page, baseURL}, use) => {
    const problems = [];
    page.on('pageerror', e => problems.push('Script error: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') problems.push('Console error: ' + m.text()); });
    page.on('response', r => { if (r.status() >= 400) problems.push(r.status() + ' ' + r.url()); });
    page.on('request', r => {
      const {protocol, origin} = new URL(r.url());
      if (/^https?:$/.test(protocol) && origin !== new URL(baseURL).origin) problems.push('External request: ' + r.url());
    });
    await use(page);
    expect(problems).toEqual([]);
  }
});
export {expect};

export async function openWorld(page, hash) {
  await page.goto('/#' + hash);
  await expect(page.locator('#loading')).toHaveClass(/done/);
}

// Sample the frame the app has just drawn. A blank or failed scene is flat.
export function contrast(page, selector) {
  return page.evaluate(selector => new Promise(resolve => requestAnimationFrame(() => {
    const copy = document.createElement('canvas');
    copy.width = 64; copy.height = 40;
    const c = copy.getContext('2d');
    c.drawImage(document.querySelector(selector), 0, 0, 64, 40);
    const {data} = c.getImageData(0, 0, 64, 40);
    let lo = 255, hi = 0;
    for (let i = 0; i < data.length; i += 4) {
      const v = (data[i] + data[i + 1] + data[i + 2]) / 3;
      lo = Math.min(lo, v); hi = Math.max(hi, v);
    }
    resolve(hi - lo);
  })), selector);
}

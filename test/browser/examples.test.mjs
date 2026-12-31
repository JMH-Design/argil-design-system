// The example pages that ship for coding agents: they pass axe, fit, keep to one main button in a view, and work.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { axe, inEach, noSideways } from './helper.mjs';

const names = readdirSync(new URL('../../examples/', import.meta.url)).map((f) => f.replace('.astro', ''));
for (const name of names) {
  inEach(`the ${name} example passes axe and fits, from laptop to small phone`, `/examples/${name}/`, async (page) => {
    for (const width of [1440, 390, 320]) { await page.setViewportSize({ width, height: 800 }); await page.waitForTimeout(30); await axe(page); await noSideways(page); }
    assert.ok(await page.locator('.ds-button-fill').count() <= 1, 'one main button');
  });
}
inEach('the settings example deletes only when it’s confirmed', '/examples/settings/', async (page) => {
  await page.route('**/goodbye/', (route) => route.fulfill({ body: 'gone' }));
  await page.getByRole('button', { name: 'Delete account' }).click();
  await page.getByRole('button', { name: 'Keep it' }).click();
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  assert.match(page.url(), /settings/);
  await page.getByRole('button', { name: 'Delete account' }).click();
  await page.getByRole('button', { name: 'Delete it' }).click();
  await page.waitForURL('**/goodbye/');
});
inEach('the overview example shows a view’s own letters', '/examples/overview/', async (page) => {
  await page.getByRole('tab', { name: 'To do' }).click();
  assert.equal(await page.getByRole('row').count(), 3);
});
inEach('a list in an alert keeps clear of the words above it', '/parts/alert/', async (page) => {
  const gap = await page.locator('.ds-alert-body:has(.ds-steps)').evaluate((body) => {
    const words = document.createRange(); words.selectNode(body.firstChild);
    return body.querySelector('.ds-steps').getBoundingClientRect().top - words.getBoundingClientRect().bottom;
  });
  assert.ok(gap >= 7, `${gap}px`);
});

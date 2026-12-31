// What every part has to do, checked on its example: pass axe, fit a phone, mirror, and take what it's given.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { describe, test } from 'node:test';
import { atOnce, axe, inEach, noSideways } from './helper.mjs';

const names = readdirSync(new URL('../../playground/src/examples/', import.meta.url)).map((f) => f.replace('.astro', ''));
const source = readdirSync(new URL('../../src/components/', import.meta.url)).map((f) => f.replace('.astro', '')).filter((n) => !['Check', 'FieldError'].includes(n));

test('every part has an example', () => {
  const shownWith = { Fact: 'Facts', Row: 'Rows', Textarea: 'Input' };
  assert.deepEqual(source.filter((n) => !names.includes(shownWith[n] ?? n)), []);
});
describe('each part', { concurrency: atOnce(5) }, () => { for (const name of names) {
  const at = `/parts/${name.toLowerCase()}/`;
  inEach(`${name} passes axe and fits, from laptop to small phone`, at, async (page) => {
    for (const width of [1440, 390, 320]) { await page.setViewportSize({ width, height: 800 }); await page.waitForTimeout(30); await axe(page); await noSideways(page); }
  });
  inEach(`${name} mirrors for right-to-left without a sideways scroll`, at.replace(/\/$/, '-rtl/'), { viewport: { width: 390, height: 800 } }, async (page) => { await axe(page); await noSideways(page); });
} });
for (const [at, end] of [['/parts/alert/', 'right'], ['/parts/alert-rtl/', 'left']]) inEach(`an Alert’s action is under its text, at the end (${at})`, at, async (page) => {
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const { under, toEnd, toBottom } = await page.$eval('.ds-alert:has(.ds-alert-action)', (alert, end) => {
      const [block, text, button] = [alert, alert.querySelector('.ds-alert-text'), alert.querySelector('.ds-alert-action > *')].map((e) => e.getBoundingClientRect());
      return { under: button.top >= text.bottom, toEnd: Math.abs(block[end] - button[end]), toBottom: block.bottom - button.bottom };
    }, end);
    assert.ok(under, `under the text at ${width}px`);
    assert.ok(Math.abs(toEnd - toBottom) < 1, `in the corner at ${width}px: ${toEnd} from the end, ${toBottom} from the bottom`);
  }
});
inEach('a class, a style and an attribute reach every part', '/test/passed/', async (page) => {
  const found = await page.$$eval('[data-part]', (all) => all.map((control) => {
    // On a form part the attribute goes on the control, and the class on the box.
    const box = control.classList.contains('mine') ? control : control.closest('.mine') ?? control;
    const css = getComputedStyle(box);
    return { name: control.dataset.part, attribute: control.dataset.mine === 'yes', class: box.classList.contains('mine') && [...box.classList].some((c) => c.startsWith('ds-')), scoped: css.getPropertyValue('--reached').trim() === 'yes', style: css.getPropertyValue('--mine').trim() === '1' };
  }));
  for (const { name, ...did } of found) assert.deepEqual(did, { attribute: true, class: true, scoped: true, style: true }, name);
  assert.deepEqual(source.filter((n) => !found.some((f) => f.name === n)), [], 'every part is on the page');
});
inEach('text is only ever text', '/test/markup/', async (page) => {
  assert.equal(await page.evaluate(() => window.ran), undefined);
  assert.equal(await page.locator('img.ran').count(), 0);
});
inEach('with scripts off, every example’s words are still there', '/parts/', { javaScriptEnabled: false }, async (page) => {
  assert.equal(await page.locator('main li a').count(), names.length);
});

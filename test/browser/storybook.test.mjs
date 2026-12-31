// Every story in the built Storybook draws, logs no errors and passes axe. Build it first: npm run build:storybook
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { atOnce, axe, inEach, serve } from './helper.mjs';

const dir = fileURLToPath(new URL('../../storybook-static/', import.meta.url));
if (!existsSync(dir)) throw new Error('Build Storybook first: npm run build:storybook');
const { url } = await serve(dir);
const all = Object.values(JSON.parse(readFileSync(`${dir}index.json`, 'utf8')).entries), stories = all.filter((s) => s.type === 'story'), docs = all.filter((s) => s.type === 'docs');

test('there’s a documentation page for each part, and one on the look', () => assert.equal(docs.length, new Set(stories.map((s) => s.title)).size + 1));
test('the sidebar runs from actions to layout', () => {
  const groups = all.map((s) => s.title.split('/')[0]);
  assert.deepEqual([...new Set(groups)], ['The look', 'Actions', 'Forms', 'Overlays', 'Navigation', 'Feedback', 'Content', 'Media', 'Layout']);
});
inEach('a documentation page is dark all the way through', `${url}/iframe.html?id=${docs[0].id}&viewMode=docs`, { only: ['chrome'] }, async (page) => {
  const light = await page.$$eval('.sbdocs-wrapper, .docs-story, .sbdocs-preview, .docblock-argstable-body td', (all) => all.filter((e) => { const [r, , , a = 1] = getComputedStyle(e).backgroundColor.match(/[\d.]+/g).map(Number); return a > 0 && r > 90; }).map((e) => e.className));
  assert.deepEqual(light, []);
});
// Storybook's addresses are relative, so a picture looked for in the wrong folder logs a 404, which fails the test.
for (const width of [1280, 390]) inEach(`every ZoomImage finds its pictures at ${width}px`, `${url}/iframe.html?id=media-zoomimage--examples&viewMode=story&globals=a11y.manual:!true`, { only: ['chrome'], viewport: { width, height: 844 } }, async (page) => {
  await page.waitForSelector('.ds-zoom');
  for (const button of await page.locator('.ds-zoom').all()) {
    await button.click();
    const img = page.locator('.ds-zoom-view[open] .ds-zoom-stage img');
    await page.waitForFunction(() => { const i = document.querySelector('.ds-zoom-view[open] img'); return i.complete && i.naturalWidth > 0; });
    const small = await img.evaluate((i) => getComputedStyle(i).backgroundImage.slice(5, -2));
    assert.equal(await page.evaluate(async (u) => (await fetch(u)).status, small), 200, `${small} is there`);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.ds-zoom-view[open]'));
  }
});
// a11y.manual keeps Storybook's own axe from running at the same moment as this one.
describe('stories', { concurrency: atOnce(4) }, () => {
  for (const { id } of stories) inEach(id, `${url}/iframe.html?id=${id}&viewMode=story&globals=a11y.manual:!true`, { only: ['chrome'] }, async (page) => {
    await page.waitForSelector('.story-stage :first-child', { state: 'attached' });
    assert.equal(await page.locator('.sb-errordisplay:visible').count(), 0);
    await axe(page, { region: { enabled: false }, 'landmark-one-main': { enabled: false }, 'page-has-heading-one': { enabled: false }, 'skip-link': { enabled: false } });
  });
  for (const { id } of docs) inEach(id, `${url}/iframe.html?id=${id}&viewMode=docs`, { only: ['chrome'] }, async (page) => {
    await page.waitForSelector('.sbdocs table tbody tr');
    assert.ok((await page.locator('.sbdocs table tbody tr').count()) > 0 && (await page.locator('.sbdocs-content p >> nth=0').textContent()).length > 20);
  });
});

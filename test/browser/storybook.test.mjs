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

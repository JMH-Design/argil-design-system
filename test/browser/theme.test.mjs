// Changing the accent, the way the README says to.
import assert from 'node:assert/strict';
import { inEach } from './helper.mjs';

const color = (page, id) => page.$eval(id, (e) => getComputedStyle(e).color);
inEach('an accent set on :root holds inside data-theme="dark", and a part of a page can have its own', '/test/accent/', async (page) => {
  assert.equal(await color(page, '#whole'), 'rgb(255, 105, 180)');
  assert.equal(await color(page, '#own'), 'rgb(135, 206, 235)');
});

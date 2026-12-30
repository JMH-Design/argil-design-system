import assert from 'node:assert/strict';
import { focused, inEach, sound, tabKey, patience, settles } from './helper.mjs';

const at = '/test/tabs/';
const open = (page, set) => page.$eval(set, (el) => el.selected);
const shown = (page, set) => page.$$eval(`${set} > [role=tabpanel]`, (all) => all.filter((p) => !p.hidden).map((p) => p.dataset.label));

sound(at);
inEach('what’s passed lands on the box', at, async (page) => {
  const box = page.locator('#plain');
  assert.equal(await box.getAttribute('class'), 'ds-tabs from-page');
  assert.equal(await box.getAttribute('data-test'), 'passed');
  assert.equal(await box.evaluate((el) => getComputedStyle(el).outlineColor), 'rgb(1, 2, 3)');
});
inEach('arrows, Home and End move and open, and skip one that’s off', at, async (page) => {
  await page.click('#plain >> role=tab[name="Standard"]');
  await page.keyboard.press('ArrowRight');
  assert.equal(await focused(page), await page.getAttribute('#plain [data-id=b]', 'id'));
  assert.deepEqual(await shown(page, '#plain'), ['Express']);
  await page.keyboard.press('ArrowRight');
  assert.equal(await open(page, '#plain'), 'a', 'goes round');
  await page.keyboard.press('End'); assert.equal(await open(page, '#plain'), 'b');
  await page.keyboard.press('Home'); assert.equal(await open(page, '#plain'), 'a');
});
inEach('Tab goes from the open tab into its panel, even one with only words', at, async (page, engine) => {
  await page.click('#plain >> role=tab[name="Standard"]');
  await tabKey(page, engine);
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('role')), 'tabpanel');
});
inEach('a set inside a panel is its own', at, async (page) => {
  await page.click('#plain >> role=tab[name="Express"]');
  await page.click('#nested >> role=tab[name="Two"]');
  assert.equal(await open(page, '#nested'), 'b');
  assert.deepEqual(await shown(page, '#plain'), ['Express'], 'the outer one doesn’t react');
  assert.deepEqual(await page.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); return ids.filter((x, i) => ids.indexOf(x) !== i); }), [], 'no id twice');
});
inEach('an event says what opened, once, and select() opens', at, async (page) => {
  const heard = await page.evaluate(() => { const got = []; document.addEventListener('ds-tabs-change', (e) => got.push([e.target.id, e.detail.id])); const set = document.querySelector('#many'); set.select('tuesday'); set.select('tuesday'); set.select('nope'); return got; });
  assert.deepEqual(heard, [['many', 'tuesday']]);
});
inEach('a link to a tab opens it, and choosing one updates the address', `${at}#sizes`, async (page) => {
  assert.equal(await open(page, '#linked'), 'sizes');
  await page.click('#linked >> role=tab[name="Colors"]');
  assert.equal(new URL(page.url()).hash, '#colors');
  await page.evaluate(() => { location.hash = '#sizes'; });
  await page.waitForFunction(() => document.querySelector('#linked').selected === 'sizes');
});
inEach('right to left, the arrows follow the eye', '/test/tabs/rtl/', async (page) => {
  await page.click('role=tab[name="One"]');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await open(page, '#rtl'), 'b');
});
inEach('with scripts off, every panel shows under its name', at, { javaScriptEnabled: false }, async (page) => {
  assert.ok(await page.getByText('Sizes text').isVisible());
  assert.ok(await page.getByText('Colors text').isVisible());
  assert.equal(await page.locator('#linked [role=tablist]').isVisible(), false);
});
inEach('it works after an in-page navigation', at, async (page) => {
  await page.click('#next');
  await page.waitForSelector('#late');
  await page.click('role=tab[name="Two"]');
  assert.equal(await open(page, '#late'), 'b');
});
inEach('the focus ring isn’t cut off', at, async (page) => {
  const room = await page.$eval('#plain .ds-tabs-scroll', (box) => { const b = box.getBoundingClientRect(), t = box.querySelector('.ds-tab').getBoundingClientRect(); return [t.top - b.top, b.bottom - t.bottom, t.left - b.left]; });
  for (const r of room) assert.ok(r >= 5, `${r}px`);
});
inEach('on a phone the row slides to the tab that opens, and the page doesn’t move', at, { viewport: { width: 320, height: 700 } }, async (page) => {
  const y = await page.evaluate(() => scrollY);
  await page.$eval('#many', (set) => set.select('saturday'));   // no focus, which would scroll it by itself
  assert.ok(await page.$eval('#many [data-id=saturday]', (t) => t.getBoundingClientRect().right <= innerWidth));
  assert.equal(await page.evaluate(() => scrollY), y);
});

/** Drags from the middle of one thing to a place across, by mouse or, in Chrome, by finger. */
const drag = async (page, from, x, finger = false) => {
  const b = await page.locator(from).boundingBox(), y = b.y + b.height / 2, start = b.x + b.width / 2;
  if (!finger) { await page.mouse.move(start, y); await page.mouse.down(); await page.mouse.move((start + x) / 2, y, { steps: 5 }); await page.mouse.move(x, y, { steps: 5 }); await page.mouse.up(); return; }
  const touch = await page.context().newCDPSession(page), send = (type, at) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: at === undefined ? [] : [{ x: at, y }] });
  await send('touchStart', start);
  for (let i = 1; i <= 10; i++) await send('touchMove', start + (x - start) * i / 10);
  // It comes to rest before it lifts, as when you put something down. Lifted at speed it's a flick, and Chrome drops the next tap.
  await page.waitForTimeout(150); await send('touchMove', x); await send('touchEnd');
};
/** The block lies exactly under the open tab. */
const under = (page, set) => page.waitForFunction((s) => {
  const list = document.querySelector(`${s} .ds-tabs-list`), a = list.querySelector('.ds-block').getBoundingClientRect(), b = list.querySelector('[aria-selected=true]').getBoundingClientRect();
  return ['left', 'right', 'top', 'bottom'].every((k) => Math.abs(a[k] - b[k]) < 1);
}, set, { timeout: patience(1500) });
const middle = async (page, sel) => { const b = await page.locator(sel).boundingBox(); return b.x + b.width / 2; };

inEach('the block goes under the tab that opens, and stays there when the row changes size', at, async (page) => {
  await under(page, '#plain');
  await page.click('#plain >> role=tab[name="Express"]'); await under(page, '#plain');
  await page.$eval('#plain', (set) => { set.style.fontSize = '20px'; set.querySelectorAll('.ds-tab').forEach((t) => { t.style.paddingInline = '30px'; }); });
  await under(page, '#plain');
});
inEach('dragging the block opens the tab it’s let go on, and the next press still works', at, async (page) => {
  await page.locator('#plain').scrollIntoViewIfNeeded();
  await drag(page, '#plain > .ds-tabs-scroll [data-id=a]', await middle(page, '#plain > .ds-tabs-scroll [data-id=b]'));
  assert.equal(await open(page, '#plain'), 'b'); await under(page, '#plain');
  await page.waitForTimeout(20);
  await page.click('#plain > .ds-tabs-scroll [data-id=a]');
  assert.equal(await open(page, '#plain'), 'a');
});
inEach('a finger can drag it too', at, { only: ['chrome'], hasTouch: true, viewport: { width: 390, height: 800 } }, async (page) => {
  await page.locator('#plain').scrollIntoViewIfNeeded();
  await drag(page, '#plain > .ds-tabs-scroll [data-id=a]', await middle(page, '#plain > .ds-tabs-scroll [data-id=b]'), true);
  await under(page, '#plain'); assert.equal(await open(page, '#plain'), 'b');
  // The browser turns a tap into a click a moment later.
  await page.tap('#plain > .ds-tabs-scroll [data-id=a]'); await settles(async () => assert.equal(await open(page, '#plain'), 'a'));
});
inEach('where the row is wider than the phone, a finger slides the row and opens nothing', at, { only: ['chrome'], hasTouch: true, viewport: { width: 320, height: 800 } }, async (page) => {
  await page.locator('#many').scrollIntoViewIfNeeded();
  const first = await open(page, '#many');
  await drag(page, '#many [aria-selected=true]', -40, true);
  await page.waitForFunction(() => document.querySelector('#many .ds-tabs-scroll').scrollLeft > 5);
  assert.equal(await open(page, '#many'), first);
});
inEach('right to left, the block can be dragged as well', '/test/tabs/rtl/', async (page) => {
  await drag(page, '#rtl [data-id=a]', await middle(page, '#rtl [data-id=b]'));
  assert.equal(await open(page, '#rtl'), 'b'); await under(page, '#rtl');
});
inEach('in high-contrast mode the open tab has an edge', at, { only: ['chrome'], forcedColors: 'active' }, async (page) => {
  const edge = (sel) => page.$eval(sel, (t) => getComputedStyle(t).borderTopColor);
  assert.notEqual(await edge('#plain [aria-selected=true]'), await edge('#plain [aria-selected=false]'));
});

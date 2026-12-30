import assert from 'node:assert/strict';
import { axe, focused, inEach, sound, tabKey } from './helper.mjs';

const at = '/test/field/';
const described = (page, sel) => page.$eval(sel, (el) => (el.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean).map((id) => document.getElementById(id)?.textContent.trim() ?? `missing ${id}`));
const errorOf = (page, name) => page.$eval(`[name=${name}]`, (el) => el.closest('ds-field').error);

sound(at);
inEach('what’s passed lands where it should', at, async (page) => {
  const box = page.locator('.from-page');
  assert.ok(await box.evaluate((el) => el.matches('ds-field.ds-field')), 'the class adds to the box’s own');
  assert.equal(await box.evaluate((el) => getComputedStyle(el).outlineColor), 'rgb(1, 2, 3)', 'the page’s scoped style applies');
  assert.equal(await box.evaluate((el) => el.style.getPropertyValue('--from')), '1');
  assert.equal(await page.$eval('[name=name]', (el) => el.dataset.test), 'passed');
  assert.equal(await page.$eval('#alone', (el) => el.className), 'ds-input mine');
  assert.equal(await page.inputValue('#alone-tall'), '<b>text</b>');
  assert.equal(await page.getByLabel('Email').getAttribute('id'), 'email');
  assert.equal(await page.getByLabel('Message').getAttribute('rows'), '4');
  assert.equal(await page.getByLabel('Unseen').count(), 1);
});
inEach('sending shows each error, tied to its field, and focuses the first', at, async (page) => {
  assert.deepEqual(await described(page, '#email'), ['From the page', 'Only used to reply.']);
  await page.evaluate(() => { window.bubbles = []; addEventListener('invalid', (e) => setTimeout(() => { if (!e.defaultPrevented) window.bubbles.push(e.target.name); }), true); });
  await page.click('[type=submit]');
  assert.equal(await page.evaluate(() => document.activeElement.name), 'name');
  await page.waitForTimeout(20);
  assert.deepEqual(await page.evaluate(() => window.bubbles), [], 'the browser’s own bubble stays away');
  for (const n of ['name', 'email', 'country']) {
    assert.notEqual(await errorOf(page, n), '', `${n} shows its error`);
    assert.equal(await page.getAttribute(`[name=${n}]`, 'aria-invalid'), 'true');
  }
  const words = await described(page, '#email');
  assert.equal(words.length, 3);
  assert.deepEqual(words.slice(0, 2), ['From the page', 'Only used to reply.']);
  assert.match(words[2], /^!./);
  assert.equal(await page.$eval('[name=country]', (el) => getComputedStyle(el).borderBottomStyle), 'solid', 'a select isn’t drawn as read only');
  await axe(page);
});
inEach('your own words replace the browser’s, and typing clears them', at, async (page) => {
  await page.fill('#email', 'nope');
  await page.click('[type=submit]');
  assert.equal(await errorOf(page, 'email'), 'That needs an @.');
  await page.fill('#email', 'nope@');
  assert.equal(await errorOf(page, 'email'), '');
  assert.equal(await page.getAttribute('#email', 'aria-invalid'), null);
  assert.deepEqual(await described(page, '#email'), ['From the page', 'Only used to reply.']);
});
inEach('reset clears errors, and an error can be set from script', at, async (page) => {
  await page.click('[type=submit]');
  await page.click('[type=reset]');
  assert.equal(await errorOf(page, 'name'), '');
  await page.$eval('#email', (el) => { el.closest('ds-field').error = 'Taken <b>already</b>'; });
  assert.ok(await page.getByText('Taken <b>already</b>').isVisible(), 'shown as text, not markup');
});
inEach('an error from the server shows from the start, with scripts off too', at, { javaScriptEnabled: false }, async (page) => {
  assert.ok(await page.getByText('That name is taken.').isVisible());
  assert.equal(await page.getByLabel('From the server').getAttribute('aria-invalid'), 'true');
});
inEach('it works after an in-page navigation', at, async (page) => {
  await page.click('#next');
  await page.waitForSelector('#late');
  await page.click('[type=submit]');
  assert.notEqual(await errorOf(page, 'late'), '');
});
inEach('in high contrast, a field you’re in has a ring', at, { forcedColors: 'active', only: ['chrome'] }, async (page, engine) => {
  await page.focus('#next'); await tabKey(page, engine);
  assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'solid', await focused(page));
});
inEach('a field is a block whose edge says what it needs', '/parts/field/', async (page) => {
  const look = (name) => page.$eval(`[name=${name}]`, (el) => { const c = getComputedStyle(el.closest('.ds-field-horizontal .ds-field-row') ?? el); return { edge: c.borderTopColor, ring: c.outlineStyle === 'none' ? '' : c.outlineColor, radius: c.borderTopLeftRadius, high: el.getBoundingClientRect().height }; });
  const at = async (name) => { await page.focus(`[name=${name}]`); return look(name); };
  const still = await look('name'), wrong = await look('user');
  assert.equal(still.radius, '12px'); assert.equal(still.ring, ''); assert.notEqual(still.edge, wrong.edge);
  assert.ok(still.high >= 44, 'room for a finger');
  const on = await at('name'), beside = await at('city');
  assert.ok(on.ring); assert.equal(beside.ring, on.ring, 'beside its label, the whole block is lit'); assert.equal(await page.$eval('[name=city]', (el) => getComputedStyle(el).outlineStyle), 'none', 'and once');
  assert.equal((await at('user')).ring, wrong.edge, 'and coral stays coral');
});

inEach('Beside its label, a field has one edge, also under the pointer and with an error', '/test/field/', async (page) => {
  const fields = page.locator('.ds-field-horizontal .ds-field-row > .ds-input, .ds-field-horizontal .ds-select > .ds-input'), n = await fields.count();
  assert.ok(n);
  for (let i = 0; i < n; i++) {
    const f = fields.nth(i), widths = () => f.evaluate((e) => getComputedStyle(e).borderWidth);
    await f.hover({ force: true }); assert.equal(await widths(), '0px');
    await f.evaluate((e) => e.setAttribute('aria-invalid', 'true')); assert.equal(await widths(), '0px');
  }
});

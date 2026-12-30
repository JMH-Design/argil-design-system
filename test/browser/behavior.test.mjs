import assert from 'node:assert/strict';
import { describe } from 'node:test';
import { atOnce, focused, inEach, patience, settles, tabKey } from './helper.mjs';

/** Whether this browser can draw with WebGL here. GitHub's Firefox can't, and there the glass stays the plain CSS one. */
const hasWebGL = (page) => page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl')));
/** The glass is showing: drawn by the script, or in CSS where it can't be. */
const glassShows = async (page) => {
  if (await hasWebGL(page)) { await page.waitForSelector('ds-glass[data-drawn]'); return true; }
  const plain = await page.$eval('ds-glass', (g) => ({ drawn: 'drawn' in g.dataset, light: getComputedStyle(g, '::before').backgroundImage, canvas: getComputedStyle(g.querySelector('canvas')).opacity }));
  assert.equal(plain.drawn, false); assert.match(plain.light, /radial-gradient/); assert.equal(plain.canvas, '0');
  return false;
};

describe('behavior', { concurrency: atOnce(4) }, () => {
  inEach('Button: a link that’s off opens by neither mouse nor keyboard, and says it’s off', '/parts/button/', async (page) => {
    const off = page.locator('#off-link');
    assert.equal(await off.getAttribute('href'), null);
    assert.equal(await off.getAttribute('aria-disabled'), 'true');
    await off.click({ force: true }); await off.focus(); await page.keyboard.press('Enter');
    assert.equal(new URL(page.url()).hash, '');
    assert.equal(await page.getByRole('link', { name: 'Another site (opens in a new tab)' }).getAttribute('rel'), 'noopener');
    assert.ok(await page.getByRole('button', { name: 'Sending' }).isDisabled());
  });
  inEach('Checkbox shows its own words when it’s missed, and starts half ticked', '/parts/checkbox/', async (page) => {
    assert.equal(await page.$eval('[name=some]', (c) => c.indeterminate), true);
    await page.click('[type=submit]');
    assert.ok(await page.getByText('You need to agree before you can go on.').isVisible());
    assert.equal(await page.evaluate(() => document.activeElement.name), 'terms');
    await page.keyboard.press('Space');
    assert.equal(await page.getByText('You need to agree before you can go on.').isVisible(), false);
  });
  inEach('RadioGroup: arrows choose, and its error is the group’s', '/parts/radiogroup/', async (page) => {
    await page.click('[type=submit]');
    const group = page.getByRole('radiogroup', { name: 'Size' });
    assert.equal(await group.getAttribute('aria-invalid'), 'true');
    assert.match(await group.evaluate((g) => document.getElementById(g.getAttribute('aria-describedby')).textContent), /!./);
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.$eval('[name=size]:checked', (r) => r.value), 'm');
    assert.equal(await group.getAttribute('aria-invalid'), null);
  });
  inEach('a box to tick is level with its label', '/parts/all/', async (page) => {
    const off = await page.$$eval('.ds-check-row', (rows) => rows.map((r) => { const a = r.querySelector('input').getBoundingClientRect(), words = document.createRange(); words.selectNodeContents(r.querySelector('.ds-check-label')); const b = words.getClientRects()[0]; return Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2); }));
    assert.ok(off.length > 8 && off.every((d) => d < 2), off.join(' '));
    assert.deepEqual(await page.$$eval('.ds-row-mark > *', (m) => m.map((x) => x.getBoundingClientRect().height)), [40]);
  });
  inEach('Switch is a switch, and Space turns it', '/parts/switch/', async (page) => {
    const s = page.getByRole('switch', { name: 'Sounds' });
    await s.focus(); await page.keyboard.press('Space');
    assert.ok(await s.isChecked());
  });
  inEach('Switch can be dragged, tells the page, and the press after it still counts', '/parts/switch/', async (page) => {
    const s = page.getByRole('switch', { name: 'Sounds' }), pull = async (by) => { const b = await s.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + by, y, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(20); };
    await page.evaluate(() => { window.heard = 0; document.addEventListener('change', () => { window.heard += 1; }); });
    await pull(20); assert.ok(await s.isChecked(), 'on'); await pull(-5); assert.ok(await s.isChecked(), 'a small pull lets go'); await pull(-20); assert.equal(await s.isChecked(), false, 'off');
    assert.equal(await page.evaluate(() => window.heard), 2);
    await page.getByText('Sounds', { exact: true }).click(); assert.ok(await s.isChecked(), 'its label, after a drag');
    assert.equal(await s.getAttribute('data-drag'), null);
  });
  inEach('Switch by finger, and then its label', '/parts/switch/', { only: ['chrome'], hasTouch: true, viewport: { width: 390, height: 800 } }, async (page) => {
    const s = page.getByRole('switch', { name: 'Sounds' }), b = await s.boundingBox(), y = b.y + b.height / 2, touch = await page.context().newCDPSession(page);
    const send = (type, x) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
    await send('touchStart', b.x + 10); for (let i = 1; i <= 6; i++) await send('touchMove', b.x + 10 + i * 4);
    // At rest before it lifts: lifted at speed it's a flick, and Chrome drops the next tap.
    await page.waitForTimeout(150); await send('touchMove', b.x + 34); await send('touchEnd');
    await settles(async () => assert.ok(await s.isChecked())); await page.waitForTimeout(20);
    await page.getByText('Sounds', { exact: true }).tap(); await settles(async () => assert.equal(await s.isChecked(), false));
  });
  inEach('Progress: a script moves it, and it says how far', '/parts/progress/', async (page) => {
    const bar = page.getByRole('progressbar', { name: 'Uploading' }), lit = () => bar.evaluate((b) => new Set([...b.children].map((i) => getComputedStyle(i).backgroundColor)).size);
    assert.equal(await bar.getAttribute('aria-valuenow'), '64'); assert.ok(await lit() > 1);
    await page.$eval('#upload', (p) => { p.value = 140; });
    assert.equal(await bar.getAttribute('aria-valuenow'), '100'); assert.ok(await page.locator('#upload').getByText('100%').isVisible());
    await page.waitForFunction(() => new Set([...document.querySelector('#upload [role=progressbar]').children].map((i) => getComputedStyle(i).backgroundColor)).size === 1);
  });
  inEach('Select: its placeholder can’t be sent as an answer', '/parts/field/', async (page) => {
    assert.equal(await page.inputValue('[name=country]'), '');
    await page.selectOption('[name=country]', 'Peru');
    assert.equal(await page.inputValue('[name=country]'), 'Peru');
  });
  inEach('Accordion: one of a group is open at a time', '/parts/accordion/', async (page) => {
    await page.click('summary:has-text("Returns")');
    assert.deepEqual(await page.$$eval('details', (d) => d.map((x) => x.open)), [false, true, false]);
  });
  inEach('Carousel: arrows, dots, and what isn’t showing is out of reach', '/parts/carousel/', async (page) => {
    const state = () => page.$eval('ds-carousel', (c) => ({ inert: [...c.querySelector('.ds-carousel-strip').children].map((s) => s.inert), at: Math.round(c.querySelector('.ds-carousel-strip').scrollLeft / c.clientWidth), says: c.querySelector('[role=status]').textContent }));
    await page.locator('.ds-carousel-nav').waitFor();   // it shows once the script has measured
    assert.deepEqual(await state(), { inert: [false, true, true], at: 0, says: '' });
    await page.click('[data-step="1"]');
    await page.waitForFunction(() => { const s = document.querySelector('.ds-carousel-strip'); return Math.abs(s.scrollLeft - s.clientWidth) < 2; });
    assert.deepEqual(await state(), { inert: [true, false, true], at: 1, says: 'Photo 2 of 3: A lit doorway' });
    await page.click('[data-to="2"]');
    assert.equal(await page.getAttribute('[data-step="1"]', 'aria-disabled'), 'true');
    await page.$eval('.ds-carousel-strip', (s) => { s.scrollLeft = 0; });
    await page.waitForFunction(() => document.querySelector('[data-to="0"]').getAttribute('aria-current') === 'true');
  });
  inEach('Carousel, right to left', '/parts/carousel-rtl/', async (page) => {
    await page.click('[data-step="1"]');
    await page.waitForFunction(() => { const s = document.querySelector('.ds-carousel-strip'), a = s.getBoundingClientRect(), b = s.children[1].getBoundingClientRect(); return Math.abs(a.left - b.left) < 2; });
  });
  inEach('Carousel shows two boxes where there’s room, one on a phone', '/parts/carouselboxes/', async (page) => {
    const showing = (n) => page.waitForFunction((want) => [...document.querySelectorAll('.ds-carousel-box')].filter((x) => !x.inert).length === want, n);
    await showing(2); await page.setViewportSize({ width: 390, height: 800 }); await showing(1);
  });
  inEach('CodeBlock copies the code without its line numbers, and says so', '/parts/codeblock/', async (page) => {
    await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.copied = t; } }, configurable: true }); });
    await page.click('.ds-code-copy >> nth=0');
    await page.waitForFunction(() => document.querySelector('.ds-code [role=status]').textContent === 'Copied');
    assert.match(await page.evaluate(() => window.copied), /^\/\/ Says hello, by name\.\nexport const/);
    await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }); });
    await page.click('.ds-code-copy >> nth=1');
    assert.equal((await page.evaluate(() => getSelection().toString())).trim(), 'npm install argil-design-system');
  });
  inEach('NavList lights the part being read', '/test/spy/', async (page) => {
    const lit = () => page.$$eval('.ds-nav-line [aria-current=location]', (a) => a.map((x) => x.textContent.trim()));
    // Waits for it: WebKit can take over 100ms to draw its first frame.
    const lights = async (name, why) => { await page.waitForFunction((n) => document.querySelector('[aria-current=location]')?.textContent.trim() === n, name, { timeout: patience(2000) }).catch(() => {}); assert.deepEqual(await lit(), [name], why); };
    assert.deepEqual(await lit(), [], 'nothing before the first part');
    await page.evaluate(() => document.querySelector('#one').scrollIntoView()); await lights('One');
    await page.evaluate(() => document.querySelector('#two').scrollIntoView()); await lights('Two');
    await page.evaluate(() => scrollTo(0, 1e6)); await lights('Four', 'the last short part gets its turn');
  });
  inEach('NavList has one block, which goes to the part being read', '/test/spy/', async (page) => {
    // How far the block is from the lit link, side by side. 99 when there's no block to see.
    const off = () => page.evaluate(() => { const b = document.querySelector('.ds-nav-block .ds-block'), l = document.querySelector('.ds-nav-block [aria-current]'); if (!b || !l || getComputedStyle(b).opacity === '0') return 99; const [x, y] = [b, l].map((e) => e.getBoundingClientRect()); return Math.max(Math.abs(x.top - y.top), Math.abs(x.left - y.left), Math.abs(x.width - y.width), Math.abs(x.height - y.height)); });
    const under = async (why) => { for (const end = Date.now() + patience(2000); Date.now() < end && (await off()) > 1;) await page.waitForTimeout(50); assert.ok((await off()) <= 1, why); };
    assert.equal(await off(), 99, 'nothing before the first part');
    await page.evaluate(() => document.querySelector('#two').scrollIntoView()); await under('under Two');
    await page.setViewportSize({ width: 500, height: 900 }); await under('when the window changes size');
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForFunction(() => getComputedStyle(document.querySelector('.ds-nav-block .ds-block')).opacity === '0');
  });
  inEach('SkipLink is the first stop, and shows', '/test/skip/', async (page, engine) => {
    await tabKey(page, engine);
    assert.equal(await focused(page), 'Skip to content');
    assert.equal(await page.$eval('.ds-skip-link', (a) => getComputedStyle(a).opacity), '1');
  });
  inEach('Glass draws its light, and leaves the bottom plain for words', '/parts/glass/', async (page) => {
    if (!(await glassShows(page))) return;
    const [top, bottom] = await page.$eval('.ds-glass-canvas', (c) => { const x = c.getContext('2d'), spread = (y, h) => { const d = x.getImageData(0, y, c.width, h).data; let lo = 255, hi = 0; for (let i = 1; i < d.length; i += 4) { lo = Math.min(lo, d[i]); hi = Math.max(hi, d[i]); } return hi - lo; }; return [spread(0, Math.floor(c.height * .4)), spread(Math.floor(c.height * .72), Math.floor(c.height * .27))]; });
    assert.ok(top > 60, `light at the top: ${top}`); assert.ok(bottom < 4, `plain at the bottom: ${bottom}`);
  });
  inEach('everything still works after moving from page to page', '/parts/', async (page) => {
    const go = async (name) => { await page.click(`main a[href="/parts/${name.toLowerCase()}/"]`); await page.waitForFunction((n) => document.querySelector('h1').textContent === n, name); };
    const back = async () => { await page.goBack(); await page.waitForFunction(() => document.querySelector('h1').textContent === 'Parts'); };
    await go('Carousel'); await page.click('[data-step="1"]'); assert.equal(await page.getAttribute('[data-to="1"]', 'aria-current'), 'true'); await back();
    await go('Tabs'); await page.click('role=tab[name="Express"]'); assert.ok(await page.getByText('The same day').isVisible()); await back();
    await go('DropdownMenu'); await page.focus('#menu button'); await page.keyboard.press('ArrowDown'); await page.waitForFunction(() => document.activeElement.textContent === 'Rename'); await page.keyboard.press('Escape'); await back();
    await go('CodeBlock'); await page.click('.ds-code-copy >> nth=0'); await page.waitForFunction(() => /Copied|Selected/.test(document.querySelector('.ds-code-copy').textContent)); await back();
    await go('Tooltip'); await page.hover('button:has-text("Build")'); await page.locator('[role=tooltip] >> nth=0').waitFor({ state: 'visible' }); await back();
    await go('Glass'); await glassShows(page);
  });
});
inEach('Grid takes another space between rows', '/parts/grid/', async (page) => {
  assert.equal(await page.$eval('.ds-grid', (g) => getComputedStyle(g).gap), '12px 40px');
  assert.equal(await page.locator('.ds-grid').nth(1).evaluate((g) => getComputedStyle(g).gap), '16px');
});
inEach('Table reads as text when it’s part of a story', '/parts/table/', async (page) => {
  const face = (n) => page.locator('.ds-table').nth(n).evaluate((t) => getComputedStyle(t).fontFamily);
  assert.match(await face(1), /Newsreader/); assert.match(await face(0), /Geist/);
});
inEach('Carousel: pointing anywhere on a picture that opens something says what it opens', '/parts/carousel/', async (page) => {
  const photo = page.locator('.ds-carousel-photo').filter({ has: page.locator('a') }).first(), link = photo.locator('a');
  await page.click('[data-step="1"]'); await page.waitForFunction(() => { const s = document.querySelector('.ds-carousel-strip'); return Math.abs(s.scrollLeft - s.clientWidth) < 2; });
  const box = await photo.boundingBox(), tip = photo.locator('[role=tooltip]');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await tip.waitFor();
  assert.ok((await link.getAttribute('aria-label')).startsWith(await tip.textContent()));
  // The press still reaches over the whole picture.
  assert.ok(await page.evaluate(([x, y]) => Boolean(document.elementFromPoint(x, y)?.closest('a')), [box.x + 6, box.y + box.height / 2]));
  assert.ok(await page.evaluate(([x, y]) => Boolean(document.elementFromPoint(x, y)?.closest('a')), [box.x + box.width / 2, box.y + 6]));
  await page.mouse.move(5, 5); await tip.waitFor({ state: 'hidden' });
});
inEach('Carousel draws the icon it’s given on each picture that opens something', '/parts/carousel/', async (page) => {
  assert.deepEqual(await page.$$eval('.ds-carousel-link [data-icon]', (all) => all.map((i) => i.dataset.icon)), ['arrow-up-right', 'info']);
});

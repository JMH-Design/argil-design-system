import assert from 'node:assert/strict';
import { describe } from 'node:test';
import { atOnce, axe, focused, inEach, patience, settles, tabKey } from './helper.mjs';

const near = (page, card, anchor) => page.evaluate(([c, a]) => { const x = document.querySelector(c).getBoundingClientRect(), y = document.querySelector(a).getBoundingClientRect(); return { below: x.top - y.bottom, above: y.top - x.bottom, start: x.left - y.left, inside: x.left >= 15 && x.right <= innerWidth - 15 && x.top >= 0 && x.bottom <= innerHeight }; }, [card, anchor]);

describe('overlays', { concurrency: atOnce(4) }, () => {
  inEach('Dialog opens, keeps the keyboard, closes on Esc, and returns the focus', '/parts/dialog/', async (page, engine) => {
    await page.focus('button:has-text("Delete")');
    await page.keyboard.press('Enter');
    assert.ok(await page.locator('#delete').isVisible());
    assert.equal(await focused(page), 'Keep it', 'the focus starts on what it’s for, not on the X');
    await page.waitForTimeout(50); await axe(page);
    for (let i = 0; i < 4; i++) { await tabKey(page, engine); assert.ok(await page.evaluate(() => document.activeElement === document.body || document.querySelector('#delete').contains(document.activeElement)), 'Tab stays inside'); }
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#delete').open);
    assert.equal(await focused(page), 'Delete');
  });
  inEach('Dialog says which button closed it, and its X and the space beside it close it', '/parts/dialog/', async (page) => {
    const open = () => page.click('button:has-text("Delete") >> nth=0');
    await open(); await page.click('#delete button[value=delete]');
    assert.equal(await page.$eval('#delete', (d) => `${d.open} ${d.returnValue}`), 'false delete');
    await open(); await page.click('#delete .ds-dialog-close');
    assert.equal(await page.$eval('#delete', (d) => d.open), false);
    await open(); await page.mouse.click(5, 5);
    await page.waitForFunction(() => !document.querySelector('#delete').open);
    await page.click('button:has-text("Rename")'); await page.mouse.click(5, 5); await page.waitForTimeout(50);
    assert.equal(await page.$eval('#rename', (d) => d.open), true, 'one that isn’t dismissible stays');
  });
  inEach('Dialog, with the newer browser features taken away', '/parts/', async (page) => {
    await page.addInitScript(() => { delete HTMLButtonElement.prototype.commandForElement; delete HTMLDialogElement.prototype.closedBy; addEventListener('command', (e) => { e.preventDefault(); }, true); });
    await page.goto(new URL('/parts/dialog/', page.url()).href);
    await page.click('button:has-text("Delete") >> nth=0');
    assert.equal(await page.$eval('#delete', (d) => d.matches(':modal')), true);
    await page.click('#delete .ds-dialog-close');
    assert.equal(await page.$eval('#delete', (d) => d.open), false);
    await page.click('button:has-text("Delete") >> nth=0'); await page.click('#delete h2');
    assert.equal(await page.$eval('#delete', (d) => d.open), true, 'a press inside leaves it open');
    await page.mouse.click(5, 5);
    assert.equal(await page.$eval('#delete', (d) => d.open), false, 'a press beside it closes it');
    await page.click('button:has-text("Rename")'); await page.mouse.click(5, 5);
    assert.equal(await page.$eval('#rename', (d) => d.open), true, 'one that isn’t dismissible stays');
  });
  inEach('Popover opens under its button, closes on Esc, and gives the focus back', '/parts/popover/', async (page) => {
    await page.focus('button:has-text("Rivers")'); await page.keyboard.press('Enter');
    const at = await near(page, '#rivers', 'button[popovertarget=rivers]');
    assert.ok(at.below >= 0 && at.below < 20 && Math.abs(at.start) < 2, JSON.stringify(at));
    await page.keyboard.press('Escape');
    await page.locator('#rivers').waitFor({ state: 'hidden' });
    assert.match(await focused(page), /Rivers/);
    await page.click('button[popovertarget=own]');
    const own = await near(page, '#own', 'button[popovertarget=own]');
    assert.ok(own.above >= 0 && own.above < 20, `beside a button of the page’s own: ${JSON.stringify(own)}`);
  });
  inEach('a menu at the far edge opens the other way', '/parts/dropdownmenu/', { viewport: { width: 400, height: 500 } }, async (page) => {
    await page.$eval('#menu', (m) => { Object.assign(m.style, { position: 'fixed', right: '16px', bottom: '16px' }); });
    await page.click('#menu button');
    await settles(async () => { const at = await near(page, '#menu [role=menu]', '#menu button'); assert.ok(at.inside && at.above >= 0 && at.above < 20, JSON.stringify(at)); });
  });
  inEach('Popover and Dialog work with scripts off', '/parts/popover/', { javaScriptEnabled: false }, async (page) => {
    await page.click('button:has-text("Rivers")');
    assert.ok(await page.locator('#rivers').isVisible());
    await page.goto(new URL('/parts/dialog/', page.url()).href);
    await page.click('button:has-text("Delete") >> nth=0');
    assert.ok(await page.locator('#delete').isVisible());
  });
  inEach('DropdownMenu follows the menu pattern', '/parts/dropdownmenu/', async (page) => {
    await page.evaluate(() => { window.heard = []; document.addEventListener('ds-menu-select', (e) => window.heard.push(e.detail.id)); });
    const button = '#menu button[popovertarget]', key = (k) => page.keyboard.press(k), at = async (want) => { await page.waitForFunction((w) => document.activeElement.textContent.trim() === w, want).catch(async () => assert.equal(await focused(page), want)); };
    await page.focus(button); await key('ArrowDown'); await at('Rename');
    await page.waitForTimeout(30); await axe(page);
    await key('ArrowDown'); await at('Make a copy');
    await key('End'); await at('Delete'); await key('ArrowDown'); await at('Rename');
    await key('s'); await at('Share'); await key('Enter');
    assert.deepEqual(await page.evaluate(() => window.heard), [], 'one that’s off does nothing');
    await key('Escape'); await at('Draft 2');
    await key('ArrowUp'); await at('Delete'); await key('Enter');
    assert.deepEqual(await page.evaluate(() => window.heard), ['delete']);
    await page.locator('#menu [role=menu]').waitFor({ state: 'hidden' });
    await at('Draft 2');
    await page.evaluate(() => document.activeElement.blur());
    await page.click(button); await page.click('role=menuitem[name="Rename"]'); await at('Draft 2');
    assert.deepEqual(await page.evaluate(() => window.heard), ['delete', 'rename']);
  });
  inEach('DropdownMenu has one block, under the item with the focus', '/parts/dropdownmenu/', async (page) => {
    const under = async (name) => { await page.waitForFunction((n) => { const i = document.activeElement, b = document.querySelector('#menu .ds-block'); if (i.textContent.trim() !== n || getComputedStyle(b).opacity === '0') return false; const [x, y] = [b, i].map((e) => e.getBoundingClientRect()); return Math.abs(x.top - y.top) < 1 && Math.abs(x.height - y.height) < 1 && Math.abs(x.width - y.width) < 1; }, name, { timeout: patience(2000) }).catch(() => assert.fail(`not under ${name}`)); };
    await page.click('#menu button[popovertarget]'); await under('Rename');
    await page.keyboard.press('End'); await under('Delete');
    await page.hover('role=menuitem[name="Make a copy"]'); await under('Make a copy');
    await page.keyboard.press('Escape'); await page.locator('#menu [role=menu]').waitFor({ state: 'hidden' });
    await page.click('#menu button[popovertarget]'); await under('Rename');
    assert.equal(await page.locator('#menu .ds-block').count(), 1);
  });
  inEach('the item you’re on has an edge in high contrast', '/parts/dropdownmenu/', { only: ['chrome'], forcedColors: 'active' }, async (page) => {
    await page.click('#menu button[popovertarget]'); await page.waitForFunction(() => document.activeElement.matches('.ds-menu-item'));
    assert.equal(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'solid');
  });
  inEach('ZoomImage opens its narrow picture on a phone, tall enough to swipe', '/parts/zoomimage/', { viewport: { width: 390, height: 844 } }, async (page) => {
    const button = page.getByRole('button', { name: 'View full screen: Dunes, closer on a phone' });
    await button.click();
    const img = page.locator('.ds-zoom-view[open] .ds-zoom-stage img');
    await img.evaluate((i) => i.decode());
    const { ratio, wide, tall } = await img.evaluate((i) => { const r = i.getBoundingClientRect(), s = i.closest('.ds-zoom-stage'); return { ratio: r.width / r.height, wide: r.width > s.clientWidth, tall: Math.abs(r.height - s.clientHeight) < 2 }; });
    assert.ok(Math.abs(ratio - 0.5) < 0.01, `drawn in the narrow picture's shape, not ${ratio}`);
    assert.ok(wide || tall, 'as tall as the screen');
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1280, height: 900 });
    await button.click();
    await settles(async () => assert.ok(Math.abs(await img.evaluate((i) => i.getBoundingClientRect().width / i.getBoundingClientRect().height) - 1.6) < 0.01, 'the wide picture, in a wide window'));
  });

  for (const [width, name] of [[1280, '--stand-in'], [390, '--narrow-stand-in']]) inEach(`ZoomImage finds the picture that stands in from the page, not from the stylesheet, at ${width}px`, '/parts/zoomimage/', { viewport: { width, height: 844 } }, async (page) => {
    // A relative address, as a site built to run in any folder has. The stylesheet is in another folder.
    const [shown, wanted] = await page.locator('.ds-zoom-has-narrow').evaluate((stage, name) => {
      stage.style.setProperty(name, 'url("./small.png")');
      return [getComputedStyle(stage.querySelector('img')).backgroundImage, `url("${new URL('./small.png', document.baseURI)}")`];
    }, name);
    assert.equal(shown, wanted);
  });

  inEach('ZoomImage can be brought closer when it is shown small, and starts over when it closes', '/parts/zoomimage/', { viewport: { width: 844, height: 340 } }, async (page, engine) => {
    // Its file is 1200 wide. On a tall, narrow window it's fitted to the width.
    await page.setViewportSize({ width: 400, height: 1000 });
    await page.addStyleTag({ content: '.ds-zoom-stage:not([data-closer]) img { width: 300px !important; }' });
    await page.getByRole('button', { name: 'View full screen: Dunes at dusk', exact: true }).click();
    const closer = page.getByRole('button', { name: 'Zoom in' }), img = page.locator('.ds-zoom-view[open] .ds-zoom-stage img'), width = () => img.evaluate((i) => Math.round(i.getBoundingClientRect().width));
    await closer.waitFor();
    assert.equal(await closer.getAttribute('aria-pressed'), 'false');
    const wide = () => closer.evaluate((b) => b.offsetWidth);
    assert.ok(await wide() < 4, `the button is out of sight, not ${await wide()}px wide`);
    await tabKey(page, engine, true);
    await settles(async () => assert.ok(await wide() > 20, 'the button is in sight for the keyboard'));
    await page.keyboard.press('Enter');
    assert.equal(await closer.getAttribute('aria-pressed'), 'true');
    const near = await width();
    assert.ok(near > 500, `${near}px, the size it was made at`);
    await img.click({ position: { x: 200, y: 200 } });
    assert.equal(await width(), 300);
    await img.click({ position: { x: 250, y: 100 } });
    assert.equal(await width(), near);
    await page.keyboard.press('Escape');
    await settles(async () => assert.equal(await closer.count(), 0));
    await page.getByRole('button', { name: 'View full screen: Dunes at dusk', exact: true }).click();
    assert.equal(await width(), 300);
  });

  inEach('ZoomImage has nothing to bring closer when it is already large', '/parts/zoomimage/', async (page) => {
    await page.getByRole('button', { name: 'View full screen: Dunes at dusk', exact: true }).click();
    await page.locator('.ds-zoom-view[open] img').evaluate((i) => i.decode());
    assert.equal(await page.getByRole('button', { name: 'Zoom in' }).count(), 0);
  });

  inEach('Dialog comes from the side its button is on', '/parts/dialog/', async (page) => {
    const from = () => page.$eval('#delete', (d) => parseInt(d.style.getPropertyValue('--from'), 10));
    const button = page.locator('button:has-text("Delete") >> nth=0');
    await button.click(); assert.ok((await from()) < 0, 'from the left'); await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#delete').open);
    await button.evaluate((b) => Object.assign(b.style, { position: 'fixed', right: '0' }));
    await button.click(); assert.ok((await from()) > 0, 'from the right');
    // It needs a frame or two to get there, more on a busy computer. This gives up, and fails, if it never does.
    await page.waitForFunction(() => { const d = document.querySelector('#delete'); return Math.round(d.getBoundingClientRect().left + d.offsetWidth / 2) === 640; });
  });
  inEach('Tooltip opens by keyboard and by mouse, stays while pointed at, and closes on Esc', '/parts/tooltip/', async (page, engine) => {
    const tip = page.locator('[role=tooltip] >> nth=0');
    await tabKey(page, engine);
    assert.ok(await tip.isVisible());
    assert.equal(await page.evaluate(() => document.getElementById(document.activeElement.getAttribute('aria-describedby')).textContent), 'It takes about a minute');
    await page.setViewportSize({ width: 320, height: 600 }); assert.ok((await near(page, '[role=tooltip]', '.ds-button')).inside, 'inside a small window');
    await page.keyboard.press('Escape');
    await tip.waitFor({ state: 'hidden' });
    assert.equal(await focused(page), 'Build');
    // From here on it's about the mouse, so the focus goes: a focused button opens it again when the window gets the focus back.
    await page.evaluate(() => document.activeElement.blur());
    await page.hover('button:has-text("Build")'); await tip.waitFor({ state: 'visible' });
    await tip.hover(); await page.waitForTimeout(250);
    assert.ok(await tip.isVisible(), 'the pointer can go onto it');
    await page.mouse.move(5, 595); await tip.waitFor({ state: 'hidden' });
  });
  inEach('Definition opens by press and holds, and its meaning is there without opening it', '/parts/definition/', async (page) => {
    const term = page.locator('.ds-term'), card = page.locator('.ds-definition-card');
    assert.match(await term.evaluate((t) => document.getElementById(t.getAttribute('aria-describedby')).textContent), /^A test of how/);
    await term.focus(); await page.keyboard.press('Escape'); await page.keyboard.press('Enter');
    assert.ok(await card.isVisible());
    await page.waitForFunction(() => document.querySelector('.ds-term').getAttribute('aria-expanded') === 'true');
    await page.keyboard.press('Enter');
    await card.waitFor({ state: 'hidden' });
    await term.click(); await page.mouse.move(600, 600); await page.waitForTimeout(250);
    assert.ok(await card.isVisible(), 'pressed open, it stays');
    await page.mouse.click(600, 600);
    await card.waitFor({ state: 'hidden' });
  });
  inEach('Definition opens by a tap, and stays on a small screen', '/parts/definition/', { viewport: { width: 320, height: 640 }, hasTouch: true }, async (page) => {
    await page.locator('.ds-term').tap();
    await settles(async () => assert.ok((await near(page, '.ds-definition-card', '.ds-term')).inside, 'inside a small window'));
    // A tap on plain words doesn't take the focus away on a phone, so the press itself has to close it.
    await page.evaluate(() => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' })));
    await page.locator('.ds-definition-card').waitFor({ state: 'hidden' });
  });
  for (const [part, host, press, card] of [['Definition', 'ds-definition', '.ds-term', '.ds-definition-card'], ['Tooltip', 'ds-tooltip', 'ds-tooltip button', '[role=tooltip]']])
    inEach(`${part} keeps its distance from the window’s sides, wherever it’s opened from`, `/parts/${part.toLowerCase()}/`, async (page) => {
      for (const width of [320, 390, 1280]) for (const side of ['left', 'middle', 'right']) {
        await page.setViewportSize({ width, height: 640 });
        await page.$eval(host, (h, s) => Object.assign(h.style, { position: 'absolute', top: '300px', left: { left: '16px', middle: '45%', right: 'auto' }[s], right: s === 'right' ? '16px' : 'auto' }), side);
        await page.locator(press).first().hover(); await page.locator(card).first().waitFor({ state: 'visible' });
        await settles(async () => { const at = await near(page, card, press); assert.ok(at.inside, `${width}px, ${side}: ${JSON.stringify(at)}`); });
        await page.mouse.move(5, 5); await page.locator(card).first().waitFor({ state: 'hidden' });
      }
    });
  inEach('Definition and Tooltip show by hover with scripts off', '/parts/definition/', { javaScriptEnabled: false }, async (page) => {
    await page.hover('.ds-term'); assert.ok(await page.locator('.ds-definition-card').isVisible());
  });
  inEach('ZoomImage: a press beside the picture closes it, and a cut of it is shown in place', '/parts/zoomimage/', async (page) => {
    const view = page.locator('.ds-zoom-view >> nth=1');
    await page.click('.ds-zoom >> nth=1');
    assert.equal(await page.locator('.ds-zoom >> nth=1').locator('.ds-zoom-mark').count(), 0, 'mark={false} leaves it out');
    const img = await view.locator('.ds-zoom-stage img').evaluate((i) => { const c = getComputedStyle(i), b = i.getBoundingClientRect(); return { size: c.backgroundSize, place: c.backgroundPosition, image: c.backgroundImage, ratio: b.width / b.height, own: i.width / i.height }; });
    assert.deepEqual([img.size, img.place], ['100% 200%', '0% 0%']); assert.match(img.image, /^url/);
    await view.locator('.ds-zoom-stage img').click();
    assert.equal(await view.evaluate((d) => d.open), true, 'a press on the picture leaves it open');
    await page.mouse.click(30, 850);
    await page.waitForFunction(() => !document.querySelectorAll('.ds-zoom-view')[1].open);
  });
  inEach('Popover as a sheet is as wide as the window, starts under its button, and holds the page still', '/parts/popover/', { viewport: { width: 390, height: 700 } }, async (page) => {
    await page.click('button:has-text("All pages")');
    const at = await page.$eval('#sheet', (s) => { const r = s.getBoundingClientRect(), b = document.querySelector('[popovertarget=sheet]').getBoundingClientRect(); const px = (n) => Math.abs(Math.round(n * 100) / 100); return { left: px(r.left), right: px(innerWidth - r.right), foot: px(innerHeight - r.bottom), under: r.top - b.bottom, held: getComputedStyle(document.documentElement).overflowY }; });
    assert.deepEqual([at.left, at.right, at.foot, at.held], [0, 0, 0, 'hidden']);
    assert.ok(Math.abs(at.under) < 2, JSON.stringify(at));
    await axe(page);
    await page.keyboard.press('Escape');
    await page.locator('#sheet').waitFor({ state: 'hidden' });
  });
  inEach('ZoomImage opens, fetching the large file only then', '/parts/zoomimage/', async (page) => {
    assert.deepEqual(await page.locator('.ds-zoom').first().evaluate((b) => [b, b.querySelector('img')].map((e) => getComputedStyle(e).borderRadius === '0px')), [false, false], 'the picture has its button’s corners');
    const large = await page.getAttribute('.ds-zoom-stage img >> nth=0', 'src'), asked = () => page.evaluate((u) => performance.getEntriesByType('resource').some((r) => r.name.endsWith(u)), large);
    assert.equal(await asked(), false);
    await page.locator('.ds-zoom').first().click();
    await page.waitForFunction(() => document.querySelector('.ds-zoom-stage img').naturalWidth > 0);
    assert.ok(await asked());
    const box = await page.locator('.ds-zoom-stage img >> nth=0').boundingBox();
    assert.ok(box.width > 1000 && Math.abs(box.width / box.height - 1.6) < .02, JSON.stringify(box));
    await page.waitForTimeout(50); await axe(page);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.ds-zoom-view').open);
    assert.match(await page.evaluate(() => document.activeElement.className), /ds-zoom/);
  });
});

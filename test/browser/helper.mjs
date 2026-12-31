// What the browser tests share: the built playground on a port of its own, and a page in each browser.
// Build first (npm run build). BROWSERS=chrome,webkit,firefox picks which run; Chrome is the one on your computer.
// On GitHub (CI) it runs fewer at once and waits longer, because those computers are slower. What it checks is the same.
// MOTION=1 leaves the movement on; without it the pages are drawn for someone who asked for less.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, test } from 'node:test';
import { chromium, firefox, webkit } from 'playwright-core';

const SLOW = Boolean(process.env.CI);
/** How long to wait for something, in ms: this long here, and longer on GitHub. */
export const patience = (ms) => (SLOW ? Math.max(ms * 6, 20_000) : ms);
/** How many tests of a set run at once. */
export const atOnce = (n) => (SLOW ? 2 : n);
/** Tries a check until it holds. It fails, with the check's own message, if it never does. */
export const settles = async (check) => {
  for (const end = Date.now() + patience(2000); ; await new Promise((r) => setTimeout(r, 25))) {
    try { return await check(); } catch (e) { if (Date.now() > end) throw e; }
  }
};

const DIST = fileURLToPath(new URL('../../playground/dist/', import.meta.url));
if (!existsSync(DIST)) throw new Error('Build the playground first: npm run build');
const TYPES = { '.html': 'text/html', '.mjs': 'text/javascript', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const servers = [];
/** Serves a folder on a port of its own, until the tests end. */
export const serve = async (dir) => {
 const server = createServer((req, res) => {
  let file = join(dir, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  // Browsers ask for this on their own, and an example page leaves its icon to the site.
  if (req.url === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  if (!file.startsWith(dir) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
 await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
 servers.push(server);
 return { url: `http://127.0.0.1:${server.address().port}` };
};
export const { url } = await serve(DIST);

const ENGINES = { chrome: () => chromium.launch({ channel: 'chrome' }), webkit: () => webkit.launch(), firefox: () => firefox.launch() };
const names = (process.env.BROWSERS ?? 'chrome,webkit').split(',');
const browsers = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await ENGINES[n]()])));
after(async () => { await Promise.all(Object.values(browsers).map((b) => b.close())); servers.forEach((s) => s.close()); });

/** Runs a test in every browser. It gets a page, already at `path`, and fails if the page logged an error. */
export const inEach = (name, path, options, run) => {
  if (typeof options === 'function') [options, run] = [{}, options];
  const { only = names, ...context } = options;
  for (const n of names.filter((b) => only.includes(b))) {
    test(`${name} (${n})`, async () => {
      const tab = await browsers[n].newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: process.env.MOTION ? 'no-preference' : 'reduce', ...context });
      const page = await tab.newPage(), errors = [];
      page.setDefaultTimeout(patience(5000));
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      try { await page.goto(new URL(path, url).href); await run(page, n); assert.deepEqual(errors, [], 'the page logged errors'); }
      finally { await tab.close(); }
    });
  }
};

/** Tab. On a Mac, Safari's Tab key stops only at fields unless a setting is on, and Option-Tab stops at everything. */
export const tabKey = (page, engine, back = false) => page.keyboard.press(`${engine === 'webkit' && process.platform === 'darwin' ? 'Alt+' : ''}${back ? 'Shift+' : ''}Tab`);
/** The id of what has the focus, or its text. */
export const focused = (page) => page.evaluate(() => document.activeElement?.id || document.activeElement?.textContent?.trim());

const axeSource = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
export const axe = async (page, rules = {}) => {
  await page.evaluate(axeSource);
  const found = await page.evaluate((r) => window.axe.run(document, { rules: r }).then((x) => x.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)), rules);
  assert.deepEqual(found, [], 'axe');
};
export const noSideways = async (page) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page scrolls sideways');

/** Every fixture gets this: axe, and no sideways scroll, at three widths. */
export const sound = (path, rules) => {
  for (const width of [1440, 390, 320]) inEach(`${path} passes axe and fits at ${width}px`, path, { viewport: { width, height: 800 } }, async (page) => { await axe(page, rules); await noSideways(page); });
};

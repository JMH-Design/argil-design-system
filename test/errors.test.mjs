// A mistake in how a part is used stops the build and says what to do. Each part is drawn on its own, by Astro itself.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { getViteConfig } from 'astro/config';
import { createServer } from 'vite';

let server, container;
const load = async (path) => (await server.ssrLoadModule(path));
before(async () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const config = await getViteConfig({ root, logLevel: 'silent', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] } }, { root, logLevel: 'silent' })({ command: 'serve', mode: 'test' });
  server = await createServer(config);
  const { experimental_AstroContainer: Container } = await load('astro/container');
  container = await Container.create();
});
after(() => server?.close());

const draw = async (part, props, slots = {}) => container.renderToString((await load(`/src/components/${part}.astro`)).default, { props, slots });
const stops = (name, part, props, slots, says) => test(name, () => assert.rejects(() => draw(part, props, slots), (e) => { assert.match(e.message, says); return true; }));

const two = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], panels = { a: 'One', b: 'Two' };
test('the same parts, used rightly, draw', async () => {
  assert.match(await draw('Tabs', { label: 'T', items: two }, panels), /role="tablist"/);
  assert.match(await draw('Checkbox', { label: 'Yes' }), /type="checkbox"/);
  assert.match(await draw('Icon', { name: 'check' }), /<svg/);
  assert.match(await draw('ZoomImage', { src: '/a.png', alt: 'A', width: 4, height: 3 }), /<img/);
});
stops('Tabs with no items', 'Tabs', { label: 'T', items: [] }, {}, /Tabs "T": it has no items/);
stops('Tabs with an id twice', 'Tabs', { label: 'T', items: [two[0], two[0]] }, panels, /two tabs have the id "a"/);
stops('Tabs that open on a tab that isn’t there', 'Tabs', { label: 'T', items: two, selected: 'z' }, panels, /selected is "z"/);
stops('Tabs with a panel missing', 'Tabs', { label: 'T', items: two }, { a: 'One' }, /no panel for "b"/);
stops('Checkbox with no label', 'Checkbox', { name: 'ok' }, {}, /Checkbox "ok": it has no label/);
stops('Icon with a name that isn’t in the set', 'Icon', { name: 'unicorn' }, {}, /there's no "unicorn"/);
stops('ZoomImage from an address, with no size', 'ZoomImage', { src: '/a.png', alt: 'A' }, {}, /give its width and height/);
stops('Stack with a gap that isn’t a step', 'Stack', { gap: 13 }, { default: 'x' }, /13 isn't a spacing step/);

test('the steps a layout part takes are the space tokens', async () => {
  const { STEPS } = await load('/src/lib/space.ts');
  const { space } = JSON.parse(readFileSync(new URL('../tokens/foundation.tokens.json', import.meta.url), 'utf8'));
  assert.deepEqual([...STEPS], Object.keys(space).filter((k) => /^\d+$/.test(k)).map(Number));
});

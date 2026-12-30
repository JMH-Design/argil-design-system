// What styles.css promises a site that imports it: it touches nothing but its own classes, and your styles win.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import postcss from 'postcss';
import { PREFIX, cssName, tokens } from '../scripts/tokens.mjs';

const dir = new URL('../src/', import.meta.url);
const files = readdirSync(dir, { recursive: true }).map(String).filter((f) => /\.(css|astro)$/.test(f));
const text = (f) => readFileSync(new URL(f, dir), 'utf8');
// An .astro file's styles are its <style> blocks.
const sheets = files.map((f) => [f, postcss.parse(f.endsWith('.astro') ? [...text(f).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n') : text(f))]);
const OPTIONAL = ['styles/base.css', 'styles/fonts.css'];   // these style plain HTML, and say so
const GENERATED = 'styles/tokens.css';
const inKeyframes = (rule) => /keyframes$/.test(rule.parent?.name ?? '');
const layerOf = (node) => { for (let n = node.parent; n; n = n.parent) if (n.type === 'atrule' && n.name === 'layer') return n.params; };

test('every selector is ours', () => {
  const own = new RegExp(`^:root$|^\\[data-theme=|\\.${PREFIX}-|\\[class\\^="${PREFIX}-"|^${PREFIX}-`);
  for (const [f, css] of sheets) if (!OPTIONAL.includes(f)) css.walkRules((r) => { if (!inKeyframes(r)) for (const s of r.selectors) assert.match(s, own, `${f}: ${s}`); });
});
test('on :root there are only variables', () => {
  for (const [f, css] of sheets) if (!OPTIONAL.includes(f)) css.walkRules((r) => { if (r.selectors.includes(':root')) r.walkDecls((d) => assert.match(d.prop, /^--/, `${f}: ${d}`)); });
});
test('every rule is in one of our layers', () => {
  for (const [f, css] of sheets) css.walkRules((r) => { if (!inKeyframes(r)) assert.match(layerOf(r) ?? 'no layer', new RegExp(`^${PREFIX}\\.`), `${f}: ${r.selector}`); });
});
test('nothing uses a token that doesn’t exist', () => {
  const known = new Set(tokens.map((t) => cssName(t.path)));
  // One with a fallback is a component's own setting, such as --ds-focus-offset.
  for (const f of files) for (const [, name] of text(f).matchAll(/var\((--ds-[\w-]+)\s*\)/g)) assert.ok(known.has(name) || text(f).includes(`${name}:`), `${f}: ${name}`);
});
test('colors come from the roles, never typed by hand or from the palette', () => {
  for (const [f, css] of sheets) if (f !== GENERATED) css.walkDecls((d) => assert.doesNotMatch(d.value, /#[\da-f]{3,8}\b|\b(rgb|hsl|oklch)a?\(|--ds-palette-/i, `${f}: ${d}`));
});
test('nothing needs !important', () => {
  for (const [f, css] of sheets) css.walkDecls((d) => assert.ok(!d.important, `${f}: ${d}`));
});
test('the README names every part, and says how many there are', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8'), index = text('index.ts');
  const parts = readdirSync(new URL('components/', dir)).map((f) => f.replace('.astro', '')).filter((n) => !['Check', 'FieldError'].includes(n));
  const table = readme.split('## Components')[1].split('\n\nStorybook')[0];
  for (const n of parts) { assert.match(table, new RegExp(`\\b${n}\\b`), `README: ${n}`); assert.ok(index.includes(`./components/${n}.astro`), `index.ts: ${n}`); }
  assert.ok(readme.includes(`${parts.length} components`), `there are ${parts.length}`);
});
test('the control edge is only on controls: a card, a menu or a dialog takes the hairline', () => {
  const controls = /^\.ds-(input|field-horizontal \.ds-field-row|checkbox|radio|switch)$/;
  for (const [f, css] of sheets) if (f !== GENERATED) css.walkDecls((d) => {
    if (d.value.includes(`--${PREFIX}-color-border-control`)) for (const s of d.parent.selectors) assert.match(s, controls, `${f}: ${s} isn't a control, so its edge is --${PREFIX}-color-border`);
  });
});

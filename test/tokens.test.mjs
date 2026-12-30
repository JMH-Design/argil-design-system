import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contrast } from '../scripts/contrast.mjs';
import { cssName, resolve, toCss, tokens } from '../scripts/tokens.mjs';

// The last two are where you type: sunk into the page, and into a card.
const GROUNDS = [['background'], ['surface'], ['raised'], ['sunk', 'background'], ['sunk', 'surface']];
const STATUS = ['danger', 'success', 'warning', 'info'];
const atLeast = (min, name, ...ground) => { const c = contrast(name, ...ground); assert.ok(c >= min, `${name} on ${ground.join(' over ')} is ${c.toFixed(2)} to 1, under ${min}`); };

test('every token has a type, a value and a name of its own', () => {
  const names = tokens.map((t) => cssName(t.path));
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
  for (const t of tokens) { assert.ok(t.type, `${t.path.join('.')} has no $type`); assert.ok(toCss(t)); assert.ok(resolve(t.value) !== undefined); }
});
test('text is readable on every ground (WCAG 1.4.3, 4.5 to 1)', () => {
  for (const g of GROUNDS) for (const c of ['text', 'text-muted', 'text-subtle', 'link', 'accent', ...STATUS]) atLeast(4.5, c.replace('text-', 'text.'), ...g);
  for (const c of ['text', 'text.muted', 'accent', 'danger']) atLeast(4.5, c, 'hover');
});
test('a control’s edge, a chosen edge and the focus ring show on every ground (WCAG 1.4.11, 3 to 1)', () => {
  for (const g of GROUNDS) for (const c of ['border.control', 'border.strong', 'focus']) atLeast(3, c, ...g);
});
test('text on a solid fill is readable', () => {
  for (const c of ['primary', 'accent', ...STATUS]) atLeast(4.5, `on-${c}`, c);
});
test('text on a tint is readable, whatever is under the tint', () => {
  for (const g of GROUNDS) for (const c of ['accent', ...STATUS]) for (const words of [c, 'text', 'text.muted']) atLeast(4.5, words, `${c}-subtle`, ...g);
});
test('code is readable on a surface', () => {
  for (const t of tokens.filter((x) => x.path[1] === 'code')) atLeast(4.5, t.path.slice(1).join('.'), 'surface');
});

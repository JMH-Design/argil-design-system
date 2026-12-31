// What the guide for coding agents says has to be true: every component, option value and token it names is in the code.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const guide = read('AGENTS.md'), full = read('llms-full.txt'), css = read('src/styles/tokens.css');
const exported = /export \{ ([^}]+) \};/.exec(read('src/index.ts'))[1].split(', ');
const examples = readdirSync(new URL('../examples/', import.meta.url));

test('the reference has every component', () => {
  assert.deepEqual(exported.filter((n) => !full.includes(`### ${n}\n`)), []);
});
test('the guide only names components that exist', () => {
  const named = [...guide.matchAll(/<([A-Z]\w+)/g), ...guide.matchAll(/`([A-Z][a-z]\w+)`/g)].map((m) => m[1]);
  assert.ok(named.length > 40);
  assert.deepEqual([...new Set(named)].filter((n) => !exported.includes(n)), []);
});
test('the guide chooses between all but the plainest components', () => {
  const plain = ['Avatar', 'Byline', 'Carousel', 'CodeBlock', 'Fact', 'Glass', 'Kbd', 'NavList', 'Separator', 'SkipLink', 'StepPill', 'Textarea', 'VisuallyHidden', 'ZoomImage', 'Icon'];
  const table = guide.slice(guide.indexOf('## Choose a component'), guide.indexOf('## Rules'));
  assert.deepEqual(exported.filter((n) => !plain.includes(n) && !new RegExp(`\`${n}\``).test(table)), []);
});
test('the guide and the examples only use tokens that exist', () => {
  for (const [file, text] of [['AGENTS.md', guide], ...examples.map((e) => [e, read(`examples/${e}`)])]) {
    const tokens = [...new Set(text.match(/--ds-[\w-]*\w/g))].filter((t) => t !== '--ds-palette');
    assert.deepEqual(tokens.filter((t) => !css.includes(`${t}:`)), [], file);
  }
});
test('the guide lists the spacing steps there are', () => {
  const steps = [...css.matchAll(/--ds-space-(\d+):/g)].map((m) => m[1]).join(', ');
  assert.ok(guide.includes(`no others: ${steps}`), steps);
});
test('the variants the guide names are the button’s', () => {
  const button = /interface ButtonProps \{[\s\S]*?\n\}/.exec(full)[0];
  for (const v of ['fill', 'soft', 'text', 'danger']) assert.ok(button.includes(`'${v}'`) && guide.includes(v), v);
});
test('every example starts with what it is', () => {
  for (const e of examples) assert.match(read(`examples/${e}`), /^---\n\/\/ .+\.\n/, e);
});

// The scorer behind evals/: a page's mistakes are found, and a page without any gets none.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { typeErrors, written } from '../evals/score.mjs';

const count = (page) => {
  const dir = mkdtempSync(join(tmpdir(), 'argil-score-'));
  try {
    mkdirSync(join(dir, 'src/pages'), { recursive: true }); writeFileSync(join(dir, 'src/pages/index.astro'), page);
    return Object.fromEntries(Object.entries(written(dir)).map(([k, v]) => [k, v.length]));
  } finally { rmSync(dir, { recursive: true }); }
};
const NONE = { typedColors: 0, typedSizes: 0, unknownTokens: 0, reachingIn: 0, handmade: 0 };

test('a page built from tokens and components has no mistakes', () => {
  assert.deepEqual(count(`---\nimport { Button } from 'argil-design-system';\nconst a = '<button>';\n---
<main><Button>Send</Button></main>
<style>main { max-width: 60rem; margin: 0 auto; padding: var(--ds-space-48) var(--ds-space-gutter); color: var(--ds-color-text, #fff); border: 1px solid var(--ds-color-border); background: transparent; }
@media (width < 600px) { main { gap: 0; } }</style>`), NONE);
});

test('typed values, made-up tokens, hand-drawn controls and reaching into a component are each counted', () => {
  assert.deepEqual(count(`<button style="color: white">x</button><input type="hidden" /><select></select>
<style>.a { color: #fff; font-size: 14px; padding: 10px var(--ds-space-8); margin: var(--ds-space-10); transition: opacity 200ms; } .ds-button { color: var(--ds-palette-sand-500); }</style>`),
  { typedColors: 2, typedSizes: 3, unknownTokens: 1, reachingIn: 2, handmade: 2 });
});

test('type errors are read through color codes, and a count that disagrees stops the run', () => {
  const line = "\x1b[96msrc/pages/index.astro\x1b[0m:\x1b[93m6\x1b[0m:\x1b[93m33\x1b[0m - \x1b[91merror\x1b[0m\x1b[90m ts(2322): \x1b[0mType '\"primary\"' is not assignable.";
  assert.equal(typeErrors(`${line}\nResult (2 files): \n- 1 error\n- 0 warnings\n`).length, 1);
  assert.equal(typeErrors('Result (2 files): \n- 0 errors\n').length, 0);
  assert.throws(() => typeErrors('Result (2 files): \n- 2 errors\n'), /says 2 errors/);
});

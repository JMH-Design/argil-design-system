// Writes src/styles/tokens.css from the token files.
//   npm run tokens         write it
//   npm run check:tokens   fail if it's out of date
import { readFileSync, writeFileSync } from 'node:fs';
import { PREFIX, cssName, themes, toCss } from './tokens.mjs';

const lines = (list, pad) => list.map((t) => `${pad}${cssName(t.path)}: ${toCss(t)};`).join('\n');
const isMade = (t) => toCss(t).includes(`var(--${PREFIX}-color-`);
const made = themes.dark.filter(isMade), plain = themes.dark.filter((t) => !isMade(t));
const still = themes.foundation.filter((t) => t.type === 'duration');

const css = `/* Generated from tokens/*.tokens.json by \`npm run tokens\`. Don't edit it by hand. */
@layer ds.tokens {
  :root {
${lines(themes.foundation, '    ')}
  }

  /* The roles. Set one yourself on :root and it holds for the whole page. */
  :root {
${lines(plain, '    ')}
  }

  /* The roles made from another role. data-theme="dark" works them out again on that element, so a part of a page can have
     its own accent, and its links, focus ring and tints follow. */
  :root, [data-theme="dark"] {
${lines(made, '    ')}
  }

  [data-theme="dark"] { color-scheme: dark; }

  /* With reduced motion, nothing that uses these moves. */
  @media (prefers-reduced-motion: reduce) {
    :root {
${still.map((t) => `      ${cssName(t.path)}: 0.01ms;`).join('\n')}
    }
  }
}
`;

const file = new URL('../src/styles/tokens.css', import.meta.url);
if (process.argv.includes('--check')) {
  let now = '';
  try { now = readFileSync(file, 'utf8'); } catch {}
  if (now !== css) { console.error('src/styles/tokens.css is out of date. Run: npm run tokens'); process.exit(1); }
  console.log('✓ tokens.css matches the token files.');
} else {
  writeFileSync(file, css);
  console.log(`Wrote ${themes.foundation.length + themes.dark.length} tokens to src/styles/tokens.css`);
}

// Counts the mistakes in a page an agent built. Everything here is counted by a script: nobody, and no model, judges it.
// These counts were settled before the agent guide was written.
//   node evals/score.mjs <project folder> <task id>
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { tasks } from './tasks.mjs';

const here = fileURLToPath(new URL('..', import.meta.url));
const run = (cwd, ...args) => new Promise((done) => execFile('npx', args, { cwd, maxBuffer: 1e8, env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', NO_COLOR: '1' } }, (e, out, err) => done({ ok: !e, out: out + err })));
const read = (f) => readFileSync(f, 'utf8');

/** Every --ds- name the package has: its tokens, and the few a component lets you set. */
const known = new Set(globSync('src/**/*.{css,astro,ts}', { cwd: here }).flatMap((f) => read(join(here, f)).match(/--ds-[\w-]*\w/g) ?? []));
const NAMED = /\b(white|black|red|green|blue|gr[ae]y|orange|yellow|purple|pink|teal|navy|silver|gold|tomato|crimson)\b/i;
const COLOR = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/i;
const SPACED = /^(font-size|font-family|font|padding|margin|gap|row-gap|column-gap|border-radius|padding-\w+(-\w+)?|margin-\w+(-\w+)?|border-[\w-]+-radius|transition|transition-duration|box-shadow)$/;
const TYPED = /(?<![\w.-])(\d*\.)?\d+(px|rem|em|ms|s)\b/g;

/** The CSS someone wrote: style blocks, style files and style attributes, as [property, value]. */
const declarations = (file, text) => {
  const css = file.endsWith('.css') ? [text] : [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
  const inline = [...text.matchAll(/\sstyle=(?:"([^"]*)"|\{`([^`]*)`\})/g)].map((m) => `x{${m[1] ?? m[2]}}`);
  return [...css, ...inline].flatMap((c) => [...c.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|[;{])\s*([\w-]+)\s*:\s*([^;{}]+)(?=[;}]|$)/g)].map((m) => [m[1], m[2].trim()]));
};

export const written = (dir) => {
  const found = { typedColors: [], typedSizes: [], unknownTokens: [], reachingIn: [], handmade: [] };
  for (const f of globSync('src/**/*.{astro,css}', { cwd: dir })) {
    const text = read(join(dir, f));
    for (const [property, value] of declarations(f, text)) {
      // What a fallback says inside var() only counts when the token is there, so leave it out.
      const bare = value.replace(/var\((--[\w-]+)[^()]*(\([^()]*\)[^()]*)*\)/g, '');
      if (COLOR.test(bare) || (/color|background|border|fill|stroke|shadow/.test(property) && NAMED.test(bare))) found.typedColors.push(`${property}: ${value}`);
      if (SPACED.test(property)) {
        const typed = (bare.match(TYPED) ?? []).filter((v) => !['1px', '0px'].includes(v));
        if (typed.length || (property === 'font-family' && !/^(inherit|)$/.test(bare.trim()))) found.typedSizes.push(`${property}: ${value}`);
      }
    }
    for (const name of new Set(text.match(/--ds-[\w-]*\w/g))) if (!known.has(name)) found.unknownTokens.push(name);
    for (const m of text.matchAll(/--ds-palette-[\w-]+/g)) found.reachingIn.push(m[0]);
    for (const [, css] of text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) for (const m of css.matchAll(/\.ds-(?!label|title|prose|visually-hidden)[\w-]+/g)) found.reachingIn.push(m[0]);
    const markup = text.replace(/^---[\s\S]*?\n---/, '').replace(/<(style|script)[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<!--[\s\S]*?-->/g, '');
    for (const m of markup.matchAll(/<(button|input|select|textarea|dialog|table|details|progress)\b(?![^>]*type="hidden")/g)) found.handmade.push(m[0]);
  }
  return found;
};

/** What `astro check` found. Its own total has to agree, so a change in how it prints can't pass for a clean page. */
export const typeErrors = (printed) => {
  const text = printed.replace(/\x1b\[[\d;]*m/g, ''), total = /^- (\d+) errors?$/m.exec(text)?.[1];
  const errors = [...text.matchAll(/^(.*?:\d+:\d+) - error (.*)$/gm)].map((m) => `${m[1]} ${m[2]}`);
  if (Number(total) !== errors.length) throw new Error(`astro check says ${total} errors, and ${errors.length} were read:\n${text.slice(-800)}`);
  return errors;
};

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const PHOTO = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"><rect width="1200" height="900" fill="#55504a"/></svg>');
const serve = (dir) => new Promise((ready) => {
  const server = createServer((q, r) => {
    const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (path.startsWith('/photos/')) return r.writeHead(200, { 'content-type': 'image/svg+xml' }).end(PHOTO);
    const file = join(dir, path.endsWith('/') ? `${path}index.html` : path);
    if (!existsSync(file)) return r.writeHead(path === '/favicon.ico' ? 204 : 404).end();
    r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
  }).listen(0, '127.0.0.1', () => ready(server));
});

const seen = async (dir, task, shot) => {
  const server = await serve(join(dir, 'dist')), browser = await chromium.launch({ channel: 'chrome' });
  const found = { accessibility: [], sideways: [], errors: [], missing: [], mainButtons: [], spacing: [] };
  try {
    for (const [name, width, height] of [['laptop', 1280, 800], ['phone', 390, 844]]) {
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), page = await context.newPage();
      page.on('pageerror', (e) => found.errors.push(`${name}: ${e.message}`));
      await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForTimeout(600);
      await page.addScriptTag({ path: join(here, 'node_modules/axe-core/axe.min.js') });
      const axe = await page.evaluate(() => window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
      for (const v of axe.violations) for (const n of v.nodes) found.accessibility.push(`${name}: ${v.id} ${n.target.join(' ')}`);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) found.sideways.push(name);
      // "One in a view": the most main buttons any one screenful holds, past the first.
      const tops = await page.evaluate(() => [...document.querySelectorAll('.ds-button-fill')].filter((b) => !b.closest('dialog, [popover]') && b.checkVisibility()).map((b) => b.getBoundingClientRect().top + scrollY));
      const most = Math.max(0, ...tops.map((t) => tops.filter((u) => u >= t && u < t + height).length));
      if (most > 1) found.mainButtons.push(...Array(most - 1).fill(`${name}: ${most} in one view`));
      // A heading belongs with what's under it, so it neither touches it nor drifts away; and accordions in a row are one box.
      // Added after the first round: its pages passed every other count with a heading's own text a screen away.
      if (name === 'laptop') found.spacing.push(...await page.evaluate(() => {
        const shown = (e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest('dialog, [popover], .ds-visually-hidden') && e.getClientRects().length;
        const all = [...document.querySelectorAll('main *')].filter(shown), wrong = [];
        for (const h of document.querySelectorAll('main :is(h1, h2, h3, h4)')) {
          if (!shown(h) || h.closest('[class*="ds-"]:not(.ds-stack, .ds-grid, .ds-card)') || /ds-/.test(h.className)) continue;
          const low = h.getBoundingClientRect().bottom;
          const next = all.slice(all.indexOf(h) + 1).find((e) => !h.contains(e) && !e.contains(h) && e.getBoundingClientRect().height > 0 && e.getBoundingClientRect().top >= low - 4);
          const gap = next && Math.round(next.getBoundingClientRect().top - low);
          if (next && (gap < 6 || gap > 56)) wrong.push(`${gap}px under "${h.textContent.trim().slice(0, 40)}"`);
        }
        const rows = all.filter((e) => e.matches('details.ds-accordion, .ds-accordion'));
        for (const [i, a] of rows.entries()) { const gap = Math.round((rows[i + 1]?.getBoundingClientRect().top ?? 0) - a.getBoundingClientRect().bottom); if (rows[i + 1] && a.parentElement === rows[i + 1].parentElement && gap > 8) { wrong.push(`${gap}px between accordions`); break; } }
        return wrong;
      }));
      if (name === 'laptop') for (const [role, label, least] of task.needs) {
        const roles = role instanceof RegExp ? ['button', 'link'] : [role];
        let count = 0;
        for (const r of roles) count += await page.getByRole(r, { name: label.source === '.' ? undefined : label, includeHidden: true }).count();
        if (count < least) found.missing.push(`${role} ${label}: ${count} of ${least}`);
      }
      if (shot) await page.screenshot({ path: `${shot}-${name}.png`, fullPage: true });
      await context.close();
    }
  } finally { await browser.close(); server.close(); }
  return found;
};

export const score = async (dir, id, shot) => {
  const task = tasks.find((t) => t.id === id), found = written(dir);
  const check = await run(dir, 'astro', 'check');
  found.types = typeErrors(check.out);
  const build = await run(dir, 'astro', 'build');
  found.build = build.ok && existsSync(join(dir, 'dist/index.html')) ? [] : [build.out.slice(-600)];
  if (!found.build.length) Object.assign(found, await seen(dir, task, shot));
  const counts = Object.fromEntries(Object.entries(found).map(([k, v]) => [k, v.length]));
  return { counts, total: Object.values(counts).reduce((a, b) => a + b, 0), found };
};

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(await score(process.argv[2], process.argv[3], process.argv[4]), null, 2));

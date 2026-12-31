// Sets two sets of results side by side: what `node evals/run.mjs` saved with --out.
//   node evals/compare.mjs <folder before> <folder after>
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tasks } from './tasks.mjs';

const load = (dir) => globSync('*-*-[0-9]*.json', { cwd: dir }).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
const middle = (list) => { const s = [...list].sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const line = (rows) => ({
  pages: rows.length, mistakes: rows.reduce((a, r) => a + r.total, 0),
  clean: rows.filter((r) => !r.total).length, steps: middle(rows.map((r) => r.turns)), seconds: middle(rows.map((r) => r.seconds)),
  dollars: Number((rows.reduce((a, r) => a + r.dollars, 0) / rows.length).toFixed(3)),
});
const sets = Object.fromEntries(process.argv.slice(2).map((dir) => [dir.split('/').at(-1), load(dir)]));
for (const set of ['fresh', 'held-out', 'practice']) {
  const ids = tasks.filter((t) => t.set === set).map((t) => t.id), table = {}, kinds = {};
  for (const [name, all] of Object.entries(sets)) {
    const rows = all.filter((r) => ids.includes(r.task));
    if (!rows.length) continue;
    table[`${name}, all`] = line(rows);
    for (const model of new Set(rows.map((r) => r.model))) table[`${name}, ${model}`] = line(rows.filter((r) => r.model === model));
    for (const id of ids) table[`${name}, ${id}`] = line(rows.filter((r) => r.task === id));
    for (const r of rows) for (const [k, n] of Object.entries(r.counts)) if (n) (kinds[k] ??= {})[name] = (kinds[k][name] ?? 0) + n;
  }
  if (!Object.keys(table).length) continue;
  console.log(`\n${set}: steps, seconds are the middle one; dollars the average`); console.table(table); console.log('mistakes by kind'); console.table(kinds);
}

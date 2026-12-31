// Has an agent build each page, in an empty Astro project with Argil installed, and counts the mistakes. Needs Claude Code,
// signed in, and Google Chrome. Every run costs real tokens.
//   node evals/run.mjs <name> <package> <file to read first> [--set practice|held-out] [--models a,b] [--times 1]
//   node evals/run.mjs before argil-design-system@0.1.0 README.md --set held-out --times 3
// The agent can read and write in its project, and run its build and its type check. It can't see this repo or the web.
import { execFile, execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { score } from './score.mjs';
import { tasks } from './tasks.mjs';

const { values, positionals: [name, source, first] } = parseArgs({ allowPositionals: true, options: { set: { type: 'string', default: 'practice' }, models: { type: 'string', default: 'claude-sonnet-5-6,claude-haiku-5-5' }, times: { type: 'string', default: '1' }, out: { type: 'string' }, at: { type: 'string', default: '4' } } });
const here = fileURLToPath(new URL('.', import.meta.url));
const out = resolve(values.out ?? mkdtempSync(join(tmpdir(), 'argil-evals-')), name);
mkdirSync(out, { recursive: true });

// One project with everything installed, copied for each run.
const base = join(out, 'base');
if (!existsSync(join(base, 'node_modules'))) {
  cpSync(join(here, 'project'), base, { recursive: true }); mkdirSync(join(base, 'src/pages'), { recursive: true });
  execFileSync('npm', ['install', '--no-audit', '--no-fund', existsSync(source) ? resolve(source) : source], { cwd: base, stdio: 'ignore' });
}

const ask = (task) => `${task.ask}

It's an Astro project with nothing in it yet. Put the page at src/pages/index.astro. Its interface is built with the argil-design-system package, which is installed: read node_modules/argil-design-system/${first} before you write anything. Don't install anything else. When you're done, \`npm run check\` and \`npm run build\` should pass.`;

const agent = (dir, task, model) => new Promise((done) => {
  const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' };
  for (const k of Object.keys(env)) if (k.startsWith('CLAUDE')) delete env[k];
  const child = execFile('claude', ['-p', ask(task), '--model', model, '--setting-sources', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence',
    '--tools', 'Read,Write,Edit,Glob,Grep,Bash', '--permission-mode', 'acceptEdits', '--permission-prompts', 'none', '--allowedTools', 'Bash(npm run check)', 'Bash(npm run build)',
    '--max-budget-usd', '3', '--output-format', 'json'], { cwd: dir, env, maxBuffer: 1e8, timeout: 15 * 60_000 }, (e, text) => {
    try { done(JSON.parse(text)); } catch { done({ is_error: true, result: String(e ?? text).slice(0, 500) }); }
  });
  child.stdin.end();
});

const jobs = Array.from({ length: Number(values.times) }, (_, n) => tasks.filter((t) => t.set === values.set).flatMap((task) => values.models.split(',').map((model) => ({ task, model, n: n + 1 })))).flat();
const results = [];
let stopped;
const work = async () => {
  for (let job; (job = jobs.shift());) {
    const id = `${job.task.id}-${job.model.split('-')[1]}-${job.n}`, dir = join(out, id), saved = join(out, `${id}.json`);
    if (existsSync(saved)) { results.push(JSON.parse(readFileSync(saved, 'utf8'))); continue; }
    execFileSync('cp', process.platform === 'darwin' ? ['-Rc', base, dir] : ['-R', '--reflink=auto', base, dir]);
    const said = await agent(dir, job.task, job.model);
    // An agent that was cut off didn't build a page, good or bad. Stop, save nothing, and carry on from here next time.
    if (said.is_error) { jobs.length = 0; rmSync(dir, { recursive: true }); stopped = `${id}: ${said.result ?? said.subtype}`; return; }
    const result = { id, task: job.task.id, model: job.model, run: job.n, turns: said.num_turns, seconds: Math.round((said.duration_ms ?? 0) / 1000), dollars: said.total_cost_usd, ...(await score(dir, job.task.id, join(out, id))) };
    writeFileSync(saved, JSON.stringify(result, null, 2));
    results.push(result);
    console.log(id.padEnd(22), String(result.total).padStart(3), 'mistakes', JSON.stringify(Object.fromEntries(Object.entries(result.counts).filter(([, v]) => v))), `${result.seconds}s $${result.dollars?.toFixed(2)}`);
  }
};
await Promise.all(Array.from({ length: Number(values.at) }, work));
const sum = (f) => results.reduce((a, r) => a + f(r), 0);
console.log(`${name}: ${results.length} pages, ${(sum((r) => r.total) / results.length).toFixed(1)} mistakes a page, ${results.filter((r) => !r.total).length} with none, $${sum((r) => r.dollars ?? 0).toFixed(2)}`);
if (stopped) { console.error(`Stopped, with pages still to build. ${stopped}`); process.exit(1); }

// Writes llms.txt and llms-full.txt, what a coding agent reads, from the components' own files: the comment at the top of
// each, its options and what's said about them, and the tokens. So neither can say something the code doesn't.
//   npm run docs                                    write them
//   npm run check:docs                              fail if they're out of date
//   node scripts/build-docs.mjs --publish <folder>  also put them, AGENTS.md and the examples in a built Storybook
import { copyFileSync, cpSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cssName, themes } from './tokens.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (file) => readFileSync(join(root, file), 'utf8');
const { version, homepage, name: pack } = JSON.parse(read('package.json'));

const GROUPS = ['Actions', 'Forms', 'Overlays', 'Navigation', 'Feedback', 'Content', 'Media', 'Layout'];
const exported = /export \{ ([^}]+) \};/.exec(read('src/index.ts'))[1].split(', ');
const groups = Object.fromEntries(globSync('stories/*.stories.ts', { cwd: root }).flatMap((f) => {
  const [, group, title] = /title: '(\w+)\/(\w+)'/.exec(read(f)) ?? [];
  return group ? [[title, group]] : [];
}));
// These two have no Storybook page of their own.
Object.assign(groups, { Fact: groups.Facts, Row: groups.Rows, Textarea: groups.Input });

const unindent = (text) => text.replace(/^ {2}/gm, '').trim();
/** One component, from its file. */
const part = (name) => {
  const source = read(`src/components/${name}.astro`);
  const top = /^---\n((?:\/\/.*\n)+)/.exec(source)[1].split('\n').map((l) => l.replace(/^\/\/ ?/, '')).join('\n');
  const about = top.replace(/\s*(?:Styles|Scripts?)(?:, [^:\n]+)?: [\s\S]*$/, '').trim();
  const words = about.replace(/(?:^ {2}.*(?:\n|$))+/gm, (code) => `\n\`\`\`astro\n${code.replace(/^ {2}/gm, '').trimEnd()}\n\`\`\`\n\n`).replace(/\n{3,}/g, '\n\n').trim();
  const block = (kind) => new RegExp(`export interface ${kind}\\b([^{]*)\\{\\n([\\s\\S]*?)\\n\\}`).exec(source);
  const props = block('Props'), slots = block('Slots');
  const also = [...source.matchAll(/^export interface (?!Props|Slots)(\w+)[^{]*\{\n[\s\S]*?\n\}/gm)].map((m) => m[0].replace(/^export /, ''))
    .concat([...source.matchAll(/^export type (?!Props|IconName)\w+ = .+;$/gm)].map((m) => m[0].replace(/^export /, '')));
  // A Button is a link or a button, so it has two.
  const elements = [...(props?.[1] ?? '').replace(/Pick<.*?>, .*?>/g, '').matchAll(/HTMLAttributes<'(\w+)'>/g)].map((m) => `\`<${m[1]}>\``).join(' or ');
  // The first sentence, for the short list.
  const [line] = /^[\s\S]*?(?:\.(?=\s|$)|:(?= {2}))/.exec(about.replace(/\n/g, ' ')) ?? [about];
  return { name, group: groups[name], line: line.replace(/:$/, '.').replace(new RegExp(`^${name}: (.)`), (_, c) => c.toUpperCase()), words, elements, props: props && unindent(props[2]), slots: slots && unindent(slots[2]), also };
};
const parts = exported.map(part);
for (const p of parts) if (!GROUPS.includes(p.group)) throw new Error(`${p.name} isn't in a group: give it a story.`);

const icons = [.../const paths = \{([\s\S]*?)\n\}/.exec(read('src/components/Icon.astro'))[1].matchAll(/'?([\w-]+)'?: '/g)].map((m) => m[1]);
const steps = themes.foundation.filter((t) => t.path[0] === 'space' && /^\d+$/.test(t.path[1])).map((t) => Number(t.path[1]));
const messages = read('src/lib/messages.ts').match(/export type Messages = .+/)[0].replace('export ', '');

const reference = (p) => [
  `### ${p.name}`, p.words,
  p.props && `\`\`\`ts\n${[...p.also, `interface ${p.name}Props {\n${p.props.replace(/^/gm, '  ')}\n}`].join('\n')}\n\`\`\``,
  p.slots && `Slots:\n\n\`\`\`ts\n${p.slots}\n\`\`\``,
  p.elements && `Any other attribute goes on the ${p.elements}.`,
].filter(Boolean).join('\n\n');

const tokenList = Object.values(themes).flat().filter((t) => t.path[0] !== 'palette' && !(t.path[0] === 'color' && t.path[1] === 'code'));
const tokenLines = tokenList.map((t) => `- \`${cssName(t.path)}\`${t.description ? `: ${t.description}` : ''}`).join('\n');

const url = homepage.replace(/\/$/, '');
const intro = `> ${JSON.parse(read('package.json')).description} ${exported.length} components, set through CSS variables, with scripts only where the browser needs help.`;
const examples = globSync('examples/*.astro', { cwd: root }).sort().map((file) => ({ file, line: /^---\n\/\/ (.+)/.exec(read(file))[1] }));

const files = {
  'llms.txt': `# Argil Design System

${intro}

Install it with \`npm install ${pack}\`. The same files are in the package, so an agent working in a project can read them from \`node_modules/${pack}/\`.

## Start here

- [AGENTS.md](${url}/AGENTS.md): how to build a page with it. Which component to use when, the rules of the look, and the mistakes to avoid.
- [llms-full.txt](${url}/llms-full.txt): every component's options, slots and an example, and every token.

## Example pages

${examples.map((e) => `- [${e.file.replace('examples/', '')}](${url}/${e.file}): ${e.line}`).join('\n')}

## Components

${GROUPS.map((g) => `### ${g}\n\n${parts.filter((p) => p.group === g).map((p) => `- ${p.name}: ${p.line}`).join('\n')}`).join('\n\n')}

## Optional

- [Storybook](${url}/): every component, drawn.
- [Code](https://github.com/JMH-Design/${pack})
- [npm](https://www.npmjs.com/package/${pack})
`,
  'llms-full.txt': `# Argil ${version}: every component and token

Generated from the code by \`npm run docs\`. How to put a page together is in AGENTS.md.

\`\`\`ts
import { Button } from '${pack}'; // every component is a named import
\`\`\`

Every component takes \`class\`, \`style\` and any HTML attribute. Shared types:

\`\`\`ts
type Space = ${[0, ...steps].join(' | ')};
type IconName = ${icons.map((i) => `'${i}'`).join(' | ')};
${messages}
\`\`\`

${GROUPS.map((g) => `## ${g}\n\n${parts.filter((p) => p.group === g).map(reference).join('\n\n')}`).join('\n\n')}

## Tokens

Use a color by its job. The raw palette isn't listed, because only the roles read it.

${tokenLines}
`,
};

const [flag, folder] = process.argv.slice(2);
for (const [file, text] of Object.entries(files)) {
  if (flag === '--check' || flag === '--publish') {
    if (read(file) !== text) { console.error(`✗ ${file} is out of date. Run: npm run docs`); process.exit(1); }
  } else writeFileSync(join(root, file), text);
}
if (flag === '--publish') {
  for (const file of [...Object.keys(files), 'AGENTS.md']) copyFileSync(join(root, file), join(folder, file));
  cpSync(join(root, 'examples'), join(folder, 'examples'), { recursive: true });
}
console.log(flag === '--check' ? '✓ llms.txt and llms-full.txt match the code.' : `✓ ${Object.keys(files).join(', ')} written.`);

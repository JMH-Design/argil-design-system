// What Storybook says about a part, read from the part itself: the comment at the top of its file, and the comment over
// each option.
const files = import.meta.glob<string>('../src/components/*.astro', { query: '?raw', import: 'default', eager: true });

export const about = (name: string, args: Record<string, unknown> = {}) => {
  const hidden = { table: { disable: true } };
  const source = files[`../src/components/${name}.astro`];
  if (!source) throw new Error(`There's no part called ${name}.`);
  const top = /^---\n((?:\/\/.*\n)+)/.exec(source)?.[1] ?? '';
  const lines = top.split('\n').map((l) => l.replace(/^\/\/ ?/, ''));
  // Lines that start further in are code.
  const words = lines.join('\n').replace(/(?:^ {2}.*(?:\n|$))+/gm, (code) => `\n\`\`\`html\n${code.replace(/^ {2}/gm, '').trimEnd()}\n\`\`\`\n\n`);
  const body = /export interface Props[^{]*\{([\s\S]*?)\n\}/.exec(source)?.[1] ?? '';
  const argTypes: Record<string, object> = { example: hidden, part: hidden };
  for (const [, says, option, optional, type] of body.matchAll(/(?: {2}\/\*\* (.*?) \*\/\n)? {2}'?([\w-]+)'?(\?)?: (.+);/g)) {
    if (!option || !type) continue;
    const choices = /^'[^']*'( \| '[^']*')+$/.test(type) ? type.split(' | ').map((c) => c.slice(1, -1)) : undefined;
    argTypes[option] = { description: says, type: { required: !optional }, table: { type: { summary: type } }, ...(option in args ? (choices ? { control: 'select', options: choices } : {}) : { control: false }) };
  }
  return { argTypes, parameters: { docs: { description: { component: words } } } };
};

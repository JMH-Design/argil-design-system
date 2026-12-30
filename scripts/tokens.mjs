// Reads the token files (Design Tokens format 2025.10, https://www.designtokens.org/tr/2025.10/format/) and turns each
// token into a CSS custom property. Where the format can't say something CSS can (a size that grows with the window, a
// tint mixed from another role), the token carries the CSS under $extensions, and $value holds the nearest plain value
// for other tools.
import dark from '../tokens/dark.tokens.json' with { type: 'json' };
import foundation from '../tokens/foundation.tokens.json' with { type: 'json' };

export const PREFIX = 'ds';
const CSS = 'design-system.css';

/** Every token in a file, flat: its path, type, value and notes. A group passes its $type down. */
const flatten = (node, path = [], type) => {
  const own = node.$type ?? type;
  if ('$value' in node) return [{ path, type: own, value: node.$value, css: node.$extensions?.[CSS], description: node.$description }];
  return Object.entries(node).flatMap(([key, child]) =>
    key === '$root' || !key.startsWith('$') ? flatten(child, [...path, key], own) : []);
};

export const themes = { foundation: flatten(foundation), dark: flatten(dark) };
export const tokens = [...themes.foundation, ...themes.dark];

export const cssName = (path) => `--${[PREFIX, ...path.filter((p) => p !== '$root')].join('-')}`;
const aliasOf = (value) => (typeof value === 'string' ? /^\{(.+)\}$/.exec(value)?.[1] : undefined);
const find = (ref) => {
  const hit = tokens.find((t) => t.path.join('.') === ref) ?? tokens.find((t) => t.path.join('.') === `${ref}.$root`);
  if (!hit) throw new Error(`No token called {${ref}}`);
  return hit;
};

/** A token's plain value, with every reference followed. */
export const resolve = (value) => { const ref = aliasOf(value); return ref ? resolve(find(ref).value) : value; };

const trim = (n) => String(Number(n.toFixed(4)));
const color = ({ colorSpace, components: [a, b, c], alpha = 1, hex }) => {
  const fade = alpha < 1 ? ` / ${alpha}` : '';
  if (colorSpace === 'hsl') return `hsl(${a} ${b}% ${c}%${fade})`;
  if (colorSpace !== 'srgb') throw new Error(`Colors are hsl or srgb here, not ${colorSpace}`);
  return hex && !fade ? hex : `rgb(${[a, b, c].map((n) => Math.round(n * 255)).join(' ')}${fade})`;
};
const size = ({ value, unit }) => (value ? `${trim(value)}${unit}` : '0');
const family = (names) => [names].flat().map((n) => (/\s/.test(n) ? `"${n}"` : n)).join(', ');
const shadow = (s) => [s.inset && 'inset', ...['offsetX', 'offsetY', 'blur', 'spread'].map((k) => write('dimension', s[k])), write('color', s.color)].filter(Boolean).join(' ');

const write = (type, value) => {
  const ref = aliasOf(value);
  if (ref) return `var(${cssName(find(ref).path)})`;
  switch (type) {
    case 'color': return color(value);
    case 'dimension': case 'duration': return size(value);
    case 'fontFamily': return family(value);
    case 'fontWeight': case 'number': return String(value);
    case 'cubicBezier': return `cubic-bezier(${value.join(', ')})`;
    case 'shadow': return [value].flat().map(shadow).join(', ');
    case 'typography': return `${write('fontWeight', value.fontWeight)} ${write('dimension', value.fontSize)}/${write('number', value.lineHeight)} ${write('fontFamily', value.fontFamily)}`;
    default: throw new Error(`Don't know how to write a ${type}`);
  }
};
export const toCss = (token) => token.css ?? write(token.type, token.value);

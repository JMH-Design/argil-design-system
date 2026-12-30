// WCAG contrast between two token colors. A see-through color is laid over its ground first.
import { resolve, tokens } from './tokens.mjs';

const toRgb = ({ colorSpace, components: [a, b, c] }) => {
  if (colorSpace === 'srgb') return [a, b, c];
  const s = b / 100, l = c / 100, k = (n) => (n + a / 30) % 12, f = (n) => l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)];
};
const luminance = (rgb) => rgb.map((v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
const colorOf = (name) => {
  const token = tokens.find((t) => t.path.filter((p) => p !== '$root').join('.') === `color.${name}`);
  if (!token) throw new Error(`No color called ${name}`);
  return resolve(token.value);
};
/** The color as it looks on a ground, or on a tint over a ground: paint('danger-subtle', 'surface'). */
const paint = (name, ...under) => {
  const c = colorOf(name), rgb = toRgb(c), alpha = c.alpha ?? 1;
  if (alpha === 1) return rgb;
  const ground = paint(...under);
  return rgb.map((v, i) => v * alpha + ground[i] * (1 - alpha));
};
export const contrast = (name, ...ground) => {
  const [hi, lo] = [luminance(paint(name, ...ground)), luminance(paint(...ground))].sort((a, b) => b - a);
  return (hi + .05) / (lo + .05);
};

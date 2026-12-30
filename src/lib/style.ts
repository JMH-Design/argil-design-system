import type { HTMLAttributes } from 'astro/types';

type Style = HTMLAttributes<'div'>['style'];
/** A part's own variables, then whatever style it was passed, which wins. */
export const joinStyle = (own: Record<string, string | number | undefined>, passed?: Style) => {
  const given = passed && typeof passed === 'object' ? Object.entries(passed) : [];
  const text = [...Object.entries(own), ...given].filter(([, v]) => v !== undefined && v !== null && v !== false).map(([k, v]) => `${k.startsWith('--') ? k : k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}:${v}`);
  return [...text, typeof passed === 'string' && passed].filter(Boolean).join(';') || undefined;
};

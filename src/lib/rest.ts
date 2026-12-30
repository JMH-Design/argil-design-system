/**
 * Splits what's passed to a part whose outer box isn't its control. The box gets the style, and the attribute Astro's
 * scoped styles look for (without it, a class from the page that uses the part does nothing). The control gets the rest.
 */
export const splitRest = (rest: Record<string, unknown>) => {
  const box: Record<string, unknown> = {}, control: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(rest)) (name === 'style' || name.startsWith('data-astro-cid-') ? box : control)[name] = value;
  return { box, control };
};

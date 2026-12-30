/** The spacing steps a layout part takes, in px: the --ds-space-* tokens. */
export const STEPS = [2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64] as const;
export type Space = 0 | (typeof STEPS)[number];

/** A step as CSS: 24 is var(--ds-space-24). Any other number stops the build. */
export const space = (step: Space) => {
  if (step && !STEPS.includes(step)) throw new Error(`${step} isn't a spacing step. Use 0, ${STEPS.join(', ')}.`);
  return step ? `var(--ds-space-${step})` : '0px';
};

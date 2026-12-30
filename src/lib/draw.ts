interface Slots { has(name: string): boolean; render(name: string, args?: unknown[]): Promise<string> }
/** Draws each item with the one function a part was given, if it was. One after another, so ids counted out inside follow the page's order. */
export const drawEach = async <T>(slots: Slots, items: readonly T[]) => {
  const out: (T & { html: string | undefined })[] = [], own = slots.has('default');
  for (const [i, item] of items.entries()) out.push({ ...item, html: own ? await slots.render('default', [item, i]) : undefined });
  return out;
};

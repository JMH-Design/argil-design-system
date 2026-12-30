// A switch is the browser's own checkbox, so it works without this. This lets it be dragged too, and follow the finger. It
// listens on the document, once, so it covers switches that a page navigation brings in. See components/Switch.astro.
let drag: { input: HTMLInputElement; id: number; from: number; start: number; at: number; far: number; on: boolean } | undefined;
let dragged = false;

document.addEventListener('pointerdown', (event) => {
  const input = event.target as HTMLInputElement;
  dragged = false;
  if (event.button || !input.matches?.('.ds-switch') || input.disabled) return;
  const start = input.checked ? 1 : 0, css = getComputedStyle(input);
  // How far the thumb goes, and which way is on.
  const far = (parseFloat(css.getPropertyValue('--travel')) || 18) * (css.direction === 'rtl' ? -1 : 1);
  drag = { input, id: event.pointerId, from: event.clientX, start, at: start, far, on: false };
  input.setPointerCapture(event.pointerId);
});
document.addEventListener('pointermove', (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  const by = event.clientX - drag.from;
  if (!drag.on && Math.abs(by) < 4) return;
  drag.on = dragged = true;
  drag.at = Math.min(1, Math.max(0, drag.start + by / drag.far));
  drag.input.dataset['drag'] = '';
  drag.input.style.setProperty('--at', String(drag.at));
});
const drop = (event: PointerEvent) => {
  if (!drag || event.pointerId !== drag.id) return;
  const { input, start, at, on } = drag;
  drag = undefined;
  if (!on) return;
  delete input.dataset['drag'];
  input.style.removeProperty('--at');
  // Pressed, not set, so the page hears its input and change events, as from any other press.
  if (event.type === 'pointerup' && (at > .5 ? 1 : 0) !== start) { dragged = false; input.click(); dragged = true; }
  // The click that ends a mouse's drag comes right after this. A finger's has none, so it mustn't swallow the next press.
  setTimeout(() => { dragged = false; });
};
document.addEventListener('pointerup', drop);
document.addEventListener('pointercancel', drop);
document.addEventListener('click', (event) => {
  if (dragged && (event.target as Element).matches?.('.ds-switch')) { event.preventDefault(); event.stopPropagation(); }
}, { capture: true });
export {};

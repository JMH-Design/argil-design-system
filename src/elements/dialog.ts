// Dialog and ZoomImage open and close with the browser's own button commands (commandfor, command) and closedby. This
// does the same in browsers that don't have them yet. It listens on the document, once, so it covers dialogs that a page
// navigation brings in.
const button = (event: Event) => (event.target as Element | null)?.closest?.<HTMLButtonElement>('button[commandfor]');

// Safari doesn't focus a button when it's clicked, so on closing, the browser has nowhere to return the focus to. This
// remembers which button it was.
const openers = new WeakMap<Element, HTMLButtonElement>();
document.addEventListener('click', (event) => {
  const by = button(event), dialog = by && document.getElementById(by.getAttribute('commandfor') ?? '');
  if (!by || !dialog || by.getAttribute('command') !== 'show-modal') return;
  openers.set(dialog, by);
  // Which side it comes from: up to 24px left or right of its place, by where the button is (dialog.css).
  const { left, width } = by.getBoundingClientRect();
  dialog.style.setProperty('--from', `${Math.round(((left + width / 2) / innerWidth - .5) * 48)}px`);
}, { capture: true });
document.addEventListener('close', (event) => {
  const dialog = event.target as Element, at = document.activeElement;
  if (at === document.body || dialog.contains(at)) openers.get(dialog)?.focus({ preventScroll: true });
}, { capture: true });

if (!('commandForElement' in HTMLButtonElement.prototype)) {
  document.addEventListener('click', (event) => {
    const by = button(event), dialog = by && document.getElementById(by.getAttribute('commandfor') ?? '');
    if (!(dialog instanceof HTMLDialogElement) || by?.disabled) return;
    const command = by?.getAttribute('command');
    if (command === 'show-modal' && !dialog.open) dialog.showModal();
    if (command === 'close') dialog.close(by?.value);
  });
}
if (!('closedBy' in HTMLDialogElement.prototype)) {
  // The part of a modal dialog around its box counts as the dialog itself.
  document.addEventListener('click', (event) => {
    const dialog = event.target;
    if (!(dialog instanceof HTMLDialogElement) || dialog.getAttribute('closedby') !== 'any' || !dialog.open) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect(), { clientX: x, clientY: y } = event;
    if (x < left || x > right || y < top || y > bottom) dialog.close();
  });
}
// The open picture's stage fills the window, so a press beside the picture lands on that and not on the dialog.
document.addEventListener('click', (event) => {
  const stage = event.target as Element | null;
  if (stage?.matches?.('.ds-zoom-stage')) stage.closest('dialog')?.close();
});
export {};

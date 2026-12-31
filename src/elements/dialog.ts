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

// A picture shown well under the size it was made at (half its pixels, as a sharp screen draws it) can be brought to it:
// a tablet, or a phone held sideways, shows a laptop's screen too small to read. A press on the picture goes to that spot.
const parts = (dialog: Element) => ({ stage: dialog.querySelector<HTMLElement>('.ds-zoom-stage')!, img: dialog.querySelector<HTMLImageElement>('.ds-zoom-stage img')!, closer: dialog.querySelector<HTMLButtonElement>('.ds-zoom-closer')! });
const measure = (dialog: Element) => {
  const { stage, img, closer } = parts(dialog);
  if (stage.dataset.closer !== undefined || !img.naturalWidth) return;
  const size = Math.round(img.naturalWidth / 2), can = img.getBoundingClientRect().width < size * .8;
  stage.style.setProperty('--closer', `${size}px`);
  stage.toggleAttribute('data-can-closer', can);
  closer.hidden = !can;
};
const bring = (dialog: Element, near: boolean, x = .5, y = .5) => {
  const { stage, img, closer } = parts(dialog);
  stage.toggleAttribute('data-closer', near);
  closer.setAttribute('aria-pressed', String(near));
  if (near) stage.scrollTo({ left: img.offsetWidth * x - stage.clientWidth / 2, top: img.offsetHeight * y - stage.clientHeight / 2, behavior: 'instant' });
};
document.addEventListener('click', (event) => {
  const at = event.target as Element | null, dialog = at?.closest?.('.ds-zoom-view');
  if (!dialog) return;
  const { stage, img } = parts(dialog), near = stage.dataset.closer !== undefined;
  if (at!.closest('.ds-zoom-closer')) bring(dialog, !near);
  else if (at === img && (near || stage.dataset.canCloser !== undefined)) {
    const { left, top, width, height } = img.getBoundingClientRect();
    bring(dialog, !near, (event.clientX - left) / width, (event.clientY - top) / height);
  }
});
// Measured once the large file is here, and again when the window turns.
document.addEventListener('load', (event) => { const dialog = (event.target as Element).closest?.('.ds-zoom-view[open]'); if (dialog) measure(dialog); }, { capture: true });
document.addEventListener('toggle', (event) => { const dialog = event.target as Element; if (dialog.matches?.('.ds-zoom-view[open]')) measure(dialog); }, { capture: true });
addEventListener('resize', () => { const dialog = document.querySelector('.ds-zoom-view[open]'); if (dialog) { bring(dialog, false); measure(dialog); } });
document.addEventListener('close', (event) => { const dialog = event.target as Element; if (dialog.matches?.('.ds-zoom-view')) bring(dialog, false); }, { capture: true });
export {};

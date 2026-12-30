// The block under what's chosen. It's one element that slides from item to item, so you see where the choice went. Until
// it's in place, and without scripts, the chosen item draws its own (tabs.css). CSS moves it, so it can be turned round
// halfway. Styles: styles/components/block.css.

/** Puts a block at the back of a host, and returns what moves it. The host is its positioned ancestor. */
export const blockIn = (host: HTMLElement) => {
  // After an in-page navigation, the host can come back with its block still in it.
  const block = host.querySelector<HTMLElement>(':scope > .ds-block') ?? document.createElement('span');
  block.className = 'ds-block'; block.setAttribute('aria-hidden', 'true');
  if (!block.parentElement) host.prepend(block);
  const at = (item: Element) => {
    const h = host.getBoundingClientRect(), i = item.getBoundingClientRect();
    return { x: i.left - h.left - host.clientLeft + host.scrollLeft, y: i.top - h.top - host.clientTop + host.scrollTop, width: i.width, height: i.height };
  };
  return {
    at,
    /** Under an item. `x` holds it somewhere else along the row; `now` puts it there without sliding. */
    to: (item: Element, { x, now = false }: { x?: number; now?: boolean } = {}) => {
      const p = at(item);
      if (!p.width) return;   // it's in something closed
      now ||= host.dataset['block'] === undefined;
      if (now) block.style.transition = 'none';
      Object.assign(block.style, { translate: `${x ?? p.x}px ${p.y}px`, width: `${p.width}px`, height: `${p.height}px` });
      host.dataset['block'] = '';
      if (now) { block.getBoundingClientRect(); block.style.transition = ''; }
    },
  };
};

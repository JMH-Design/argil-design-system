import { blockIn } from './block';

// <ds-menu>: the keys of a menu, after the W3C's pattern (https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/). The
// browser opens it, closes it on Esc or a press elsewhere, and returns the focus. See components/DropdownMenu.astro.
export class DsMenu extends HTMLElement {
  #off?: AbortController;
  #typed = '';
  #wait?: ReturnType<typeof setTimeout>;

  get items() { return [...this.querySelectorAll<HTMLElement>('[role="menuitem"]')]; }

  connectedCallback() {
    this.#off = new AbortController();
    const { signal } = this.#off, button = this.querySelector<HTMLButtonElement>('[popovertarget]'), list = this.querySelector<HTMLElement>('[role="menu"]');
    if (!button || !list) return;
    for (const i of this.items) i.tabIndex = -1;
    // One block goes to whichever item has the focus. Each time the menu opens it starts there, and doesn't slide in.
    const block = blockIn(list);
    list.addEventListener('beforetoggle', (e) => { if ((e as ToggleEvent).newState === 'open') delete list.dataset['block']; }, { signal });
    list.addEventListener('focusin', (e) => { const i = (e.target as Element).closest('[role="menuitem"]'); if (i) block.to(i); }, { signal });
    let last = false;
    button.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      last = e.key === 'ArrowUp';
      // The button's own press, so the browser knows whose menu it is.
      if (list.matches(':popover-open')) this.#go(last ? -1 : 0); else button.click();
    }, { signal });
    list.addEventListener('toggle', (e) => {
      if ((e as ToggleEvent).newState === 'open') this.#go(last ? -1 : 0);
      // Safari doesn't focus a button when it's clicked, so there the focus has nowhere to go back to.
      else if (document.activeElement === document.body || list.contains(document.activeElement)) button.focus({ preventScroll: true });
      last = false;
    }, { signal });
    list.addEventListener('keydown', (e) => {
      const at = this.items.indexOf(document.activeElement as HTMLElement);
      if (e.key === 'ArrowDown') this.#go(at + 1);
      else if (e.key === 'ArrowUp') this.#go(at - 1);
      else if (e.key === 'Home') this.#go(0);
      else if (e.key === 'End') this.#go(-1);
      else if (e.key === 'Tab') { list.hidePopover(); return; }
      else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) this.#find(e.key, at);
      else return;
      e.preventDefault();
    }, { signal });
    list.addEventListener('pointermove', (e) => { const i = (e.target as Element).closest<HTMLElement>('[role="menuitem"]'); if (i && i !== document.activeElement && e.pointerType === 'mouse') i.focus({ preventScroll: true }); }, { signal });
    list.addEventListener('click', (e) => {
      const item = (e.target as Element).closest<HTMLElement>('[role="menuitem"]');
      if (!item) return;
      if (item.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
      list.hidePopover();
      this.dispatchEvent(new CustomEvent('ds-menu-select', { bubbles: true, detail: { id: item.dataset['id'] ?? '' } }));
    }, { signal });
  }

  disconnectedCallback() { this.#off?.abort(); clearTimeout(this.#wait); }

  #go(n: number) { const all = this.items; all[(n + all.length) % all.length]?.focus(); }

  /** Typing goes to the next one that starts with it. */
  #find(key: string, at: number) {
    clearTimeout(this.#wait);
    this.#wait = setTimeout(() => { this.#typed = ''; }, 600);
    this.#typed += key.toLowerCase();
    const all = this.items, from = this.#typed.length > 1 ? at : at + 1;
    [...all.slice(from), ...all.slice(0, from)].find((i) => i.textContent?.trim().toLowerCase().startsWith(this.#typed))?.focus();
  }
}

if (!customElements.get('ds-menu')) customElements.define('ds-menu', DsMenu);

declare global {
  interface HTMLElementTagNameMap { 'ds-menu': DsMenu }
  interface HTMLElementEventMap { 'ds-menu-select': CustomEvent<{ id: string }> }
}

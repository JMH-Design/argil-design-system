// What Tooltip and Definition share: a card that opens by pointing or by keyboard. It waits a moment for the mouse, stays
// while the pointer is on it, and closes on Esc without moving the focus (WCAG 1.4.13). One is open at a time.
let current: HoverCard | undefined;

export class HoverCard extends HTMLElement {
  protected off?: AbortController;
  #wait?: ReturnType<typeof setTimeout>;

  get card() { return this.querySelector<HTMLElement>(':scope > [popover]'); }
  get isOpen() { return Boolean(this.card?.matches(':popover-open')); }

  connectedCallback() {
    this.off = new AbortController();
    const { signal } = this.off;
    // A finger has no hover: a press is all it gets.
    this.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') this.#soon(() => this.open(), current ? 0 : 150); }, { signal });
    this.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && !this.held) this.#soon(() => this.close(), 150); }, { signal });
    this.addEventListener('focusin', (e) => { if ((e.target as Element).matches(':focus-visible')) this.open(); }, { signal });
    this.addEventListener('focusout', (e) => { if (!this.contains(e.relatedTarget as Node | null)) this.close(); }, { signal });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !this.isOpen) return;
      e.preventDefault();   // the dialog it may be in stays open
      this.close();
    }, { signal, capture: true });
  }

  disconnectedCallback() { this.off?.abort(); clearTimeout(this.#wait); if (current === this) current = undefined; }

  /** Kept open by a press. */
  protected get held() { return false; }

  open() {
    clearTimeout(this.#wait);
    if (this.isOpen || !this.card) return;
    if (current !== this) current?.close();
    current = this;
    this.card.showPopover();
  }
  close() {
    clearTimeout(this.#wait);
    if (this.isOpen) this.card?.hidePopover();
    if (current === this) current = undefined;
  }

  #soon(what: () => void, ms: number) { clearTimeout(this.#wait); this.#wait = setTimeout(what, ms); }
}

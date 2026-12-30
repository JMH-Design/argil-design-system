import { blockIn } from './block';

// <ds-tabs>: opens one panel at a time, after the W3C's tabs pattern (https://www.w3.org/WAI/ARIA/apg/patterns/tabs/).
// See components/Tabs.astro.
export class DsTabs extends HTMLElement {
  #off?: AbortController;
  #size?: ResizeObserver;
  #block?: ReturnType<typeof blockIn>;
  /** Where a drag began: the pointer, and the block under it. `on` once it's more than a shaky press. */
  #drag?: { id: number; from: number; block: number; on: boolean };
  #dragged = false;

  connectedCallback() {
    this.#off = new AbortController();
    const { signal } = this.#off;
    const list = this.#list;
    if (list) {
      this.#block = blockIn(list);
      this.#size = new ResizeObserver(() => {
        const row = list.parentElement!;
        list.toggleAttribute('data-fits', row.scrollWidth <= row.clientWidth + 1);
        if (this.#current && !this.#drag?.on) this.#block?.to(this.#current, { now: true });
      });
      this.#size.observe(list);
      list.addEventListener('pointerdown', (event) => this.#grab(event), { signal });
      list.addEventListener('pointermove', (event) => this.#pull(event), { signal });
      for (const end of ['pointerup', 'pointercancel'] as const) addEventListener(end, () => this.#drop(), { signal });
    }
    this.addEventListener('click', (event) => {
      if (this.#dragged && list?.contains(event.target as Node)) return;   // the end of a drag, not a press
      const tab = (event.target as Element).closest<HTMLButtonElement>('[role="tab"]');
      if (tab && this.tabs.includes(tab)) this.#choose(tab);
    }, { signal });
    this.addEventListener('keydown', (event) => this.#key(event), { signal });
    // The browser found a word, or a link's target, in a closed panel.
    this.addEventListener('beforematch', (event) => {
      const tab = this.tabs.find((t) => this.#panel(t)?.contains(event.target as Node));
      if (tab) this.#open(tab);
    }, { signal });
    if (this.dataset.linked === undefined) return;
    this.#follow();
    addEventListener('hashchange', () => this.#follow(), { signal });
  }

  disconnectedCallback() { this.#off?.abort(); this.#size?.disconnect(); }

  /** This set's own tabs, leaving out any set inside a panel. */
  get tabs() { return [...this.querySelectorAll<HTMLButtonElement>('[role="tab"]')].filter((t) => t.closest('ds-tabs') === this); }
  /** The id of the open one. */
  get selected() { return this.#current?.dataset.id; }
  /** Opens a tab by its id. */
  select(id: string) { const tab = this.tabs.find((t) => t.dataset.id === id); if (tab) this.#open(tab); }

  get #list() { const list = this.querySelector<HTMLElement>('.ds-tabs-list'); return list?.closest('ds-tabs') === this ? list : null; }
  get #current() { return this.tabs.find((t) => t.getAttribute('aria-selected') === 'true'); }
  #panel(tab: Element) { return document.getElementById(tab.getAttribute('aria-controls') ?? ''); }

  #open(tab: HTMLButtonElement) {
    if (tab.disabled || tab === this.#current) return;
    for (const t of this.tabs) {
      const on = t === tab, panel = this.#panel(t);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on) panel?.removeAttribute('hidden'); else panel?.setAttribute('hidden', 'until-found');
    }
    this.dataset.changed = '';   // from now on, a panel fades in (tabs.css)
    if (!this.#drag?.on) { this.#block?.to(tab); this.#show(tab); }
    this.dispatchEvent(new CustomEvent('ds-tabs-change', { bubbles: true, detail: { id: tab.dataset.id } }));
  }

  /** Someone picked it, so its link goes in the address. Replaced, not added: Back still leaves the page. */
  #choose(tab: HTMLButtonElement) {
    this.#open(tab);
    if (!tab.disabled) this.#link(tab);
  }

  #link(tab: HTMLButtonElement) {
    if (this.dataset.linked === undefined) return;
    // Safari refuses more than 100 of these in 30 seconds, which a held arrow key can reach. The tab still opens.
    try { history.replaceState(history.state, '', `#${encodeURIComponent(tab.dataset.id!)}`); } catch {}
  }

  // The block can be dragged from tab to tab. Each opens as it's reached, so you see what you'd get before letting go.
  #grab(event: PointerEvent) {
    const open = this.#current, list = this.#list;
    this.#dragged = false;
    if (!open || !list || !this.#block || event.button || !open.contains(event.target as Node)) return;
    if (event.pointerType !== 'mouse' && list.dataset['fits'] === undefined) return;   // the finger slides the row
    this.#drag = { id: event.pointerId, from: event.clientX, block: this.#block.at(open).x, on: false };
  }
  #pull(event: PointerEvent) {
    const drag = this.#drag, list = this.#list, block = this.#block, open = this.#current;
    if (!drag || !list || !block || !open || event.pointerId !== drag.id) return;
    const by = event.clientX - drag.from;
    if (!drag.on) {
      if (Math.abs(by) < 5) return;
      drag.on = this.#dragged = true;
      list.setPointerCapture(drag.id); list.dataset['drag'] = '';
    }
    const all = this.tabs.filter((t) => !t.disabled).map((tab) => ({ tab, ...block.at(tab) }));
    const x = Math.min(Math.max(...all.map((t) => t.x)), Math.max(Math.min(...all.map((t) => t.x)), drag.block + by));
    const middle = x + block.at(open).width / 2, off = (t: typeof all[number]) => Math.abs(t.x + t.width / 2 - middle);
    const near = all.reduce((a, b) => (off(b) < off(a) ? b : a)).tab;
    this.#open(near);
    block.to(near, { x });
  }
  #drop() {
    const drag = this.#drag, open = this.#current;
    this.#drag = undefined;
    if (!drag?.on || !open) return;
    delete this.#list?.dataset['drag'];
    this.#block?.to(open);
    this.#link(open);
    if (this.#list?.contains(document.activeElement)) open.focus({ preventScroll: true });
    // The click that ends a mouse's drag comes right after this. A finger's has none, so it mustn't swallow the next press.
    setTimeout(() => { this.#dragged = false; });
  }

  #key(event: KeyboardEvent) {
    const all = this.tabs.filter((t) => !t.disabled), at = all.indexOf(event.target as HTMLButtonElement);
    if (at < 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const ahead = getComputedStyle(this).direction === 'rtl' ? -1 : 1;
    const to = { ArrowRight: at + ahead, ArrowLeft: at - ahead, Home: 0, End: all.length - 1 }[event.key];
    if (to === undefined) return;
    const tab = all[(to + all.length) % all.length];
    if (!tab) return;
    event.preventDefault();
    this.#choose(tab);
    tab.focus();
  }

  /** The address names one of these: open it, and bring the tabs on screen with it. */
  #follow() {
    let id = '';
    try { id = decodeURIComponent(location.hash.slice(1)); } catch {}
    const tab = this.tabs.find((t) => t.dataset.id === id);
    if (!tab || tab.disabled) return;
    this.#open(tab);
    this.scrollIntoView({ block: 'start' });
  }

  /** Where the row is wider than the screen, slides the open tab into view. Only the row moves, never the page. */
  #show(tab: HTMLElement) {
    const row = tab.closest<HTMLElement>('.ds-tabs-scroll');
    if (!row) return;
    const r = row.getBoundingClientRect(), t = tab.getBoundingClientRect(), room = 24;
    if (t.left < r.left + room) row.scrollLeft += t.left - r.left - room;
    else if (t.right > r.right - room) row.scrollLeft += t.right - r.right + room;
  }
}

if (!customElements.get('ds-tabs')) customElements.define('ds-tabs', DsTabs);

declare global {
  interface HTMLElementTagNameMap { 'ds-tabs': DsTabs }
  interface HTMLElementEventMap { 'ds-tabs-change': CustomEvent<{ id: string }> }
}

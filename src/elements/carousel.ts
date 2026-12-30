// <ds-carousel>: arrows and dots for a strip that scrolls and snaps by itself (CSS), so a swipe only has to be followed.
// What isn't showing can't be tabbed to or read out. See components/Carousel.astro.
export class DsCarousel extends HTMLElement {
  #off?: AbortController;
  #size?: ResizeObserver;
  #wait?: ReturnType<typeof setTimeout>;
  #aim = 0;

  connectedCallback() {
    this.#off = new AbortController();
    const { signal } = this.#off, strip = this.#strip, nav = this.#nav;
    if (!strip || !nav) return;
    nav.addEventListener('click', (e) => {
      const button = (e.target as Element).closest('button');
      if (!button || button.getAttribute('aria-disabled') === 'true') return;
      const { to, step } = button.dataset;
      this.#press(to === undefined ? this.#aim + Number(step) : Number(to));
    }, { signal });
    strip.addEventListener('scroll', () => {
      clearTimeout(this.#wait);
      this.#wait = setTimeout(() => { if (strip.clientWidth) { this.#aim = this.#shown(); this.#mark(); } }, 90);
    }, { passive: true, signal });
    // Keeps its place when its width changes, and when the tab it's in opens again: a hidden strip forgets how far it was.
    let width = 0;
    this.#size = new ResizeObserver(() => {
      if (strip.clientWidth === width) return;
      width = strip.clientWidth;
      // On the next frame: moving things while the browser is still measuring makes it measure again.
      if (width) requestAnimationFrame(() => { if (this.isConnected) this.go(this.#aim, 'instant'); });
    });
    this.#size.observe(strip);
  }

  disconnectedCallback() { this.#off?.abort(); this.#size?.disconnect(); clearTimeout(this.#wait); }

  get #strip() { return this.querySelector<HTMLElement>('.ds-carousel-strip'); }
  get #nav() { return this.querySelector<HTMLElement>('.ds-carousel-nav'); }
  get #slides() { return [...(this.#strip?.children ?? [])] as HTMLElement[]; }
  /** From one slide to the next, in px. Less than zero where it reads right to left. */
  get #step() { const [a, b] = this.#slides; return a && b ? b.offsetLeft - a.offsetLeft : 0; }
  /** How many show at once: the CSS decides, so it's measured. */
  get #across() { const step = Math.abs(this.#step); return step ? Math.max(1, Math.round((this.#strip?.clientWidth ?? 0) / step)) : 1; }
  get #last() { return Math.max(0, this.#slides.length - this.#across); }
  #shown() { return Math.min(this.#last, Math.max(0, Math.round((this.#strip?.scrollLeft ?? 0) / (this.#step || 1)))); }

  /** Moves to a slide, counted from 0. */
  go(n: number, behavior: ScrollBehavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth') {
    // Where it's heading, so quick presses of an arrow count from there and not from mid-slide.
    this.#aim = Math.min(this.#last, Math.max(0, n));
    const img = this.#slides[this.#aim]?.querySelector('img');
    if (img) img.loading = 'eager';
    this.#mark();
    this.#strip?.scrollTo({ left: this.#aim * this.#step, behavior });
  }

  #mark() {
    const n = this.#aim, last = this.#last, across = this.#across, nav = this.#nav!;
    // Not while the keyboard is in it: that would drop the reader's place.
    this.#slides.forEach((s, k) => { s.inert = (k < n || k >= n + across) && !s.contains(document.activeElement); });
    nav.querySelectorAll<HTMLElement>('[data-to]').forEach((d, k) => { d.hidden = k > last; if (k === n) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    nav.querySelectorAll<HTMLElement>('[data-step]').forEach((b) => { b.setAttribute('aria-disabled', String(n === (b.dataset['step'] === '1' ? last : 0))); });
    nav.hidden = last === 0;
  }

  #press(n: number) {
    this.go(n);
    const says = this.querySelector('[role="status"]'), across = this.#across, first = this.#aim + 1;
    const alt = across === 1 ? this.#slides[this.#aim]?.querySelector<HTMLImageElement>(':scope > img')?.alt : '';
    const words = ((across > 1 ? this.dataset['places'] : this.dataset['place']) ?? '').replace('{n}', String(first)).replace('{to}', String(this.#aim + across)).replace('{count}', String(this.#slides.length));
    if (says) says.textContent = `${this.dataset['item']} ${words}${alt ? `: ${alt}` : ''}`;
  }
}

if (!customElements.get('ds-carousel')) customElements.define('ds-carousel', DsCarousel);

declare global { interface HTMLElementTagNameMap { 'ds-carousel': DsCarousel } }

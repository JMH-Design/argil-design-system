import { blockIn } from './block';

// <ds-nav-list>: lights the link to the part of the page you're reading. See components/NavList.astro, `spy`.
export class DsNavList extends HTMLElement {
  #off?: AbortController;
  #at = -1;

  connectedCallback() {
    this.#off = new AbortController();
    const { signal } = this.#off;
    const links = [...this.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')];
    const pairs = links.flatMap((link) => {
      let part: Element | null = null;
      try { part = document.getElementById(decodeURIComponent(link.hash.slice(1))); } catch {}
      return part ? [{ link, part }] : [];
    });
    if (!pairs.length) return;
    const block = this.closest('.ds-nav-block') ? blockIn(this) : undefined;
    const place = (now = false) => { const lit = pairs[this.#at]?.link; if (lit) block?.to(lit, { now }); else delete this.dataset['block']; };
    let chosen = -1, waiting = false;
    const update = () => {
      waiting = false;
      // The line it goes by is a fifth of the way down, and slides to the foot of the screen over the last stretch of
      // the page, so the short parts there each get a turn.
      const high = innerHeight, left = document.documentElement.scrollHeight - high - scrollY, start = high / 5;
      const line = start + Math.max(0, 1 - left / high) * (high - start);
      let i = chosen;
      if (i < 0) pairs.forEach(({ part }, k) => { if (part.getBoundingClientRect().top <= line) i = k; });
      if (i === this.#at) return;
      this.#at = i;
      pairs.forEach(({ link }, k) => { if (k === i) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current'); });
      place();
    };
    const soon = () => { if (!waiting) { waiting = true; requestAnimationFrame(update); } };
    // One you chose stays lit until you scroll yourself, even if the page can't reach it.
    pairs.forEach(({ link }, k) => link.addEventListener('click', (e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) { chosen = k; update(); } }, { signal }));
    for (const type of ['wheel', 'touchmove', 'keydown'] as const) addEventListener(type, (e) => { if (!this.contains(e.target as Node)) { chosen = -1; soon(); } }, { passive: true, signal });
    addEventListener('scroll', soon, { passive: true, signal });
    addEventListener('resize', () => { place(true); soon(); }, { passive: true, signal });
    update();
  }

  disconnectedCallback() { this.#off?.abort(); this.#at = -1; delete this.dataset['block']; }
}

if (!customElements.get('ds-nav-list')) customElements.define('ds-nav-list', DsNavList);

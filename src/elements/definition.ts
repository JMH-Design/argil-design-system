// <ds-definition>: see components/Definition.astro.
import { HoverCard } from './hover';

export class DsDefinition extends HoverCard {
  #held = false;
  protected override get held() { return this.#held; }

  override connectedCallback() {
    super.connectedCallback();
    const { signal } = this.off!, term = this.querySelector<HTMLElement>('[role="button"]');
    if (!term) return;
    const press = () => { if (this.isOpen && this.#held) this.close(); else { this.open(); this.#held = true; } };
    term.addEventListener('click', press, { signal });
    term.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); if (!e.repeat) press(); }, { signal });
    document.addEventListener('pointerdown', (e) => { if (!this.contains(e.target as Node)) this.close(); }, { signal });
    this.card?.addEventListener('toggle', () => { term.setAttribute('aria-expanded', String(this.isOpen)); }, { signal });
  }
  override close() { this.#held = false; super.close(); }
}
if (!customElements.get('ds-definition')) customElements.define('ds-definition', DsDefinition);

// <ds-tooltip>: see components/Tooltip.astro.
import { HoverCard } from './hover';

export class DsTooltip extends HoverCard {
  override connectedCallback() {
    super.connectedCallback();
    const card = this.card, trigger = this.querySelector('a, button, input, select, textarea, summary, [tabindex]');
    // Read out after the control's name, unless it's the same words.
    if (card && trigger && trigger.getAttribute('aria-label') !== card.textContent?.trim()) {
      const ids = new Set((trigger.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean));
      trigger.setAttribute('aria-describedby', [...ids.add(card.id)].join(' '));
    }
    // Pressing the button does what the button says, and the tip gets out of the way.
    this.addEventListener('click', () => this.close(), { signal: this.off!.signal });
  }
}
if (!customElements.get('ds-tooltip')) customElements.define('ds-tooltip', DsTooltip);

// <ds-progress>: lets a script say how far along it is. See components/Progress.astro.
export class DsProgress extends HTMLElement {
  get #bar() { return this.querySelector<HTMLElement>('[role="progressbar"]'); }
  /** How much is done, 0 to 100. */
  get value() { return Number(this.#bar?.getAttribute('aria-valuenow') ?? 0); }
  set value(to: number) {
    const bar = this.#bar, number = this.querySelector('.ds-progress-number'), done = String(Math.round(Math.min(100, Math.max(0, Number(to) || 0))));
    if (!bar) return;
    bar.setAttribute('aria-valuenow', done);
    bar.style.setProperty('--done', done);
    if (number) number.textContent = `${done}%`;
  }
}

if (!customElements.get('ds-progress')) customElements.define('ds-progress', DsProgress);

declare global { interface HTMLElementTagNameMap { 'ds-progress': DsProgress } }

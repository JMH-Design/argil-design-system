// <ds-code>: copies the code. Where the page isn't allowed to (no https), it selects it instead, ready for the keyboard.
export class DsCode extends HTMLElement {
  #off?: AbortController;
  #wait?: ReturnType<typeof setTimeout>;

  connectedCallback() {
    this.#off = new AbortController();
    const button = this.querySelector('.ds-code-copy'), code = this.querySelector('pre code'), says = this.querySelector('[role="status"]');
    if (!button || !code || !says) return;
    const label = button.textContent;
    const done = (words = '') => {
      button.textContent = says.textContent = words;
      clearTimeout(this.#wait);
      this.#wait = setTimeout(() => { button.textContent = label; says.textContent = ''; }, 1600);
    };
    button.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(code.textContent ?? ''); done(this.dataset.copied); }
      catch { getSelection()?.selectAllChildren(code); done(this.dataset.selected); }
    }, { signal: this.#off.signal });
  }

  disconnectedCallback() { this.#off?.abort(); clearTimeout(this.#wait); }
}

if (!customElements.get('ds-code')) customElements.define('ds-code', DsCode);

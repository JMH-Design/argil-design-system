// <ds-field>: shows the browser's own form checks as text under a field. Field, Checkbox, Switch and RadioGroup share it.
type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export class DsField extends HTMLElement {
  #off?: AbortController;

  connectedCallback() {
    this.#off = new AbortController();
    const { signal } = this.#off;
    // Half-checked can't be written in HTML.
    for (const box of this.querySelectorAll<HTMLInputElement>('input[data-indeterminate]')) box.indeterminate = true;
    // It doesn't bubble, so it's caught on the way down. Stopping it stops the browser's bubble, and its moving the focus.
    this.addEventListener('invalid', (event) => {
      const control = event.target as Control;
      if (!this.controls.includes(control)) return;
      event.preventDefault();
      this.error = this.#words(control);
      const first = [...(control.form?.elements ?? [control])].find((el) => (el as Control).willValidate && !(el as Control).validity.valid);
      if (first === control) control.focus();
    }, { capture: true, signal });
    this.addEventListener('input', () => { this.error = ''; }, { signal });
    // A reset is heard on the way down too: the form may belong to anyone.
    document.addEventListener('reset', (event) => { if (event.target === this.controls[0]?.form) this.error = ''; }, { signal });
  }

  disconnectedCallback() { this.#off?.abort(); }

  /** What's typed in or chosen from: one, or each radio button in a group. */
  get controls() {
    return [...this.querySelectorAll<Control>('input:not([type="hidden"]), textarea, select')].filter((c) => c.closest('ds-field') === this);
  }

  /** What's wrong, in words. Set it to show an error, or to '' to clear it. */
  get error() { const box = this.#box; return box && !box.hidden ? this.#text?.textContent ?? '' : ''; }
  set error(words: string) {
    // A group carries its error itself, so it's read out once and not with every button in it.
    const target = this.querySelector('[role="radiogroup"]') ?? this.controls[0], box = this.#box, text = this.#text;
    if (!target || !box || !text) return;
    text.textContent = words;
    box.hidden = !words;
    // Only the error's own id comes and goes: the help's, and any of the page's, stay.
    const ids = (target.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id && id !== box.id);
    if (words) ids.push(box.id);
    if (ids.length) target.setAttribute('aria-describedby', ids.join(' ')); else target.removeAttribute('aria-describedby');
    if (words) target.setAttribute('aria-invalid', 'true'); else target.removeAttribute('aria-invalid');
  }

  get #box() { return this.querySelector<HTMLElement>('.ds-field-error'); }
  get #text() { return this.querySelector<HTMLElement>('.ds-field-error [data-error]'); }

  #words(control: Control) {
    // A message the page set itself (setCustomValidity) wins.
    if (control.validity.customError) return control.validationMessage;
    const own = JSON.parse(this.dataset['messages'] ?? '{}') as Record<string, string>;
    return Object.entries(own).find(([check]) => control.validity[check as keyof ValidityState])?.[1] ?? control.validationMessage;
  }
}

if (!customElements.get('ds-field')) customElements.define('ds-field', DsField);

declare global { interface HTMLElementTagNameMap { 'ds-field': DsField } }

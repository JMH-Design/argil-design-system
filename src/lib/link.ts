/** Is it turned off, by either name? */
export const isOff = (disabled: unknown, ariaDisabled: unknown) => Boolean(disabled) || ariaDisabled === true || ariaDisabled === 'true';
/** A link's attributes. HTML has no disabled link: one that's off keeps its role and loses its address, so nothing opens it. */
export const linkAttributes = (href: string | URL | null | undefined, off: boolean, newTab: boolean) =>
  off ? { role: 'link', 'aria-disabled': 'true' as const } : { href, ...(newTab && { target: '_blank', rel: 'noopener' }) };

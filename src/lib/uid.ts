let n = 0;
/** An id for a part that wasn't given one. It only has to be the only one on its page. */
export const uid = (prefix: string) => `${prefix}-${++n}`;

/** Your own words for the browser's form checks, by the check that failed: { valueMissing: 'We need an address.' } */
export type Messages = Partial<Record<Exclude<keyof ValidityState, 'valid' | 'customError'>, string>>;

/**
 * A ratio of two absolute, monetary values:
 * - `'infinity'` is a non-zero value over a basis of zero
 * - `'none'` for a value over a negative basis, where no meaningful ratio exists.
 */
export type MonetaryRatio = number | 'infinity' | 'none';

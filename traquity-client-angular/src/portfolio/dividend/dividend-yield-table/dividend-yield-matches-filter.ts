import {DividendYield} from '../../../gen/api/portfolio-dividend';

/**
 * Tells whether a dividend yield matches a search text by its display name.
 *
 * @param dividendYield the dividend yield to test
 * @param filter the search text in lower case
 * @returns true if the display name contains the search text, ignoring letter case
 */
export function dividendYieldMatchesFilter(dividendYield: DividendYield, filter: string): boolean {
  return dividendYield.displayName.toLowerCase().includes(filter);
}

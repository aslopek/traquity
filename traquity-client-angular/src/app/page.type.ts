export type Page = 'securities'
  | 'portfolios'
  | 'dividends'
  | 'settings';

export function isPage(value: any): value is Page {
  return ['securities', 'portfolios', 'dividends', 'settings'].includes(value);
}

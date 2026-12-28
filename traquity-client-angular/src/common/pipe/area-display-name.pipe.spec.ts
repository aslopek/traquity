import {beforeEach, describe, expect, it} from '@jest/globals';
import {Area} from '../../gen/api/third-party-access';
import {AreaDisplayNamePipe} from './area-display-name.pipe';

describe('AreaDisplayNamePipe', (): void => {
  let pipe: AreaDisplayNamePipe;

  beforeEach((): void => {
    pipe = new AreaDisplayNamePipe();
  });

  it.each<[Area, string]>([
    [Area.SECURITIES, 'Securities'],
    [Area.HISTORICAL_SECURITY_PRICES, 'Historical Security Prices'],
    [Area.DIVIDEND_ANNOUNCEMENTS, 'Dividend Announcements'],
    [Area.PORTFOLIOS, 'Portfolios'],
    [Area.TRANSACTIONS, 'Transactions'],
    [Area.HOLDINGS, 'Holdings'],
    [Area.DIVIDENDS, 'Dividends'],
    [Area.RETURNS, 'Returns'],
    [Area.CURRENCIES, 'Currencies'],
    [Area.OWN_SETTINGS, 'Own Settings']
  ])('returns the human-readable name for %s', (area: Area, name: string): void => {
    expect(pipe.transform(area)).toBe(name);
  });
});

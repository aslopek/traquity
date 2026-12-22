import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {getGroupedHoldings} from './get-grouped-holdings.selector';
import {Holdings} from '../../portfolio.state';
import {SecuritiesById} from '../../../security/security.state';
import {GroupedHoldings, HoldingGroup, HoldingGroupBy} from '../../holding-grouping/holding-group.type';
import {HoldingGroupAttribute} from '../../holding-grouping/holding-group-attribute.type';
import {getHoldingGroupAttribute} from '../../holding-grouping/holding-group-attributes';
import {portfolioHoldingFactory} from '../../../../testing/portfolio-holding.factory';
import {securityReadFactory} from '../../../../testing/security-read.factory';
import {PortfolioHolding} from '../../../../gen/api/portfolio-holding';
import {SecurityRead} from '../../../../gen/api/security';

jest.mock('../../holding-grouping/holding-group-attributes', () => ({
  getHoldingGroupAttribute: jest.fn()
}));

describe('getGroupedHoldings', (): void => {
  let apple: PortfolioHolding;
  let pfizer: PortfolioHolding;
  let microsoft: PortfolioHolding;
  let holdings: Holdings;
  let securities: SecuritiesById;
  let groupBy: HoldingGroupBy;
  let usePurchaseValues: boolean;
  let resolve: jest.Mock<(securitiesOfHolding: readonly SecurityRead[]) => string | null | undefined>;
  let getHoldingGroupAttributeMock: jest.Mock<(id: HoldingGroupBy) => HoldingGroupAttribute | null>;

  function groupHoldings(): GroupedHoldings {
    return getGroupedHoldings(holdings, securities, groupBy, usePurchaseValues);
  }

  function groupNamed(result: GroupedHoldings, name: string): HoldingGroup {
    return result.groups.find((group: HoldingGroup): boolean => group.name === name)!;
  }

  function groupsNamed(result: GroupedHoldings, name: string): HoldingGroup[] {
    return result.groups.filter((group: HoldingGroup): boolean => group.name === name);
  }

  function namesOf(result: GroupedHoldings): string[] {
    return result.groups.map((group: HoldingGroup): string => group.name);
  }

  beforeEach((): void => {
    apple = portfolioHoldingFactory({
      securityIds: [1],
      displayName: 'Apple Inc.',
      purchaseValueAbsolute: 100,
      purchaseValueRelative: 10,
      marketValueAbsolute: 200,
      marketValueRelative: 20
    });
    pfizer = portfolioHoldingFactory({
      securityIds: [2],
      displayName: 'Pfizer Inc.',
      purchaseValueAbsolute: 300,
      purchaseValueRelative: 30,
      marketValueAbsolute: 100,
      marketValueRelative: 10
    });
    microsoft = portfolioHoldingFactory({
      securityIds: [3],
      displayName: 'Microsoft Corp.',
      purchaseValueAbsolute: 50,
      purchaseValueRelative: 5,
      marketValueAbsolute: 40,
      marketValueRelative: 4
    });

    holdings = {
      purchaseValueAbsolute: apple.purchaseValueAbsolute + pfizer.purchaseValueAbsolute + microsoft.purchaseValueAbsolute,
      marketValueAbsolute: apple.marketValueAbsolute + pfizer.marketValueAbsolute + microsoft.marketValueAbsolute,
      returnAbsolute: apple.returnAbsolute + pfizer.returnAbsolute + microsoft.returnAbsolute,
      returnRelative: 0,
      holdings: [
        apple,
        pfizer,
        microsoft
      ]
    };

    securities = {
      1: securityReadFactory({id: 1, sector: 'Technology'}),
      2: securityReadFactory({id: 2, sector: 'Health Care'}),
      3: securityReadFactory({id: 3, sector: 'Technology'})
    };

    resolve = jest.fn(
      (securitiesOfHolding: readonly SecurityRead[]): string | null | undefined => securitiesOfHolding[0]?.sector
    );
    getHoldingGroupAttributeMock = getHoldingGroupAttribute as jest.Mock<(id: HoldingGroupBy) => HoldingGroupAttribute | null>;
    getHoldingGroupAttributeMock.mockReturnValue({
      id: 'sector',
      label: 'Sector',
      fallbackGroupName: 'Others',
      resolve
    });

    groupBy = 'sector';
    usePurchaseValues = false;
  });

  it('groups holdings by resolved value, sums each group and flattens the holdings in group order', (): void => {
    expect(groupHoldings()).toEqual({
      holdings: [
        apple,
        microsoft,
        pfizer
      ],
      groups: [
        {
          name: 'Technology',
          holdings: [
            apple,
            microsoft
          ],
          purchaseValueAbsolute: apple.purchaseValueAbsolute + microsoft.purchaseValueAbsolute,
          purchaseValueRelative: apple.purchaseValueRelative + microsoft.purchaseValueRelative,
          marketValueAbsolute: apple.marketValueAbsolute + microsoft.marketValueAbsolute,
          marketValueRelative: apple.marketValueRelative + microsoft.marketValueRelative
        },
        {
          name: 'Health Care',
          holdings: [pfizer],
          purchaseValueAbsolute: pfizer.purchaseValueAbsolute,
          purchaseValueRelative: pfizer.purchaseValueRelative,
          marketValueAbsolute: pfizer.marketValueAbsolute,
          marketValueRelative: pfizer.marketValueRelative
        }
      ]
    });
  });

  it('passes the holdings through unchanged when groupBy is none', (): void => {
    groupBy = 'none';

    const result: GroupedHoldings = groupHoldings();

    expect(result.holdings).toBe(holdings.holdings);
    expect(result.groups).toEqual([]);
  });

  it('passes the holdings through unchanged when no attribute is registered for the id (defensive)', (): void => {
    getHoldingGroupAttributeMock.mockReturnValue(null);

    const result: GroupedHoldings = groupHoldings();

    expect(result.holdings).toBe(holdings.holdings);
    expect(result.groups).toEqual([]);
  });

  it('returns no groups and no holdings for an empty holding list', (): void => {
    holdings = {...holdings, holdings: []};

    expect(groupHoldings()).toEqual({holdings: [], groups: []});
  });

  it('sorts groups by purchase value descending when usePurchaseValues is true', (): void => {
    usePurchaseValues = true;

    expect(groupHoldings()).toEqual({
      holdings: [
        pfizer,
        apple,
        microsoft
      ],
      groups: [
        {
          name: 'Health Care',
          holdings: [pfizer],
          purchaseValueAbsolute: pfizer.purchaseValueAbsolute,
          purchaseValueRelative: pfizer.purchaseValueRelative,
          marketValueAbsolute: pfizer.marketValueAbsolute,
          marketValueRelative: pfizer.marketValueRelative
        },
        {
          name: 'Technology',
          holdings: [
            apple,
            microsoft
          ],
          purchaseValueAbsolute: apple.purchaseValueAbsolute + microsoft.purchaseValueAbsolute,
          purchaseValueRelative: apple.purchaseValueRelative + microsoft.purchaseValueRelative,
          marketValueAbsolute: apple.marketValueAbsolute + microsoft.marketValueAbsolute,
          marketValueRelative: apple.marketValueRelative + microsoft.marketValueRelative
        }
      ]
    });
  });

  it('keeps the first-seen group ahead of a later group of the same market value', (): void => {
    holdings = {
      ...holdings,
      holdings: [
        apple,
        {...pfizer, marketValueAbsolute: apple.marketValueAbsolute + microsoft.marketValueAbsolute},
        microsoft
      ]
    };

    expect(namesOf(groupHoldings())).toEqual([
      'Technology',
      'Health Care'
    ]);
  });

  it('hands resolve the loaded securities of a holding in securityIds order, dropping the unloaded ones', (): void => {
    holdings = {
      ...holdings,
      holdings: [portfolioHoldingFactory({securityIds: [999, microsoft.securityIds[0], apple.securityIds[0]]})]
    };

    groupHoldings();

    expect(resolve).toHaveBeenCalledTimes(1);
    expect(resolve).toHaveBeenCalledWith([
      securities[microsoft.securityIds[0]],
      securities[apple.securityIds[0]]
    ]);
  });

  it('treats a security without a sector as no value and collects the holding in the fallback group', (): void => {
    securities = {...securities, 1: securityReadFactory({id: 1})};

    const result: GroupedHoldings = groupHoldings();

    expect(namesOf(result)).toEqual([
      'Others',
      'Health Care',
      'Technology'
    ]);
    expect(groupNamed(result, 'Others').holdings).toEqual([apple]);
  });

  it('treats a blank sector as no value and collects the holding in the fallback group', (): void => {
    securities = {...securities, 1: securityReadFactory({id: 1, sector: '   '})};

    const result: GroupedHoldings = groupHoldings();

    expect(groupNamed(result, 'Others').holdings).toEqual([apple]);
  });

  describe('with a holding whose securities are all missing from the store', (): void => {
    beforeEach((): void => {
      securities = {
        1: securities[1],
        3: securities[3]
      };
    });

    it('hands resolve an empty array and collects the holding in the fallback group', (): void => {
      const result: GroupedHoldings = groupHoldings();

      expect(resolve).toHaveBeenCalledTimes(holdings.holdings.length);
      expect(resolve).toHaveBeenCalledWith([]);
      expect(groupNamed(result, 'Others')).toEqual({
        name: 'Others',
        holdings: [pfizer],
        purchaseValueAbsolute: pfizer.purchaseValueAbsolute,
        purchaseValueRelative: pfizer.purchaseValueRelative,
        marketValueAbsolute: pfizer.marketValueAbsolute,
        marketValueRelative: pfizer.marketValueRelative
      });
    });

    it('keeps a resolved group named like the fallback separate from the fallback group', (): void => {
      securities = {...securities, 3: securityReadFactory({id: 3, sector: 'Others'})};

      const result: GroupedHoldings = groupHoldings();

      expect(groupsNamed(result, 'Others').map((group: HoldingGroup): PortfolioHolding[] => group.holdings)).toEqual([
        [pfizer],
        [microsoft]
      ]);
    });

    describe('keeps a second holding whose securities are missing as well', (): void => {
      beforeEach((): void => {
        securities = {1: securities[1]};
      });

      it('sums every holding that ends up in the fallback group', (): void => {
        expect(groupNamed(groupHoldings(), 'Others')).toEqual({
          name: 'Others',
          holdings: [
            pfizer,
            microsoft
          ],
          purchaseValueAbsolute: pfizer.purchaseValueAbsolute + microsoft.purchaseValueAbsolute,
          purchaseValueRelative: pfizer.purchaseValueRelative + microsoft.purchaseValueRelative,
          marketValueAbsolute: pfizer.marketValueAbsolute + microsoft.marketValueAbsolute,
          marketValueRelative: pfizer.marketValueRelative + microsoft.marketValueRelative
        });
      });

      it('sorts the fallback group among the resolved ones by market value', (): void => {
        const result: GroupedHoldings = groupHoldings();

        expect(namesOf(result)).toEqual([
          'Technology',
          'Others'
        ]);
        expect(result.holdings).toEqual([
          apple,
          pfizer,
          microsoft
        ]);
      });
    });
  });
});

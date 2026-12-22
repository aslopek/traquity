import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {getGroupedPositions} from './get-grouped-positions.selector';
import {Positions} from '../../portfolio.state';
import {SecuritiesById} from '../../../security/security.state';
import {GroupedPositions, PositionGroup, PositionGroupBy} from '../../position-grouping/position-group.type';
import {PositionGroupAttribute} from '../../position-grouping/position-group-attribute.type';
import {getPositionGroupAttribute} from '../../position-grouping/position-group-attributes';
import {portfolioPositionFactory} from '../../../../testing/portfolio-position.factory';
import {securityReadFactory} from '../../../../testing/security-read.factory';
import {PortfolioPosition} from '../../../../gen/api/portfolio-position';
import {SecurityRead} from '../../../../gen/api/security';

jest.mock('../../position-grouping/position-group-attributes', () => ({
  getPositionGroupAttribute: jest.fn()
}));

describe('getGroupedPositions', (): void => {
  let apple: PortfolioPosition;
  let pfizer: PortfolioPosition;
  let microsoft: PortfolioPosition;
  let positions: Positions;
  let securities: SecuritiesById;
  let groupBy: PositionGroupBy;
  let usePurchaseValues: boolean;
  let resolve: jest.Mock<(securitiesOfPosition: readonly SecurityRead[]) => string | null | undefined>;
  let getPositionGroupAttributeMock: jest.Mock<(id: PositionGroupBy) => PositionGroupAttribute | null>;

  function groupPositions(): GroupedPositions {
    return getGroupedPositions(positions, securities, groupBy, usePurchaseValues);
  }

  function groupNamed(result: GroupedPositions, name: string): PositionGroup {
    return result.groups.find((group: PositionGroup): boolean => group.name === name)!;
  }

  function groupsNamed(result: GroupedPositions, name: string): PositionGroup[] {
    return result.groups.filter((group: PositionGroup): boolean => group.name === name);
  }

  function namesOf(result: GroupedPositions): string[] {
    return result.groups.map((group: PositionGroup): string => group.name);
  }

  beforeEach((): void => {
    apple = portfolioPositionFactory({
      securityIds: [1],
      displayName: 'Apple Inc.',
      purchaseValueAbsolute: 100,
      purchaseValueRelative: 10,
      marketValueAbsolute: 200,
      marketValueRelative: 20
    });
    pfizer = portfolioPositionFactory({
      securityIds: [2],
      displayName: 'Pfizer Inc.',
      purchaseValueAbsolute: 300,
      purchaseValueRelative: 30,
      marketValueAbsolute: 100,
      marketValueRelative: 10
    });
    microsoft = portfolioPositionFactory({
      securityIds: [3],
      displayName: 'Microsoft Corp.',
      purchaseValueAbsolute: 50,
      purchaseValueRelative: 5,
      marketValueAbsolute: 40,
      marketValueRelative: 4
    });

    positions = {
      purchaseValueAbsolute: apple.purchaseValueAbsolute + pfizer.purchaseValueAbsolute + microsoft.purchaseValueAbsolute,
      marketValueAbsolute: apple.marketValueAbsolute + pfizer.marketValueAbsolute + microsoft.marketValueAbsolute,
      performanceAbsolute: apple.performanceAbsolute + pfizer.performanceAbsolute + microsoft.performanceAbsolute,
      performanceRelative: 0,
      positions: [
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
      (securitiesOfPosition: readonly SecurityRead[]): string | null | undefined => securitiesOfPosition[0]?.sector
    );
    getPositionGroupAttributeMock = getPositionGroupAttribute as jest.Mock<(id: PositionGroupBy) => PositionGroupAttribute | null>;
    getPositionGroupAttributeMock.mockReturnValue({
      id: 'sector',
      label: 'Sector',
      fallbackGroupName: 'Others',
      resolve
    });

    groupBy = 'sector';
    usePurchaseValues = false;
  });

  it('groups positions by resolved value, sums each group and flattens the positions in group order', (): void => {
    expect(groupPositions()).toEqual({
      positions: [
        apple,
        microsoft,
        pfizer
      ],
      groups: [
        {
          name: 'Technology',
          positions: [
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
          positions: [pfizer],
          purchaseValueAbsolute: pfizer.purchaseValueAbsolute,
          purchaseValueRelative: pfizer.purchaseValueRelative,
          marketValueAbsolute: pfizer.marketValueAbsolute,
          marketValueRelative: pfizer.marketValueRelative
        }
      ]
    });
  });

  it('passes the positions through unchanged when groupBy is none', (): void => {
    groupBy = 'none';

    const result: GroupedPositions = groupPositions();

    expect(result.positions).toBe(positions.positions);
    expect(result.groups).toEqual([]);
  });

  it('passes the positions through unchanged when no attribute is registered for the id (defensive)', (): void => {
    getPositionGroupAttributeMock.mockReturnValue(null);

    const result: GroupedPositions = groupPositions();

    expect(result.positions).toBe(positions.positions);
    expect(result.groups).toEqual([]);
  });

  it('returns no groups and no positions for an empty position list', (): void => {
    positions = {...positions, positions: []};

    expect(groupPositions()).toEqual({positions: [], groups: []});
  });

  it('sorts groups by purchase value descending when usePurchaseValues is true', (): void => {
    usePurchaseValues = true;

    expect(groupPositions()).toEqual({
      positions: [
        pfizer,
        apple,
        microsoft
      ],
      groups: [
        {
          name: 'Health Care',
          positions: [pfizer],
          purchaseValueAbsolute: pfizer.purchaseValueAbsolute,
          purchaseValueRelative: pfizer.purchaseValueRelative,
          marketValueAbsolute: pfizer.marketValueAbsolute,
          marketValueRelative: pfizer.marketValueRelative
        },
        {
          name: 'Technology',
          positions: [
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
    positions = {
      ...positions,
      positions: [
        apple,
        {...pfizer, marketValueAbsolute: apple.marketValueAbsolute + microsoft.marketValueAbsolute},
        microsoft
      ]
    };

    expect(namesOf(groupPositions())).toEqual([
      'Technology',
      'Health Care'
    ]);
  });

  it('hands resolve the loaded securities of a position in securityIds order, dropping the unloaded ones', (): void => {
    positions = {
      ...positions,
      positions: [portfolioPositionFactory({securityIds: [999, microsoft.securityIds[0], apple.securityIds[0]]})]
    };

    groupPositions();

    expect(resolve).toHaveBeenCalledTimes(1);
    expect(resolve).toHaveBeenCalledWith([
      securities[microsoft.securityIds[0]],
      securities[apple.securityIds[0]]
    ]);
  });

  it('treats a security without a sector as no value and collects the position in the fallback group', (): void => {
    securities = {...securities, 1: securityReadFactory({id: 1})};

    const result: GroupedPositions = groupPositions();

    expect(namesOf(result)).toEqual([
      'Others',
      'Health Care',
      'Technology'
    ]);
    expect(groupNamed(result, 'Others').positions).toEqual([apple]);
  });

  it('treats a blank sector as no value and collects the position in the fallback group', (): void => {
    securities = {...securities, 1: securityReadFactory({id: 1, sector: '   '})};

    const result: GroupedPositions = groupPositions();

    expect(groupNamed(result, 'Others').positions).toEqual([apple]);
  });

  describe('with a position whose securities are all missing from the store', (): void => {
    beforeEach((): void => {
      securities = {
        1: securities[1],
        3: securities[3]
      };
    });

    it('hands resolve an empty array and collects the position in the fallback group', (): void => {
      const result: GroupedPositions = groupPositions();

      expect(resolve).toHaveBeenCalledTimes(positions.positions.length);
      expect(resolve).toHaveBeenCalledWith([]);
      expect(groupNamed(result, 'Others')).toEqual({
        name: 'Others',
        positions: [pfizer],
        purchaseValueAbsolute: pfizer.purchaseValueAbsolute,
        purchaseValueRelative: pfizer.purchaseValueRelative,
        marketValueAbsolute: pfizer.marketValueAbsolute,
        marketValueRelative: pfizer.marketValueRelative
      });
    });

    it('keeps a resolved group named like the fallback separate from the fallback group', (): void => {
      securities = {...securities, 3: securityReadFactory({id: 3, sector: 'Others'})};

      const result: GroupedPositions = groupPositions();

      expect(groupsNamed(result, 'Others').map((group: PositionGroup): PortfolioPosition[] => group.positions)).toEqual([
        [pfizer],
        [microsoft]
      ]);
    });

    describe('keeps a second position whose securities are missing as well', (): void => {
      beforeEach((): void => {
        securities = {1: securities[1]};
      });

      it('sums every position that ends up in the fallback group', (): void => {
        expect(groupNamed(groupPositions(), 'Others')).toEqual({
          name: 'Others',
          positions: [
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
        const result: GroupedPositions = groupPositions();

        expect(namesOf(result)).toEqual([
          'Technology',
          'Others'
        ]);
        expect(result.positions).toEqual([
          apple,
          pfizer,
          microsoft
        ]);
      });
    });
  });
});

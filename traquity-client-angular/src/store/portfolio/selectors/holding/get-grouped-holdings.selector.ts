import {Holdings} from '../../portfolio.state';
import {PortfolioHolding} from '../../../../gen/api/portfolio-holding';
import {SecuritiesById} from '../../../security/security.state';
import {SecurityRead} from '../../../../gen/api/security';
import {GroupedHoldings, HoldingGroup, HoldingGroupBy} from '../../holding-grouping/holding-group.type';
import {getHoldingGroupAttribute} from '../../holding-grouping/holding-group-attributes';
import {HoldingGroupAttribute} from '../../holding-grouping/holding-group-attribute.type';

export function getGroupedHoldings(holdings: Holdings, securities: SecuritiesById, groupBy: HoldingGroupBy,
                                    usePurchaseValues: boolean): GroupedHoldings {
  const attribute: HoldingGroupAttribute | null = getHoldingGroupAttribute(groupBy);
  if (groupBy === 'none' || attribute == null) {
    return {holdings: holdings.holdings, groups: []};
  }

  const groupsByValue: { [value: string]: HoldingGroup } = {};
  const groupOrder: HoldingGroup[] = [];
  let fallbackGroup: HoldingGroup | null = null;
  let securitiesOfHolding: SecurityRead[];
  let value: string | null | undefined;
  let group: HoldingGroup;

  for (const holding of holdings.holdings) {
    securitiesOfHolding = holding.securityIds
      .map((id: number): SecurityRead | undefined => securities[id])
      .filter((security: SecurityRead | undefined): security is SecurityRead => security != null);
    value = attribute.resolve(securitiesOfHolding);

    if (value == null || value.trim() === '') {
      if (fallbackGroup == null) {
        fallbackGroup = createEmptyGroup(attribute.fallbackGroupName);
        groupOrder.push(fallbackGroup);
      }
      group = fallbackGroup;
    } else {
      if (groupsByValue[value] == null) {
        groupsByValue[value] = createEmptyGroup(value);
        groupOrder.push(groupsByValue[value]);
      }
      group = groupsByValue[value];
    }

    group.holdings.push(holding);
    group.purchaseValueAbsolute += holding.purchaseValueAbsolute;
    group.purchaseValueRelative += holding.purchaseValueRelative;
    group.marketValueAbsolute += holding.marketValueAbsolute;
    group.marketValueRelative += holding.marketValueRelative;
  }

  groupOrder.sort((a: HoldingGroup, b: HoldingGroup): number =>
    usePurchaseValues ? b.purchaseValueAbsolute - a.purchaseValueAbsolute : b.marketValueAbsolute - a.marketValueAbsolute
  );

  return {
    holdings: groupOrder.flatMap((group: HoldingGroup): PortfolioHolding[] => group.holdings),
    groups: groupOrder
  };
}

function createEmptyGroup(name: string): HoldingGroup {
  return {
    name,
    holdings: [],
    purchaseValueAbsolute: 0,
    purchaseValueRelative: 0,
    marketValueAbsolute: 0,
    marketValueRelative: 0
  };
}

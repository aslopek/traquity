import {PortfolioHolding} from '../../../gen/api/portfolio-holding';
import {HoldingGroupAttributeId} from './holding-group-attribute.type';

export type HoldingGroupBy = 'none' | HoldingGroupAttributeId;

export type HoldingGroup = {
  name: string
  holdings: PortfolioHolding[]
  purchaseValueAbsolute: number
  purchaseValueRelative: number
  marketValueAbsolute: number
  marketValueRelative: number
};

export type GroupedHoldings = {
  holdings: PortfolioHolding[]
  groups: HoldingGroup[]
};

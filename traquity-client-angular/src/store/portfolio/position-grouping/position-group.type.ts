import {PortfolioPosition} from '../../../gen/api/portfolio-position';
import {PositionGroupAttributeId} from './position-group-attribute.type';

export type PositionGroupBy = 'none' | PositionGroupAttributeId;

export type PositionGroup = {
  name: string
  positions: PortfolioPosition[]
  purchaseValueAbsolute: number
  purchaseValueRelative: number
  currentSizeAbsolute: number
  currentSizeRelative: number
};

export type GroupedPositions = {
  positions: PortfolioPosition[]
  groups: PositionGroup[]
};

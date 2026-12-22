import {PortfolioPosition} from '../../../gen/api/portfolio-position';
import {PositionGroupAttributeId} from './position-group-attribute.type';

export type PositionGroupBy = 'none' | PositionGroupAttributeId;

export type PositionGroup = {
  name: string
  positions: PortfolioPosition[]
  buyInAbsolute: number
  buyInRelative: number
  currentSizeAbsolute: number
  currentSizeRelative: number
};

export type GroupedPositions = {
  positions: PortfolioPosition[]
  groups: PositionGroup[]
};

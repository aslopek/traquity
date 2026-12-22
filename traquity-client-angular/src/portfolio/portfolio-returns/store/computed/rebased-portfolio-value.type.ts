import {PortfolioValue} from '../../../../gen/api/portfolio-returns';
import {MonetaryRatio} from '../../../../common/types/monetary-ratio';

export type RebasedPortfolioValue = Omit<PortfolioValue, 'returnAbsolute' | 'returnRelative'> & {
  growthAbsolute: number
  growthRelative: MonetaryRatio
};

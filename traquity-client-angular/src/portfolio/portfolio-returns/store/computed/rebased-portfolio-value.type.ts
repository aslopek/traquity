import {PortfolioValue} from '../../../../gen/api/portfolio-returns';
import {RelativePerformance} from '../../../../common/types/relative-performance';

export type RebasedPortfolioValue = Omit<PortfolioValue, 'performanceRelative'> & {
  performanceRelative: RelativePerformance
};

import {PortfolioState} from '../../portfolio.state';
import {PortfolioReturns} from '../../../../gen/api/portfolio-returns';

export type GetPortfolioReturnsState = {
  returns: Pick<PortfolioState['returns'], 'returns'>
};

export function getPortfolioReturns(state: GetPortfolioReturnsState): PortfolioReturns | null {
  return state.returns.returns;
}

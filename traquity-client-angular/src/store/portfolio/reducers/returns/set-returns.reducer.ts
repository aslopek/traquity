import {PortfolioState} from '../../portfolio.state';
import {LoadReturnsDoneActionArgs} from '../../portfolio.actions';

export function setReturnsReducer(state: Readonly<PortfolioState>, actionArgs: LoadReturnsDoneActionArgs): PortfolioState {
  return {
    ...state,
    returns: {
      ...state.returns,
      returns: actionArgs.portfolioReturns
    }
  };
}

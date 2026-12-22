import {PortfolioState} from '../../portfolio.state';

export type GetUseBuyInState = {
  position: Pick<PortfolioState['position'], 'useBuyIn'>
};

export function getUseBuyIn(state: GetUseBuyInState): boolean {
  return state.position.useBuyIn;
}

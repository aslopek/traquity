import {PortfolioState} from '../portfolio.state';

export type IsInitializedState = Pick<PortfolioState, 'initialized'>;

export function isInitialized(state: IsInitializedState): boolean {
  return state.initialized;
}

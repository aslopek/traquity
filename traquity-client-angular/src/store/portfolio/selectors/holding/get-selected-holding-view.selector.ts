import {PortfolioState, HoldingView} from '../../portfolio.state';

export type GetSelectedHoldingViewState = {
  holding: Pick<PortfolioState['holding'], 'selectedView'>
};

export function getSelectedHoldingView(state: GetSelectedHoldingViewState): HoldingView {
  return state.holding.selectedView;
}

import {PortfolioState, PositionView} from '../../portfolio.state';

export type GetSelectedPositionViewState = {
  position: Pick<PortfolioState['position'], 'selectedView'>
};

export function getSelectedPositionView(state: GetSelectedPositionViewState): PositionView {
  return state.position.selectedView;
}

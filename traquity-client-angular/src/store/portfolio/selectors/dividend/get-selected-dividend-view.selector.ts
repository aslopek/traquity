import {DividendView, PortfolioState} from '../../portfolio.state';

export type GetSelectedDividendViewState = {
  dividend: Pick<PortfolioState['dividend'], 'selectedView'>
};

export function getSelectedDividendView(state: GetSelectedDividendViewState): DividendView {
  return state.dividend.selectedView;
}

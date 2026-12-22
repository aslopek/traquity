import {PortfolioState, Positions} from '../../portfolio.state';
import {PortfolioPosition} from '../../../../gen/api/portfolio-position';

export type GetPositionsState = {
  position: Pick<PortfolioState['position'], 'positions' | 'usePurchaseValues'>
};

export function getPositions(state: GetPositionsState): Positions {
  const result: Positions = state.position.positions ?? {
    purchaseValueAbsolute: 0,
    currentSizeAbsolute: 0,
    performanceAbsolute: 0,
    performanceRelative: 0,
    positions: []
  };

  const sortedPositions: PortfolioPosition[] = [...result.positions];
  if (state.position.usePurchaseValues) {
    sortedPositions.sort((a, b) => b.purchaseValueAbsolute - a.purchaseValueAbsolute);
  } else {
    sortedPositions.sort((a, b) => b.currentSizeAbsolute - a.currentSizeAbsolute);
  }

  return {
    ...result,
    positions: sortedPositions
  };
}

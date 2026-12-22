import {PortfolioState, Holdings} from '../../portfolio.state';
import {PortfolioHolding} from '../../../../gen/api/portfolio-holding';

export type GetHoldingsState = {
  holding: Pick<PortfolioState['holding'], 'holdings' | 'usePurchaseValues'>
};

export function getHoldings(state: GetHoldingsState): Holdings {
  const result: Holdings = state.holding.holdings ?? {
    purchaseValueAbsolute: 0,
    marketValueAbsolute: 0,
    returnAbsolute: 0,
    returnRelative: 0,
    holdings: []
  };

  const sortedHoldings: PortfolioHolding[] = [...result.holdings];
  if (state.holding.usePurchaseValues) {
    sortedHoldings.sort((a, b) => b.purchaseValueAbsolute - a.purchaseValueAbsolute);
  } else {
    sortedHoldings.sort((a, b) => b.marketValueAbsolute - a.marketValueAbsolute);
  }

  return {
    ...result,
    holdings: sortedHoldings
  };
}

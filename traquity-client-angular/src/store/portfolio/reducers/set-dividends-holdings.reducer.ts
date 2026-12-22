import {IncomeByHolding, PortfolioState} from '../portfolio.state';
import {LoadDividendsHoldingsSuccessActionArgs} from '../portfolio.actions';

export function setDividendsHoldingsReducer(state: Readonly<PortfolioState>,
                                          actionArgs: LoadDividendsHoldingsSuccessActionArgs): PortfolioState {
  const incomeByHolding: IncomeByHolding = {};
  if (actionArgs.income != null) {
    for (const income of actionArgs.income) {
      for (const id of income.securityIds) {
        incomeByHolding[id] = income;
      }
    }
  }

  return {
    ...state,
    dividend: {
      ...state.dividend,
      dividends: actionArgs.dividends ?? state.dividend.dividends
    },
    holding: {
      ...state.holding,
      holdings: actionArgs.holdings ?? state.holding.holdings,
      incomeByHolding
    }
  };
}

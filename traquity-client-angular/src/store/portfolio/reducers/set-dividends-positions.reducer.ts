import {IncomeByPosition, PortfolioState} from '../portfolio.state';
import {LoadDividendsPositionsSuccessActionArgs} from '../portfolio.actions';

export function setDividendsPositionsReducer(state: Readonly<PortfolioState>,
                                          actionArgs: LoadDividendsPositionsSuccessActionArgs): PortfolioState {
  const incomeByPosition: IncomeByPosition = {};
  if (actionArgs.income != null) {
    for (const income of actionArgs.income) {
      for (const id of income.securityIds) {
        incomeByPosition[id] = income;
      }
    }
  }

  return {
    ...state,
    dividend: {
      ...state.dividend,
      dividends: actionArgs.dividends ?? state.dividend.dividends
    },
    position: {
      ...state.position,
      positions: actionArgs.positions ?? state.position.positions,
      incomeByPosition
    }
  };
}

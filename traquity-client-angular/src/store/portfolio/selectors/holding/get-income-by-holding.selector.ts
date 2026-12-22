import {IncomeByHolding, PortfolioState} from '../../portfolio.state';

export type GetIncomeByHoldingState = {
  holding: Pick<PortfolioState['holding'], 'incomeByHolding'>
};

export function getIncomeByHolding(state: GetIncomeByHoldingState): IncomeByHolding {
  return state.holding.incomeByHolding;
}

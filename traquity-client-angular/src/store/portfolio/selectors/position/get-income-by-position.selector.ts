import {IncomeByPosition, PortfolioState} from '../../portfolio.state';

export type GetIncomeByPositionState = {
  position: Pick<PortfolioState['position'], 'incomeByPosition'>
};

export function getIncomeByPosition(state: GetIncomeByPositionState): IncomeByPosition {
  return state.position.incomeByPosition;
}

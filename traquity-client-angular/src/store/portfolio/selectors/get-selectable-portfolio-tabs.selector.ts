import {PortfolioState} from '../portfolio.state';

export type GetSelectablePortfolioTabsStage = Pick<PortfolioState, 'selectedPortfolioIds' | 'selectedTabIndex'>;

export type SelectablePortfolioTabs = {
  positions: boolean
  dividends: boolean
  returns: boolean
  transactions: boolean
};

export function getSelectablePortfolioTabs(state: GetSelectablePortfolioTabsStage): SelectablePortfolioTabs {
  const selectedPortfolioIds: number[] = state.selectedPortfolioIds;

  if (selectedPortfolioIds.length === 0) {
    return {
      positions: false,
      dividends: false,
      returns: false,
      transactions: false
    };
  }

  return {
    positions: true,
    dividends: true,
    returns: true,
    transactions: selectedPortfolioIds.length === 1
  };
}

import {PortfolioState} from '../portfolio.state';
import {SetPortfoliosSliceActionArgs} from '../portfolio.actions';
import {PortfolioRead} from '../../../gen/api/portfolio';
import {defaultCurrency} from '../default-currency';

export function setPortfolioSliceReducer(state: Readonly<PortfolioState>, actionArgs: SetPortfoliosSliceActionArgs): PortfolioState {
  let {
    portfolios,
    selectedPortfolioIds,
  } = actionArgs;

  // if portfolios exist but none are selected, select the first portfolio
  if (portfolios.length > 0 && selectedPortfolioIds.length === 0) {
    selectedPortfolioIds = [portfolios[0].id];
  }

  let selectionIsValid: boolean = true;
  const availablePortfolioIds: number[] = portfolios.map(portfolio => portfolio.id);
  for (const selectedPortfolioId of selectedPortfolioIds) {
    if (!availablePortfolioIds.includes(selectedPortfolioId)) {
      selectionIsValid = false;
      break;
    }
  }

  if (selectionIsValid) {
    selectedPortfolioIds = restrictToSingleCurrency(portfolios, selectedPortfolioIds);
    return {
      ...actionArgs,
      initialized: true,
      selectedPortfolioCurrency: getSelectedPortfolioCurrency(portfolios, selectedPortfolioIds),
      selectedPortfolioIds
    };
  }

  if (portfolios.length === 0) {
    return {
      ...actionArgs,
      initialized: true,
      selectedPortfolioCurrency: defaultCurrency,
      selectedPortfolioIds: []
    };
  }

  return {
    ...actionArgs,
    initialized: true,
    selectedPortfolioCurrency: portfolios[0].currency,
    selectedPortfolioIds: [portfolios[0].id]
  };
}

function getSelectedPortfolioCurrency(portfolios: PortfolioRead[], selectedPortfolioIds: number[]): string {
  return portfolios.find(portfolio => selectedPortfolioIds.includes(portfolio.id))?.currency ?? defaultCurrency;
}

function restrictToSingleCurrency(portfolios: PortfolioRead[], selectedPortfolioIds: number[]): number[] {
  const firstCurrency: string | undefined = portfolios.find(portfolio => portfolio.id === selectedPortfolioIds[0])?.currency;
  return selectedPortfolioIds.filter(id => portfolios.find(portfolio => portfolio.id === id)?.currency === firstCurrency);
}

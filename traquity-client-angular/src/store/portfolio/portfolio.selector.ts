import {createFeatureSelector, createSelector, MemoizedSelector} from '@ngrx/store';
import {AppState, portfolioSlice} from '../app.state';
import {DividendView, IncomeByPosition, PortfolioState, Positions, PositionView} from './portfolio.state';
import {getSelectedPortfolioIds} from './selectors/get-selected-portfolio-ids';
import {multipleSelectionAllowed} from './selectors/multiple-selection-allowed.selector';
import {getSelectedPortfolioTab} from './selectors/get-selected-portfolio-tab';
import {PortfolioRead} from '../../gen/api/portfolio';
import {getPortfolios} from './selectors/get-portfolios.selector';
import {isInitialized} from './selectors/is-initialized.selector';
import {PortfolioTab} from './portfolio-tabs';
import {getSelectablePortfolioTabs, SelectablePortfolioTabs} from './selectors/get-selectable-portfolio-tabs.selector';
import {getSelectedPortfolioCurrency} from './selectors/get-selected-portfolio-currency.selector';
import {getAllPortfoliosByCurrency, PortfoliosByCurrency} from './selectors/get-all-portfolios-by-currency.selector';
import {getSelectedPortfolios} from './selectors/get-selected-portfolios.selector';
import {getIncludeSpecialDividends} from './selectors/dividend/get-include-special-dividends.selector';
import {Dividends} from '../../gen/api/portfolio-dividend';
import {getDividends} from './selectors/dividend/get-dividends.selector';
import {Timespan} from '../../common/types/timespan';
import {getDividendAggregationTimespan} from './selectors/dividend/get-dividend-aggregation-timespan.selector';
import {getUseDividendGrossValues} from './selectors/dividend/get-use-dividend-gross-values.selector';
import {getSelectedDividendView} from './selectors/dividend/get-selected-dividend-view.selector';
import {getUsePurchaseValues} from './selectors/position/get-use-purchase-values.selector';
import {getSelectedPositionView} from './selectors/position/get-selected-position-view.selector';
import {getPositions} from './selectors/position/get-positions.selector';
import {getIncomeByPosition} from './selectors/position/get-income-by-position.selector';
import {PortfolioReturns} from '../../gen/api/portfolio-returns';
import {getPortfolioReturns} from './selectors/returns/get-portfolio-returns.selector';
import {getPositionGroupBy} from './selectors/position/get-position-group-by.selector';
import {GroupedPositions, PositionGroupBy} from './position-grouping/position-group.type';
import {getGroupedPositions} from './selectors/position/get-grouped-positions.selector';
import {securitiesById} from '../security/security.selector';

const portfolioSelector: MemoizedSelector<AppState, PortfolioState>
  = createFeatureSelector<PortfolioState>(portfolioSlice);

export const isMultipleSelectionAllowed: MemoizedSelector<AppState, boolean>
  = createSelector(portfolioSelector, multipleSelectionAllowed);

export const portfolios: MemoizedSelector<AppState, PortfolioRead[]>
  = createSelector(portfolioSelector, getPortfolios);

export const isPortfolioSliceInitialized: MemoizedSelector<AppState, boolean>
  = createSelector(portfolioSelector, isInitialized);

export const portfoliosByCurrency: MemoizedSelector<AppState, PortfoliosByCurrency>
  = createSelector(portfolioSelector, getAllPortfoliosByCurrency);

export const selectedPortfolioCurrency: MemoizedSelector<AppState, string>
  = createSelector(portfolioSelector, getSelectedPortfolioCurrency);

export const selectedPortfolios: MemoizedSelector<AppState, PortfolioRead[]>
  = createSelector(portfolioSelector, getSelectedPortfolios);

export const selectedPortfolioIds: MemoizedSelector<AppState, number[]>
  = createSelector(portfolioSelector, getSelectedPortfolioIds);

export const selectableTabs: MemoizedSelector<AppState, SelectablePortfolioTabs>
  = createSelector(portfolioSelector, getSelectablePortfolioTabs);

export const selectedTab: MemoizedSelector<AppState, PortfolioTab>
  = createSelector(portfolioSelector, getSelectedPortfolioTab);

export type SelectedTabAndPortfolioIds = { selectedPortfolioIds: number[], selectedTab: PortfolioTab };
export const selectedTabAndPortfolioIds: MemoizedSelector<AppState, SelectedTabAndPortfolioIds>
  = createSelector(selectedTab, selectedPortfolioIds,
    (selectedTab: PortfolioTab, selectedPortfolioIds: number[]): SelectedTabAndPortfolioIds => {
      return {selectedTab, selectedPortfolioIds}
    });

// state.dividend selectors

export const dividends: MemoizedSelector<AppState, Dividends | null>
  = createSelector(portfolioSelector, getDividends);

export const dividendAggregationTimespan: MemoizedSelector<AppState, Timespan>
  = createSelector(portfolioSelector, getDividendAggregationTimespan);

export const includeSpecialDividends: MemoizedSelector<AppState, boolean>
  = createSelector(portfolioSelector, getIncludeSpecialDividends);

export const selectedDividendView: MemoizedSelector<AppState, DividendView>
  = createSelector(portfolioSelector, getSelectedDividendView);

export const useDividendGrossValues: MemoizedSelector<AppState, boolean>
  = createSelector(portfolioSelector, getUseDividendGrossValues);

// state.position selectors

export const positions: MemoizedSelector<AppState, Positions>
  = createSelector(portfolioSelector, getPositions);

export const incomeByPosition: MemoizedSelector<AppState, IncomeByPosition>
  = createSelector(portfolioSelector, getIncomeByPosition);

export const usePositionPurchaseValues: MemoizedSelector<AppState, boolean>
  = createSelector(portfolioSelector, getUsePurchaseValues);

export const selectedPositionView: MemoizedSelector<AppState, PositionView>
  = createSelector(portfolioSelector, getSelectedPositionView);

export const positionGroupBy: MemoizedSelector<AppState, PositionGroupBy>
  = createSelector(portfolioSelector, getPositionGroupBy);

export const groupedPositions: MemoizedSelector<AppState, GroupedPositions>
  = createSelector(positions, securitiesById, positionGroupBy, usePositionPurchaseValues, getGroupedPositions);

// state.returns selectors

export const portfolioReturns: MemoizedSelector<AppState, PortfolioReturns | null>
  = createSelector(portfolioSelector, getPortfolioReturns);

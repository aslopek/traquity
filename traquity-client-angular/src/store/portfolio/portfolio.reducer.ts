import {PortfolioState} from './portfolio.state';
import {createReducer, on} from '@ngrx/store';
import {PortfolioActions} from './portfolio.actions';
import {setPortfolioSliceReducer} from './reducers/set-portfolio-slice.reducer';
import {
  dividendAggregationTimespan,
  dividendIncludeSpecialDividends,
  dividendSelectedView,
  dividendUseGrossValues,
  holdingGroupBy,
  holdingSelectedView,
  holdingUsePurchaseValues,
  selectedPortfolioIds,
  selectedTabIndex
} from './portfolio-config-keys';
import {addPortfolioReducer} from './reducers/add-portfolio.reducer';
import {deletePortfolioReducer} from './reducers/delete-portfolio.reducer';
import {selectPortfolioTabReducer} from './reducers/select-portfolio-tab.reducer';
import {togglePortfolioSelectionReducer} from './reducers/toggle-portfolio-selection.reducer';
import {setDividendsHoldingsReducer} from './reducers/set-dividends-holdings.reducer';
import {setIncludeSpecialDividendsReducer} from './reducers/dividend/set-include-special-dividends.reducer';
import {setUseDividendGrossValuesReducer} from './reducers/dividend/set-use-dividend-gross-values.reducer';
import {setDividendAggregationTimespanReducer} from './reducers/dividend/set-dividend-aggregation-timespan.reducer';
import {setSelectedDividendViewReducer} from './reducers/dividend/set-selected-dividend-view.reducer';
import {setUseHoldingPurchaseValuesReducer} from './reducers/holding/set-use-holding-purchase-values.reducer';
import {setSelectedHoldingViewReducer} from './reducers/holding/set-selected-holding-view.reducer';
import {setReturnsReducer} from './reducers/returns/set-returns.reducer';
import {setHoldingGroupByReducer} from './reducers/holding/set-holding-group-by.reducer';
import {defaultCurrency} from './default-currency';

export const initialState: PortfolioState = {
  portfolios: [],
  initialized: false,
  selectedPortfolioCurrency: defaultCurrency,
  selectedPortfolioIds: selectedPortfolioIds.default,
  selectedTabIndex: selectedTabIndex.default,
  dividend: {
    dividends: null,
    aggregationTimespan: dividendAggregationTimespan.default,
    includeSpecialDividends: dividendIncludeSpecialDividends.default,
    selectedView: dividendSelectedView.default,
    useGrossValues: dividendUseGrossValues.default
  },
  holding: {
    holdings: null,
    selectedView: holdingSelectedView.default,
    usePurchaseValues: holdingUsePurchaseValues.default,
    incomeByHolding: {},
    groupBy: holdingGroupBy.default
  },
  returns: {
    returns: null
  }
} as const;

export const portfolioReducer = createReducer(
  initialState,
  on(PortfolioActions.addPortfolioSuccess, addPortfolioReducer),
  on(PortfolioActions.deletePortfolioSuccess, deletePortfolioReducer),
  on(PortfolioActions.loadDividendsHoldingsSuccess, setDividendsHoldingsReducer),
  on(PortfolioActions.setPortfoliosSlice, setPortfolioSliceReducer),
  on(PortfolioActions.togglePortfolioSelection, togglePortfolioSelectionReducer),
  on(PortfolioActions.selectPortfolioTab, selectPortfolioTabReducer),
  // portfolio.dividend reducers
  on(PortfolioActions.setDividendAggregationTimespan, setDividendAggregationTimespanReducer),
  on(PortfolioActions.setIncludeSpecialDividends, setIncludeSpecialDividendsReducer),
  on(PortfolioActions.setSelectedDividendView, setSelectedDividendViewReducer),
  on(PortfolioActions.setUseDividendGrossValues, setUseDividendGrossValuesReducer),
  // portfolio.holding reducers
  on(PortfolioActions.setSelectedHoldingView, setSelectedHoldingViewReducer),
  on(PortfolioActions.setUseHoldingPurchaseValues, setUseHoldingPurchaseValuesReducer),
  on(PortfolioActions.setHoldingGroupBy, setHoldingGroupByReducer),
  // portfolio/returns reducers
  on(PortfolioActions.loadReturnsDone, setReturnsReducer)
);

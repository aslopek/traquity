import {createActionGroup, emptyProps, props} from '@ngrx/store';
import {DividendView, PortfolioState, PositionView} from './portfolio.state';
import {PortfolioCreate, PortfolioRead} from '../../gen/api/portfolio';
import {PortfolioTab} from './portfolio-tabs';
import {PortfolioConfigKey} from './portfolio-config-keys';
import {Dividends} from '../../gen/api/portfolio-dividend';
import {PortfolioComposition} from '../../gen/api/portfolio-position';
import {Timespan} from '../../common/types/timespan';
import {Performance, PortfolioReturns} from '../../gen/api/portfolio-returns';
import {PositionGroupBy} from './position-grouping/position-group.type';

export type AddPortfolioActionArgs = {
  portfolio: PortfolioCreate
};

export type AddPortfolioSuccessActionArgs = {
  portfolio: PortfolioRead
};

export type DeletePortfolioActionArgs = {
  portfolioId: number
};

export type DeletePortfolioSuccessActionArgs = {
  portfolioId: number
};

export type DeletePortfolioErrorActionArgs = {
  portfolioId: number
};

export type LoadDividendsPositionsSuccessActionArgs = {
  positions?: PortfolioComposition | null
  dividends?: Dividends | null
  income?: Performance[] | null
};

export type SetPortfoliosSliceActionArgs = Omit<PortfolioState, 'initialized' | 'selectedPortfolioCurrency'>;

export type TogglePortfolioSelectionActionArgs = {
  portfolioId: number
};

export type SelectPortfolioTabActionArgs = {
  tab: PortfolioTab
};

export type SyncPortfolioConfigActionArgs = {
  portfolioConfigKeys: PortfolioConfigKey<unknown>[]
};

export type SetIncludeSpecialDividendsActionArgs = {
  includeSpecialDividends: boolean
};

export type SetUseDividendGrossValuesActionArgs = {
  useGrossValues: boolean
};

export type SetDividendAggregationTimespanActionArgs = {
  timespan: Timespan
};

export type SetSelectedDividendViewActionArgs = {
  selectedView: DividendView
};

export type SetSelectedPositionViewActionArgs = {
  selectedView: PositionView
};

export type SetUsePositionPurchaseValuesActionArgs = {
  usePurchaseValues: boolean
};

export type SetPositionGroupByActionArgs = {
  groupBy: PositionGroupBy
};

export type LoadReturnsDoneActionArgs = {
  portfolioReturns: PortfolioReturns | null
};

export type SelectedPortfolioCurrencyChangedActionArgs = {
  currency: string
};

export const PortfolioActions = createActionGroup({
  source: 'Portfolio',
  events: {
    'Add Portfolio': props<AddPortfolioActionArgs>(),
    'Add Portfolio Success': props<AddPortfolioSuccessActionArgs>(),
    'Add Portfolio Error': props<AddPortfolioActionArgs>(),
    'Delete Portfolio': props<DeletePortfolioActionArgs>(),
    'Delete Portfolio Success': props<DeletePortfolioSuccessActionArgs>(),
    'Delete Portfolio Error': props<DeletePortfolioErrorActionArgs>(),
    'Set Portfolios Slice': props<SetPortfoliosSliceActionArgs>(),
    'Load Dividends Positions Success': props<LoadDividendsPositionsSuccessActionArgs>(),
    'Toggle PortfolioSelection': props<TogglePortfolioSelectionActionArgs>(),
    'Toggle Portfolio Selection Done': emptyProps(),
    'Select Portfolio Tab': props<SelectPortfolioTabActionArgs>(),
    'Select Portfolio Tab Done': emptyProps(),
    // reads the specified config keys from the state to update the backend
    'Sync Portfolio Config': props<SyncPortfolioConfigActionArgs>(),
    'Sync Portfolio Config Done': props<SyncPortfolioConfigActionArgs>(),
    // portfolio.dividend actions
    'Set Include Special Dividends': props<SetIncludeSpecialDividendsActionArgs>(),
    'Set Include Special Dividends Done': props<SetIncludeSpecialDividendsActionArgs>(),
    'Set Use Dividend Gross Values': props<SetUseDividendGrossValuesActionArgs>(),
    'Set Use Dividend Gross Values Done': props<SetUseDividendGrossValuesActionArgs>(),
    'Set Dividend Aggregation Timespan': props<SetDividendAggregationTimespanActionArgs>(),
    'Set Dividend Aggregation Timespan Done': props<SetDividendAggregationTimespanActionArgs>(),
    'Set Selected Dividend View': props<SetSelectedDividendViewActionArgs>(),
    'Set Selected Dividend View Done': props<SetSelectedDividendViewActionArgs>(),
    // portfolio.position actions
    'Set Selected Position View': props<SetSelectedPositionViewActionArgs>(),
    'Set Selected Position View Done': props<SetSelectedPositionViewActionArgs>(),
    'Set Use Position Purchase Values': props<SetUsePositionPurchaseValuesActionArgs>(),
    'Set Use Position Purchase Values Done': props<SetUsePositionPurchaseValuesActionArgs>(),
    'Set Position Group By': props<SetPositionGroupByActionArgs>(),
    'Set Position Group By Done': props<SetPositionGroupByActionArgs>(),
    // portfolio.returns actions
    'Load Returns Done': props<LoadReturnsDoneActionArgs>(),
    // an explicit request to reload the portfolios and everything derived from them, after an operation that can have
    // changed them. Another global-store slice must never dispatch it, per dependency inversion principle: it
    // dispatches its own Done/Success action, which this slice reacts to in a `<verb>-<noun>-on.effect.ts`.
    'Reload Portfolios': emptyProps(),
    // announces the currency of the selected portfolios once the portfolios are set, and again whenever it changes
    'Selected Portfolio Currency Changed': props<SelectedPortfolioCurrencyChangedActionArgs>()
  }
});

export const ActionsTriggeringPerformanceDataReload = [
  PortfolioActions.setPortfoliosSlice,
  PortfolioActions.addPortfolioSuccess,
  PortfolioActions.deletePortfolioSuccess,
  PortfolioActions.togglePortfolioSelectionDone,
  PortfolioActions.reloadPortfolios
] as const;
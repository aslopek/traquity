import {createActionGroup, emptyProps, props} from '@ngrx/store';
import {DividendView, PortfolioState, HoldingView} from './portfolio.state';
import {PortfolioCreate, PortfolioRead} from '../../gen/api/portfolio';
import {PortfolioTab} from './portfolio-tabs';
import {PortfolioConfigKey} from './portfolio-config-keys';
import {Dividends} from '../../gen/api/portfolio-dividend';
import {PortfolioComposition} from '../../gen/api/portfolio-holding';
import {Timespan} from '../../common/types/timespan';
import {Income, PortfolioReturns} from '../../gen/api/portfolio-returns';
import {HoldingGroupBy} from './holding-grouping/holding-group.type';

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

export type LoadDividendsHoldingsSuccessActionArgs = {
  holdings?: PortfolioComposition | null
  dividends?: Dividends | null
  income?: Income[] | null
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

export type SetSelectedHoldingViewActionArgs = {
  selectedView: HoldingView
};

export type SetUseHoldingPurchaseValuesActionArgs = {
  usePurchaseValues: boolean
};

export type SetHoldingGroupByActionArgs = {
  groupBy: HoldingGroupBy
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
    'Load Dividends Holdings Success': props<LoadDividendsHoldingsSuccessActionArgs>(),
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
    // portfolio.holding actions
    'Set Selected Holding View': props<SetSelectedHoldingViewActionArgs>(),
    'Set Selected Holding View Done': props<SetSelectedHoldingViewActionArgs>(),
    'Set Use Holding Purchase Values': props<SetUseHoldingPurchaseValuesActionArgs>(),
    'Set Use Holding Purchase Values Done': props<SetUseHoldingPurchaseValuesActionArgs>(),
    'Set Holding Group By': props<SetHoldingGroupByActionArgs>(),
    'Set Holding Group By Done': props<SetHoldingGroupByActionArgs>(),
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

export const ActionsTriggeringPortfolioDataReload = [
  PortfolioActions.setPortfoliosSlice,
  PortfolioActions.addPortfolioSuccess,
  PortfolioActions.deletePortfolioSuccess,
  PortfolioActions.togglePortfolioSelectionDone,
  PortfolioActions.reloadPortfolios
] as const;
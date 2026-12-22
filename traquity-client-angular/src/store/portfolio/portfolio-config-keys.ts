import {Timespan} from '../../common/types/timespan';
import {DividendView, PortfolioState, HoldingView} from './portfolio.state';
import {HoldingGroupBy} from './holding-grouping/holding-group.type';

export const portfolioConfigPrefix = 'portfolio';

export type PortfolioConfigKey<T> = {
  key: string
  default: T
  getCurrentValue: (state: PortfolioState) => string
};

export const selectedPortfolioIds: PortfolioConfigKey<number[]> = {
  key: `${portfolioConfigPrefix}.selected-portfolio-ids`,
  default: [],
  getCurrentValue: (state: PortfolioState) => JSON.stringify(state.selectedPortfolioIds)
} as const;

export const selectedTabIndex: PortfolioConfigKey<number> = {
  key: `${portfolioConfigPrefix}.selected-tab-index`,
  default: 0,
  getCurrentValue: (state: PortfolioState) => `${state.selectedTabIndex}`,
} as const;

export const dividendAggregationTimespan: PortfolioConfigKey<Timespan> = {
  key: `${portfolioConfigPrefix}.dividend.aggregation-timespan`,
  default: 'month',
  getCurrentValue: (state: PortfolioState) => state.dividend.aggregationTimespan
} as const;

export const dividendIncludeSpecialDividends: PortfolioConfigKey<boolean> = {
  key: `${portfolioConfigPrefix}.dividend.include-special-dividends`,
  default: true,
  getCurrentValue: (state: PortfolioState) => `${state.dividend.includeSpecialDividends}`
} as const;

export const dividendSelectedView: PortfolioConfigKey<DividendView> = {
  key: `${portfolioConfigPrefix}.dividend.selected-view`,
  default: 'barchart',
  getCurrentValue: (state: PortfolioState) => state.dividend.selectedView
} as const;

export const dividendUseGrossValues: PortfolioConfigKey<boolean> = {
  key: `${portfolioConfigPrefix}.dividend.use-gross-values`,
  default: false,
  getCurrentValue: (state: PortfolioState) => `${state.dividend.useGrossValues}`
} as const;

export const holdingSelectedView: PortfolioConfigKey<HoldingView> = {
  key: `${portfolioConfigPrefix}.holding.selected-view`,
  default: 'list',
  getCurrentValue: (state: PortfolioState) => state.holding.selectedView
} as const;

export const holdingUsePurchaseValues: PortfolioConfigKey<boolean> = {
  key: `${portfolioConfigPrefix}.holding.use-purchase-values`,
  default: false,
  getCurrentValue: (state: PortfolioState) => `${state.holding.usePurchaseValues}`
} as const;

export const holdingGroupBy: PortfolioConfigKey<HoldingGroupBy> = {
  key: `${portfolioConfigPrefix}.holding.group-by`,
  default: 'none',
  getCurrentValue: (state: PortfolioState) => state.holding.groupBy
} as const;

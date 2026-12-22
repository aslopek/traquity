import {Timespan} from '../../common/types/timespan';
import {DividendView, PortfolioState, PositionView} from './portfolio.state';
import {PositionGroupBy} from './position-grouping/position-group.type';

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

export const positionSelectedView: PortfolioConfigKey<PositionView> = {
  key: `${portfolioConfigPrefix}.position.selected-view`,
  default: 'list',
  getCurrentValue: (state: PortfolioState) => state.position.selectedView
} as const;

export const positionUsePurchaseValues: PortfolioConfigKey<boolean> = {
  key: `${portfolioConfigPrefix}.position.use-purchase-values`,
  default: false,
  getCurrentValue: (state: PortfolioState) => `${state.position.usePurchaseValues}`
} as const;

export const positionGroupBy: PortfolioConfigKey<PositionGroupBy> = {
  key: `${portfolioConfigPrefix}.position.group-by`,
  default: 'none',
  getCurrentValue: (state: PortfolioState) => state.position.groupBy
} as const;

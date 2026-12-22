import {PortfolioRead} from '../../gen/api/portfolio';
import {Timespan} from '../../common/types/timespan';
import {Dividends} from '../../gen/api/portfolio-dividend';
import {PortfolioComposition} from '../../gen/api/portfolio-holding';
import {Income, PortfolioReturns} from '../../gen/api/portfolio-returns';
import {HoldingGroupBy} from './holding-grouping/holding-group.type';

export type DividendView = 'barchart' | 'table';
export type HoldingView = 'donut' | 'list';

export type Holdings = Omit<PortfolioComposition, 'currency'>;
export type IncomeByHolding = { [id: number]: Income };

export type PortfolioState = {
  portfolios: PortfolioRead[]
  initialized: boolean
  selectedPortfolioCurrency: string
  selectedPortfolioIds: number[]
  selectedTabIndex: number
  dividend: {
    dividends: Dividends | null
    aggregationTimespan: Timespan
    includeSpecialDividends: boolean
    selectedView: DividendView
    useGrossValues: boolean
  }
  holding: {
    holdings: Holdings | null
    selectedView: HoldingView
    usePurchaseValues: boolean
    incomeByHolding: IncomeByHolding
    groupBy: HoldingGroupBy
  },
  returns: {
    returns: PortfolioReturns | null
  }
};

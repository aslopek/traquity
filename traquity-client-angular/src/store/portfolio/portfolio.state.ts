import {PortfolioRead} from '../../gen/api/portfolio';
import {Timespan} from '../../common/types/timespan';
import {Dividends} from '../../gen/api/portfolio-dividend';
import {PortfolioComposition} from '../../gen/api/portfolio-position';
import {Performance, PortfolioReturns} from '../../gen/api/portfolio-returns';
import {PositionGroupBy} from './position-grouping/position-group.type';

export type DividendView = 'barchart' | 'table';
export type PositionView = 'donut' | 'list';

export type Positions = Omit<PortfolioComposition, 'currency'>;
export type IncomeByPosition = { [id: number]: Performance };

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
  position: {
    positions: Positions | null
    selectedView: PositionView
    usePurchaseValues: boolean
    incomeByPosition: IncomeByPosition
    groupBy: PositionGroupBy
  },
  returns: {
    returns: PortfolioReturns | null
  }
};

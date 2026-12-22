import {beforeEach, describe, expect, it} from '@jest/globals';
import {setDividendsHoldingsReducer} from './set-dividends-holdings.reducer';
import {PortfolioState, Holdings} from '../portfolio.state';
import {LoadDividendsHoldingsSuccessActionArgs} from '../portfolio.actions';
import {Income} from '../../../gen/api/portfolio-returns';
import {Dividends} from '../../../gen/api/portfolio-dividend';
import {PortfolioComposition} from '../../../gen/api/portfolio-holding';
import {portfolioHoldingFactory} from '../../../testing/portfolio-holding.factory';
import {incomeFactory} from '../../../testing/income.factory';
import {initialState} from '../portfolio.reducer';

describe('setDividendsHoldingsReducer', (): void => {
  let holdings: PortfolioComposition;
  let income: Income;
  let state: Readonly<PortfolioState>;
  let args: LoadDividendsHoldingsSuccessActionArgs;

  beforeEach((): void => {
    holdings = {
      currency: 'EUR',
      purchaseValueAbsolute: 1000,
      marketValueAbsolute: 1200,
      returnAbsolute: 200,
      returnRelative: 20,
      holdings: [portfolioHoldingFactory({securityIds: [1]})]
    };
    income = incomeFactory({securityIds: [1]});
    state = {
      ...initialState
    };
    args = {
      holdings,
      dividends: null,
      income: [income]
    };
  });

  it('keys the income under the security ID it covers', (): void => {
    const result: PortfolioState = setDividendsHoldingsReducer(state, args);
    expect(result.holding.incomeByHolding).toEqual({1: income});
    expect(result.holding.incomeByHolding[1]).toBe(income);
  });

  it('keys income consolidated over a security group under every one of its security IDs', (): void => {
    income = incomeFactory({securityIds: [1, 2]});
    args.income = [income];

    const result: PortfolioState = setDividendsHoldingsReducer(state, args);

    expect(result.holding.incomeByHolding[1]).toBe(income);
    expect(result.holding.incomeByHolding[2]).toBe(income);
  });

  it('keys each income entry separately', (): void => {
    const otherIncome: Income = incomeFactory({securityIds: [2]});
    args.income = [
      income,
      otherIncome
    ];

    const result: PortfolioState = setDividendsHoldingsReducer(state, args);

    expect(result.holding.incomeByHolding[1]).toBe(income);
    expect(result.holding.incomeByHolding[2]).toBe(otherIncome);
  });

  it('empties the income when none is given', (): void => {
    args.income = null;
    const result: PortfolioState = setDividendsHoldingsReducer(state, args);
    expect(result.holding.incomeByHolding).toEqual({});
  });

  it('overwrites the holdings', (): void => {
    const result: PortfolioState = setDividendsHoldingsReducer(state, args);
    expect(result.holding.holdings).toBe(holdings);
  });

  it('keeps the previous holdings when none are given', (): void => {
    const previousHoldings: Holdings = {
      purchaseValueAbsolute: 500,
      marketValueAbsolute: 600,
      returnAbsolute: 100,
      returnRelative: 20,
      holdings: [portfolioHoldingFactory()]
    };
    state = {
      ...state,
      holding: {
        ...state.holding,
        holdings: previousHoldings
      }
    };
    args.holdings = null;

    const result: PortfolioState = setDividendsHoldingsReducer(state, args);

    expect(result.holding.holdings).toBe(previousHoldings);
  });

  it('overwrites the dividends', (): void => {
    const dividends: Dividends = {
      byYear: [],
      byQuarter: [],
      byMonth: [],
      dividendYield: []
    };
    args.dividends = dividends;

    const result: PortfolioState = setDividendsHoldingsReducer(state, args);

    expect(result.dividend.dividends).toBe(dividends);
  });
});

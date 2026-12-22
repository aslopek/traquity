import {beforeEach, describe, expect, it} from '@jest/globals';
import {setDividendsPositionsReducer} from './set-dividends-positions.reducer';
import {PortfolioState, Positions} from '../portfolio.state';
import {LoadDividendsPositionsSuccessActionArgs} from '../portfolio.actions';
import {Income} from '../../../gen/api/portfolio-returns';
import {Dividends} from '../../../gen/api/portfolio-dividend';
import {PortfolioComposition} from '../../../gen/api/portfolio-position';
import {portfolioPositionFactory} from '../../../testing/portfolio-position.factory';
import {incomeFactory} from '../../../testing/income.factory';
import {initialState} from '../portfolio.reducer';

describe('setDividendsPositionsReducer', (): void => {
  let positions: PortfolioComposition;
  let income: Income;
  let state: Readonly<PortfolioState>;
  let args: LoadDividendsPositionsSuccessActionArgs;

  beforeEach((): void => {
    positions = {
      currency: 'EUR',
      purchaseValueAbsolute: 1000,
      marketValueAbsolute: 1200,
      returnAbsolute: 200,
      returnRelative: 20,
      positions: [portfolioPositionFactory({securityIds: [1]})]
    };
    income = incomeFactory({securityIds: [1]});
    state = {
      ...initialState
    };
    args = {
      positions,
      dividends: null,
      income: [income]
    };
  });

  it('keys the income under the security ID it covers', (): void => {
    const result: PortfolioState = setDividendsPositionsReducer(state, args);
    expect(result.position.incomeByPosition).toEqual({1: income});
    expect(result.position.incomeByPosition[1]).toBe(income);
  });

  it('keys income consolidated over a security group under every one of its security IDs', (): void => {
    income = incomeFactory({securityIds: [1, 2]});
    args.income = [income];

    const result: PortfolioState = setDividendsPositionsReducer(state, args);

    expect(result.position.incomeByPosition[1]).toBe(income);
    expect(result.position.incomeByPosition[2]).toBe(income);
  });

  it('keys each income entry separately', (): void => {
    const otherIncome: Income = incomeFactory({securityIds: [2]});
    args.income = [
      income,
      otherIncome
    ];

    const result: PortfolioState = setDividendsPositionsReducer(state, args);

    expect(result.position.incomeByPosition[1]).toBe(income);
    expect(result.position.incomeByPosition[2]).toBe(otherIncome);
  });

  it('empties the income when none is given', (): void => {
    args.income = null;
    const result: PortfolioState = setDividendsPositionsReducer(state, args);
    expect(result.position.incomeByPosition).toEqual({});
  });

  it('overwrites the positions', (): void => {
    const result: PortfolioState = setDividendsPositionsReducer(state, args);
    expect(result.position.positions).toBe(positions);
  });

  it('keeps the previous positions when none are given', (): void => {
    const previousPositions: Positions = {
      purchaseValueAbsolute: 500,
      marketValueAbsolute: 600,
      returnAbsolute: 100,
      returnRelative: 20,
      positions: [portfolioPositionFactory()]
    };
    state = {
      ...state,
      position: {
        ...state.position,
        positions: previousPositions
      }
    };
    args.positions = null;

    const result: PortfolioState = setDividendsPositionsReducer(state, args);

    expect(result.position.positions).toBe(previousPositions);
  });

  it('overwrites the dividends', (): void => {
    const dividends: Dividends = {
      byYear: [],
      byQuarter: [],
      byMonth: [],
      dividendYield: []
    };
    args.dividends = dividends;

    const result: PortfolioState = setDividendsPositionsReducer(state, args);

    expect(result.dividend.dividends).toBe(dividends);
  });
});

import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {Observable, of} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {Actions} from '@ngrx/effects';
import {Action, Store} from '@ngrx/store';
import {AppState} from '../../app.state';
import {PortfolioActions} from '../portfolio.actions';
import {selectedPortfolioCurrency} from '../portfolio.selector';
import {initialState} from '../portfolio.reducer';
import {portfolioReadFactory} from '../../../testing/portfolio-read.factory';
import {trackSelectedPortfolioCurrency, TrackSelectedPortfolioCurrencyEffectArgs} from './track-selected-portfolio-currency.effect';

type MockedStore = Pick<Store<AppState>, 'select'>;

describe('trackSelectedPortfolioCurrency', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let actionMarbles: string;
  let currenciesInStore: string[];
  let select: jest.Mock<(selector: unknown) => Observable<string>>;
  let effectArgs: Omit<TrackSelectedPortfolioCurrencyEffectArgs, 'actions$'>;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, Action>): void {
    scheduler.run(({hot, expectObservable}: RunHelpers): void => {
      for (const currency of currenciesInStore) {
        select.mockReturnValueOnce(of(currency));
      }
      const actions$: Actions = new Actions(hot<Action>(actionMarbles, actionValues));
      const effect$: Observable<Action> = trackSelectedPortfolioCurrency({actions$, ...effectArgs});
      expectObservable(effect$).toBe(expectedMarbles, expectedValues);
    });
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    actionMarbles = '-s';
    currenciesInStore = ['EUR'];

    // marble alphabet of the action stream: `s`, `t`, `a` and `d` can change the currency
    actionValues = {
      s: PortfolioActions.setPortfoliosSlice({
        portfolios: [],
        selectedPortfolioIds: [],
        selectedTabIndex: initialState.selectedTabIndex,
        dividend: initialState.dividend,
        position: initialState.position,
        returns: initialState.returns
      }),
      t: PortfolioActions.togglePortfolioSelection({portfolioId: 1}),
      a: PortfolioActions.addPortfolioSuccess({portfolio: portfolioReadFactory({id: 1})}),
      d: PortfolioActions.deletePortfolioSuccess({portfolioId: 1})
    };

    select = jest.fn<(selector: unknown) => Observable<string>>();
    effectArgs = {
      store: {select: select as unknown as MockedStore['select']} satisfies MockedStore as Store<AppState>
    };
  });

  it('announces the currency after the first action that can change it', (): void => {
    expectEffect('-c', {c: PortfolioActions.selectedPortfolioCurrencyChanged({currency: 'EUR'})});
    expect(select).toHaveBeenCalledTimes(1);
    expect(select).toHaveBeenCalledWith(selectedPortfolioCurrency);
  });

  it('announces a currency that differs from the one announced last', (): void => {
    actionMarbles = '-s-t';
    currenciesInStore = ['EUR', 'USD'];

    expectEffect('-c-d', {
      c: PortfolioActions.selectedPortfolioCurrencyChanged({currency: 'EUR'}),
      d: PortfolioActions.selectedPortfolioCurrencyChanged({currency: 'USD'})
    });
    expect(select.mock.calls).toEqual([
      [selectedPortfolioCurrency],
      [selectedPortfolioCurrency]
    ]);
  });

  it('announces nothing when the currency stays the one announced last', (): void => {
    actionMarbles = '-t-t-t'; // three actions that might change the currency...
    currenciesInStore = ['EUR', 'EUR', 'EUR']; // ... but don't change it

    expectEffect('-c', {
      c: PortfolioActions.selectedPortfolioCurrencyChanged({currency: 'EUR'})
    });
    expect(select.mock.calls).toEqual([
      [selectedPortfolioCurrency],
      [selectedPortfolioCurrency],
      [selectedPortfolioCurrency]
    ]);
  });

  it('reads the currency after adding, deleting and toggling a portfolio', (): void => {
    actionMarbles = '-t-a-d';
    currenciesInStore = ['EUR', 'USD', 'CHF'];

    expectEffect('-c-d-e', {
      c: PortfolioActions.selectedPortfolioCurrencyChanged({currency: 'EUR'}),
      d: PortfolioActions.selectedPortfolioCurrencyChanged({currency: 'USD'}),
      e: PortfolioActions.selectedPortfolioCurrencyChanged({currency: 'CHF'})
    });
    expect(select.mock.calls).toEqual([
      [selectedPortfolioCurrency],
      [selectedPortfolioCurrency],
      [selectedPortfolioCurrency]
    ]);
  });
});

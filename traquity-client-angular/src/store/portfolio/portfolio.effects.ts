import {inject, Injectable} from '@angular/core';
import {Actions, createEffect} from '@ngrx/effects';
import {PortfolioApi} from '../../gen/api/portfolio';
import {initializePortfoliosSlice, InitializePortfoliosSliceEffectArgs} from './effects/initialize-portfolio-slice.effect';
import {ConfigApi} from '../../gen/api/configuration';
import {synchronizePortfolioConfig, SynchronizePortfolioConfigEffectArgs} from './effects/synchronize-portfolio-config.effect';
import {Store} from '@ngrx/store';
import {AppState} from '../app.state';
import {deletePortfolio, DeletePortfolioEffectArgs} from './effects/delete-portfolio.effect';
import {addPortfolio, AddPortfolioEffectArgs} from './effects/add-portfolio.effect';
import {selectPortfolioTab, SelectPortfolioTabEffectArgs} from './effects/select-portfolio-tab.effect';
import {ChangePortfolioSelectionEffectArgs, togglePortfolioSelection} from './effects/toggle-portfolio-selection.effect';
import {addPortfolioSuccess, AddPortfolioSuccessEffectArgs} from './effects/add-portfolio-success.effect';
import {deletePortfolioSuccess, DeletePortfolioSuccessEffectArgs} from './effects/delete-portfolio-success.effect';
import {DividendApi} from '../../gen/api/portfolio-dividend';
import {loadDividendsHoldings, LoadDividendsHoldingsEffectArgs} from './effects/load-dividends-holdings.effect';
import {PortfolioHoldingApi} from '../../gen/api/portfolio-holding';
import {IncludeSpecialDividendsEffectArgs, setIncludeSpecialDividends} from './effects/dividend/set-include-special-dividends.effect';
import {setUseDividendGrossValues, UseDividendGrossValuesEffectArgs} from './effects/dividend/set-use-dividend-gross-values.effect';
import {loadDividends, LoadDividendsEffectArgs} from './effects/dividend/load-dividends.effect';
import {
  DividendAggregationTimespanEffectArgs,
  setDividendAggregationTimespan
} from './effects/dividend/set-dividend-aggregation-timespan.effect';
import {setSelectedDividendView, SetSelectedDividendViewEffectArgs} from './effects/dividend/set-selected-dividend-view.effect';
import {setSelectedHoldingView, SetSelectedHoldingViewEffectArgs} from './effects/holding/set-selected-holding-view.effect';
import {
  setUseHoldingPurchaseValues,
  SetUseHoldingPurchaseValuesEffectArgs
} from './effects/holding/set-use-holding-purchase-values.effect';
import {setHoldingGroupBy, SetHoldingGroupByEffectArgs} from './effects/holding/set-holding-group-by.effect';
import {PortfolioReturnsApi, PortfolioReturnsIncomeApi} from '../../gen/api/portfolio-returns';
import {loadReturns, LoadReturnsEffectArgs} from './effects/returns/load-returns.effect';
import {reloadPortfoliosOn, ReloadPortfoliosOnEffectArgs} from './effects/reload-portfolios-on.effect';
import {trackSelectedPortfolioCurrency, TrackSelectedPortfolioCurrencyEffectArgs} from './effects/track-selected-portfolio-currency.effect';

@Injectable()
export class PortfolioEffects {

  private readonly actions$: Actions = inject(Actions);
  private readonly configApi: ConfigApi = inject(ConfigApi);
  private readonly portfolioApi: PortfolioApi = inject(PortfolioApi);
  private readonly portfolioReturnsApi: PortfolioReturnsApi = inject(PortfolioReturnsApi);
  private readonly portfolioReturnsIncomeApi: PortfolioReturnsIncomeApi = inject(PortfolioReturnsIncomeApi);
  private readonly portfolioHoldingApi: PortfolioHoldingApi = inject(PortfolioHoldingApi);
  private readonly dividendApi: DividendApi = inject(DividendApi);
  private readonly store: Store<AppState> = inject(Store);

  private addPortfolio = createEffect(() => addPortfolio({
    actions$: this.actions$,
    portfolioApi: this.portfolioApi
  } satisfies AddPortfolioEffectArgs));

  readonly addPortfolioSuccess = createEffect(() => addPortfolioSuccess({
    actions$: this.actions$
  } satisfies AddPortfolioSuccessEffectArgs));

  private deletePortfolio = createEffect(() => deletePortfolio({
    actions$: this.actions$,
    portfolioApi: this.portfolioApi,
    store: this.store
  } satisfies DeletePortfolioEffectArgs));

  private deletePortfolioSuccess = createEffect(() => deletePortfolioSuccess({
    actions$: this.actions$
  } satisfies DeletePortfolioSuccessEffectArgs));

  readonly loadPortfolios = createEffect(() => initializePortfoliosSlice({
    actions$: this.actions$,
    configApi: this.configApi,
    portfolioApi: this.portfolioApi
  } satisfies InitializePortfoliosSliceEffectArgs));

  readonly loadDividends = createEffect(() => loadDividends({
    actions$: this.actions$,
    dividendApi: this.dividendApi,
    store: this.store
  } satisfies LoadDividendsEffectArgs));

  readonly loadDividendsHoldings = createEffect(() => loadDividendsHoldings({
    actions$: this.actions$,
    portfolioReturnsIncomeApi: this.portfolioReturnsIncomeApi,
    portfolioHoldingApi: this.portfolioHoldingApi,
    dividendApi: this.dividendApi,
    store: this.store
  } satisfies LoadDividendsHoldingsEffectArgs));

  readonly changePortfolioSelection = createEffect(() => togglePortfolioSelection({
    actions$: this.actions$,
    configApi: this.configApi,
    store: this.store
  } satisfies ChangePortfolioSelectionEffectArgs));

  readonly selectPortfolioTab = createEffect(() => selectPortfolioTab({
    actions$: this.actions$,
    configApi: this.configApi,
    store: this.store
  } satisfies SelectPortfolioTabEffectArgs));

  readonly synchronizePortfolioConfig = createEffect(() => synchronizePortfolioConfig({
    actions$: this.actions$,
    configApi: this.configApi,
    store: this.store
  } satisfies SynchronizePortfolioConfigEffectArgs));

  // portfolio.dividend effects

  readonly setDividendAggregationTimespan = createEffect(() => setDividendAggregationTimespan({
    actions$: this.actions$,
    configApi: this.configApi,
    store: this.store
  } satisfies DividendAggregationTimespanEffectArgs));

  readonly setIncludeSpecialDividends = createEffect(() => setIncludeSpecialDividends({
    actions$: this.actions$,
    configApi: this.configApi,
    store: this.store
  } satisfies IncludeSpecialDividendsEffectArgs));

  readonly setSelectedDividendView = createEffect(() => setSelectedDividendView({
    actions$: this.actions$,
    configApi: this.configApi,
    store: this.store
  } satisfies SetSelectedDividendViewEffectArgs));

  readonly setUseDividendGrossValues = createEffect(() => setUseDividendGrossValues({
    actions$: this.actions$,
    configApi: this.configApi,
    store: this.store
  } satisfies UseDividendGrossValuesEffectArgs));

  // portfolio.holding effects

  readonly setSelectedHoldingView = createEffect(() => setSelectedHoldingView({
    actions$: this.actions$,
    configApi: this.configApi,
    store: this.store
  } satisfies SetSelectedHoldingViewEffectArgs));

  readonly setUseHoldingPurchaseValues = createEffect(() => setUseHoldingPurchaseValues({
    actions$: this.actions$,
    configApi: this.configApi,
    store: this.store
  } satisfies SetUseHoldingPurchaseValuesEffectArgs));

  readonly setHoldingGroupBy = createEffect(() => setHoldingGroupBy({
    actions$: this.actions$,
    configApi: this.configApi,
    store: this.store
  } satisfies SetHoldingGroupByEffectArgs));

  // portfolio.returns effects

  readonly loadReturns = createEffect(() => loadReturns({
    actions$: this.actions$,
    portfolioReturnsApi: this.portfolioReturnsApi,
    store: this.store
  } satisfies LoadReturnsEffectArgs))

  readonly reloadPortfoliosOn = createEffect(() => reloadPortfoliosOn({
    actions$: this.actions$
  } satisfies ReloadPortfoliosOnEffectArgs));

  readonly trackSelectedPortfolioCurrency = createEffect(() => trackSelectedPortfolioCurrency({
    actions$: this.actions$,
    store: this.store
  } satisfies TrackSelectedPortfolioCurrencyEffectArgs));
}

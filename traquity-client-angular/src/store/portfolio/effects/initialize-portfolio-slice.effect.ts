import {Actions, ofType} from '@ngrx/effects';
import {PortfolioApi, PortfolioRead} from '../../../gen/api/portfolio';
import {firstValueFrom, Observable, switchMap} from 'rxjs';
import {Action} from '@ngrx/store';
import {PortfolioActions} from '../portfolio.actions';
import {AppActions} from '../../app.actions';
import {ConfigApi} from '../../../gen/api/configuration';
import {clientId} from '../../client-id';
import {
  dividendAggregationTimespan,
  dividendIncludeSpecialDividends,
  dividendSelectedView,
  dividendUseGrossValues,
  portfolioConfigPrefix,
  holdingGroupBy,
  holdingSelectedView,
  holdingUsePurchaseValues,
  selectedPortfolioIds,
  selectedTabIndex
} from '../portfolio-config-keys';
import {DividendView, PortfolioState, HoldingView} from '../portfolio.state';
import {Timespan} from '../../../common/types/timespan';
import {holdingGroupByValues} from '../holding-grouping/holding-group-attributes';
import {HoldingGroupBy} from '../holding-grouping/holding-group.type';

export type InitializePortfoliosSliceEffectArgs = {
  actions$: Actions,
  configApi: ConfigApi,
  portfolioApi: PortfolioApi
};

export function initializePortfoliosSlice(effectArgs: InitializePortfoliosSliceEffectArgs): Observable<Action> {
  const {
    actions$
  } = effectArgs;
  return actions$.pipe(
    ofType(AppActions.initialize),
    switchMap(async () => initializePortfoliosSliceHelper(effectArgs))
  );
}

async function initializePortfoliosSliceHelper(effectArgs: InitializePortfoliosSliceEffectArgs): Promise<Action> {
  const {
    configApi,
    portfolioApi
  } = effectArgs;

  try {
    const portfolios: PortfolioRead[] = await firstValueFrom(portfolioApi.getPortfolios());
    const config: { [key: string]: string } = await firstValueFrom(configApi.getClientConfig(clientId, portfolioConfigPrefix));
    const selectedPortfolioIdsValue: number[] = parseNumberArray(config[selectedPortfolioIds.key]) ?? selectedPortfolioIds.default;
    const selectedTabIndexValue: number = config[selectedTabIndex.key] == null ? selectedTabIndex.default : parseInt(config[selectedTabIndex.key]);

    return PortfolioActions.setPortfoliosSlice({
      portfolios,
      selectedPortfolioIds: selectedPortfolioIdsValue,
      selectedTabIndex: selectedTabIndexValue,
      ...parseDividendConfig(config),
      ...parseHoldingConfig(config),
      returns: {
        returns: null
      }
    });
  } catch {
    return PortfolioActions.setPortfoliosSlice({
      portfolios: [],
      selectedPortfolioIds: selectedPortfolioIds.default,
      selectedTabIndex: selectedTabIndex.default,
      ...parseDividendConfig({}),
      ...parseHoldingConfig({}),
      returns: {
        returns: null
      }
    });
  }
}

function parseEnum<T extends string>(value: string | undefined, allowed: readonly T[], defaultValue: T): T {
  return (allowed as readonly string[]).includes(value ?? '') ? (value as T) : defaultValue;
}

function parseBoolean(value: string | undefined, defaultValue: boolean): boolean {
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }
  return defaultValue;
}

function parseDividendConfig(config: { [key: string]: string }): Pick<PortfolioState, 'dividend'> {
  return {
    dividend: {
      dividends: null,
      aggregationTimespan: parseEnum<Timespan>(
        config[dividendAggregationTimespan.key], ['month', 'quarter', 'year'], dividendAggregationTimespan.default
      ),
      includeSpecialDividends: parseBoolean(config[dividendIncludeSpecialDividends.key], dividendIncludeSpecialDividends.default),
      selectedView: parseEnum<DividendView>(config[dividendSelectedView.key], ['barchart', 'table'], dividendSelectedView.default),
      useGrossValues: parseBoolean(config[dividendUseGrossValues.key], dividendUseGrossValues.default)
    }
  };
}

function parseHoldingConfig(config: { [key: string]: string }): Pick<PortfolioState, 'holding'> {
  return {
    holding: {
      holdings: null,
      incomeByHolding: {},
      selectedView: parseEnum<HoldingView>(config[holdingSelectedView.key], ['donut', 'list'], holdingSelectedView.default),
      usePurchaseValues: parseBoolean(config[holdingUsePurchaseValues.key], holdingUsePurchaseValues.default),
      groupBy: parseEnum<HoldingGroupBy>(config[holdingGroupBy.key], holdingGroupByValues, holdingGroupBy.default)
    }
  };
}

function parseNumberArray(s: string | null): number[] | null {
  if (s == null) {
    return null;
  }

  try {
    const parsed = JSON.parse(s);
    if (Array.isArray(parsed) && parsed.every((n: unknown): n is number => typeof n === 'number')) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

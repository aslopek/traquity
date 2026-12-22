import {PositionDialogState} from '../position-dialog.store';
import {patchState} from '@ngrx/signals';
import {WritableSignalStore} from '../../../../../common/types/signal-store.type';
import {Lot, PortfolioPositionApi} from '../../../../../gen/api/portfolio-position';
import {firstValueFrom} from 'rxjs';
import {Store} from '@ngrx/store';
import {AppState} from '../../../../../store/app.state';
import {SecurityActions} from '../../../../../store/security/security.actions';

export type SetPortfoliosAndSecuritiesFunction = (portfolioIds: number[], securityIds: number[]) => Promise<void>;

export function setPortfoliosAndSecurities(signalStore: WritableSignalStore<PositionDialogState>,
                                       portfolioPositionApi: PortfolioPositionApi,
                                       globalStore: Store<AppState>): SetPortfoliosAndSecuritiesFunction {
  return async (portfolioIds: number[], securityIds: number[]): Promise<void> => {
    const lots: Lot[] = [];

    for (const portfolioId of portfolioIds) {
      for (const securityId of securityIds) {
        globalStore.dispatch(SecurityActions.loadSecurity({securityId}));
        try {
          lots.push(...await firstValueFrom(portfolioPositionApi.getLots(portfolioId, securityId)));
        } catch {
        }
      }
    }

    lots.sort((a: Lot, b: Lot): number => b.holdingPeriodInDays - a.holdingPeriodInDays);

    patchState(signalStore, {securityIds, portfolioIds, lots});
  };
}
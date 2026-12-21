import {Store} from '@ngrx/store';
import {AppState} from '../../../store/app.state';
import {HistoricalSecurityPriceConfigRead} from '../../../gen/api/historical-security-price';
import {getHistoricalSecurityPriceConfig} from '../../../store/security/security.selector';
import {SecurityActions} from '../../../store/security/security.actions';

/**
 * Enables the historical price config of a security, keeping its data source, its external security ID and the stored prices. Does
 * nothing for a security whose config in the global store is missing or already enabled.
 *
 * @param globalStore the store to read the config from and to save the enabled config through
 * @param securityId the security whose config to enable
 */
export function resumePriceUpdates(globalStore: Store<AppState>, securityId: number): void {
  const config: HistoricalSecurityPriceConfigRead | null = globalStore.selectSignal(getHistoricalSecurityPriceConfig(securityId))();
  if (config === null || config.isActive) {
    return;
  }

  globalStore.dispatch(SecurityActions.updateHistoricalSecurityPriceConfig({
    securityId,
    historicalSecurityPriceConfig: {
      dataSourceId: config.dataSourceId,
      externalSecurityId: config.externalSecurityId,
      isActive: true
    },
    removeExistingPrices: false
  }));
}

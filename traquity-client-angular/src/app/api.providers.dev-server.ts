import {EnvironmentProviders, ValueProvider} from '@angular/core';
import {provideApi as provideAdminApi} from '../gen/api/admin';
import {provideApi as provideConfigurationApi} from '../gen/api/configuration';
import {provideApi as provideSecurityGroupApi} from '../gen/api/configuration-security-group';
import {provideApi as provideHistoricalSecurityPriceApi} from '../gen/api/historical-security-price';
import {provideApi as provideDividendAnnouncementApi} from '../gen/api/notification/dividend-announcement';
import {provideApi as providePortfolioApi} from '../gen/api/portfolio';
import {provideApi as providePortfolioDividendApi} from '../gen/api/portfolio-dividend';
import {provideApi as providePortfolioHoldingApi} from '../gen/api/portfolio-holding';
import {provideApi as providePortfolioReturnsApi} from '../gen/api/portfolio-returns';
import {provideApi as providePortfolioTransactionApi} from '../gen/api/portfolio-transaction';
import {provideApi as provideSecurityApi} from '../gen/api/security';
import {provideApi as provideThirdPartyAccessApi} from '../gen/api/third-party-access';
import {BACKEND_SOCKET_URL} from '../socket/backend-socket-url.token';

/** The path `proxy.conf.js` forwards to the backend. */
const proxiedPath: string = '/api';

/**
 * The configuration of the generated API clients for a page served by `ng serve`. A browser does not trust the backend's certificate, so
 * every client calls the development server, which forwards the call. No client sends a token. The `dev-server` build configuration in
 * `angular.json` replaces `api.providers.ts` with this file.
 */
export const apiProviders: readonly EnvironmentProviders[] = [
  provideAdminApi(proxiedPath),
  provideConfigurationApi(proxiedPath),
  provideSecurityGroupApi(proxiedPath),
  provideHistoricalSecurityPriceApi(proxiedPath),
  provideDividendAnnouncementApi(proxiedPath),
  providePortfolioApi(proxiedPath),
  providePortfolioDividendApi(proxiedPath),
  providePortfolioHoldingApi(proxiedPath),
  providePortfolioReturnsApi(proxiedPath),
  providePortfolioTransactionApi(proxiedPath),
  provideSecurityApi(proxiedPath),
  provideThirdPartyAccessApi(proxiedPath),
] as const;

/** The address of the backend's WebSocket for a page served by `ng serve` */
export const backendSocketProvider: ValueProvider = {
  provide: BACKEND_SOCKET_URL,
  useValue: `${proxiedPath}/socket`
} as const;

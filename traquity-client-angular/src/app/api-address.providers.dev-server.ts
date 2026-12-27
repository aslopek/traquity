import {EnvironmentProviders} from '@angular/core';
import {provideApi as provideAdminApi} from '../gen/api/admin';
import {provideApi as provideAuthorizationApi} from '../gen/api/authorization';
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

/** The path `proxy.conf.json` forwards to the backend. */
const proxiedPath: string = '/api';

/**
 * The address of the API for a page served by `ng serve`. A browser does not trust the backend's certificate, so every generated client
 * calls the development server, which forwards the call. The `dev-server` build configuration in `angular.json` replaces
 * `api-address.providers.ts` with this file.
 */
export const apiAddressProviders: readonly EnvironmentProviders[] = [
  provideAdminApi(proxiedPath),
  provideAuthorizationApi(proxiedPath),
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
] as const;

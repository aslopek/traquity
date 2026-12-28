import {FactoryProvider, ValueProvider} from '@angular/core';
import {Configuration as AdminConfiguration, ConfigurationParameters} from '../gen/api/admin';
import {Configuration as ConfigurationConfiguration} from '../gen/api/configuration';
import {Configuration as SecurityGroupConfiguration} from '../gen/api/configuration-security-group';
import {Configuration as HistoricalSecurityPriceConfiguration} from '../gen/api/historical-security-price';
import {Configuration as DividendAnnouncementConfiguration} from '../gen/api/notification/dividend-announcement';
import {Configuration as PortfolioConfiguration} from '../gen/api/portfolio';
import {Configuration as PortfolioDividendConfiguration} from '../gen/api/portfolio-dividend';
import {Configuration as PortfolioHoldingConfiguration} from '../gen/api/portfolio-holding';
import {Configuration as PortfolioReturnsConfiguration} from '../gen/api/portfolio-returns';
import {Configuration as PortfolioTransactionConfiguration} from '../gen/api/portfolio-transaction';
import {Configuration as SecurityConfiguration} from '../gen/api/security';
import {Configuration as ThirdPartyAccessConfiguration} from '../gen/api/third-party-access';
import {BACKEND_SOCKET_URL} from '../socket/backend-socket-url.token';
import {BackendTokenService} from './startup/backend-token.service';

type ApiConfiguration = new (parameters: ConfigurationParameters) => object;

function withToken(configuration: ApiConfiguration): FactoryProvider {
  return {
    provide: configuration,
    useFactory: (backendToken: BackendTokenService): object => new configuration({
      // read on every request, because the token arrives after the clients were created
      credentials: {
        bearerToken: (): string | undefined => backendToken.get() ?? undefined
      }
    }),
    deps: [BackendTokenService]
  };
}

/**
 * The configuration of the generated API clients. Every one of them sends the backend's token and uses the server its spec names.
 */
export const apiProviders: readonly FactoryProvider[] = [
  withToken(AdminConfiguration),
  withToken(ConfigurationConfiguration),
  withToken(SecurityGroupConfiguration),
  withToken(HistoricalSecurityPriceConfiguration),
  withToken(DividendAnnouncementConfiguration),
  withToken(PortfolioConfiguration),
  withToken(PortfolioDividendConfiguration),
  withToken(PortfolioHoldingConfiguration),
  withToken(PortfolioReturnsConfiguration),
  withToken(PortfolioTransactionConfiguration),
  withToken(SecurityConfiguration),
  withToken(ThirdPartyAccessConfiguration),
] as const;

/** The address of the backend's WebSocket */
export const backendSocketProvider: ValueProvider = {
  provide: BACKEND_SOCKET_URL,
  useValue: 'wss://127.0.0.1:23726/socket'
} as const;

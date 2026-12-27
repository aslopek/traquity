import {beforeEach, describe, expect, it} from '@jest/globals';
import {FactoryProvider} from '@angular/core';
import openapitools from '../../openapitools.json';
import {Configuration} from '../gen/api/admin';
import {apiProviders} from './api.providers';
import {BackendTokenService} from './startup/backend-token.service';

const clientCount: number = Object.keys(openapitools['generator-cli'].generators).length;

describe('apiProviders', (): void => {
  let token: string | null;
  let configurations: Pick<Configuration, 'basePath' | 'lookupCredential'>[];

  beforeEach((): void => {
    token = null;
    const backendToken: Pick<BackendTokenService, 'get'> = {get: (): string | null => token};
    configurations = apiProviders.map((provider: FactoryProvider): Configuration => provider.useFactory(backendToken));
  });

  it('configure every generated client once', (): void => {
    const configured: unknown[] = apiProviders.map((provider: FactoryProvider): unknown => provider.provide);
    expect(new Set(configured).size).toBe(clientCount);
    expect(configured).toHaveLength(clientCount);
  });

  it('send no token while there is none', (): void => {
    for (const configuration of configurations) {
      expect(configuration.lookupCredential('bearerToken')).toBeUndefined();
    }
  });

  it('send a token that arrives after the client was created', (): void => {
    token = 'token';

    for (const configuration of configurations) {
      expect(configuration.lookupCredential('bearerToken')).toBe('token');
    }
  });

  it('leave the address to the spec of each client', (): void => {
    for (const configuration of configurations) {
      expect(configuration.basePath).toBeUndefined();
    }
  });
});

const {beforeEach, describe, expect, it} = require('@jest/globals');
const {createLogoAuthorization} = require('./logo-authorization.js');

/** @import {LogoAuthorization, LogoAuthorizationState} from './logo-authorization.js' */

describe('logoAuthorization', () => {
  /** @type {LogoAuthorizationState} */
  let state;

  /** @type {LogoAuthorization} */
  let logoAuthorization;

  beforeEach(() => {
    state = {token: 'token'};
    logoAuthorization = createLogoAuthorization({state});
  });

  it('replaces the token', () => {
    logoAuthorization.useToken('another token');

    expect(state.token).toBe('another token');
  });

  it('forgets the token', () => {
    logoAuthorization.forgetToken();

    expect(state.token).toBeNull();
  });

  it('adds the token to the headers of a request', () => {
    expect(logoAuthorization.authorize({Accept: 'image/png'})).toEqual({
      Accept: 'image/png',
      Authorization: 'Bearer token'
    });
  });

  it('leaves the headers of a request unchanged while there is no token', () => {
    state.token = null;

    expect(logoAuthorization.authorize({Accept: 'image/png'})).toEqual({Accept: 'image/png'});
  });
});

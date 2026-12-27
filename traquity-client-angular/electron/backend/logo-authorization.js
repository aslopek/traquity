const {API_HOST} = require('./backend-address.js');

/**
 * Adds the backend's token to requests for portfolio and security logos. The token is kept in memory only. See `architecture/security.md`,
 * ADR-014.
 */

/** @type {import('electron').WebRequestFilter} matches the requests image elements send for logos */
const LOGO_REQUESTS = {
  urls: [
    `https://${API_HOST}/portfolios/*/logo`,
    `https://${API_HOST}/securities/*/logo`
  ],
  types: ['image']
};

/**
 * The token to add. Null means none.
 *
 * @typedef {{token: string | null}} LogoAuthorizationState
 */

/**
 * @typedef {Object} LogoAuthorization
 * @property {(token: string) => void} useToken adds this token from now on
 * @property {() => void} forgetToken adds no token from now on
 * @property {(requestHeaders: Record<string, string>) => Record<string, string>} authorize returns the headers including the token, or
 *   unchanged while there is none
 */

/**
 * @param {{state: LogoAuthorizationState}} options
 * @returns {LogoAuthorization}
 */
function createLogoAuthorization(options) {
  const {state} = options;

  /**
   * @param {string} token
   * @returns {void}
   */
  function useToken(token) {
    state.token = token;
  }

  /**
   * @returns {void}
   */
  function forgetToken() {
    state.token = null;
  }

  /**
   * @param {Record<string, string>} requestHeaders
   * @returns {Record<string, string>}
   */
  function authorize(requestHeaders) {
    return state.token == null ? requestHeaders : {
      ...requestHeaders,
      Authorization: `Bearer ${state.token}`
    };
  }

  return {useToken, forgetToken, authorize};
}

module.exports = {createLogoAuthorization, LOGO_REQUESTS};

const {X509Certificate} = require('node:crypto');
const {beforeEach, describe, expect, it} = require('@jest/globals');
const {CERTIFICATE, OTHER_CERTIFICATE} = require('../testing/backend-certificates.js');
const {certificateVerdict, createBackendTrust} = require('./backend-trust.js');

/** @import {BackendTrust, BackendTrustState} from './backend-trust.js' */

describe('backendTrust', () => {
  const apiUrl = 'https://127.0.0.1:23726/admin/pid';
  const databaseConsoleUrl = 'https://127.0.0.1:29232/login.jsp';

  /** @type {BackendTrustState} */
  let state;

  /** @type {BackendTrust} */
  let backendTrust;

  beforeEach(() => {
    state = {certificate: new X509Certificate(CERTIFICATE)};
    backendTrust = createBackendTrust({
      state,
      log: () => undefined
    });
  });

  describe('trust', () => {
    it('replaces the trusted certificate', () => {
      expect(backendTrust.trust(OTHER_CERTIFICATE)).toBe(true);

      expect(state.certificate?.toString()).toBe(OTHER_CERTIFICATE);
    });

    it('trusts a certificate given without a trailing line break', () => {
      expect(backendTrust.trust(OTHER_CERTIFICATE.trimEnd())).toBe(true);

      expect(state.certificate?.toString()).toBe(OTHER_CERTIFICATE);
    });

    it.each([
      ['text', 'not a certificate'],
      ['nothing', ''],
      ['a certificate block without a certificate', '-----BEGIN CERTIFICATE-----\nbm8gY2VydGlmaWNhdGU=\n-----END CERTIFICATE-----']
    ])('trusts nothing when given %s', (_description, content) => {
      expect(backendTrust.trust(content)).toBe(false);

      expect(state.certificate).toBeNull();
    });
  });

  describe('revoke', () => {
    it('trusts nothing', () => {
      // precondition
      expect(state.certificate).not.toBeNull();

      backendTrust.revoke();
      // postcondition
      expect(state.certificate).toBeNull();
    });
  });

  describe('trustedCertificate', () => {
    it('returns the trusted certificate as PEM', () => {
      expect(backendTrust.trustedCertificate()).toBe(CERTIFICATE);
    });

    it('returns null while nothing is trusted', () => {
      state.certificate = null;

      expect(backendTrust.trustedCertificate()).toBeNull();
    });
  });

  describe('accepts', () => {
    it.each([
      ['the API', apiUrl],
      ['a WebSocket of the API', 'wss://127.0.0.1:23726/'],
      ['the database console', databaseConsoleUrl]
    ])('accepts the trusted certificate for %s', (_description, url) => {
      expect(backendTrust.accepts(url, CERTIFICATE)).toBe(true);
    });

    it.each([
      ['another local port', 'https://127.0.0.1:23727/'],
      ['another name of this machine', 'https://localhost:23726/'],
      ['a remote host', 'https://api.github.com/'],
      ['a remote host on the port of the API', 'https://example.com:23726/']
    ])('refuses the trusted certificate for %s', (_description, url) => {
      expect(backendTrust.accepts(url, CERTIFICATE)).toBe(false);
    });

    it.each([
      ['the API', apiUrl],
      ['the database console', databaseConsoleUrl]
    ])('refuses another certificate for %s', (_description, url) => {
      expect(backendTrust.accepts(url, OTHER_CERTIFICATE)).toBe(false);
    });

    it('refuses something that is no certificate', () => {
      expect(backendTrust.accepts(apiUrl, 'not a certificate')).toBe(false);
    });

    it('refuses every certificate while nothing is trusted', () => {
      state.certificate = null;

      expect(backendTrust.accepts(apiUrl, CERTIFICATE)).toBe(false);
    });
  });
});

describe('certificateVerdict', () => {
  it('trusts no certificate for the loopback interface', () => {
    expect(certificateVerdict('127.0.0.1')).toBe(-202);
  });

  it.each([
    'api.github.com',
    'localhost',
    '127.0.0.2'
  ])('keeps the usual verification for %s', hostname => {
    expect(certificateVerdict(hostname)).toBe(-3);
  });
});

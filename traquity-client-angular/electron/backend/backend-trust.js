const {X509Certificate} = require('node:crypto');
const {z} = require('zod');
const {API_HOST, BACKEND_HOSTNAME, DATABASE_CONSOLE_HOST} = require('./backend-address.js');

/**
 * Holds the one certificate that is trusted for the backend's addresses, and decides about every certificate presented there. It is kept in
 * memory only. `architecture/security.md`, ADR-004, has the reasoning.
 */

/** @type {string[]} */
const BACKEND_HOSTS = [
  API_HOST,
  DATABASE_CONSOLE_HOST
];

/** @type {number} Chromium's `ERR_CERT_AUTHORITY_INVALID` */
const UNTRUSTED = -202;

/** @type {number} what `setCertificateVerifyProc` defines as 'use the verification result of Chromium' */
const USUAL_VERIFICATION = -3;

/** @type {import('zod').ZodType<X509Certificate, string>} */
const certificateSchema = z.string().transform((pem, context) => {
  try {
    return new X509Certificate(pem);
  } catch {
    context.addIssue({
      code: 'custom',
      message: 'Not a certificate'
    });
    return z.NEVER;
  }
});

/**
 * What is trusted at the moment. Null means nothing.
 *
 * @typedef {{certificate: X509Certificate | null}} BackendTrustState
 */

/**
 * @typedef {Object} BackendTrust
 * @property {(certificate: string) => boolean} trust trusts exactly this certificate, given as PEM, from now on. False if it is no
 *   certificate, which leaves nothing trusted.
 * @property {() => void} revoke trusts nothing from now on
 * @property {() => string | null} trustedCertificate the trusted certificate as PEM, null while nothing is trusted
 * @property {(url: string, certificate: string) => boolean} accepts whether a connection to this URL may use this certificate, given as
 *   PEM. Always false for a URL that is not the backend's.
 */

/**
 * @param {{state: BackendTrustState, log: (message: string) => void}} options
 * @returns {BackendTrust}
 */
function createBackendTrust(options) {
  const {state, log} = options;

  /** @type {Set<string>} the hosts a refusal was logged for since the trust last changed */
  const loggedHosts = new Set();

  /**
   * @param {X509Certificate | null} certificate
   * @returns {void}
   */
  function replaceTrusted(certificate) {
    state.certificate = certificate;
    loggedHosts.clear();
  }

  /**
   * @param {string} certificate
   * @returns {boolean}
   */
  function trust(certificate) {
    const parsed = certificateSchema.safeParse(certificate);
    replaceTrusted(parsed.success ? parsed.data : null);
    return parsed.success;
  }

  /**
   * @returns {void}
   */
  function revoke() {
    replaceTrusted(null);
  }

  /**
   * @returns {string | null}
   */
  function trustedCertificate() {
    return state.certificate?.toString() ?? null;
  }

  /**
   * @param {string} url
   * @param {string} certificate
   * @returns {boolean}
   */
  function accepts(url, certificate) {
    const {host} = new URL(url);
    if (!BACKEND_HOSTS.includes(host)) {
      return false;
    }

    const presented = certificateSchema.safeParse(certificate);
    if (state.certificate != null && presented.success && presented.data.raw.equals(state.certificate.raw)) {
      return true;
    }

    if (!loggedHosts.has(host)) {
      loggedHosts.add(host);
      log(`[backend] Refused a connection to ${host}, whose certificate is not the one the backend handed over. `
        + 'Another program may occupy the port.');
    }
    return false;
  }

  return {trust, revoke, trustedCertificate, accepts};
}

/**
 * The verdict on a certificate for a session's `setCertificateVerifyProc`. No certificate is good for the backend's hostname, not even one
 * issued by an authority the operating system trusts, so that every connection there raises a `certificate-error`. Every other hostname
 * keeps its usual verification.
 *
 * Chromium keeps a verdict for the rest of the session, whatever changes afterwards. A certificate accepted here could never be revoked,
 * while a `certificate-error` is decided anew for every connection.
 *
 * @param {string} hostname
 * @returns {number}
 */
function certificateVerdict(hostname) {
  return hostname === BACKEND_HOSTNAME ? UNTRUSTED : USUAL_VERIFICATION;
}

module.exports = {certificateVerdict, createBackendTrust};

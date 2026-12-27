const {API_HOST} = require('./backend-address.js');

/**
 * Observes, in the main process itself, whether a spawned backend became reachable. A 200 on `/admin/pid` is what
 * proves the H2 file was decrypted with the password the backend was started with: Liquibase takes a real JDBC
 * connection during context refresh, which is where H2 validates the file password, so a serving port cannot
 * happen with a wrong password.
 *
 * Nothing is sent before there is a trusted certificate, and a response counts only over a connection using that certificate.
 *
 * The poll is the main process' own, and duplicating whatever else watches that port is the point: recording a proven
 * start must not depend on another observer being there to report reachability.
 */

/** @type {number} how often the port is probed while waiting */
const POLL_INTERVAL_MILLISECONDS = 500;

/** @type {number} the poll that logs that there is still no certificate, about 30 seconds after the first one */
const MISSING_CERTIFICATE_POLL = 60;

/**
 * @typedef {Object} BackendReachabilityOptions
 * @property {() => string | null} trustedCertificate the certificate to accept, as PEM. Null while nothing is trusted.
 * @property {(certificate: string) => Promise<boolean>} fetchPid
 * @property {(milliseconds: number) => Promise<void>} delay
 * @property {(message: string) => void} log
 */

/**
 * Subset of `ChildProcess` properties required by this module.
 *
 * @typedef {Object} SpawnedProcess
 * @property {(event: 'exit' | 'error', listener: () => void) => void} on
 */

/**
 * @typedef {Object} BackendReachability
 * @property {(child: SpawnedProcess) => Promise<boolean>} waitUntilReachable
 */

/**
 * @param {unknown} error
 * @returns {string}
 */
function codeOf(error) {
  return error instanceof Error && 'code' in error ? String(error.code) : String(error);
}

/**
 * @param {BackendReachabilityOptions} options
 * @returns {BackendReachability}
 */
function createBackendReachability(options) {
  const {trustedCertificate, fetchPid, delay, log} = options;

  /**
   * Resolves `true` on the first reachable poll, and `false` as soon as the child ends without ever having been
   * reachable. The first outcome wins: a backend that becomes reachable and dies a moment later still counts as a
   * proven start, because the file *was* decrypted.
   *
   * @param {SpawnedProcess} child
   * @returns {Promise<boolean>}
   */
  function waitUntilReachable(child) {
    return new Promise(resolve => {
      let settled = false;
      let pollsWithoutCertificate = 0;
      /** @type {Set<string>} */
      const loggedCodes = new Set();

      /**
       * @param {boolean} reachable
       * @returns {void}
       */
      function settle(reachable) {
        if (settled) {
          return;
        }
        settled = true;
        resolve(reachable);
      }

      // 'exit' is a process that ran and ended; 'error' is one that never started - a failed spawn emits 'error' and
      // never 'exit', so listening for the latter alone would poll a port nothing will ever answer on, forever
      child.on('exit', () => settle(false));
      child.on('error', () => settle(false));

      /**
       * Logs why a request failed, once per cause. A refused connection is the ordinary state of a backend on its way up and is not logged.
       *
       * @param {unknown} error
       * @returns {false}
       */
      function reportFailure(error) {
        const code = codeOf(error);
        if (code !== 'ECONNREFUSED' && !loggedCodes.has(code)) {
          loggedCodes.add(code);
          log(`[backend] No trusted connection to ${API_HOST} (${code}). Another program may occupy the port.`);
        }
        return false;
      }

      /**
       * @returns {Promise<boolean>}
       */
      async function isReachable() {
        const certificate = trustedCertificate();
        if (certificate != null) {
          return fetchPid(certificate).catch(reportFailure);
        }
        pollsWithoutCertificate++;
        if (pollsWithoutCertificate === MISSING_CERTIFICATE_POLL) {
          log('[backend] The backend has not handed over a certificate, so the app does not connect to it.');
        }
        return false;
      }

      /**
       * @returns {Promise<void>}
       */
      async function poll() {
        while (!settled) {
          if (await isReachable()) {
            settle(true);
            return;
          }
          if (settled) {
            return;
          }
          await delay(POLL_INTERVAL_MILLISECONDS);
        }
      }

      poll().catch(() => settle(false));
    });
  }

  return {waitUntilReachable};
}

module.exports = {createBackendReachability};

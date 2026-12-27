const {API_HOST} = require('./backend-address.js');

/** @type {string} */
const PID_URL = `https://${API_HOST}/admin/pid`;

/**
 * The subset of `https.request` this module calls.
 *
 * @typedef {(
 *   url: string,
 *   options: {agent: false, ca: string, allowPartialTrustChain: true, headers: {Authorization: string}},
 *   onResponse: (response: {resume: () => void, statusCode?: number | undefined}) => void
 * ) => {end: () => void, on: (event: 'error', listener: (error: Error) => void) => void}} HttpsRequest
 */

/**
 * Asks the backend for its process id, over a connection of its own that accepts one certificate only.
 *
 * @param {string} certificate the certificate to accept, as PEM
 * @param {string} token the token to send
 * @param {HttpsRequest} request
 * @returns {Promise<boolean>} whether the backend returned a 200. Rejects if there was no response.
 */
function fetchPid(certificate, token, request) {
  return new Promise((resolve, reject) => {
    const pidRequest = request(
      PID_URL,
      {
        agent: false,
        // replaces the default authorities
        ca: certificate,
        // Electron's BoringSSL does not accept a certificate as its own authority without this unless it may sign others. Node's OpenSSL
        // does, so no spec notices when it is missing.
        allowPartialTrustChain: true,
        headers: {Authorization: `Bearer ${token}`}
      },
      response => {
        response.resume();
        resolve(response.statusCode === 200);
      }
    );
    pidRequest.on('error', reject);
    pidRequest.end();
  });
}

module.exports = {fetchPid};

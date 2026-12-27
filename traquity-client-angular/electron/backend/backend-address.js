/**
 * Where the backend listens. Only these two of the machine's local addresses belong to it.
 */

/** @type {string} */
const BACKEND_HOSTNAME = '127.0.0.1';

/** @type {string} the API's host and port, as every API spec names them */
const API_HOST = `${BACKEND_HOSTNAME}:23726`;

/** @type {string} the database console's host and port */
const DATABASE_CONSOLE_HOST = `${BACKEND_HOSTNAME}:29232`;

module.exports = {API_HOST, BACKEND_HOSTNAME, DATABASE_CONSOLE_HOST};

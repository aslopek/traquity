/**
 * Options for removing a path that another process, such as a virus scanner or an indexer, may still hold a handle in.
 *
 * @satisfies {import('node:fs').RmOptions}
 */
const REMOVAL_OPTIONS = {
  recursive: true,
  force: true,
  maxRetries: 10,
  retryDelay: 200
};

module.exports = {REMOVAL_OPTIONS};

const {z} = require('zod');
const {cancelBody} = require('../download/cancel-body.js');
const {messageOf} = require('../download/error-message.js');
const {readCappedBody} = require('../download/read-capped-body.js');

/**
 * @typedef {Object} ReleaseArchive
 * @property {string} name the archive's file name as the release lists it
 * @property {number} sizeBytes the archive's exact size as the release lists it
 * @property {string} url
 */

/**
 * @typedef {Object} Release
 * @property {string} tag
 * @property {string} notes the release notes as Markdown, empty for a release without notes
 * @property {ReleaseArchive | null} archive the archive for the running platform, `null` if the release has none
 */

/** @typedef {{status: 'newer', release: Release} | {status: 'current'} | {status: 'failed', message: string}} ReleaseLookup */

/**
 * The subset of a `fetch` `Response` this module requires.
 *
 * @typedef {Object} ReleaseResponse
 * @property {boolean} ok
 * @property {number} status
 * @property {ReadableStream<Uint8Array> | null} body
 */

/**
 * @typedef {Object} ReleaseRequest
 * @property {AbortSignal} signal
 * @property {{Accept: string}} headers
 */

/**
 * @typedef {Object} LookUpReleaseOptions
 * @property {(url: string, request: ReleaseRequest) => Promise<ReleaseResponse>} fetch
 * @property {string} currentVersion the running version, `<major>.<minor>.<patch>`
 * @property {NodeJS.Platform} platform
 * @property {string} arch
 * @property {AbortSignal} signal aborts the request
 */

/** @type {string} */
const LATEST_RELEASE_URL = 'https://api.github.com/repos/aslopek/traquity/releases/latest';

/** @type {string} */
const DOWNLOAD_URL = 'https://github.com/aslopek/traquity/releases/download';

/** @type {number} */
const MAX_RELEASE_BYTES = 1024 * 1024;

/**
 * The suffix of a release's archive name, per `${platform}-${arch}` a release is built for.
 *
 * @type {Record<string, string>}
 */
const RELEASE_ARCHIVES = {
  'win32-x64': 'windows-x64.zip',
  'darwin-arm64': 'macos-arm64.zip',
  'linux-x64': 'linux-x64.tar.gz'
};

const releaseSchema = z.object({
  tag_name: z.string().regex(/^\d+\.\d+\.\d+$/),
  // GitHub's own limit for a release body
  body: z.string().max(125_000).nullable(),
  assets: z.array(z.object({
    name: z.string().max(255),
    size: z.int().min(1).max(2 * 1024 * 1024 * 1024)
  })).max(100)
});

/** @typedef {z.infer<typeof releaseSchema>} GithubRelease */

/**
 * Whether `remote` is a later version than `current`, compared part by part as numbers. A missing part counts as 0.
 *
 * @param {string} remote
 * @param {string} current
 * @returns {boolean}
 */
function isNewerVersion(remote, current) {
  const remoteParts = remote.split('.').map(part => Number(part));
  const currentParts = current.split('.').map(part => Number(part));
  const length = Math.max(remoteParts.length, currentParts.length);

  for (let i = 0; i < length; i++) {
    const remotePart = remoteParts[i] ?? 0;
    const currentPart = currentParts[i] ?? 0;
    if (remotePart !== currentPart) {
      return remotePart > currentPart;
    }
  }
  return false;
}

/**
 * The release's archive for a platform: `traquity-<tag>-<suffix>`, if the release lists an asset of exactly that name. The URL is built
 * from the tag and the name.
 *
 * @param {GithubRelease} release
 * @param {NodeJS.Platform} platform
 * @param {string} arch
 * @returns {ReleaseArchive | null}
 */
function archiveOf(release, platform, arch) {
  const suffix = RELEASE_ARCHIVES[`${platform}-${arch}`];
  if (suffix == null) {
    return null;
  }

  const name = `traquity-${release.tag_name}-${suffix}`;
  const asset = release.assets.find(candidate => candidate.name === name);
  if (asset == null) {
    return null;
  }

  return {
    name,
    sizeBytes: asset.size,
    url: `${DOWNLOAD_URL}/${release.tag_name}/${name}`
  };
}

/**
 * Looks up TraQuity's latest release on GitHub and whether it is newer than the running version. Every failure answers `failed`.
 *
 * @param {LookUpReleaseOptions} options
 * @returns {Promise<ReleaseLookup>}
 */
async function lookUpRelease(options) {
  const {fetch, currentVersion, platform, arch, signal} = options;

  try {
    const response = await fetch(LATEST_RELEASE_URL, {
      signal,
      headers: {
        Accept: 'application/vnd.github+json'
      }
    });

    if (!response.ok || response.body == null) {
      await cancelBody(response.body);
      return {
        status: 'failed',
        message: `GitHub answered HTTP ${response.status} for the latest release`
      };
    }

    const body = await readCappedBody(response.body, MAX_RELEASE_BYTES);
    const parsed = releaseSchema.safeParse(JSON.parse(body.toString('utf8')));
    if (!parsed.success) {
      return {
        status: 'failed',
        message: `GitHub's latest release is malformed:\n${parsed.error.message}`
      };
    }

    const release = parsed.data;
    if (!isNewerVersion(release.tag_name, currentVersion)) {
      return {status: 'current'};
    }

    return {
      status: 'newer',
      release: {
        tag: release.tag_name,
        notes: release.body ?? '',
        archive: archiveOf(release, platform, arch)
      }
    };
  } catch (error) {
    return {status: 'failed', message: `The lookup of the latest release failed: ${messageOf(error)}`};
  }
}

module.exports = {isNewerVersion, lookUpRelease};

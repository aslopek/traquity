const {beforeEach, describe, expect, it, jest} = require('@jest/globals');

jest.mock('../download/cancel-body.js', () => ({cancelBody: jest.fn()}));
jest.mock('../download/error-message.js', () => ({messageOf: jest.fn()}));
jest.mock('../download/read-capped-body.js', () => ({readCappedBody: jest.fn()}));

const {cancelBody} = require('../download/cancel-body.js');
const {messageOf} = require('../download/error-message.js');
const {readCappedBody} = require('../download/read-capped-body.js');
const {isNewerVersion, lookUpRelease} = require('./release-lookup.js');

/** @import {LookUpReleaseOptions, ReleaseResponse} from './release-lookup.js' */

const cancelBodyMock = /** @type {jest.Mock<(body: ReadableStream<Uint8Array> | null) => Promise<void>>} */
  (/** @type {unknown} */ (cancelBody));
const readCappedBodyMock = /** @type {jest.Mock<(body: ReadableStream<Uint8Array>, maxBytes: number) => Promise<Buffer>>} */
  (/** @type {unknown} */ (readCappedBody));
const messageOfMock = /** @type {jest.Mock<typeof messageOf>} */ (/** @type {unknown} */ (messageOf));

describe('lookUpRelease', () => {
  const releaseUrl = 'https://api.github.com/repos/aslopek/traquity/releases/latest';

  /** @type {jest.Mock<LookUpReleaseOptions['fetch']>} */
  const fetch = jest.fn();

  /** @type {AbortController} */
  let controller;
  /** @type {ReadableStream<Uint8Array>} */
  let body;
  /** @type {Record<string, unknown>} */
  let release;
  /** @type {LookUpReleaseOptions} */
  let options;

  /** @type {(response: Partial<ReleaseResponse>) => void} */
  const answerWith = response => {
    fetch.mockResolvedValue({ok: true, status: 200, body, ...response});
  };

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new AbortController();
    body = new ReadableStream();
    release = {
      tag_name: '1.6.0',
      body: '## Added\n\n- **Update download.**',
      assets: [
        {name: 'traquity-1.6.0-linux-x64.tar.gz', size: 170_000_000},
        {name: 'traquity-1.6.0-macos-arm64.zip', size: 150_000_000},
        {name: 'traquity-1.6.0-windows-x64.zip', size: 160_000_000}
      ]
    };

    answerWith({});
    readCappedBodyMock.mockImplementation(() => Promise.resolve(Buffer.from(JSON.stringify(release))));
    messageOfMock.mockReturnValue('the reason');

    options = {fetch, currentVersion: '1.5.2', platform: 'win32', arch: 'x64', signal: controller.signal};
  });

  it('answers a newer release with its notes and the archive for the running platform', async () => {
    await expect(lookUpRelease(options)).resolves.toEqual({
      status: 'newer',
      release: {
        tag: '1.6.0',
        notes: '## Added\n\n- **Update download.**',
        archive: {
          name: 'traquity-1.6.0-windows-x64.zip',
          sizeBytes: 160_000_000,
          url: 'https://github.com/aslopek/traquity/releases/download/1.6.0/traquity-1.6.0-windows-x64.zip'
        }
      }
    });
  });

  it('asks GitHub for the latest release, abortable by the given signal', async () => {
    await lookUpRelease(options);

    expect(fetch.mock.calls).toEqual([[
      releaseUrl,
      {
        signal: controller.signal,
        headers: {
          Accept: 'application/vnd.github+json'
        }
      }
    ]]);
    expect(fetch.mock.calls[0]?.[1].signal).toBe(controller.signal);
  });

  it('reads at most 1 MiB of the answer', async () => {
    await lookUpRelease(options);

    expect(readCappedBodyMock.mock.calls).toEqual([[body, 1_048_576]]);
    expect(readCappedBodyMock.mock.calls[0]?.[0]).toBe(body);
  });

  it.each([
    ['darwin', 'arm64', 'traquity-1.6.0-macos-arm64.zip', 150_000_000],
    ['linux', 'x64', 'traquity-1.6.0-linux-x64.tar.gz', 170_000_000]
  ])('answers the archive for %s %s', async (platform, arch, name, sizeBytes) => {
    options.platform = /** @type {NodeJS.Platform} */ (platform);
    options.arch = arch;

    await expect(lookUpRelease(options)).resolves.toEqual({
      status: 'newer',
      release: {
        tag: '1.6.0',
        notes: '## Added\n\n- **Update download.**',
        archive: {name, sizeBytes, url: `https://github.com/aslopek/traquity/releases/download/1.6.0/${name}`}
      }
    });
  });

  it('answers no archive for a platform no release is built for', async () => {
    options.platform = 'darwin';
    options.arch = 'x64';

    await expect(lookUpRelease(options)).resolves.toEqual({
      status: 'newer',
      release: {tag: '1.6.0', notes: '## Added\n\n- **Update download.**', archive: null}
    });
  });

  it('answers no archive when the release lists none of exactly the expected name', async () => {
    release['assets'] = [{name: 'traquity-1.6.0-windows-x64.zip.sha256', size: 64}];

    await expect(lookUpRelease(options)).resolves.toEqual({
      status: 'newer',
      release: {tag: '1.6.0', notes: '## Added\n\n- **Update download.**', archive: null}
    });
  });

  it('answers empty notes for a release without notes', async () => {
    release['body'] = null;

    await expect(lookUpRelease(options)).resolves.toEqual({
      status: 'newer',
      release: {
        tag: '1.6.0',
        notes: '',
        archive: {
          name: 'traquity-1.6.0-windows-x64.zip',
          sizeBytes: 160_000_000,
          url: 'https://github.com/aslopek/traquity/releases/download/1.6.0/traquity-1.6.0-windows-x64.zip'
        }
      }
    });
  });

  it('answers current when the latest release is the running version', async () => {
    options.currentVersion = '1.6.0';

    await expect(lookUpRelease(options)).resolves.toEqual({status: 'current'});
  });

  it('fails on a non-ok answer, cancelling its body', async () => {
    answerWith({ok: false, status: 404});

    await expect(lookUpRelease(options)).resolves.toEqual({
      status: 'failed',
      message: 'GitHub answered HTTP 404 for the latest release'
    });
    expect(cancelBodyMock.mock.calls).toEqual([[body]]);
    expect(cancelBodyMock.mock.calls[0]?.[0]).toBe(body);
    expect(readCappedBodyMock).not.toHaveBeenCalled();
  });

  it.each([
    ['a tag with a leading v', {tag_name: 'v1.6.0'}],
    ['an asset of size 0', {assets: [{name: 'traquity-1.6.0-windows-x64.zip', size: 0}]}],
    ['an asset over 2 GiB', {assets: [{name: 'traquity-1.6.0-windows-x64.zip', size: 2_147_483_649}]}],
    ['an asset name over 255 characters', {assets: [{name: 'a'.repeat(256), size: 1}]}],
    ['more than 100 assets', {assets: Array.from({length: 101}, (_, index) => ({name: `asset-${index}`, size: 1}))}],
    ['notes over 125,000 characters', {body: 'a'.repeat(125_001)}]
  ])('fails on a release with %s', async (_name, change) => {
    release = {...release, ...change};

    await expect(lookUpRelease(options)).resolves.toEqual({
      status: 'failed',
      message: expect.stringMatching(/^GitHub's latest release is malformed:\n/)
    });
  });

  it('fails when reading the answer rejects', async () => {
    readCappedBodyMock.mockRejectedValue(new Error('Body exceeded 1048576 bytes'));

    await expect(lookUpRelease(options)).resolves.toEqual({
      status: 'failed',
      message: 'The lookup of the latest release failed: the reason'
    });
    expect(messageOfMock.mock.calls).toEqual([[new Error('Body exceeded 1048576 bytes')]]);
  });

  it('fails on an answer that is no JSON', async () => {
    readCappedBodyMock.mockResolvedValue(Buffer.from('<html>'));

    await expect(lookUpRelease(options)).resolves.toEqual({
      status: 'failed',
      message: 'The lookup of the latest release failed: the reason'
    });
    // the parser's own message differs between Node versions
    expect(messageOfMock.mock.calls).toEqual([[expect.any(SyntaxError)]]);
  });

  it('fails on a rejected request', async () => {
    fetch.mockRejectedValue(new TypeError('fetch failed'));

    await expect(lookUpRelease(options)).resolves.toEqual({
      status: 'failed',
      message: 'The lookup of the latest release failed: the reason'
    });
    expect(messageOfMock.mock.calls).toEqual([[new TypeError('fetch failed')]]);
  });
});

describe('isNewerVersion', () => {
  it.each([
    ['1.6.0', '1.5.2', true],
    ['2.0.0', '1.99.99', true],
    ['1.10.0', '1.9.0', true],
    ['1.6.1', '1.6.0', true],
    ['1.6.0', '1.6.0', false],
    ['1.5.9', '1.6.0', false],
    ['1.6.0', '1.6', false],
    ['1.6.1', '1.6', true]
  ])('answers whether %s is newer than %s: %s', (remote, current, expected) => {
    expect(isNewerVersion(remote, current)).toBe(expected);
  });
});

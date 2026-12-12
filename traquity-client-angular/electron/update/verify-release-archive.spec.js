const {beforeEach, describe, expect, it, jest} = require('@jest/globals');

jest.mock('@sigstore/verify', () => ({Verifier: jest.fn(), toTrustMaterial: jest.fn()}));
jest.mock('../download/cancel-body.js', () => ({cancelBody: jest.fn()}));
jest.mock('../download/read-capped-body.js', () => ({readCappedBody: jest.fn()}));
jest.mock('../security/file-digest.js', () => ({digestOfFile: jest.fn()}));
jest.mock('./release-attestation.js', () => ({checkReleaseAttestation: jest.fn()}));

const {TrustedRoot} = require('@sigstore/protobuf-specs');
const {Verifier, toTrustMaterial} = require('@sigstore/verify');
const {cancelBody} = require('../download/cancel-body.js');
const {readCappedBody} = require('../download/read-capped-body.js');
const {digestOfFile} = require('../security/file-digest.js');
const {checkReleaseAttestation} = require('./release-attestation.js');
const {verifyReleaseArchive} = require('./verify-release-archive.js');

/** @import {TrustMaterial, VerifierOptions} from '@sigstore/verify' */
/** @import {AttestationResult, ReleaseAttestationInput} from './release-attestation.js' */
/** @import {AttestationsResponse, VerifyReleaseArchiveOptions} from './verify-release-archive.js' */

/** @typedef {(trustMaterial: TrustMaterial, options: VerifierOptions) => ReleaseAttestationInput['verifier']} VerifierConstructor */

const VerifierMock = /** @type {jest.Mock<VerifierConstructor>} */ (/** @type {unknown} */ (Verifier));
const toTrustMaterialMock = /** @type {jest.Mock<(trustedRoot: TrustedRoot) => TrustMaterial>} */
  (/** @type {unknown} */ (toTrustMaterial));
const cancelBodyMock = /** @type {jest.Mock<(body: ReadableStream<Uint8Array> | null) => Promise<void>>} */
  (/** @type {unknown} */ (cancelBody));
const readCappedBodyMock = /** @type {jest.Mock<(body: ReadableStream<Uint8Array>, maxBytes: number) => Promise<Buffer>>} */
  (/** @type {unknown} */ (readCappedBody));
const digestOfFileMock = /** @type {jest.Mock<(filePath: string, algorithm: string, createReadStream: unknown) => Promise<string>>} */
  (/** @type {unknown} */ (digestOfFile));
const checkReleaseAttestationMock = /** @type {jest.Mock<(input: ReleaseAttestationInput) => AttestationResult>} */
  (/** @type {unknown} */ (checkReleaseAttestation));

describe('verifyReleaseArchive', () => {
  const archivePath = '/home/user/Downloads/traquity-1.6.0-windows-x64.zip.download';
  const archiveName = 'traquity-1.6.0-windows-x64.zip';
  const digest = '4bc8e3a2f914719f2cd5ef1de658ef3e063541c35759ba5e19e8760033941adc';
  const attestationsUrl = `https://api.github.com/repos/aslopek/traquity/attestations/sha256:${digest}`;

  /** @type {jest.Mock<VerifyReleaseArchiveOptions['fetch']>} */
  const fetch = jest.fn();
  const createReadStream = jest.fn(/** @type {VerifyReleaseArchiveOptions['createReadStream']} */ (() => {
    throw new Error('read by the mocked digest only');
  }));
  /** @type {jest.Mock<VerifyReleaseArchiveOptions['loadTrustedRoot']>} */
  const loadTrustedRoot = jest.fn();
  const log = jest.fn(/** @type {(message: string) => void} */ (() => undefined));

  /** @type {AbortController} */
  let controller;
  /** @type {ReadableStream<Uint8Array>} */
  let body;
  /** @type {TrustedRoot} */
  let trustedRoot;
  /** @type {TrustMaterial} */
  let trustMaterial;
  /** @type {ReleaseAttestationInput['verifier']} */
  let verifier;
  /** @type {{bundle: Record<string, unknown> | null}[]} */
  let attestations;
  /** @type {VerifyReleaseArchiveOptions} */
  let options;

  /** @type {(response: Partial<AttestationsResponse>) => void} */
  const answerWith = response => {
    fetch.mockResolvedValue({ok: true, status: 200, body, ...response});
  };

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new AbortController();
    body = new ReadableStream();
    trustedRoot = TrustedRoot.fromJSON({
      mediaType: 'application/vnd.dev.sigstore.trustedroot+json;version=0.1'
    });

    trustMaterial = {
      certificateAuthorities: [],
      timestampAuthorities: [],
      tlogs: [],
      ctlogs: [],
      publicKey: () => {
        throw new Error('no public keys');
      }
    };

    verifier = {
      verify: () => {
        throw new Error('verified by the mocked check only');
      }
    };

    attestations = [{
      bundle: {
        mediaType: 'first'
      }
    }];

    digestOfFileMock.mockResolvedValue(digest);
    answerWith({});
    readCappedBodyMock.mockImplementation(() => Promise.resolve(Buffer.from(JSON.stringify({attestations}))));
    loadTrustedRoot.mockResolvedValue(trustedRoot);
    toTrustMaterialMock.mockReturnValue(trustMaterial);
    VerifierMock.mockImplementation(() => verifier);
    checkReleaseAttestationMock.mockReturnValue({status: 'passed'});

    options = {
      archivePath,
      archiveName,
      tag: '1.6.0',
      fetch,
      createReadStream,
      loadTrustedRoot,
      signal: controller.signal,
      log
    };
  });

  it('passes an archive whose attestation passes', async () => {
    await expect(verifyReleaseArchive(options)).resolves.toBe(true);
    expect(log).not.toHaveBeenCalled();
  });

  it('hashes the archive on disk with SHA-256', async () => {
    await verifyReleaseArchive(options);

    expect(digestOfFileMock.mock.calls).toEqual([[archivePath, 'sha256', createReadStream]]);
  });

  it('asks GitHub for the attestations of that digest, abortable by the given signal', async () => {
    await verifyReleaseArchive(options);

    expect(fetch.mock.calls).toEqual([[
      attestationsUrl,
      {
        signal: controller.signal,
        headers: {
          Accept: 'application/vnd.github+json'
        }
      }
    ]]);
  });

  it('reads at most 4 MiB of the answer', async () => {
    await verifyReleaseArchive(options);

    expect(readCappedBodyMock.mock.calls).toEqual([[body, 4_194_304]]);
  });

  it('checks the attestation against GitHub\'s trusted root with a verifier requiring one timestamp', async () => {
    await verifyReleaseArchive(options);

    expect(loadTrustedRoot).toHaveBeenCalledTimes(1);
    expect(toTrustMaterialMock.mock.calls).toEqual([[trustedRoot]]);

    expect(VerifierMock.mock.calls).toEqual([[
      trustMaterial,
      {tlogThreshold: 0,
        ctlogThreshold: 0,
        timestampThreshold: 1
      }
    ]]);

    expect(checkReleaseAttestationMock.mock.calls).toEqual([[{
      bundleJson: {mediaType: 'first'},
      digest,
      tag: '1.6.0',
      archiveName,
      trustMaterial,
      verifier
    }]]);
  });

  it('passes once the second of two attestations passes', async () => {
    attestations = [
      {bundle: {mediaType: 'first'}},
      {bundle: {mediaType: 'second'}}
    ];

    checkReleaseAttestationMock.mockReturnValueOnce({
      status: 'violated',
      reason: 'the statement\'s tag is not 1.6.0'
    });

    await expect(verifyReleaseArchive(options)).resolves.toBe(true);
    expect(checkReleaseAttestationMock.mock.calls.map(([input]) => input.bundleJson)).toEqual([
      {mediaType: 'first'},
      {mediaType: 'second'}
    ]);

    expect(log).not.toHaveBeenCalled();
  });

  it('fails when every attestation violates a rule, logging each reason', async () => {
    attestations = [
      {bundle: {mediaType: 'first'}},
      {bundle: {mediaType: 'second'}}
    ];

    checkReleaseAttestationMock
      .mockReturnValueOnce({status: 'violated', reason: 'the statement\'s tag is not 1.6.0'})
      .mockReturnValueOnce({status: 'violated', reason: 'SIGNATURE_ERROR: signature verification failed'});

    await expect(verifyReleaseArchive(options)).resolves.toBe(false);
    expect(log.mock.calls).toEqual([
      ['[update] attestation 1 of 2 for traquity-1.6.0-windows-x64.zip violates a rule: the statement\'s tag is not 1.6.0'],
      ['[update] attestation 2 of 2 for traquity-1.6.0-windows-x64.zip violates a rule: SIGNATURE_ERROR: signature verification failed']
    ]);
  });

  it('skips attestations without a bundle', async () => {
    attestations = [
      {bundle: null},
      {bundle: {mediaType: 'second'}}
    ];

    await expect(verifyReleaseArchive(options)).resolves.toBe(true);
    expect(checkReleaseAttestationMock.mock.calls.map(([input]) => input.bundleJson)).toEqual([{mediaType: 'second'}]);
  });

  it('fails when GitHub lists no attestation for the digest', async () => {
    answerWith({
      ok: false,
      status: 404
    });

    await expect(verifyReleaseArchive(options)).resolves.toBe(false);
    expect(cancelBodyMock.mock.calls).toEqual([[body]]);
    expect(log.mock.calls).toEqual([
      [`[update] GitHub answered HTTP 404 for the attestations of traquity-1.6.0-windows-x64.zip (sha256:${digest})`]
    ]);
    expect(loadTrustedRoot).not.toHaveBeenCalled();
  });

  it('fails on an answer without body', async () => {
    answerWith({body: null});

    await expect(verifyReleaseArchive(options)).resolves.toBe(false);
    expect(log.mock.calls).toEqual([
      [`[update] GitHub answered HTTP 200 for the attestations of traquity-1.6.0-windows-x64.zip (sha256:${digest})`]
    ]);
  });

  it('fails on an empty list of attestations', async () => {
    attestations = [];

    await expect(verifyReleaseArchive(options)).resolves.toBe(false);
    expect(log.mock.calls).toEqual([
      [`[update] GitHub lists no attestation with a bundle for traquity-1.6.0-windows-x64.zip (sha256:${digest})`]
    ]);
    expect(loadTrustedRoot).not.toHaveBeenCalled();
  });

  it('fails when no attestation has a bundle', async () => {
    attestations = [{bundle: null}];

    await expect(verifyReleaseArchive(options)).resolves.toBe(false);
    expect(log.mock.calls).toEqual([
      [`[update] GitHub lists no attestation with a bundle for traquity-1.6.0-windows-x64.zip (sha256:${digest})`]
    ]);
    expect(checkReleaseAttestationMock).not.toHaveBeenCalled();
  });

  it('fails on a malformed answer', async () => {
    readCappedBodyMock.mockResolvedValue(Buffer.from(JSON.stringify({attestations: {}})));

    await expect(verifyReleaseArchive(options)).resolves.toBe(false);
    expect(log.mock.calls).toEqual([
      [expect.stringMatching(/^\[update] GitHub's attestations of traquity-1\.6\.0-windows-x64\.zip are malformed:\n/)]
    ]);
    expect(loadTrustedRoot).not.toHaveBeenCalled();
  });

  it('fails on an answer that is not JSON', async () => {
    readCappedBodyMock.mockResolvedValue(Buffer.from('<html>'));

    await expect(verifyReleaseArchive(options)).resolves.toBe(false);
    expect(log.mock.calls).toEqual([
      [expect.stringMatching(/^\[update] the integrity check of traquity-1\.6\.0-windows-x64\.zip failed: /)]
    ]);
  });

  it('fails when the request fails', async () => {
    fetch.mockRejectedValue(new Error('The operation was aborted due to timeout'));

    await expect(verifyReleaseArchive(options)).resolves.toBe(false);
    expect(log.mock.calls).toEqual([
      ['[update] the integrity check of traquity-1.6.0-windows-x64.zip failed: The operation was aborted due to timeout']
    ]);
  });

  it('fails when the archive cannot be hashed', async () => {
    digestOfFileMock.mockRejectedValue(new Error('ENOENT: no such file or directory'));

    await expect(verifyReleaseArchive(options)).resolves.toBe(false);
    expect(log.mock.calls).toEqual([
      ['[update] the integrity check of traquity-1.6.0-windows-x64.zip failed: ENOENT: no such file or directory']
    ]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('fails when the trusted root cannot be loaded', async () => {
    loadTrustedRoot.mockRejectedValue(new Error('error refreshing TUF metadata'));

    await expect(verifyReleaseArchive(options)).resolves.toBe(false);
    expect(log.mock.calls).toEqual([
      ['[update] the integrity check of traquity-1.6.0-windows-x64.zip failed: error refreshing TUF metadata']
    ]);
    expect(checkReleaseAttestationMock).not.toHaveBeenCalled();
  });

});

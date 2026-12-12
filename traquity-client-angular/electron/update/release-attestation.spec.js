const {beforeEach, describe, expect, it} = require('@jest/globals');
const {RFC3161Timestamp, X509Certificate} = require('@sigstore/core');
const {TrustedRoot} = require('@sigstore/protobuf-specs');
const {Verifier, toTrustMaterial} = require('@sigstore/verify');
const trustedRootFixture = require('../testing/github/trusted_root.json');
const attestations150 = require('../testing/github/attestations-1.5.0-linux-x64.json');
const attestations160 = require('../testing/github/attestations-1.6.0-windows-x64.json');
const {
  checkReleaseAttestation,
  checkSigningCertificate,
  checkStatement,
  checkTimestamp,
  signingCertificateOf,
  timestampAuthoritiesOf
} = require('./release-attestation.js');

/** @import {ReleaseStatement} from './statement-schema.js' */
/** @import {SigningCertificate, TimestampAuthority} from './release-attestation.js' */

const WINDOWS_DIGEST = '4bc8e3a2f914719f2cd5ef1de658ef3e063541c35759ba5e19e8760033941adc';
const LINUX_DIGEST = '281086b7276745368b26b48c37f02d5ebe5cd6ed198879b8dbb32a1ec82fe38f';

/** @type {<T>(items: T[]) => T} */
const onlyOf = items => {
  const [item] = items;
  if (items.length !== 1 || item === undefined) {
    throw new Error(`expected exactly one item, got ${items.length}`);
  }
  return item;
};

/** @type {(response: typeof attestations160) => typeof attestations160.attestations[number]['bundle']} */
const bundleOf = response => structuredClone(onlyOf(response.attestations).bundle);

/** @type {(base64: string) => X509Certificate} */
const certificateOf = base64 => X509Certificate.parse(Buffer.from(base64, 'base64'));

describe('checkReleaseAttestation', () => {
  /** @type {ReturnType<typeof bundleOf>} */
  let bundle;
  /** @type {typeof trustedRootFixture} */
  let trustedRoot;
  /** @type {{digest: string, tag: string, archiveName: string}} */
  let release;

  /** @type {(bundleJson: unknown) => import('./release-attestation.js').AttestationResult} */
  const check = bundleJson => {
    const trustMaterial = toTrustMaterial(TrustedRoot.fromJSON(trustedRoot));
    const verifier = new Verifier(trustMaterial, {
      tlogThreshold: 0,
      ctlogThreshold: 0,
      timestampThreshold: 1
    });
    return checkReleaseAttestation({
      bundleJson,
      ...release,
      trustMaterial,
      verifier
    });
  };

  beforeEach(() => {
    bundle = bundleOf(attestations160);
    trustedRoot = structuredClone(trustedRootFixture);
    release = {
      digest: WINDOWS_DIGEST,
      tag: '1.6.0',
      archiveName: 'traquity-1.6.0-windows-x64.zip'
    };
  });

  it('passes GitHub\'s attestation of the 1.6.0 Windows archive', () => {
    expect(check(bundle)).toEqual({status: 'passed'});
  });

  it('passes GitHub\'s attestation of the 1.6.0 Linux archive', () => {
    release = {
      digest: LINUX_DIGEST,
      tag: '1.6.0',
      archiveName: 'traquity-1.6.0-linux-x64.tar.gz'
    };

    expect(check(bundle)).toEqual({status: 'passed'});
  });

  describe('rule 1: bundle', () => {
    it('violates on something other than an object', () => {
      expect(check(null)).toEqual({
        status: 'violated',
        reason: 'the bundle is malformed at the top level'
      });
    });

    it('violates on another media type', () => {
      bundle.mediaType = 'application/vnd.dev.sigstore.bundle.v0.2+json';

      expect(check(bundle)).toEqual({
        status: 'violated',
        reason: 'the bundle is malformed at mediaType'
      });
    });

    it('violates on two timestamps', () => {
      bundle.verificationMaterial.timestampVerificationData.rfc3161Timestamps.push(
        ...bundleOf(attestations150).verificationMaterial.timestampVerificationData.rfc3161Timestamps);

      expect(check(bundle)).toEqual({
        status: 'violated',
        reason: 'the bundle is malformed at verificationMaterial.timestampVerificationData.rfc3161Timestamps'
      });
    });

    it('violates on two signatures', () => {
      bundle.dsseEnvelope.signatures.push(...bundleOf(attestations150).dsseEnvelope.signatures);

      expect(check(bundle)).toEqual({
        status: 'violated',
        reason: 'the bundle is malformed at dsseEnvelope.signatures'
      });
    });

    it('violates on another payload type', () => {
      bundle.dsseEnvelope.payloadType = 'application/json';

      expect(check(bundle)).toEqual({
        status: 'violated',
        reason: 'the bundle is malformed at dsseEnvelope.payloadType'
      });
    });
  });

  describe('rules 2 to 4: sigstore-js', () => {
    it('violates on a flipped payload byte', () => {
      const payload = Buffer.from(bundle.dsseEnvelope.payload, 'base64');
      payload.writeUInt8(payload.readUInt8(0) ^ 0x01, 0);
      bundle.dsseEnvelope.payload = payload.toString('base64');

      expect(check(bundle)).toEqual({
        status: 'violated',
        reason: 'SIGNATURE_ERROR: signature verification failed'
      });
    });

    it('violates on the timestamp of another attestation', () => {
      bundle.verificationMaterial.timestampVerificationData = bundleOf(attestations150).verificationMaterial.timestampVerificationData;

      expect(check(bundle)).toEqual({
        status: 'violated',
        reason: 'TIMESTAMP_ERROR: timestamp could not be verified'
      });
    });

    it('violates if the certificate authority of the signing certificate is valid only after the signing time', () => {
      const validFor = {
        start: '2026-11-22T21:32:10Z',
        end: '2026-12-11T00:00:00Z'
      };
      trustedRoot.certificateAuthorities = trustedRoot.certificateAuthorities.map(authority =>
        authority.validFor.start === '2026-06-12T00:00:00Z' ? {...authority, validFor} : authority);

      expect(check(bundle)).toEqual({
        status: 'violated',
        reason: 'CERTIFICATE_ERROR: Failed to verify certificate chain'
      });
    });

    it('violates once the trusted root lacks the timestamp authority', () => {
      trustedRoot.timestampAuthorities = trustedRoot.timestampAuthorities.filter(authority =>
        authority.validFor.start !== '2026-06-12T00:00:00Z');

      expect(check(bundle)).toEqual({
        status: 'violated',
        reason: 'TIMESTAMP_ERROR: timestamp could not be verified'
      });
    });
  });

  describe('rule 5: statement', () => {
    it('violates for another tag', () => {
      release.tag = '1.6.1';

      expect(check(bundle)).toEqual({
        status: 'violated',
        reason: 'the statement\'s tag is not 1.6.1'
      });
    });

    it('violates for an archive name the statement does not list', () => {
      release.archiveName = 'traquity-1.6.0-windows-arm64.zip';

      expect(check(bundle)).toEqual({
        status: 'violated',
        reason: 'the statement lists 0 subjects named traquity-1.6.0-windows-arm64.zip'
      });
    });

    it('violates for another digest', () => {
      release.digest = LINUX_DIGEST;

      expect(check(bundle)).toEqual({
        status: 'violated',
        reason: `the statement's SHA-256 of traquity-1.6.0-windows-x64.zip is not ${LINUX_DIGEST}`
      });
    });
  });
});

describe('checkTimestamp', () => {
  /** @type {Pick<RFC3161Timestamp, 'status' | 'signingTime' | 'signerIssuer' | 'signerSerialNumber'>} */
  let timestamp;
  /** @type {TimestampAuthority} */
  let authority;

  beforeEach(() => {
    timestamp = {
      status: 0n,
      signingTime: new Date('2026-11-22T21:32:09Z'),
      signerIssuer: Buffer.from('3015', 'hex'),
      signerSerialNumber: Buffer.from('1733dbd6', 'hex')
    };

    authority = {
      validFor: {
        start: new Date('2026-06-12T00:00:00Z'),
        end: new Date('2026-12-11T00:00:00Z')
      },
      issuer: Buffer.from('3015', 'hex'),
      serialNumber: Buffer.from('1733dbd6', 'hex'),
      extendedKeyUsage: {
        critical: true,
        purposes: ['1.3.6.1.5.5.7.3.8']
      }
    };
  });

  it('passes a granted timestamp of an authority whose extended key usage is critical time stamping alone', () => {
    expect(checkTimestamp(timestamp, [authority])).toEqual({status: 'passed'});
  });

  it('violates on the status rejection', () => {
    timestamp = {
      ...timestamp,
      status: 2n
    };

    expect(checkTimestamp(timestamp, [authority])).toEqual({
      status: 'violated',
      reason: 'the timestamp\'s status is 2, neither granted nor granted with modifications'
    });
  });

  it('violates without authorities', () => {
    expect(checkTimestamp(timestamp, [])).toEqual({
      status: 'violated',
      reason: 'no timestamp authority of the trusted root matches the timestamp'
    });
  });

  it('violates when the authority\'s issuer differs', () => {
    authority.issuer = Buffer.from('3016', 'hex');

    expect(checkTimestamp(timestamp, [authority])).toEqual({
      status: 'violated',
      reason: 'no timestamp authority of the trusted root matches the timestamp'
    });
  });

  it('violates when the authority\'s serial number differs', () => {
    authority.serialNumber = Buffer.from('1733dbd7', 'hex');

    expect(checkTimestamp(timestamp, [authority])).toEqual({
      status: 'violated',
      reason: 'no timestamp authority of the trusted root matches the timestamp'
    });
  });

  it('violates if the authority is valid only after the signing time', () => {
    authority.validFor = {
      start: new Date('2026-11-22T21:32:10Z'),
      end: new Date('2026-12-11T00:00:00Z')
    };

    expect(checkTimestamp(timestamp, [authority])).toEqual({
      status: 'violated',
      reason: 'no timestamp authority of the trusted root matches the timestamp'
    });
  });

  it('violates if the authority stops being valid before the signing time', () => {
    authority.validFor = {
      start: new Date('2026-06-12T00:00:00Z'),
      end: new Date('2026-11-22T21:32:08Z')
    };

    expect(checkTimestamp(timestamp, [authority])).toEqual({
      status: 'violated',
      reason: 'no timestamp authority of the trusted root matches the timestamp'
    });
  });

  it('passes an authority whose window starts and ends at the signing time', () => {
    authority.validFor = {
      start: new Date('2026-11-22T21:32:09Z'),
      end: new Date('2026-11-22T21:32:09Z')
    };

    expect(checkTimestamp(timestamp, [authority])).toEqual({status: 'passed'});
  });

  it('violates when the authority\'s extended key usage has a purpose besides time stamping', () => {
    authority.extendedKeyUsage = {
      critical: true,
      purposes: [
        '1.3.6.1.5.5.7.3.8',
        '1.3.6.1.5.5.7.3.3'
      ]
    };

    expect(checkTimestamp(timestamp, [authority])).toEqual({
      status: 'violated',
      reason: 'the timestamp authority\'s extended key usage is not critical time stamping alone'
    });
  });

  it('violates when only one of many matching authorities has critical time stamping alone as its extended key usage', () => {
    expect(checkTimestamp(timestamp, [
      authority,
      {
        ...authority,
        extendedKeyUsage: null
      }
    ])).toEqual({
      status: 'violated',
      reason: 'the timestamp authority\'s extended key usage is not critical time stamping alone'
    });
  });

  it('passes beside a non-matching authority lacking an extended key usage', () => {
    const otherAuthority = {
      ...authority,
      serialNumber: Buffer.from('0001', 'hex'),
      extendedKeyUsage: null
    };

    expect(checkTimestamp(timestamp, [otherAuthority, authority])).toEqual({status: 'passed'});
  });
});

describe('checkSigningCertificate', () => {
  /** @type {SigningCertificate} */
  let certificate;

  beforeEach(() => {
    certificate = {
      keyUsage: {digitalSignature: true},
      basicConstraints: {isCA: false},
      extendedKeyUsage: ['1.3.6.1.5.5.7.3.3']
    };
  });

  it('passes GitHub\'s release signing certificate', () => {
    expect(checkSigningCertificate(certificate)).toEqual({status: 'passed'});
  });

  it('violates on a key usage without digital signature', () => {
    certificate.keyUsage = {digitalSignature: false};

    expect(checkSigningCertificate(certificate)).toEqual({
      status: 'violated',
      reason: 'the signing certificate\'s key usage excludes digital signatures'
    });
  });

  it('violates on a certificate authority', () => {
    certificate.basicConstraints = {isCA: true};

    expect(checkSigningCertificate(certificate)).toEqual({
      status: 'violated',
      reason: 'the signing certificate is a certificate authority'
    });
  });

  it('violates on an extended key usage without code signing', () => {
    certificate.extendedKeyUsage = ['1.3.6.1.5.5.7.3.8'];

    expect(checkSigningCertificate(certificate)).toEqual({
      status: 'violated',
      reason: 'the signing certificate is not permitted to do code signing'
    });
  });

});

describe('checkStatement', () => {
  /** @type {ReleaseStatement} */
  let statement;
  const expected = {
    tag: '1.6.0',
    archiveName: 'traquity-1.6.0-windows-x64.zip',
    digest: WINDOWS_DIGEST
  };

  beforeEach(() => {
    statement = {
      _type: 'https://in-toto.io/Statement/v1',
      subject: [
        {
          digest: {}
        },
        {
          name: 'traquity-1.6.0-linux-x64.tar.gz',
          digest: {
            sha256: LINUX_DIGEST
          }
        },
        {
          name: 'traquity-1.6.0-windows-x64.zip',
          digest: {
            sha256: WINDOWS_DIGEST
          }
        }
      ],
      predicateType: 'https://in-toto.io/attestation/release/v0.2',
      predicate: {
        repositoryId: '1291446695',
        tag: '1.6.0'
      }
    };
  });

  it('passes a release statement listing the archive once with its digest', () => {
    expect(checkStatement(statement, expected)).toEqual({status: 'passed'});
  });

  it('violates on another statement type', () => {
    statement._type = 'https://in-toto.io/Statement/v0.1';

    expect(checkStatement(statement, expected)).toEqual({
      status: 'violated',
      reason: 'the statement\'s type is not https://in-toto.io/Statement/v1'
    });
  });

  it('violates on another predicate type', () => {
    statement.predicateType = 'https://slsa.dev/provenance/v1';

    expect(checkStatement(statement, expected)).toEqual({
      status: 'violated',
      reason: 'the statement\'s predicate type is not https://in-toto.io/attestation/release/v0.2'
    });
  });

  it('violates on another repository ID', () => {
    statement.predicate.repositoryId = '1291446696';

    expect(checkStatement(statement, expected)).toEqual({
      status: 'violated',
      reason: 'the statement\'s repository ID is not 1291446695'
    });
  });

  it('violates on another tag', () => {
    statement.predicate.tag = 'v1.6.0';

    expect(checkStatement(statement, expected)).toEqual({
      status: 'violated',
      reason: 'the statement\'s tag is not 1.6.0'
    });
  });

  it('violates on two subjects having the same name', () => {
    statement.subject.push({
      name: 'traquity-1.6.0-windows-x64.zip',
      digest: {
        sha256: WINDOWS_DIGEST
      }
    });

    expect(checkStatement(statement, expected)).toEqual({
      status: 'violated',
      reason: 'the statement lists 2 subjects named traquity-1.6.0-windows-x64.zip'
    });
  });

  it('violates on a subject named after the archive without SHA-256', () => {
    statement.subject = [
      {
        name: 'traquity-1.6.0-windows-x64.zip',
        digest: {}
      }
    ];

    expect(checkStatement(statement, expected)).toEqual({
      status: 'violated',
      reason: `the statement's SHA-256 of traquity-1.6.0-windows-x64.zip is not ${WINDOWS_DIGEST}`
    });
  });

  it('violates on a digest differing in case', () => {
    statement.subject = [
      {
        name: 'traquity-1.6.0-windows-x64.zip',
        digest: {
          sha256: WINDOWS_DIGEST.toUpperCase()
        }
      }
    ];

    expect(checkStatement(statement, expected)).toEqual({
      status: 'violated',
      reason: `the statement's SHA-256 of traquity-1.6.0-windows-x64.zip is not ${WINDOWS_DIGEST}`
    });
  });
});

describe('timestampAuthoritiesOf', () => {
  it('reduces each authority to its validity window and its signing certificate\'s issuer, serial number and extended key usage', () => {
    const authority = onlyOf(toTrustMaterial(TrustedRoot.fromJSON(trustedRootFixture)).timestampAuthorities
      .filter(({validFor}) => validFor.start.toISOString() === '2026-06-12T00:00:00.000Z'));
    const {signedTimestamp} = onlyOf(bundleOf(attestations160).verificationMaterial.timestampVerificationData.rfc3161Timestamps);
    const timestamp = RFC3161Timestamp.parse(Buffer.from(signedTimestamp, 'base64'));

    expect(timestampAuthoritiesOf([authority])).toEqual([{
      validFor: {
        start: new Date('2026-06-12T00:00:00Z'),
        end: new Date('2026-12-11T00:00:00Z')
      },
      issuer: timestamp.signerIssuer,
      serialNumber: Buffer.from('1733dbd6e9fe0efa1fa853f3017881e6c9473352', 'hex'),
      extendedKeyUsage: {
        critical: true,
        purposes: ['1.3.6.1.5.5.7.3.8']
      }
    }]);
  });

  it('leaves out an authority without certificates', () => {
    const authority = {
      certChain: [],
      validFor: {
        start: new Date('2026-06-12T00:00:00Z'),
        end: new Date('2026-12-11T00:00:00Z')
      }
    };

    expect(timestampAuthoritiesOf([authority])).toEqual([]);
  });
});

describe('signingCertificateOf', () => {
  it('reduces GitHub\'s release signing certificate', () => {
    const certificate = certificateOf(bundleOf(attestations160).verificationMaterial.certificate.rawBytes);

    expect(signingCertificateOf(certificate)).toEqual({
      keyUsage: {digitalSignature: true},
      basicConstraints: {isCA: false},
      extendedKeyUsage: ['1.3.6.1.5.5.7.3.3']
    });
  });

  it('reduces a certificate authority without extended key usage', () => {
    const {certChain} = onlyOf(trustedRootFixture.certificateAuthorities.filter(({validFor}) => validFor.start === '2026-06-12T00:00:00Z'));
    const rootCertificate = certificateOf(onlyOf(certChain.certificates.slice(-1)).rawBytes);

    expect(signingCertificateOf(rootCertificate)).toEqual({
      keyUsage: {digitalSignature: false},
      basicConstraints: {isCA: true},
      extendedKeyUsage: null
    });
  });
});

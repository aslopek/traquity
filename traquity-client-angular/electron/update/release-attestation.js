const crypto = require('node:crypto');
const {bundleFromJSON} = require('@sigstore/bundle');
const {toSignedEntity} = require('@sigstore/verify');
const {bundleSchema} = require('./bundle-schema.js');
const {statementSchema} = require('./statement-schema.js');

/** @import {RFC3161Timestamp, X509Certificate} from '@sigstore/core' */
/** @import {TrustMaterial, Verifier} from '@sigstore/verify' */
/** @import {ReleaseStatement} from './statement-schema.js' */

/** @typedef {{status: 'passed'} | {status: 'violated', reason: string}} AttestationResult */

/**
 * A timestamp authority of the trusted root, reduced to what `checkTimestamp` required.
 *
 * @typedef {Object} TimestampAuthority
 * @property {{start: Date, end: Date}} validFor
 * @property {Buffer} issuer the DER-encoded issuer of the authority's signing certificate
 * @property {Buffer} serialNumber the serial number of the authority's signing certificate
 * @property {{critical: boolean, purposes: string[]} | null} extendedKeyUsage the extended key usage of the authority's signing
 *   certificate, its purposes as OIDs; `null` without that extension
 */

/**
 * A signing certificate, reduced to what `checkSigningCertificate` required.
 *
 * @typedef {Object} SigningCertificate
 * @property {{digitalSignature: boolean} | null} keyUsage `null` without that extension
 * @property {{isCA: boolean} | null} basicConstraints `null` without that extension
 * @property {string[] | null} extendedKeyUsage the purposes as OIDs; `null` without that extension
 */

/**
 * @typedef {Object} ReleaseAttestationInput
 * @property {unknown} bundleJson one attestation's bundle as GitHub lists it
 * @property {string} digest the SHA-256 of the archive, lowercase hex
 * @property {string} tag the release's tag
 * @property {string} archiveName the archive's file name as the release lists it
 * @property {Pick<TrustMaterial, 'timestampAuthorities'>} trustMaterial GitHub's trusted root
 * @property {Pick<Verifier, 'verify'>} verifier verifies against the same trusted root
 */

/** @type {string} the identity GitHub's release service signs attestations with */
const GITHUB_RELEASES_URI = 'https://dotcom.releases.github.com';

/** @type {string} identifies the extended key usage extension itself, `id-ce-extKeyUsage` */
const EXTENDED_KEY_USAGE_EXTENSION_OID = '2.5.29.37';

/** @type {string} the purpose `anyExtendedKeyUsage`: the key may be used for any purpose */
const ANY_PURPOSE_OID = '2.5.29.37.0';

/** @type {string} */
const TIME_STAMPING_OID = '1.3.6.1.5.5.7.3.8';

/** @type {string} */
const CODE_SIGNING_OID = '1.3.6.1.5.5.7.3.3';

/**
 * The RFC 3161 statuses that grant the request, `granted` and `grantedWithMods`. Both come with a timestamp token.
 *
 * @type {bigint[]}
 */
const GRANTED_STATUSES = [0n, 1n];

/** @type {string} */
const STATEMENT_TYPE = 'https://in-toto.io/Statement/v1';

/** @type {string} */
const RELEASE_PREDICATE_TYPE = 'https://in-toto.io/attestation/release/v0.2';

/** @type {string} TraQuity's repository identifier */
const GITHUB_REPOSITORY_ID = '1291446695';

/**
 * @returns {AttestationResult} the positive attestation result
 */
function passed() {
  return {status: 'passed'};
}

/**
 * @param {string} reason
 * @returns {AttestationResult} the negative attestation result with the given reason
 */
function violated(reason) {
  return {
    status: 'violated',
    reason
  };
}

/**
 * @param {import('zod').ZodError} error
 * @returns {string} the path of the first issue, dot-separated
 */
function issuePathOf(error) {
  const path = error.issues[0]?.path.map(String).join('.') ?? '';
  return path === '' ? 'the top level' : path;
}

/**
 * @param {unknown} error
 * @returns {string} the error's message, prefixed with its code where it has one
 */
function reasonOf(error) {
  if (!(error instanceof Error)) {
    return String(error);
  }
  return 'code' in error && typeof error.code === 'string' ? `${error.code}: ${error.message}` : error.message;
}

/**
 * Reduces the timestamp authorities of a trusted root to what `checkTimestamp` requires. An authority without certificates is left out.
 *
 * @param {TrustMaterial['timestampAuthorities']} authorities
 * @returns {TimestampAuthority[]}
 */
function timestampAuthoritiesOf(authorities) {
  /** @type {TimestampAuthority[]} */
  const reduced = [];

  for (const authority of authorities) {
    const signingCertificate = authority.certChain[0];
    if (signingCertificate === undefined) {
      continue;
    }

    const parsedCertificate = new crypto.X509Certificate(signingCertificate.root.toDER());
    const extendedKeyUsage = signingCertificate.extension(EXTENDED_KEY_USAGE_EXTENSION_OID);
    reduced.push({
      validFor: authority.validFor,
      issuer: signingCertificate.issuer,
      serialNumber: signingCertificate.serialNumber,
      extendedKeyUsage: extendedKeyUsage === undefined ? null : {
        critical: extendedKeyUsage.critical,
        purposes: parsedCertificate.keyUsage ?? []
      }
    });
  }
  return reduced;
}

/**
 * Reduces a certificate to what `checkSigningCertificate` requires.
 *
 * @param {X509Certificate} certificate
 * @returns {SigningCertificate}
 */
function signingCertificateOf(certificate) {
  /** @type {crypto.X509Certificate} */
  const parsed = new crypto.X509Certificate(certificate.root.toDER());
  /** @type {X509Certificate['extKeyUsage']} */
  const keyUsage = certificate.extKeyUsage;
  /** @type {X509Certificate['extBasicConstraints']} */
  const basicConstraints = certificate.extBasicConstraints;
  return {
    keyUsage: keyUsage == null ? null : {digitalSignature: keyUsage.digitalSignature},
    basicConstraints: basicConstraints == null ? null : {isCA: basicConstraints.isCA},
    extendedKeyUsage: parsed.keyUsage ?? null
  };
}

/**
 * Checks a timestamp against RFC 3161: its status comes with a token (section 2.4.2), at least one timestamp authority matches it, and
 * every matching authority's certificate has a critical extended key usage of time stamping alone (section 2.3). An authority matches
 * when its `validFor` window contains the signing time and its signing certificate has the timestamp's signer issuer and serial number.
 *
 * @param {Pick<RFC3161Timestamp, 'status' | 'signingTime' | 'signerIssuer' | 'signerSerialNumber'>} timestamp
 * @param {TimestampAuthority[]} authorities
 * @returns {AttestationResult}
 */
function checkTimestamp(timestamp, authorities) {
  if (!GRANTED_STATUSES.includes(timestamp.status)) {
    return violated(`the timestamp's status is ${timestamp.status}, neither granted nor granted with modifications`);
  }
  /** @type {number} epoch milliseconds */
  const signingTime = timestamp.signingTime.getTime();
  /** @type {TimestampAuthority[]} */
  const matches = authorities.filter(authority => authority.validFor.start.getTime() <= signingTime
    && signingTime <= authority.validFor.end.getTime()
    && authority.issuer.equals(timestamp.signerIssuer)
    && authority.serialNumber.equals(timestamp.signerSerialNumber));

  if (matches.length === 0) {
    return violated('no timestamp authority of the trusted root matches the timestamp');
  }

  const isTimeStampingAlone = (/** @type {TimestampAuthority} */ authority) => authority.extendedKeyUsage !== null
    && authority.extendedKeyUsage.critical
    && authority.extendedKeyUsage.purposes.length === 1
    && authority.extendedKeyUsage.purposes[0] === TIME_STAMPING_OID;
  if (!matches.every(isTimeStampingAlone)) {
    return violated('the timestamp authority\'s extended key usage is not critical time stamping alone');
  }

  return passed();
}

/**
 * Checks that RFC 5280 permits a certificate to sign code. Each of the three extensions restricts the certificate only where it is
 * present: a key usage includes digital signature (section 4.2.1.3), basic constraints say it is no certificate authority
 * (section 4.2.1.9), an extended key usage includes code signing or any extended key usage (section 4.2.1.12).
 *
 * @param {SigningCertificate} certificate
 * @returns {AttestationResult}
 */
function checkSigningCertificate(certificate) {
  const {keyUsage, basicConstraints, extendedKeyUsage} = certificate;

  if (keyUsage !== null && !keyUsage.digitalSignature) {
    return violated('the signing certificate\'s key usage excludes digital signatures');
  }

  if (basicConstraints !== null && basicConstraints.isCA) {
    return violated('the signing certificate is a certificate authority');
  }

  /** @type {boolean} */
  const permitsCodeSigning = extendedKeyUsage === null
    || extendedKeyUsage.includes(CODE_SIGNING_OID)
    || extendedKeyUsage.includes(ANY_PURPOSE_OID);
  if (!permitsCodeSigning) {
    return violated('the signing certificate is not permitted to do code signing');
  }

  return passed();
}

/**
 * Checks that a statement is an in-toto statement v1 of predicate type release v0.2, contains the GitHub repository ID and the expected
 * tag, and lists exactly one subject named after the expected archive, whose SHA-256 is the expected digest.
 *
 * @param {ReleaseStatement} statement
 * @param {Pick<ReleaseAttestationInput, 'tag' | 'archiveName' | 'digest'>} expected
 * @returns {AttestationResult}
 */
function checkStatement(statement, {tag, archiveName, digest}) {
  if (statement._type !== STATEMENT_TYPE) {
    return violated(`the statement's type is not ${STATEMENT_TYPE}`);
  }

  if (statement.predicateType !== RELEASE_PREDICATE_TYPE) {
    return violated(`the statement's predicate type is not ${RELEASE_PREDICATE_TYPE}`);
  }

  if (statement.predicate.repositoryId !== GITHUB_REPOSITORY_ID) {
    return violated(`the statement's repository ID is not ${GITHUB_REPOSITORY_ID}`);
  }

  if (statement.predicate.tag !== tag) {
    return violated(`the statement's tag is not ${tag}`);
  }

  const subjects = statement.subject.filter(subject => subject.name === archiveName);
  if (subjects.length !== 1) {
    return violated(`the statement lists ${subjects.length} subjects named ${archiveName}`);
  }

  if (subjects[0]?.digest?.sha256 !== digest) {
    return violated(`the statement's SHA-256 of ${archiveName} is not ${digest}`);
  }

  return passed();
}

/**
 * Checks one attestation bundle against the rules a release archive's attestation must satisfy. The first violated rule answers. `t`
 * is the signing time of the bundle's timestamp.
 *
 * 1. Bundle, checked by `bundle-schema.js`: bundle format v0.3, exactly one RFC 3161 timestamp, a signing certificate, a DSSE envelope
 *    of an in-toto statement with exactly one signature.
 * 2. Timestamp:
 *    - sigstore-js: signed by a timestamp authority of the trusted root whose `validFor` window contains `t`, looked up by the signer's
 *      issuer and serial number; that authority's chain is valid at `t`; the message imprint is the SHA-256 of the DSSE signature.
 *    - `checkTimestamp`: the status comes with a token; the authority's extended key usage is critical time stamping alone.
 * 3. Signing certificate:
 *    - sigstore-js: chains to a certificate authority of the trusted root whose `validFor` window contains `t`, searched in the whole
 *      chain; every certificate of that chain is valid at `t`; the subject alternative name is `https://dotcom.releases.github.com`.
 *    - `checkSigningCertificate`: key usage, basic constraints and extended key usage permit signing code.
 * 4. Signature, checked by sigstore-js: the DSSE signature verifies against the certificate's key over the pre-authentication
 *    encoding.
 * 5. Statement, checked by `statement-schema.js` and `checkStatement`: an in-toto statement v1 of predicate type release v0.2 that
 *    references the expected GitHub repository ID and `tag`, with exactly one subject named `archiveName`, whose SHA-256 is `digest`.
 *
 * Rules 1 to 4 establish that GitHub's release service signed the attestation; rule 5 links it to this release and this archive.
 *
 * @param {ReleaseAttestationInput} input
 * @returns {AttestationResult}
 */
function checkReleaseAttestation({bundleJson, digest, tag, archiveName, trustMaterial, verifier}) {
  const parsedBundle = bundleSchema.safeParse(bundleJson);
  if (!parsedBundle.success) {
    return violated(`the bundle is malformed at ${issuePathOf(parsedBundle.error)}`);
  }

  /** @type {import('@sigstore/bundle').Bundle} */
  let bundle;
  /** @type {import('@sigstore/verify').SignedEntity} */
  let entity;
  try {
    bundle = bundleFromJSON(parsedBundle.data);
    entity = toSignedEntity(bundle);
    verifier.verify(entity, {subjectAlternativeName: GITHUB_RELEASES_URI});
  } catch (error) {
    return violated(reasonOf(error));
  }

  const [timestamp] = entity.timestamps;
  if (timestamp?.$case !== 'timestamp-authority') {
    return violated('the bundle holds no RFC 3161 timestamp');
  }
  const timestampVerdict = checkTimestamp(timestamp.timestamp, timestampAuthoritiesOf(trustMaterial.timestampAuthorities));
  if (timestampVerdict.status === 'violated') {
    return timestampVerdict;
  }

  if (entity.key.$case !== 'certificate') {
    return violated('the bundle holds no signing certificate');
  }
  const certificateVerdict = checkSigningCertificate(signingCertificateOf(entity.key.certificate));
  if (certificateVerdict.status === 'violated') {
    return certificateVerdict;
  }

  if (bundle.content.$case !== 'dsseEnvelope') {
    return violated('the bundle holds no DSSE envelope');
  }
  /** @type {unknown} */
  let statementJson;
  try {
    statementJson = JSON.parse(bundle.content.dsseEnvelope.payload.toString('utf8'));
  } catch {
    return violated('the statement is not JSON');
  }
  const parsedStatement = statementSchema.safeParse(statementJson);
  if (!parsedStatement.success) {
    return violated(`the statement is malformed at ${issuePathOf(parsedStatement.error)}`);
  }
  return checkStatement(parsedStatement.data, {tag, archiveName, digest});
}

module.exports = {
  checkReleaseAttestation,
  checkTimestamp,
  checkSigningCertificate,
  checkStatement,
  timestampAuthoritiesOf,
  signingCertificateOf
};

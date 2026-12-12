const {z} = require('zod');

/**
 * The schema of a Sigstore bundle as GitHub attests a release with it: bundle format v0.3, exactly one RFC 3161 timestamp, a signing
 * certificate, and a DSSE envelope of an in-toto statement with exactly one signature. Unknown keys are stripped, so nothing beyond this
 * shape reaches the verification.
 */

const bundleSchema = z.object({
  mediaType: z.literal('application/vnd.dev.sigstore.bundle.v0.3+json'),
  verificationMaterial: z.object({
    timestampVerificationData: z.object({
      rfc3161Timestamps: z.tuple([
        z.object({
          signedTimestamp: z.base64()
        })
      ])
    }),
    certificate: z.object({
      rawBytes: z.base64()
    })
  }),
  dsseEnvelope: z.object({
    payload: z.base64(),
    payloadType: z.literal('application/vnd.in-toto+json'),
    signatures: z.tuple([
      z.object({
        sig: z.base64()
      })
    ])
  })
});

module.exports = {bundleSchema};

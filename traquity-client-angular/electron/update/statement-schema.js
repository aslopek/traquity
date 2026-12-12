const {z} = require('zod');

/**
 * The schema of the in-toto statement a release attestation signs: its type, the subjects with their digests, and the predicate naming
 * repository and tag. It checks the shape only. Unknown keys are stripped.
 */

const statementSchema = z.object({
  _type: z.string(),
  subject: z.array(z.object({
    name: z.string().optional(),
    digest: z.object({
      sha256: z.string().optional()
    })
  })),
  predicateType: z.string(),
  predicate: z.object({
    repositoryId: z.string(),
    tag: z.string()
  })
});

/** @typedef {import('zod').infer<typeof statementSchema>} ReleaseStatement */

module.exports = {statementSchema};

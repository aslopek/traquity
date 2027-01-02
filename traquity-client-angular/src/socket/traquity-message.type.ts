import {z} from 'zod';

export const traQuityMessageSchema = z.object({
  subject: z.enum(['registration-request'])
});

/** A message from the backend. Its `subject` says what changed. */
export type TraQuityMessage = z.infer<typeof traQuityMessageSchema>;

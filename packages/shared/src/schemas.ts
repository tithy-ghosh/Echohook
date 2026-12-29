import { z } from 'zod';

// Used by both the API (validation) and, later, the dashboard (forms).

export const createSourceSchema = z.object({
  name: z.string().trim().min(1).max(100),
  signatureHeader: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Only letters, numbers and dashes')
    .default('x-webhook-signature'),
});

export const createRouteSchema = z.object({
  eventType: z.string().trim().min(1).max(100).nullable().optional(),
  targetUrl: z.string().url(),
  targetSecret: z.string().min(16).max(200),
  maxAttempts: z.number().int().min(1).max(10).default(5),
});

export type CreateSourceInput = z.infer<typeof createSourceSchema>;
export type CreateRouteInput = z.infer<typeof createRouteSchema>;
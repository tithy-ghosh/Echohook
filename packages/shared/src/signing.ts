import { createHmac } from 'crypto';

export const SIGNATURE_PREFIX = 'sha256=';

/**
 * Signs "<timestamp>.<raw body>" with HMAC-SHA256.
 * The worker uses this for outgoing deliveries. The target verifies it with the same secret.
 */
export function computeSignature(secret: string, timestamp: string, rawBody: Buffer): string {
  const digest = createHmac('sha256', secret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest('hex');
  return `${SIGNATURE_PREFIX}${digest}`;
}
import { createHmac, timingSafeEqual } from 'crypto';

export const SIGNATURE_PREFIX = 'sha256=';
export const TIMESTAMP_TOLERANCE_SECONDS = 300; // 5 minutes

/**
 * Signed content is "<timestamp>.<raw body>".
 * Including the timestamp in the signature means an attacker cannot
 * change the timestamp without breaking the signature.
 */
export function computeSignature(secret: string, timestamp: string, rawBody: Buffer): string {
  const digest = createHmac('sha256', secret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest('hex');
  return `${SIGNATURE_PREFIX}${digest}`;
}

export type VerifyFailure = 'missing_headers' | 'stale_timestamp' | 'bad_signature';
export type VerifyResult = { ok: true } | { ok: false; reason: VerifyFailure };

export interface VerifyInput {
  secret: string;
  timestamp?: string;
  signature?: string;
  rawBody?: Buffer;
  nowSeconds?: number;      // injectable for tests
  toleranceSeconds?: number;
}

export function verifySignature(input: VerifyInput): VerifyResult {
  const now = input.nowSeconds ?? Math.floor(Date.now() / 1000);
  const tolerance = input.toleranceSeconds ?? TIMESTAMP_TOLERANCE_SECONDS;

  if (!input.timestamp || !input.signature || !input.rawBody) {
    return { ok: false, reason: 'missing_headers' };
  }

  const ts = Number(input.timestamp);
  if (!Number.isInteger(ts) || Math.abs(now - ts) > tolerance) {
    return { ok: false, reason: 'stale_timestamp' };
  }

  const expected = Buffer.from(computeSignature(input.secret, input.timestamp, input.rawBody));
  const received = Buffer.from(input.signature);

  // timingSafeEqual needs equal lengths, and it avoids leaking info through timing
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    return { ok: false, reason: 'bad_signature' };
  }

  return { ok: true };
}
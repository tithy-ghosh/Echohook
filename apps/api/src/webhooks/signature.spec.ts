import { computeSignature, verifySignature } from './signature';

describe('verifySignature', () => {
  const secret = 'test-secret';
  const now = 1_700_000_000;
  const body = Buffer.from('{"type":"payment.success","amount":500}');
  const timestamp = String(now);
  const validSignature = computeSignature(secret, timestamp, body);

  it('accepts a valid signature inside the tolerance window', () => {
    const result = verifySignature({
      secret, timestamp, signature: validSignature, rawBody: body, nowSeconds: now,
    });
    expect(result).toEqual({ ok: true });
  });

  it('rejects a wrong secret', () => {
    const result = verifySignature({
      secret: 'other-secret', timestamp, signature: validSignature, rawBody: body, nowSeconds: now,
    });
    expect(result).toEqual({ ok: false, reason: 'bad_signature' });
  });

  it('rejects a tampered body', () => {
    const tampered = Buffer.from('{"type":"payment.success","amount":999}');
    const result = verifySignature({
      secret, timestamp, signature: validSignature, rawBody: tampered, nowSeconds: now,
    });
    expect(result).toEqual({ ok: false, reason: 'bad_signature' });
  });

  it('rejects an old timestamp (replay protection)', () => {
    const oldTs = String(now - 3600);
    const oldSig = computeSignature(secret, oldTs, body);
    const result = verifySignature({
      secret, timestamp: oldTs, signature: oldSig, rawBody: body, nowSeconds: now,
    });
    expect(result).toEqual({ ok: false, reason: 'stale_timestamp' });
  });

  it('rejects a timestamp too far in the future', () => {
    const futureTs = String(now + 3600);
    const futureSig = computeSignature(secret, futureTs, body);
    const result = verifySignature({
      secret, timestamp: futureTs, signature: futureSig, rawBody: body, nowSeconds: now,
    });
    expect(result).toEqual({ ok: false, reason: 'stale_timestamp' });
  });

  it('reports missing headers', () => {
    const result = verifySignature({ secret, rawBody: body, nowSeconds: now });
    expect(result).toEqual({ ok: false, reason: 'missing_headers' });
  });
});
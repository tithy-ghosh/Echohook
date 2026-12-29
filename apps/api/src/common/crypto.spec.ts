import { randomBytes } from 'crypto';
import { decryptSecret, encryptSecret } from './crypto';

describe('crypto helpers', () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY = randomBytes(32).toString('base64');
  });

  it('round-trips a secret', () => {
    const encrypted = encryptSecret('my-target-secret');
    expect(encrypted).not.toContain('my-target-secret');
    expect(decryptSecret(encrypted)).toBe('my-target-secret');
  });

  it('produces different ciphertext each time (random IV)', () => {
    expect(encryptSecret('same')).not.toBe(encryptSecret('same'));
  });

  it('rejects a tampered ciphertext', () => {
    const [iv, tag, data] = encryptSecret('secret').split(':');
    const tampered = [iv, tag, data.slice(0, -2) + 'AA'].join(':');
    expect(() => decryptSecret(tampered)).toThrow();
  });
});
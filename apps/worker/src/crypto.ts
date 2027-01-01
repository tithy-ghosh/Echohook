import { createDecipheriv } from 'crypto';
import { requireEnv } from './config';

// Must mirror the api's encryptSecret format: "iv:tag:ciphertext", all base64.
const ALGORITHM = 'aes-256-gcm';

export function decryptSecret(payload: string): string {
  const key = Buffer.from(requireEnv('ENCRYPTION_KEY'), 'base64');
  const [ivB64, tagB64, dataB64] = payload.split(':');
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error('Malformed encrypted secret');
  }

  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}
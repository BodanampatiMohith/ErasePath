import { describe, expect, it } from 'vitest';
import { decrypt, encrypt } from './crypto';

describe('credential encryption', () => {
  it('round-trips encrypted values', () => {
    expect(decrypt(encrypt('synthetic-secret'))).toBe('synthetic-secret');
  });

  it('uses a new nonce for every encryption', () => {
    expect(encrypt('same-value')).not.toBe(encrypt('same-value'));
  });

  it('rejects tampered ciphertext', () => {
    const parts = encrypt('synthetic-secret').split(':');
    parts[3] = Buffer.from('tampered-value').toString('base64');
    expect(() => decrypt(parts.join(':'))).toThrow();
  });
});
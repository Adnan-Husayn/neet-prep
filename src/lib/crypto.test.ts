import { describe, expect, it } from 'vitest';
import {
  generateSalt,
  generateSessionToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from './crypto';

describe('local privacy-lock crypto', () => {
  it('verifies the correct password', async () => {
    const salt = generateSalt();
    const hash = await hashPassword('sample-password', salt);
    await expect(verifyPassword('sample-password', salt, hash)).resolves.toBe(true);
  });

  it('rejects a wrong password', async () => {
    const salt = generateSalt();
    const hash = await hashPassword('sample-password', salt);
    await expect(verifyPassword('wrong-password', salt, hash)).resolves.toBe(false);
  });

  it('rejects the right password with the wrong salt', async () => {
    const hash = await hashPassword('sample-password', generateSalt());
    await expect(verifyPassword('sample-password', generateSalt(), hash)).resolves.toBe(false);
  });

  it('generates unique salts', () => {
    expect(generateSalt()).not.toBe(generateSalt());
  });

  it('generates unique session tokens', () => {
    expect(generateSessionToken()).not.toBe(generateSessionToken());
  });

  it('matches the known SHA-256 test vector', async () => {
    // echo -n "abc" | sha256sum
    await expect(sha256Hex('abc')).resolves.toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('never returns the password itself', async () => {
    const hash = await hashPassword('sample-password', generateSalt());
    expect(hash).not.toContain('sample-password');
    expect(hash).toHaveLength(64); // 32 bytes hex-encoded
  });
});

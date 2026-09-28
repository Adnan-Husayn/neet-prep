/**
 * Password hashing for the local privacy lock (spec Section 2).
 *
 * Salted SHA-256 via the Web Crypto API. The password is never stored or
 * displayed in plain text — only a random per-user salt and the hash.
 *
 * IMPORTANT: this is a *local privacy lock*, not genuine client-side
 * security. Anything stored on the user's own device can be read by anyone
 * with access to that device. The Settings UI says this plainly.
 */

const encoder = new TextEncoder();

function toHex(bytes: ArrayBuffer | Uint8Array): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  return Array.from(view)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Cryptographically random salt, hex-encoded. */
export function generateSalt(lengthBytes = 16): string {
  const bytes = new Uint8Array(lengthBytes);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

/** SHA-256 of a string, hex-encoded. */
export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
  return toHex(digest);
}

/** Salted SHA-256 password hash: sha256(`${salt}:${password}`). */
export async function hashPassword(password: string, salt: string): Promise<string> {
  return sha256Hex(`${salt}:${password}`);
}

/** Constant-time comparison so verification doesn't leak via timing. */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/** Verify a candidate password against a stored salt + hash. */
export async function verifyPassword(
  password: string,
  salt: string,
  expectedHash: string,
): Promise<boolean> {
  const actual = await hashPassword(password, salt);
  return timingSafeEqual(actual, expectedHash);
}

/** Random session token for the persistent local session. */
export function generateSessionToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

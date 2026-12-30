import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/** 256 random bits, so guessing one is not possible. */
export function newToken(): string {
  return randomBytes(32).toString('base64url');
}

/** What the database stores, so someone who reads it cannot use the tokens. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('base64url');
}

/**
 * The value that scripts of the frontend can read and send back. It belongs to one session, and
 * the session's own token cannot be worked out from it.
 */
export function xsrfTokenFor(sessionToken: string): string {
  return createHmac('sha256', sessionToken).update('xsrf').digest('base64url');
}

/** Takes the same time wherever the difference is. */
export function isSameToken(a: string, b: string): boolean {
  const [first, second] = [Buffer.from(a), Buffer.from(b)];
  return first.length === second.length && timingSafeEqual(first, second);
}

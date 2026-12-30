import { hash, verify } from '@node-rs/argon2';

/** Argon2id with OWASP's recommended cost. The settings and salt are part of the result. */
const COST = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };

export function hashPassword(password: string): Promise<string> {
  return hash(password, COST);
}

export function isCorrectPassword(password: string, passwordHash: string): Promise<boolean> {
  return verify(passwordHash, password);
}

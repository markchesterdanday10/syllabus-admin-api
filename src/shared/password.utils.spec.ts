import { expect, it } from 'vitest';
import { hashPassword, isCorrectPassword } from './password.utils.ts';

it('recognizes only the password that was hashed', async () => {
  const passwordHash = await hashPassword('correct-horse-battery');
  expect(passwordHash).toMatch(/^\$argon2id\$/);
  expect(await isCorrectPassword('correct-horse-battery', passwordHash)).toBe(true);
  expect(await isCorrectPassword('Correct-horse-battery', passwordHash)).toBe(false);
  expect(await isCorrectPassword('', passwordHash)).toBe(false);
});

it('gives the same password a different hash each time', async () => {
  expect(await hashPassword('password123')).not.toBe(await hashPassword('password123'));
});

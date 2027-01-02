import { randomUUID } from 'node:crypto';
import type { AttemptLimiter } from '../../limits/attempt-limiter.ts';
import { invalidCredentials } from '../../shared/errors.utils.ts';
import { hashPassword, isCorrectPassword } from '../../shared/password.utils.ts';
import type { StoredUser, UsersRepository } from '../../shared/users.types.ts';
import { requireNotSuperAdmin, saveUniqueUser } from '../../shared/users.utils.ts';
import type { Credentials, NewAccount } from './auth.types.ts';
import { newToken } from './tokens.utils.ts';

export function authService(
  users: UsersRepository,
  limiter: AttemptLimiter,
  superAdmins: string[],
) {
  // Compared when the email is unknown, so that takes as long as a wrong password. Otherwise the
  // time would show which emails have an account.
  const nobodysHash = hashPassword(newToken());

  return {
    async login({ email, password }: Credentials, network: string): Promise<StoredUser> {
      // First, so that repeating a blocked email does not use up the network's attempts.
      await limiter.count('login:email', email);
      await limiter.count('login:network', network);
      const user = await users.findWithHash({ email });
      const isCorrect = await isCorrectPassword(
        password,
        user?.passwordHash ?? (await nobodysHash),
      );
      if (!user || !isCorrect) {
        throw invalidCredentials();
      }
      await limiter.clear('login:email', email);
      await limiter.uncount('login:network', network);
      return user;
    },

    /** Always creates a faculty account. An administrator can give it another role later. */
    async signup(
      { email, password, employeeId, name, department }: NewAccount,
      network: string,
    ): Promise<StoredUser> {
      // Also counts refused signups, because those tell which emails have an account.
      await limiter.count('signup:network', network);
      requireNotSuperAdmin(email, superAdmins);
      const user = {
        _id: randomUUID(),
        employeeId,
        name,
        email,
        department,
        role: 'faculty' as const,
        createdAt: new Date(),
      };
      await saveUniqueUser(users, { email, employeeId }, async () => {
        await users.insert({ ...user, passwordHash: await hashPassword(password) });
      });
      return user;
    },
  };
}

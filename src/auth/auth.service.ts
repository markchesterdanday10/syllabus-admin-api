import { randomUUID } from 'node:crypto';
import { invalidCredentials } from '../http/errors.ts';
import type { AttemptLimiter } from '../limits/attempt-limiter.ts';
import type { Department } from '../models.ts';
import { saveUniqueUser } from '../users/unique-user.ts';
import type { StoredUser } from '../users/user.ts';
import type { UsersRepository } from '../users/users.repository.ts';
import { hashPassword, isCorrectPassword } from './password.ts';
import { newToken } from './tokens.ts';

interface Credentials {
  email: string;
  password: string;
}

interface NewAccount extends Credentials {
  employeeId: string;
  name: string;
  department: Department;
}

export type AuthService = ReturnType<typeof authService>;

export function authService(users: UsersRepository, limiter: AttemptLimiter) {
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

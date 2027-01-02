import { randomUUID } from 'node:crypto';
import type { AttemptLimiter } from '../../limits/attempt-limiter.ts';
import { invalidCredentials } from '../../shared/errors.utils.ts';
import { hashPassword, isCorrectPassword } from '../../shared/password.utils.ts';
import type { StoredUser, UsersStore } from '../../shared/users.types.ts';
import type { UniqueUsers } from '../users/unique-users.ts';
import type { Credentials, NewAccount } from './auth.types.ts';
import { newToken } from './tokens.utils.ts';

export class AuthService {
  readonly #users: UsersStore;
  readonly #uniqueUsers: UniqueUsers;
  readonly #limiter: AttemptLimiter;
  /**
   * Compared when the email is unknown, so that takes as long as a wrong password. Otherwise the
   * time would show which emails have an account.
   */
  readonly #nobodysHash = hashPassword(newToken());

  constructor(users: UsersStore, uniqueUsers: UniqueUsers, limiter: AttemptLimiter) {
    this.#users = users;
    this.#uniqueUsers = uniqueUsers;
    this.#limiter = limiter;
  }

  async login({ email, password }: Credentials, network: string): Promise<StoredUser> {
    // First, so that repeating a blocked email does not use up the network's attempts.
    await this.#limiter.count('login:email', email);
    await this.#limiter.count('login:network', network);
    const user = await this.#users.findWithHash({ email });
    const isCorrect = await isCorrectPassword(
      password,
      user?.passwordHash ?? (await this.#nobodysHash),
    );
    if (!user || !isCorrect) {
      throw invalidCredentials();
    }
    await this.#limiter.clear('login:email', email);
    await this.#limiter.uncount('login:network', network);
    return user;
  }

  /** Always creates a faculty account. An administrator can give it another role later. */
  async signup(
    { email, password, employeeId, name, department }: NewAccount,
    network: string,
  ): Promise<StoredUser> {
    // Also counts refused signups, because those tell which emails have an account.
    await this.#limiter.count('signup:network', network);
    this.#uniqueUsers.requireNotSuperAdmin(email);
    const user = {
      _id: randomUUID(),
      employeeId,
      name,
      email,
      department,
      role: 'faculty' as const,
      createdAt: new Date(),
    };
    await this.#uniqueUsers.save({ email, employeeId }, async () => {
      await this.#users.insert({ ...user, passwordHash: await hashPassword(password) });
    });
    return user;
  }
}

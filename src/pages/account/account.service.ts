import { conflict, forbidden, validationFailed } from '../../shared/errors.utils.ts';
import { hashPassword, isCorrectPassword } from '../../shared/password.utils.ts';
import type { StoredUser } from '../../shared/users.types.ts';
import type { AccountParts, ProfileChanges } from './account.types.ts';
import { existingAccount } from './account.utils.ts';

/** What people can do with their own account. */
export class AccountService {
  readonly #parts: AccountParts;

  constructor(parts: AccountParts) {
    this.#parts = parts;
  }

  async updateProfile(user: StoredUser, changes: ProfileChanges): Promise<StoredUser> {
    const { users, uniqueUsers } = this.#parts;
    const { department = user.department, employeeId } = changes;
    // The department decides which users an area chair can see.
    if (user.role === 'area-chair' && department !== user.department) {
      throw forbidden();
    }
    const save = () => users.update(user._id, changes);
    return existingAccount(await uniqueUsers.save({ employeeId }, save, user._id));
  }

  async changeEmail(user: StoredUser, email: string, password: string): Promise<StoredUser> {
    const { users, uniqueUsers, resets } = this.#parts;
    await this.#requirePassword(user, password);
    if (email !== user.email) {
      uniqueUsers.requireNotSuperAdmin(email);
    }
    const save = () => users.update(user._id, { email });
    const changed = existingAccount(await uniqueUsers.save({ email }, save, user._id));
    // Links that were sent to the old address.
    await resets.removeAllOf(user._id);
    return changed;
  }

  /** Keeps only the session that made the change. */
  async changePassword(
    user: StoredUser,
    sessionId: string,
    password: string,
    newPassword: string,
  ): Promise<void> {
    const { users, sessions, resets } = this.#parts;
    await this.#requirePassword(user, password);
    existingAccount(
      await users.update(user._id, { passwordHash: await hashPassword(newPassword) }),
    );
    await Promise.all([sessions.endAllOf(user._id, sessionId), resets.removeAllOf(user._id)]);
  }

  /** Also ends every session. */
  async remove(user: StoredUser, password: string): Promise<void> {
    await this.#requirePassword(user, password);
    if ((await this.#parts.users.remove(user._id)) === 'last-administrator') {
      throw conflict('The last administrator cannot delete their account.');
    }
  }

  async #requirePassword(user: StoredUser, password: string): Promise<void> {
    const { users, limiter } = this.#parts;
    await limiter.count('confirm:user', user._id);
    const stored = await users.findWithHash({ _id: user._id });
    if (!stored || !(await isCorrectPassword(password, stored.passwordHash))) {
      throw validationFailed({ currentPassword: 'This password is not correct.' });
    }
    await limiter.clear('confirm:user', user._id);
  }
}

import { hashPassword, isCorrectPassword } from '../auth/password.ts';
import type { PasswordResetsRepository } from '../auth/password-resets.repository.ts';
import type { Sessions } from '../auth/sessions.ts';
import { conflict, forbidden, unauthenticated, validationFailed } from '../http/errors.ts';
import type { AttemptLimiter } from '../limits/attempt-limiter.ts';
import type { Department } from '../models.ts';
import { saveUniqueUser } from '../users/unique-user.ts';
import type { StoredUser } from '../users/user.ts';
import type { UsersRepository } from '../users/users.repository.ts';

interface AccountParts {
  users: UsersRepository;
  resets: PasswordResetsRepository;
  sessions: Sessions;
  limiter: AttemptLimiter;
}

export interface ProfileChanges {
  employeeId?: string | undefined;
  name?: string | undefined;
  department?: Department | undefined;
}

export type AccountService = ReturnType<typeof accountService>;

/** What people can do with their own account. */
export function accountService({ users, resets, sessions, limiter }: AccountParts) {
  async function requirePassword(user: StoredUser, password: string): Promise<void> {
    await limiter.count('confirm:user', user._id);
    const stored = await users.findWithHash({ _id: user._id });
    if (!stored || !(await isCorrectPassword(password, stored.passwordHash))) {
      throw validationFailed({ currentPassword: 'This password is not correct.' });
    }
    await limiter.clear('confirm:user', user._id);
  }

  return {
    async updateProfile(user: StoredUser, changes: ProfileChanges): Promise<StoredUser> {
      const { department = user.department, employeeId } = changes;
      // The department decides which users an area chair can see.
      if (user.role === 'area-chair' && department !== user.department) {
        throw forbidden();
      }
      const save = () => users.update(user._id, changes);
      return existing(await saveUniqueUser(users, { employeeId }, save, user._id));
    },

    async changeEmail(user: StoredUser, email: string, password: string): Promise<StoredUser> {
      await requirePassword(user, password);
      const save = () => users.update(user._id, { email });
      const changed = existing(await saveUniqueUser(users, { email }, save, user._id));
      // Links that were sent to the old address.
      await resets.removeAllOf(user._id);
      return changed;
    },

    /** Keeps only the session that made the change. */
    async changePassword(
      user: StoredUser,
      sessionId: string,
      password: string,
      newPassword: string,
    ): Promise<void> {
      await requirePassword(user, password);
      existing(await users.update(user._id, { passwordHash: await hashPassword(newPassword) }));
      await Promise.all([sessions.endAllOf(user._id, sessionId), resets.removeAllOf(user._id)]);
    },

    /** Also ends every session. */
    async remove(user: StoredUser, password: string): Promise<void> {
      await requirePassword(user, password);
      if ((await users.remove(user._id)) === 'last-administrator') {
        throw conflict('The last administrator cannot delete their account.');
      }
    },
  };
}

/** The account can be deleted in another tab while a request is being handled. */
function existing(user: StoredUser | null): StoredUser {
  if (!user) {
    throw unauthenticated();
  }
  return user;
}

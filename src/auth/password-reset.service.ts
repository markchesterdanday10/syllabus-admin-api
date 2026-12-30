import { validationFailed } from '../http/errors.ts';
import type { AttemptLimiter } from '../limits/attempt-limiter.ts';
import type { Mailer } from '../mail/mailer.ts';
import type { UsersRepository } from '../users/users.repository.ts';
import type { PasswordResetsRepository } from './password-resets.repository.ts';
import { hashPassword } from './password.ts';
import type { Sessions } from './sessions.ts';
import { hashToken, newToken } from './tokens.ts';

const LINK_LIFETIME_MS = 60 * 60_000;

interface PasswordResetParts {
  users: UsersRepository;
  resets: PasswordResetsRepository;
  sessions: Sessions;
  limiter: AttemptLimiter;
  mailer: Mailer;
  /** Where the frontend is. Never taken from the request, which could name another site. */
  appUrl: string;
}

export type PasswordResetService = ReturnType<typeof passwordResetService>;

export function passwordResetService(parts: PasswordResetParts) {
  const { users, resets, sessions, limiter, mailer, appUrl } = parts;

  return {
    /** Throws only for too many requests, whether or not the email has an account. */
    async allowRequest(email: string, network: string): Promise<void> {
      await limiter.count('reset:email', email);
      await limiter.count('reset:network', network);
    },

    async sendLink(email: string): Promise<void> {
      const user = await users.findByEmail(email);
      if (!user) {
        return;
      }
      const token = newToken();
      await resets.insert({
        _id: hashToken(token),
        userId: user._id,
        expiresAt: new Date(Date.now() + LINK_LIFETIME_MS),
      });
      const link = new URL('/reset-password', appUrl);
      link.searchParams.set('token', token);
      await mailer.sendPasswordReset(user.email, link.href);
    },

    async setPassword(token: string, password: string): Promise<void> {
      const reset = await resets.take(hashToken(token));
      const user =
        reset && (await users.update(reset.userId, { passwordHash: await hashPassword(password) }));
      if (!user) {
        throw validationFailed({ token: 'This reset link is not valid or has expired.' });
      }
      // Whoever knew the old password, or has another link, is locked out. The owner is not.
      await Promise.all([
        sessions.endAllOf(user._id),
        resets.removeAllOf(user._id),
        limiter.clear('login:email', user.email),
      ]);
    },
  };
}

import { validationFailed } from '../../shared/errors.utils.ts';
import { hashPassword } from '../../shared/password.utils.ts';
import type { PasswordResetParts } from './auth.types.ts';
import { hashToken, newToken } from './tokens.utils.ts';

const LINK_LIFETIME_MS = 60 * 60_000;

export class PasswordResetService {
  readonly #parts: PasswordResetParts;

  constructor(parts: PasswordResetParts) {
    this.#parts = parts;
  }

  /** Throws only for too many requests, whether or not the email has an account. */
  async allowRequest(email: string, network: string): Promise<void> {
    const { limiter } = this.#parts;
    await limiter.count('reset:email', email);
    await limiter.count('reset:network', network);
  }

  async sendLink(email: string): Promise<void> {
    const { users, resets, mailer, appUrl } = this.#parts;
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
  }

  async setPassword(token: string, password: string): Promise<void> {
    const { users, resets, sessions, limiter } = this.#parts;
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
  }
}

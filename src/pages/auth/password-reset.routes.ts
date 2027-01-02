import { type RequestHandler, Router } from 'express';
import type { Logger } from 'pino';
import { z } from 'zod';
import { networkOf } from '../../shared/network.utils.ts';
import { email, newPassword, parseBody, secret } from '../../shared/request-values.utils.ts';
import type { PasswordResetService } from './password-reset.service.ts';

const forgotBody = z.object({ email });
const resetBody = z.object({ token: secret, password: newPassword });

/** For everyone, also without a session. */
export class PasswordResetRoutes {
  readonly router = Router();
  readonly #resets: PasswordResetService;
  readonly #logger: Logger;

  constructor(resets: PasswordResetService, logger: Logger) {
    this.#resets = resets;
    this.#logger = logger;
    this.router.post('/forgot-password', this.#sendLink);
    this.router.post('/reset-password', this.#setPassword);
  }

  readonly #sendLink: RequestHandler = async (req, res) => {
    const { email } = parseBody(forgotBody, req.body);
    await this.#resets.allowRequest(email, networkOf(req.ip));
    // Not awaited: the time it takes, or a failure, would show whether the email has an account.
    this.#resets.sendLink(email).catch((error: unknown) => {
      this.#logger.error({ err: error }, 'Could not send a password reset link');
    });
    res.status(204).end();
  };

  readonly #setPassword: RequestHandler = async (req, res) => {
    const { token, password } = parseBody(resetBody, req.body);
    await this.#resets.setPassword(token, password);
    res.status(204).end();
  };
}

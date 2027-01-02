import { Router } from 'express';
import type { Logger } from 'pino';
import { z } from 'zod';
import { networkOf } from '../../shared/network.utils.ts';
import { email, newPassword, parseBody, secret } from '../../shared/request-values.utils.ts';
import type { PasswordResetService } from './auth.types.ts';

const forgotBody = z.object({ email });
const resetBody = z.object({ token: secret, password: newPassword });

export function passwordResetRoutes(resets: PasswordResetService, logger: Logger): Router {
  const router = Router();

  router.post('/forgot-password', async (req, res) => {
    const { email } = parseBody(forgotBody, req.body);
    await resets.allowRequest(email, networkOf(req.ip));
    // Not awaited: the time it takes, or a failure, would show whether the email has an account.
    resets.sendLink(email).catch((error: unknown) => {
      logger.error({ err: error }, 'Could not send a password reset link');
    });
    res.status(204).end();
  });

  router.post('/reset-password', async (req, res) => {
    const { token, password } = parseBody(resetBody, req.body);
    await resets.setPassword(token, password);
    res.status(204).end();
  });

  return router;
}

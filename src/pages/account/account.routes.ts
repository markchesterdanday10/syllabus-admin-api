import { Router } from 'express';
import { z } from 'zod';
import type { SessionGuard } from '../../shared/auth.types.ts';
import {
  email,
  newPassword,
  parseBody,
  parseChanges,
  secret,
} from '../../shared/request-values.utils.ts';
import { currentSession, currentUser } from '../../shared/session.utils.ts';
import { toUser } from '../../shared/users.utils.ts';
import { profileFields } from '../../users/user-fields.ts';
import type { AccountService } from './account.types.ts';

const profileBody = z.object(profileFields);
const emailBody = z.object({ email, currentPassword: secret });
const passwordBody = z.object({ currentPassword: secret, newPassword });
const deleteBody = z.object({ currentPassword: secret });

export function accountRoutes(account: AccountService, guard: SessionGuard): Router {
  const router = Router();

  router.patch('/', async (req, res) => {
    const changes = parseChanges(profileBody, req.body);
    res.json(toUser(await account.updateProfile(currentUser(res), changes)));
  });

  router.put('/email', async (req, res) => {
    const { email, currentPassword } = parseBody(emailBody, req.body);
    res.json(toUser(await account.changeEmail(currentUser(res), email, currentPassword)));
  });

  router.put('/password', async (req, res) => {
    const { currentPassword, newPassword } = parseBody(passwordBody, req.body);
    const { id, user } = currentSession(res);
    await account.changePassword(user, id, currentPassword, newPassword);
    res.status(204).end();
  });

  router.delete('/', async (req, res) => {
    const { currentPassword } = parseBody(deleteBody, req.body);
    await account.remove(currentUser(res), currentPassword);
    await guard.end(req, res);
    res.status(204).end();
  });

  return router;
}

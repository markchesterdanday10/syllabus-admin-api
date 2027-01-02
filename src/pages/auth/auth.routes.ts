import { Router } from 'express';
import { z } from 'zod';
import type { SessionGuard } from '../../shared/auth.types.ts';
import { networkOf } from '../../shared/network.utils.ts';
import { email, newPassword, parseBody, secret } from '../../shared/request-values.utils.ts';
import { currentUser } from '../../shared/session.utils.ts';
import { toUser } from '../../shared/users.utils.ts';
import { profileFields } from '../users/user-fields.ts';
import type { AuthService } from './auth.types.ts';

const loginBody = z.object({ email, password: secret });
const signupBody = z.object({ ...profileFields, email, password: newPassword });

/** For everyone, also without a session. */
export function publicAuthRoutes(auth: AuthService, guard: SessionGuard): Router {
  const router = Router();

  router.post('/login', async (req, res) => {
    const user = await auth.login(parseBody(loginBody, req.body), networkOf(req.ip));
    await guard.start(req, res, user._id);
    res.json({ user: toUser(user) });
  });

  router.post('/signup', async (req, res) => {
    const user = await auth.signup(parseBody(signupBody, req.body), networkOf(req.ip));
    await guard.start(req, res, user._id);
    res.status(201).json({ user: toUser(user) });
  });

  return router;
}

export function sessionRoutes(guard: SessionGuard): Router {
  const router = Router();

  router.get('/session', (_req, res) => {
    res.json({ user: toUser(currentUser(res)) });
  });

  router.post('/logout', async (req, res) => {
    await guard.end(req, res);
    res.status(204).end();
  });

  return router;
}

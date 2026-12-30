import { type Request, Router } from 'express';
import { z } from 'zod';
import { email, newPassword, parseBody, secret } from '../http/request-values.ts';
import { networkOf } from '../limits/network.ts';
import type { SessionGuard } from '../shared/auth.types.ts';
import { profileFields } from '../users/user-fields.ts';
import { toUser } from '../users/user.ts';
import type { AuthService } from './auth.types.ts';
import { currentUser } from './session-guard.ts';

const loginBody = z.object({ email, password: secret });
const signupBody = z.object({ ...profileFields, email, password: newPassword });

const network = (req: Request) => networkOf(req.ip);

/** For everyone, also without a session. */
export function publicAuthRoutes(auth: AuthService, guard: SessionGuard): Router {
  const router = Router();

  router.post('/login', async (req, res) => {
    const user = await auth.login(parseBody(loginBody, req.body), network(req));
    await guard.start(req, res, user._id);
    res.json({ user: toUser(user) });
  });

  router.post('/signup', async (req, res) => {
    const user = await auth.signup(parseBody(signupBody, req.body), network(req));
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

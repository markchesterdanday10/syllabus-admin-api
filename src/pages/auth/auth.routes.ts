import { type RequestHandler, Router } from 'express';
import { z } from 'zod';
import { networkOf } from '../../shared/network.utils.ts';
import { email, newPassword, parseBody, secret } from '../../shared/request-values.utils.ts';
import { currentUser } from '../../shared/session.utils.ts';
import { toUser } from '../../shared/users.utils.ts';
import { profileFields } from '../users/user-fields.ts';
import type { AuthService } from './auth.service.ts';
import type { SessionGuard } from './session-guard.ts';

const loginBody = z.object({ email, password: secret });
const signupBody = z.object({ ...profileFields, email, password: newPassword });

/** For everyone, also without a session. */
export class PublicAuthRoutes {
  readonly router = Router();
  readonly #auth: AuthService;
  readonly #guard: SessionGuard;

  constructor(auth: AuthService, guard: SessionGuard) {
    this.#auth = auth;
    this.#guard = guard;
    this.router.post('/login', this.#logIn);
    this.router.post('/signup', this.#signUp);
  }

  readonly #logIn: RequestHandler = async (req, res) => {
    const user = await this.#auth.login(parseBody(loginBody, req.body), networkOf(req.ip));
    await this.#guard.start(req, res, user._id);
    res.json({ user: toUser(user) });
  };

  readonly #signUp: RequestHandler = async (req, res) => {
    const user = await this.#auth.signup(parseBody(signupBody, req.body), networkOf(req.ip));
    await this.#guard.start(req, res, user._id);
    res.status(201).json({ user: toUser(user) });
  };
}

/** For people who are signed in. */
export class SessionRoutes {
  readonly router = Router();
  readonly #guard: SessionGuard;

  constructor(guard: SessionGuard) {
    this.#guard = guard;
    this.router.get('/session', this.#read);
    this.router.post('/logout', this.#logOut);
  }

  readonly #read: RequestHandler = (_req, res) => {
    res.json({ user: toUser(currentUser(res)) });
  };

  readonly #logOut: RequestHandler = async (req, res) => {
    await this.#guard.end(req, res);
    res.status(204).end();
  };
}

import { type RequestHandler, Router } from 'express';
import { z } from 'zod';
import {
  email,
  newPassword,
  parseBody,
  parseChanges,
  secret,
} from '../../shared/request-values.utils.ts';
import { currentSession, currentUser } from '../../shared/session.utils.ts';
import { toUser } from '../../shared/users.utils.ts';
import type { SessionGuard } from '../auth/session-guard.ts';
import { profileFields } from '../users/user-fields.ts';
import type { AccountService } from './account.service.ts';

const profileBody = z.object(profileFields);
const emailBody = z.object({ email, currentPassword: secret });
const passwordBody = z.object({ currentPassword: secret, newPassword });
const deleteBody = z.object({ currentPassword: secret });

export class AccountRoutes {
  readonly router = Router();
  readonly #account: AccountService;
  readonly #guard: SessionGuard;

  constructor(account: AccountService, guard: SessionGuard) {
    this.#account = account;
    this.#guard = guard;
    this.router.patch('/', this.#updateProfile);
    this.router.put('/email', this.#changeEmail);
    this.router.put('/password', this.#changePassword);
    this.router.delete('/', this.#remove);
  }

  readonly #updateProfile: RequestHandler = async (req, res) => {
    const changes = parseChanges(profileBody, req.body);
    res.json(toUser(await this.#account.updateProfile(currentUser(res), changes)));
  };

  readonly #changeEmail: RequestHandler = async (req, res) => {
    const { email, currentPassword } = parseBody(emailBody, req.body);
    res.json(toUser(await this.#account.changeEmail(currentUser(res), email, currentPassword)));
  };

  readonly #changePassword: RequestHandler = async (req, res) => {
    const { currentPassword, newPassword } = parseBody(passwordBody, req.body);
    const { id, user } = currentSession(res);
    await this.#account.changePassword(user, id, currentPassword, newPassword);
    res.status(204).end();
  };

  readonly #remove: RequestHandler = async (req, res) => {
    const { currentPassword } = parseBody(deleteBody, req.body);
    await this.#account.remove(currentUser(res), currentPassword);
    await this.#guard.end(req, res);
    res.status(204).end();
  };
}

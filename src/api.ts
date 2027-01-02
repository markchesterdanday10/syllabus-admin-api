import { Router } from 'express';
import type { ApiParts } from './app.types.ts';

/** Everything under `/api`, put together. */
export class Api {
  readonly router = Router();

  constructor(parts: ApiParts) {
    this.router.use('/auth', parts.publicAuth.router);
    this.router.use('/auth', parts.passwordReset.router);
    // Everything below needs a signed-in user, so a new route is protected unless it is moved up.
    this.router.use(parts.guard.requireSession);
    this.router.use('/auth', parts.session.router);
    this.router.use('/account', parts.account.router);
    this.router.use('/users', parts.users.router);
    this.router.use('/subjects', parts.subjects.router);
    this.router.use('/school-years', parts.schoolYears.router);
  }
}

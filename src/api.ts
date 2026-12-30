import { Router } from 'express';
import { publicAuthRoutes, sessionRoutes } from './auth/auth.routes.ts';
import { authService } from './auth/auth.service.ts';
import { sessionGuard } from './auth/session-guard.ts';
import { sessionsRepository } from './auth/sessions.repository.ts';
import { sessionService } from './auth/sessions.ts';
import type { Config } from './config.ts';
import type { Database } from './db/database.ts';
import { attemptLimiter } from './limits/attempt-limiter.ts';
import { attemptsRepository } from './limits/attempts.repository.ts';
import { usersRepository } from './users/users.repository.ts';

interface ApiParts {
  config: Pick<Config, 'production'>;
  database: Database;
}

/** Everything under `/api`, put together. */
export function createApi({ config, database }: ApiParts): Router {
  const users = usersRepository(database);
  const limiter = attemptLimiter(attemptsRepository(database));
  const sessions = sessionService(sessionsRepository(database));
  const guard = sessionGuard(sessions, users, config.production);

  const api = Router();
  api.use('/auth', publicAuthRoutes(authService(users, limiter), guard));
  // Everything below needs a signed-in user, so a new route is protected unless it is moved up.
  api.use(guard.requireSession);
  api.use('/auth', sessionRoutes(guard));
  return api;
}

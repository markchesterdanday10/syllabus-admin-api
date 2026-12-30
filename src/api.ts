import { Router } from 'express';
import type { Logger } from 'pino';
import { accountRoutes } from './account/account.routes.ts';
import { accountService } from './account/account.service.ts';
import { publicAuthRoutes, sessionRoutes } from './auth/auth.routes.ts';
import { authService } from './auth/auth.service.ts';
import { passwordResetRoutes } from './auth/password-reset.routes.ts';
import { passwordResetService } from './auth/password-reset.service.ts';
import { passwordResetsRepository } from './auth/password-resets.repository.ts';
import { sessionGuard } from './auth/session-guard.ts';
import { sessionsRepository } from './auth/sessions.repository.ts';
import { sessionService } from './auth/sessions.ts';
import type { Config } from './config.ts';
import type { Database } from './db/database.ts';
import { attemptLimiter } from './limits/attempt-limiter.ts';
import { attemptsRepository } from './limits/attempts.repository.ts';
import type { Mailer } from './mail/mailer.ts';
import { schoolYearRoutes } from './school-years/school-years.routes.ts';
import { schoolYearService } from './school-years/school-years.service.ts';
import { schoolYearsRepository } from './school-years/school-years.repository.ts';
import { subjectRoutes } from './subjects/subjects.routes.ts';
import { subjectService } from './subjects/subjects.service.ts';
import { subjectsRepository } from './subjects/subjects.repository.ts';
import { syllabiRepository } from './syllabi/syllabi.repository.ts';
import { syllabusService } from './syllabi/syllabi.service.ts';
import { usersRepository } from './users/users.repository.ts';
import { userRoutes } from './users/users.routes.ts';
import { userService } from './users/users.service.ts';

interface ApiParts {
  config: Pick<Config, 'production' | 'appUrl'>;
  database: Database;
  logger: Logger;
  mailer: Mailer;
}

/** Everything under `/api`, put together. */
export function createApi({ config, database, logger, mailer }: ApiParts): Router {
  const users = usersRepository(database);
  const limiter = attemptLimiter(attemptsRepository(database));
  const sessions = sessionService(sessionsRepository(database));
  const resets = passwordResetsRepository(database);
  const syllabi = syllabusService(syllabiRepository(database));
  const guard = sessionGuard(sessions, users, config.production);

  const api = Router();
  api.use('/auth', publicAuthRoutes(authService(users, limiter), guard));
  const { appUrl } = config;
  const passwordReset = passwordResetService({ users, resets, sessions, limiter, mailer, appUrl });
  api.use('/auth', passwordResetRoutes(passwordReset, logger));
  // Everything below needs a signed-in user, so a new route is protected unless it is moved up.
  api.use(guard.requireSession);
  api.use('/auth', sessionRoutes(guard));
  api.use('/account', accountRoutes(accountService({ users, resets, sessions, limiter }), guard));
  api.use('/users', userRoutes(userService(users), syllabi));
  api.use('/subjects', subjectRoutes(subjectService(subjectsRepository(database))));
  api.use('/school-years', schoolYearRoutes(schoolYearService(schoolYearsRepository(database))));
  return api;
}

import { Router } from 'express';
import type { ApiParts } from './app.types.ts';
import { AttemptLimiter } from './limits/attempt-limiter.ts';
import { AttemptsRepository } from './limits/attempts.repository.ts';
import { accountRoutes } from './pages/account/account.routes.ts';
import { accountService } from './pages/account/account.service.ts';
import { publicAuthRoutes, sessionRoutes } from './pages/auth/auth.routes.ts';
import { authService } from './pages/auth/auth.service.ts';
import { passwordResetRoutes } from './pages/auth/password-reset.routes.ts';
import { passwordResetService } from './pages/auth/password-reset.service.ts';
import { passwordResetsRepository } from './pages/auth/password-resets.repository.ts';
import { sessionGuard } from './pages/auth/session-guard.ts';
import { sessionsRepository } from './pages/auth/sessions.repository.ts';
import { sessionService } from './pages/auth/sessions.ts';
import { schoolYearsRepository } from './pages/school-years/school-years.repository.ts';
import { schoolYearRoutes } from './pages/school-years/school-years.routes.ts';
import { schoolYearService } from './pages/school-years/school-years.service.ts';
import { subjectsRepository } from './pages/subjects/subjects.repository.ts';
import { subjectRoutes } from './pages/subjects/subjects.routes.ts';
import { subjectService } from './pages/subjects/subjects.service.ts';
import { syllabiRepository } from './pages/syllabi/syllabi.repository.ts';
import { syllabusService } from './pages/syllabi/syllabi.service.ts';
import { UsersRepository } from './pages/users/users.repository.ts';
import { userRoutes } from './pages/users/users.routes.ts';
import { userService } from './pages/users/users.service.ts';

/** Everything under `/api`, put together. */
export function createApi({ config, database, logger, mailer }: ApiParts): Router {
  const { appUrl, superAdmins } = config;
  const users = new UsersRepository(database);
  const limiter = new AttemptLimiter(new AttemptsRepository(database));
  const sessions = sessionService(sessionsRepository(database));
  const resets = passwordResetsRepository(database);
  const syllabi = syllabusService(syllabiRepository(database));
  const guard = sessionGuard(sessions, users, config.production);

  const api = Router();
  api.use('/auth', publicAuthRoutes(authService(users, limiter, superAdmins), guard));
  const passwordReset = passwordResetService({ users, resets, sessions, limiter, mailer, appUrl });
  api.use('/auth', passwordResetRoutes(passwordReset, logger));
  // Everything below needs a signed-in user, so a new route is protected unless it is moved up.
  api.use(guard.requireSession);
  api.use('/auth', sessionRoutes(guard));
  api.use(
    '/account',
    accountRoutes(accountService({ users, resets, sessions, limiter, superAdmins }), guard),
  );
  api.use('/users', userRoutes(userService(users), syllabi));
  api.use('/subjects', subjectRoutes(subjectService(subjectsRepository(database))));
  api.use('/school-years', schoolYearRoutes(schoolYearService(schoolYearsRepository(database))));
  return api;
}

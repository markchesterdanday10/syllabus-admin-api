import { Router } from 'express';
import type { ApiParts } from './app.types.ts';
import { AttemptLimiter } from './limits/attempt-limiter.ts';
import { AttemptsRepository } from './limits/attempts.repository.ts';
import { AccountRoutes } from './pages/account/account.routes.ts';
import { AccountService } from './pages/account/account.service.ts';
import { PublicAuthRoutes, SessionRoutes } from './pages/auth/auth.routes.ts';
import { AuthService } from './pages/auth/auth.service.ts';
import { PasswordResetRoutes } from './pages/auth/password-reset.routes.ts';
import { PasswordResetService } from './pages/auth/password-reset.service.ts';
import { PasswordResetsRepository } from './pages/auth/password-resets.repository.ts';
import { SessionGuard } from './pages/auth/session-guard.ts';
import { SessionsRepository } from './pages/auth/sessions.repository.ts';
import { Sessions } from './pages/auth/sessions.ts';
import { SchoolYearsRepository } from './pages/school-years/school-years.repository.ts';
import { SchoolYearRoutes } from './pages/school-years/school-years.routes.ts';
import { SchoolYearService } from './pages/school-years/school-years.service.ts';
import { SubjectsRepository } from './pages/subjects/subjects.repository.ts';
import { SubjectRoutes } from './pages/subjects/subjects.routes.ts';
import { SubjectService } from './pages/subjects/subjects.service.ts';
import { SyllabiRepository } from './pages/syllabi/syllabi.repository.ts';
import { SyllabusService } from './pages/syllabi/syllabi.service.ts';
import { UniqueUsers } from './pages/users/unique-users.ts';
import { UsersRepository } from './pages/users/users.repository.ts';
import { UserRoutes } from './pages/users/users.routes.ts';
import { UserService } from './pages/users/users.service.ts';

/** Everything under `/api`, put together. */
export function createApi({ config, database, logger, mailer }: ApiParts): Router {
  const users = new UsersRepository(database);
  const uniqueUsers = new UniqueUsers(users, config.superAdmins);
  const limiter = new AttemptLimiter(new AttemptsRepository(database));
  const sessions = new Sessions(new SessionsRepository(database));
  const resets = new PasswordResetsRepository(database);
  const syllabi = new SyllabusService(new SyllabiRepository(database));
  const guard = new SessionGuard(sessions, users, config);

  const api = Router();
  const auth = new AuthService(users, uniqueUsers, limiter);
  api.use('/auth', new PublicAuthRoutes(auth, guard).router);
  const passwordReset = new PasswordResetService({
    users,
    resets,
    sessions,
    limiter,
    mailer,
    appUrl: config.appUrl,
  });
  api.use('/auth', new PasswordResetRoutes(passwordReset, logger).router);
  // Everything below needs a signed-in user, so a new route is protected unless it is moved up.
  api.use(guard.requireSession);
  api.use('/auth', new SessionRoutes(guard).router);
  const account = new AccountService({ users, uniqueUsers, resets, sessions, limiter });
  api.use('/account', new AccountRoutes(account, guard).router);
  const userService = new UserService(users, uniqueUsers);
  api.use('/users', new UserRoutes(userService, syllabi, guard).router);
  const subjects = new SubjectService(new SubjectsRepository(database));
  api.use('/subjects', new SubjectRoutes(subjects, guard).router);
  const schoolYears = new SchoolYearService(new SchoolYearsRepository(database));
  api.use('/school-years', new SchoolYearRoutes(schoolYears, guard).router);
  return api;
}

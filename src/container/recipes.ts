import { Api } from '../api.ts';
import { App } from '../app.ts';
import { DocsRoutes } from '../docs/docs.routes.ts';
import { ErrorHandler } from '../http/error-handler.ts';
import { RequestLog } from '../http/request-log.ts';
import { AttemptLimiter } from '../limits/attempt-limiter.ts';
import { AttemptsRepository } from '../limits/attempts.repository.ts';
import { LogMailer } from '../mail/mailer.ts';
import { AccountRoutes } from '../pages/account/account.routes.ts';
import { AccountService } from '../pages/account/account.service.ts';
import { PublicAuthRoutes, SessionRoutes } from '../pages/auth/auth.routes.ts';
import { AuthService } from '../pages/auth/auth.service.ts';
import { PasswordResetRoutes } from '../pages/auth/password-reset.routes.ts';
import { PasswordResetService } from '../pages/auth/password-reset.service.ts';
import { PasswordResetsRepository } from '../pages/auth/password-resets.repository.ts';
import { SessionGuard } from '../pages/auth/session-guard.ts';
import { SessionsRepository } from '../pages/auth/sessions.repository.ts';
import { Sessions } from '../pages/auth/sessions.ts';
import { SchoolYearsRepository } from '../pages/school-years/school-years.repository.ts';
import { SchoolYearRoutes } from '../pages/school-years/school-years.routes.ts';
import { SchoolYearService } from '../pages/school-years/school-years.service.ts';
import { SubjectsRepository } from '../pages/subjects/subjects.repository.ts';
import { SubjectRoutes } from '../pages/subjects/subjects.routes.ts';
import { SubjectService } from '../pages/subjects/subjects.service.ts';
import { SyllabiRepository } from '../pages/syllabi/syllabi.repository.ts';
import { SyllabusService } from '../pages/syllabi/syllabi.service.ts';
import { UniqueUsers } from '../pages/users/unique-users.ts';
import { UsersRepository } from '../pages/users/users.repository.ts';
import { UserRoutes } from '../pages/users/users.routes.ts';
import { UserService } from '../pages/users/users.service.ts';
import { Server } from '../server.ts';
import type { GivenParts, Parts, Recipes } from './container.types.ts';

/** The one place that decides which class is used for each part. */
export const RECIPES: Recipes<Exclude<keyof Parts, keyof GivenParts>> = {
  mailer: (parts) => new LogMailer(parts.get('logger'), parts.get('config')),

  attemptsStore: (parts) => new AttemptsRepository(parts.get('database')),
  passwordResetsStore: (parts) => new PasswordResetsRepository(parts.get('database')),
  schoolYearsStore: (parts) => new SchoolYearsRepository(parts.get('database')),
  sessionsStore: (parts) => new SessionsRepository(parts.get('database')),
  subjectsStore: (parts) => new SubjectsRepository(parts.get('database')),
  syllabiStore: (parts) => new SyllabiRepository(parts.get('database')),
  usersStore: (parts) => new UsersRepository(parts.get('database')),

  limiter: (parts) => new AttemptLimiter(parts.get('attemptsStore')),
  sessions: (parts) => new Sessions(parts.get('sessionsStore')),
  uniqueUsers: (parts) => new UniqueUsers(parts.get('usersStore'), parts.get('config').superAdmins),
  guard: (parts) =>
    new SessionGuard(parts.get('sessions'), parts.get('usersStore'), parts.get('config')),

  accountService: (parts) =>
    new AccountService({
      users: parts.get('usersStore'),
      uniqueUsers: parts.get('uniqueUsers'),
      resets: parts.get('passwordResetsStore'),
      sessions: parts.get('sessions'),
      limiter: parts.get('limiter'),
    }),
  authService: (parts) =>
    new AuthService(parts.get('usersStore'), parts.get('uniqueUsers'), parts.get('limiter')),
  passwordResetService: (parts) =>
    new PasswordResetService({
      users: parts.get('usersStore'),
      resets: parts.get('passwordResetsStore'),
      sessions: parts.get('sessions'),
      limiter: parts.get('limiter'),
      mailer: parts.get('mailer'),
      appUrl: parts.get('config').appUrl,
    }),
  schoolYearService: (parts) => new SchoolYearService(parts.get('schoolYearsStore')),
  subjectService: (parts) => new SubjectService(parts.get('subjectsStore')),
  syllabusService: (parts) => new SyllabusService(parts.get('syllabiStore')),
  userService: (parts) => new UserService(parts.get('usersStore'), parts.get('uniqueUsers')),

  accountRoutes: (parts) => new AccountRoutes(parts.get('accountService'), parts.get('guard')),
  docsRoutes: () => new DocsRoutes(),
  passwordResetRoutes: (parts) =>
    new PasswordResetRoutes(parts.get('passwordResetService'), parts.get('logger')),
  publicAuthRoutes: (parts) => new PublicAuthRoutes(parts.get('authService'), parts.get('guard')),
  schoolYearRoutes: (parts) =>
    new SchoolYearRoutes(parts.get('schoolYearService'), parts.get('guard')),
  sessionRoutes: (parts) => new SessionRoutes(parts.get('guard')),
  subjectRoutes: (parts) => new SubjectRoutes(parts.get('subjectService'), parts.get('guard')),
  userRoutes: (parts) =>
    new UserRoutes(parts.get('userService'), parts.get('syllabusService'), parts.get('guard')),

  requestLog: (parts) => new RequestLog(parts.get('logger')),
  errorHandler: (parts) => new ErrorHandler(parts.get('logger')),
  api: (parts) =>
    new Api({
      guard: parts.get('guard'),
      publicAuth: parts.get('publicAuthRoutes'),
      passwordReset: parts.get('passwordResetRoutes'),
      session: parts.get('sessionRoutes'),
      account: parts.get('accountRoutes'),
      users: parts.get('userRoutes'),
      subjects: parts.get('subjectRoutes'),
      schoolYears: parts.get('schoolYearRoutes'),
    }),
  app: (parts) => {
    const { production, trustedProxies } = parts.get('config');
    return new App({
      requestLog: parts.get('requestLog'),
      errorHandler: parts.get('errorHandler'),
      trustedProxies,
      api: parts.get('api').router,
      // Strangers do not need a map of the server, or a page to try it from.
      docs: production ? undefined : parts.get('docsRoutes').router,
    });
  },
  server: (parts) =>
    new Server(parts.get('app'), parts.get('config'), parts.get('logger'), parts.get('database')),
};

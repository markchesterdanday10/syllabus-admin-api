import type { Logger } from 'pino';
import type { Api } from '../api.ts';
import type { App } from '../app.ts';
import type { DocsRoutes } from '../docs/docs.routes.ts';
import type { ErrorHandler } from '../http/error-handler.ts';
import type { RequestLog } from '../http/request-log.ts';
import type { AttemptLimiter } from '../limits/attempt-limiter.ts';
import type { AttemptsStore } from '../limits/limits.types.ts';
import type { AccountRoutes } from '../pages/account/account.routes.ts';
import type { AccountService } from '../pages/account/account.service.ts';
import type { PublicAuthRoutes, SessionRoutes } from '../pages/auth/auth.routes.ts';
import type { AuthService } from '../pages/auth/auth.service.ts';
import type { SessionsStore } from '../pages/auth/auth.types.ts';
import type { PasswordResetRoutes } from '../pages/auth/password-reset.routes.ts';
import type { PasswordResetService } from '../pages/auth/password-reset.service.ts';
import type { SessionGuard } from '../pages/auth/session-guard.ts';
import type { Sessions } from '../pages/auth/sessions.ts';
import type { SchoolYearRoutes } from '../pages/school-years/school-years.routes.ts';
import type { SchoolYearService } from '../pages/school-years/school-years.service.ts';
import type { SchoolYearsStore } from '../pages/school-years/school-years.types.ts';
import type { SubjectRoutes } from '../pages/subjects/subjects.routes.ts';
import type { SubjectService } from '../pages/subjects/subjects.service.ts';
import type { SubjectsStore } from '../pages/subjects/subjects.types.ts';
import type { SyllabusService } from '../pages/syllabi/syllabi.service.ts';
import type { SyllabiStore } from '../pages/syllabi/syllabi.types.ts';
import type { UniqueUsers } from '../pages/users/unique-users.ts';
import type { UserRoutes } from '../pages/users/users.routes.ts';
import type { UserService } from '../pages/users/users.service.ts';
import type { Server } from '../server.ts';
import type { PasswordResetsStore } from '../shared/auth.types.ts';
import type { Config } from '../shared/config.types.ts';
import type { Database } from '../shared/database.types.ts';
import type { Mailer } from '../shared/mail.types.ts';
import type { UsersStore } from '../shared/users.types.ts';
import type { Container } from './container.ts';

/** What exists before the container does. */
export interface GivenParts {
  config: Config;
  logger: Logger;
  database: Database;
}

export interface Parts extends GivenParts {
  mailer: Mailer;

  attemptsStore: AttemptsStore;
  passwordResetsStore: PasswordResetsStore;
  schoolYearsStore: SchoolYearsStore;
  sessionsStore: SessionsStore;
  subjectsStore: SubjectsStore;
  syllabiStore: SyllabiStore;
  usersStore: UsersStore;

  limiter: AttemptLimiter;
  sessions: Sessions;
  uniqueUsers: UniqueUsers;
  guard: SessionGuard;

  accountService: AccountService;
  authService: AuthService;
  passwordResetService: PasswordResetService;
  schoolYearService: SchoolYearService;
  subjectService: SubjectService;
  syllabusService: SyllabusService;
  userService: UserService;

  accountRoutes: AccountRoutes;
  docsRoutes: DocsRoutes;
  passwordResetRoutes: PasswordResetRoutes;
  publicAuthRoutes: PublicAuthRoutes;
  schoolYearRoutes: SchoolYearRoutes;
  sessionRoutes: SessionRoutes;
  subjectRoutes: SubjectRoutes;
  userRoutes: UserRoutes;

  requestLog: RequestLog;
  errorHandler: ErrorHandler;
  api: Api;
  app: App;
  server: Server;
}

/** How to create each part from the others. */
export type Recipes<Names extends keyof Parts = keyof Parts> = {
  [Name in Names]: (parts: Container) => Parts[Name];
};

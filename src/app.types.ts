import type { RequestHandler } from 'express';
import type { ErrorHandler } from './http/error-handler.ts';
import type { RequestLog } from './http/request-log.ts';
import type { AccountRoutes } from './pages/account/account.routes.ts';
import type { PublicAuthRoutes, SessionRoutes } from './pages/auth/auth.routes.ts';
import type { PasswordResetRoutes } from './pages/auth/password-reset.routes.ts';
import type { SessionGuard } from './pages/auth/session-guard.ts';
import type { SchoolYearRoutes } from './pages/school-years/school-years.routes.ts';
import type { SubjectRoutes } from './pages/subjects/subjects.routes.ts';
import type { UserRoutes } from './pages/users/users.routes.ts';

export interface AppParts {
  requestLog: RequestLog;
  errorHandler: ErrorHandler;
  trustedProxies: number;
  /** Everything under `/api`. */
  api: RequestHandler;
  /** The page at `/docs`. Left out in production. */
  docs?: RequestHandler | undefined;
}

export interface ApiParts {
  guard: SessionGuard;
  publicAuth: PublicAuthRoutes;
  passwordReset: PasswordResetRoutes;
  session: SessionRoutes;
  account: AccountRoutes;
  users: UserRoutes;
  subjects: SubjectRoutes;
  schoolYears: SchoolYearRoutes;
}

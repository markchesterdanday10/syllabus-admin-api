import type { RequestHandler } from 'express';
import type { Logger } from 'pino';
import type { ErrorHandler } from './http/error-handler.ts';
import type { RequestLog } from './http/request-log.ts';
import type { Config } from './shared/config.types.ts';
import type { Database } from './shared/database.types.ts';
import type { Mailer } from './shared/mail.types.ts';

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
  config: Pick<Config, 'production' | 'appUrl' | 'superAdmins'>;
  database: Database;
  logger: Logger;
  mailer: Mailer;
}

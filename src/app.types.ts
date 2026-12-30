import type { RequestHandler } from 'express';
import type { Logger } from 'pino';
import type { Config } from './shared/config.types.ts';
import type { Database } from './shared/database.types.ts';
import type { Mailer } from './shared/mail.types.ts';

export interface AppParts {
  logger: Logger;
  trustedProxies: number;
  /** Everything under `/api`. */
  api: RequestHandler;
  /** Fails when the server cannot do its work. */
  checkHealth: () => Promise<void>;
  /** The page at `/docs`. Left out in production. */
  docs?: RequestHandler | undefined;
}

export interface ApiParts {
  config: Pick<Config, 'production' | 'appUrl'>;
  database: Database;
  logger: Logger;
  mailer: Mailer;
}

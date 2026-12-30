import express, { type Express, type RequestHandler } from 'express';
import helmet from 'helmet';
import type { Logger } from 'pino';
import { errorHandler, unknownRoute } from './http/error-handler.ts';
import { jsonBody } from './http/json-body.ts';
import { requestLog } from './http/request-log.ts';

interface AppParts {
  logger: Logger;
  trustedProxies: number;
  /** Everything under `/api`. */
  api: RequestHandler;
  /** Fails when the server cannot do its work. */
  checkHealth: () => Promise<void>;
  /** The page at `/docs`. Left out in production. */
  docs?: RequestHandler | undefined;
}

export function createApp({ logger, trustedProxies, api, checkHealth, docs }: AppParts): Express {
  const app = express();
  // Answers hold personal data and depend on who is signed in, so nothing may store them.
  app.disable('etag');
  app.set('trust proxy', trustedProxies);
  app.use(requestLog(logger), helmet(), (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  // For the hosting platform, so it is outside `/api` and not part of the contract.
  app.get('/health', async (_req, res) => {
    await checkHealth();
    res.json({ status: 'ok' });
  });
  app.use('/api', jsonBody, api);
  if (docs) {
    app.use('/docs', docs);
  }
  app.use(unknownRoute);
  app.use(errorHandler(logger));
  return app;
}

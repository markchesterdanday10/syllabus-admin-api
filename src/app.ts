import express, { type Express, type RequestHandler } from 'express';
import helmet from 'helmet';
import type { Logger } from 'pino';
import { errorHandler, unknownRoute } from './http/error-handler.ts';
import { jsonBody } from './http/json-body.ts';
import { requestLog } from './http/request-log.ts';

interface AppParts {
  logger: Logger;
  /** Everything under `/api`. */
  api: RequestHandler;
}

export function createApp({ logger, api }: AppParts): Express {
  const app = express();
  // Answers hold personal data and depend on who is signed in, so nothing may store them.
  app.disable('etag');
  app.use(requestLog(logger), helmet(), (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', jsonBody, api);
  app.use(unknownRoute);
  app.use(errorHandler(logger));
  return app;
}

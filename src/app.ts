import express, { type Express } from 'express';
import helmet from 'helmet';
import type { AppParts } from './app.types.ts';
import { ErrorHandler, unknownRoute } from './http/error-handler.ts';
import { jsonBody } from './http/json-body.ts';
import { RequestLog } from './http/request-log.ts';

export function createApp({ logger, trustedProxies, api, docs }: AppParts): Express {
  const app = express();
  // Answers hold personal data and depend on who is signed in, so nothing may store them.
  app.disable('etag');
  app.set('trust proxy', trustedProxies);
  app.use(new RequestLog(logger).handle, helmet(), (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', jsonBody, api);
  if (docs) {
    app.use('/docs', docs);
  }
  app.use(unknownRoute);
  app.use(new ErrorHandler(logger).handle);
  return app;
}

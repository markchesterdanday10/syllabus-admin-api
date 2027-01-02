import express from 'express';
import helmet from 'helmet';
import type { AppParts } from './app.types.ts';
import { unknownRoute } from './http/error-handler.ts';
import { jsonBody } from './http/json-body.ts';

/** What every request goes through. */
export class App {
  readonly express = express();

  constructor({ requestLog, errorHandler, trustedProxies, api, docs }: AppParts) {
    // Answers hold personal data and depend on who is signed in, so nothing may store them.
    this.express.disable('etag');
    this.express.set('trust proxy', trustedProxies);
    this.express.use(requestLog.handle, helmet(), (_req, res, next) => {
      res.set('Cache-Control', 'no-store');
      next();
    });
    this.express.use('/api', jsonBody, api);
    if (docs) {
      this.express.use('/docs', docs);
    }
    this.express.use(unknownRoute);
    this.express.use(errorHandler.handle);
  }
}

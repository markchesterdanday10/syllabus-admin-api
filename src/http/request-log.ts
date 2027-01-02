import type { RequestHandler } from 'express';
import type { Logger } from 'pino';

/** Logs what was asked and how it went. Never the query, headers or body: they hold user data. */
export class RequestLog {
  readonly #logger: Logger;

  constructor(logger: Logger) {
    this.#logger = logger;
  }

  readonly handle: RequestHandler = (req, res, next) => {
    const start = performance.now();
    const { method, path } = req;
    res.on('close', () => {
      const ms = Math.round(performance.now() - start);
      // The client can leave before the response is complete.
      const status = res.writableFinished ? res.statusCode : 'aborted';
      this.#logger.info({ method, path, status, ms }, 'Request');
    });
    next();
  };
}

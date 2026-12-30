import type { RequestHandler } from 'express';
import type { Logger } from 'pino';

/** Logs what was asked and how it went. Never the query, headers or body: they hold user data. */
export function requestLog(logger: Logger): RequestHandler {
  return (req, res, next) => {
    const start = performance.now();
    const { method, path } = req;
    res.on('close', () => {
      const ms = Math.round(performance.now() - start);
      // The client can leave before the response is complete.
      const status = res.writableFinished ? res.statusCode : 'aborted';
      logger.info({ method, path, status, ms }, 'Request');
    });
    next();
  };
}

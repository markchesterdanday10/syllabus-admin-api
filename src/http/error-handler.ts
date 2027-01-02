import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { Logger } from 'pino';
import { ApiError, internalError, notFound } from '../shared/errors.utils.ts';

export const unknownRoute: RequestHandler = () => {
  throw notFound('Page');
};

/** Answers every failed request with an `ApiErrorBody`, and logs the ones nobody expected. */
export class ErrorHandler {
  readonly #logger: Logger;

  constructor(logger: Logger) {
    this.#logger = logger;
  }

  readonly handle: ErrorRequestHandler = (error: unknown, req, res, next) => {
    let answer = error;
    if (error instanceof URIError) {
      // An address such as `/users/%zz`, which cannot be decoded.
      answer = notFound('Page');
    }
    if (!(answer instanceof ApiError)) {
      this.#logger.error({ err: error, method: req.method, path: req.path }, 'Request failed');
      answer = internalError();
    }
    if (res.headersSent) {
      // Too late for an error body. Express closes the connection, so the client sees a failure.
      next(error);
      return;
    }
    const { status, body, headers } = answer as ApiError;
    res.status(status).set(headers).json(body);
  };
}

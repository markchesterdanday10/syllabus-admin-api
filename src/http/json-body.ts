import express, { type RequestHandler } from 'express';
import { requestTooLarge } from '../shared/errors.utils.ts';

const parseJson: RequestHandler = express.json({ limit: '100kb' });

/**
 * Leaves `req.body` undefined when it is not JSON, instead of failing here. The contract reports
 * a bad body after the sign-in and permission checks, which run later.
 */
export const jsonBody: RequestHandler = (req, res, next) => {
  parseJson(req, res, (error?: unknown) => {
    if (error instanceof Error && 'type' in error && error.type === 'entity.too.large') {
      next(requestTooLarge());
      return;
    }
    if (error) {
      req.body = undefined;
    }
    next();
  });
};

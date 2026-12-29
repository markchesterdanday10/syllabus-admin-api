import { NextFunction, Request, Response } from 'express';

// Based on https://zellwk.com/blog/async-await-express/

export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    return Promise.resolve(handler(req, res, next)).catch(next);
  };
}

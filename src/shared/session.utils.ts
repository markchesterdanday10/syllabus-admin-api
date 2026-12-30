import type { Response } from 'express';
import type { CurrentSession } from './auth.types.ts';
import type { StoredUser } from './users.types.ts';

/** Only for routes behind `requireSession`. */
export function currentSession(res: Response): CurrentSession {
  const { session } = res.locals as { session?: CurrentSession };
  if (!session) {
    throw new Error('This route is not behind requireSession.');
  }
  return session;
}

export const currentUser = (res: Response): StoredUser => currentSession(res).user;

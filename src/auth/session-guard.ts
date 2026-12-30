import type { CookieOptions, NextFunction, Request, RequestHandler, Response } from 'express';
import { forbidden, unauthenticated } from '../http/errors.ts';
import type { Role } from '../models.ts';
import type { StoredUser } from '../users/user.ts';
import type { UsersRepository } from '../users/users.repository.ts';
import type { Sessions } from './sessions.ts';
import { isSameToken, xsrfTokenFor } from './tokens.ts';

/** Both names are part of the contract. Angular looks for the second one by default. */
const SESSION_COOKIE = 'sid';
const XSRF_COOKIE = 'XSRF-TOKEN';
const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

interface CurrentSession {
  id: string;
  user: StoredUser;
}

/** Only for routes behind `requireSession`. */
export function currentSession(res: Response): CurrentSession {
  const { session } = res.locals as { session?: CurrentSession };
  if (!session) {
    throw new Error('This route is not behind requireSession.');
  }
  return session;
}

export const currentUser = (res: Response): StoredUser => currentSession(res).user;

/** Comes before a route's other checks, so other roles do not learn which records exist. */
export function requireRole(...allowed: Role[]) {
  // Generic, so the handlers after it still know the parameters of their address.
  return <Params>(_req: Request<Params>, res: Response, next: NextFunction): void => {
    if (!allowed.includes(currentUser(res).role)) {
      throw forbidden();
    }
    next();
  };
}

export type SessionGuard = ReturnType<typeof sessionGuard>;

/** Connects sessions to cookies. */
export function sessionGuard(sessions: Sessions, users: UsersRepository, production: boolean) {
  // No end date, so the cookies also disappear when the browser closes. `lax` keeps other sites
  // from sending them along with a form or script.
  const base: CookieOptions = { path: '/', sameSite: 'lax', secure: production };

  function setCookies(res: Response, token: string): void {
    res.cookie(SESSION_COOKIE, token, { ...base, httpOnly: true });
    res.cookie(XSRF_COOKIE, xsrfTokenFor(token), base);
  }

  async function endCurrent(req: Request): Promise<void> {
    const token = readCookie(req, SESSION_COOKIE);
    if (token) {
      await sessions.end(token);
    }
  }

  /** Lets a request pass only with a session, and with its XSRF token if it changes data. */
  const requireSession: RequestHandler = async (req, res, next) => {
    const token = readCookie(req, SESSION_COOKIE);
    const session = token ? await sessions.use(token) : null;
    // Read on every request, so a new role or a deleted account counts at once.
    const user = session && (await users.find(session.userId));
    if (!token || !session || !user) {
      throw unauthenticated();
    }
    const sent = req.get('X-XSRF-TOKEN') ?? '';
    if (!SAFE_METHODS.includes(req.method) && !isSameToken(sent, xsrfTokenFor(token))) {
      throw forbidden();
    }
    res.locals.session = { id: session._id, user } satisfies CurrentSession;
    next();
  };

  return {
    requireSession,

    /** Always a new token, so one that someone planted before the login is worth nothing. */
    async start(req: Request, res: Response, userId: string): Promise<void> {
      await endCurrent(req);
      setCookies(res, await sessions.start(userId));
    },

    async end(req: Request, res: Response): Promise<void> {
      await endCurrent(req);
      res.clearCookie(SESSION_COOKIE, { ...base, httpOnly: true });
      res.clearCookie(XSRF_COOKIE, base);
    },
  };
}

function readCookie(req: Request, name: string): string | undefined {
  const prefix = `${name}=`;
  return req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix))
    ?.slice(prefix.length);
}

import type { CookieOptions, NextFunction, Request, RequestHandler, Response } from 'express';
import type { CurrentSession } from '../../shared/auth.types.ts';
import type { Config } from '../../shared/config.types.ts';
import { forbidden, unauthenticated } from '../../shared/errors.utils.ts';
import type { Role } from '../../shared/models.types.ts';
import { currentUser } from '../../shared/session.utils.ts';
import type { UsersStore } from '../../shared/users.types.ts';
import { readCookie } from './cookies.utils.ts';
import type { Sessions } from './sessions.ts';
import { isSameToken, xsrfTokenFor } from './tokens.utils.ts';

/** Both names are part of the contract. Angular looks for the second one by default. */
const SESSION_COOKIE = 'sid';
const XSRF_COOKIE = 'XSRF-TOKEN';
const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

/** Connects sessions to cookies, and decides who may pass. */
export class SessionGuard {
  readonly #sessions: Sessions;
  readonly #users: UsersStore;
  readonly #cookie: CookieOptions;

  constructor(sessions: Sessions, users: UsersStore, { production }: Pick<Config, 'production'>) {
    this.#sessions = sessions;
    this.#users = users;
    // No end date, so the cookies also disappear when the browser closes. `lax` keeps other sites
    // from sending them along with a form or script.
    this.#cookie = { path: '/', sameSite: 'lax', secure: production };
  }

  /** Lets a request pass only with a session, and with its XSRF token if it changes data. */
  readonly requireSession: RequestHandler = async (req, res, next) => {
    const token = readCookie(req, SESSION_COOKIE);
    const session = token ? await this.#sessions.use(token) : null;
    // Read on every request, so a new role or a deleted account counts at once.
    const user = session && (await this.#users.find(session.userId));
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

  /** Comes before a route's other checks, so other roles do not learn which records exist. */
  requireRole(...allowed: Role[]) {
    // Generic, so the handlers after it still know the parameters of their address.
    return <Params>(_req: Request<Params>, res: Response, next: NextFunction): void => {
      if (!allowed.includes(currentUser(res).role)) {
        throw forbidden();
      }
      next();
    };
  }

  /** Always a new token, so one that someone planted before the login is worth nothing. */
  async start(req: Request, res: Response, userId: string): Promise<void> {
    await this.#endCurrent(req);
    const token = await this.#sessions.start(userId);
    res.cookie(SESSION_COOKIE, token, { ...this.#cookie, httpOnly: true });
    res.cookie(XSRF_COOKIE, xsrfTokenFor(token), this.#cookie);
  }

  async end(req: Request, res: Response): Promise<void> {
    await this.#endCurrent(req);
    res.clearCookie(SESSION_COOKIE, { ...this.#cookie, httpOnly: true });
    res.clearCookie(XSRF_COOKIE, this.#cookie);
  }

  async #endCurrent(req: Request): Promise<void> {
    const token = readCookie(req, SESSION_COOKIE);
    if (token) {
      await this.#sessions.end(token);
    }
  }
}

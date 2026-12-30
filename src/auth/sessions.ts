import type { SessionRecord } from '../db/records.ts';
import type { SessionsRepository } from './sessions.repository.ts';
import { hashToken, newToken } from './tokens.ts';

const MINUTE = 60_000;
/** Without a request, for people who walk away from a shared computer. */
const IDLE_LIMIT = 2 * 60 * MINUTE;
const TOTAL_LIMIT = 12 * 60 * MINUTE;

export type Sessions = ReturnType<typeof sessionService>;

export function sessionService(repository: SessionsRepository) {
  return {
    /** Returns the token for the cookie. Only its hash is stored. */
    async start(userId: string): Promise<string> {
      const token = newToken();
      const createdAt = new Date();
      await repository.insert({
        _id: hashToken(token),
        userId,
        createdAt,
        expiresAt: new Date(createdAt.getTime() + IDLE_LIMIT),
      });
      return token;
    },

    /** Finds the session and keeps it going, or returns null if it has ended. */
    async use(token: string): Promise<SessionRecord | null> {
      const session = await repository.findCurrent(hashToken(token));
      if (!session) {
        return null;
      }
      const expiresAt = Math.min(
        Date.now() + IDLE_LIMIT,
        session.createdAt.getTime() + TOTAL_LIMIT,
      );
      // Saves a write on almost every request, for a session that may end a minute early.
      if (expiresAt - session.expiresAt.getTime() > MINUTE) {
        await repository.extend(session._id, new Date(expiresAt));
      }
      return session;
    },

    end: (token: string): Promise<void> => repository.remove(hashToken(token)),

    /** `exceptId` keeps one session, usually the one that made the request. */
    endAllOf: (userId: string, exceptId?: string): Promise<void> =>
      repository.removeAllOf(userId, exceptId),
  };
}

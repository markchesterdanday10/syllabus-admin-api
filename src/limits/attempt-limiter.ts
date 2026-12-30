import { createHash } from 'node:crypto';
import { tooManyRequests } from '../http/errors.ts';
import type { AttemptsRepository } from './attempts.repository.ts';

interface AttemptRule {
  /** How many attempts are allowed before the wait. */
  limit: number;
  waitMinutes: number;
}

/**
 * The limits per network are high, because a whole campus can share one address. They slow down
 * trying one password on many accounts, which the limits per account do not notice.
 */
const RULES = {
  'login:email': { limit: 5, waitMinutes: 15 },
  'login:network': { limit: 100, waitMinutes: 15 },
  /** Where a signed-in user confirms their password. */
  'confirm:user': { limit: 5, waitMinutes: 15 },
  'signup:network': { limit: 50, waitMinutes: 60 },
  'reset:email': { limit: 3, waitMinutes: 60 },
  'reset:network': { limit: 50, waitMinutes: 60 },
} satisfies Record<string, AttemptRule>;

export type RuleName = keyof typeof RULES;
export type AttemptLimiter = ReturnType<typeof attemptLimiter>;

export function attemptLimiter(attempts: AttemptsRepository) {
  // Hashed, because `who` can be any text of any length that someone typed as their email.
  const keyOf = (rule: RuleName, who: string) =>
    `${rule}:${createHash('sha256').update(who).digest('base64url')}`;

  return {
    /** Counts an attempt before it is made, or throws a 429. */
    async count(rule: RuleName, who: string): Promise<void> {
      const { limit, waitMinutes } = RULES[rule];
      const { count, msLeft } = await attempts.add(keyOf(rule, who), limit, waitMinutes * 60_000);
      if (count > limit) {
        throw tooManyRequests(Math.max(1, Math.ceil(msLeft / 1000)));
      }
    },

    /** Takes back one attempt that turned out fine. */
    uncount: (rule: RuleName, who: string): Promise<void> => attempts.subtract(keyOf(rule, who)),

    /** Forgets every attempt. */
    clear: (rule: RuleName, who: string): Promise<void> => attempts.remove(keyOf(rule, who)),
  };
}

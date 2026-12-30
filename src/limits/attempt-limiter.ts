import { createHash } from 'node:crypto';
import { tooManyRequests } from '../http/errors.ts';
import { ATTEMPT_RULES } from './attempt-rules.ts';
import type { AttemptsRepository, RuleName } from './limits.types.ts';

export function attemptLimiter(attempts: AttemptsRepository) {
  // Hashed, because `who` can be any text of any length that someone typed as their email.
  const keyOf = (rule: RuleName, who: string) =>
    `${rule}:${createHash('sha256').update(who).digest('base64url')}`;

  return {
    /** Counts an attempt before it is made, or throws a 429. */
    async count(rule: RuleName, who: string): Promise<void> {
      const { limit, waitMinutes } = ATTEMPT_RULES[rule];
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

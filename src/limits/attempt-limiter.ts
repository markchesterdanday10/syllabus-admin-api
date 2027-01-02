import { tooManyRequests } from '../shared/errors.utils.ts';
import { ATTEMPT_RULES } from './attempt-rules.ts';
import type { AttemptsStore, RuleName } from './limits.types.ts';
import { attemptKey } from './limits.utils.ts';

export class AttemptLimiter {
  readonly #attempts: AttemptsStore;

  constructor(attempts: AttemptsStore) {
    this.#attempts = attempts;
  }

  /** Counts an attempt before it is made, or throws a 429. */
  async count(rule: RuleName, who: string): Promise<void> {
    const { limit, waitMinutes } = ATTEMPT_RULES[rule];
    const { count, msLeft } = await this.#attempts.add(
      attemptKey(rule, who),
      limit,
      waitMinutes * 60_000,
    );
    if (count > limit) {
      throw tooManyRequests(Math.max(1, Math.ceil(msLeft / 1000)));
    }
  }

  /** Takes back one attempt that turned out fine. */
  uncount(rule: RuleName, who: string): Promise<void> {
    return this.#attempts.subtract(attemptKey(rule, who));
  }

  /** Forgets every attempt. */
  clear(rule: RuleName, who: string): Promise<void> {
    return this.#attempts.remove(attemptKey(rule, who));
  }
}

import type { ATTEMPT_RULES } from './attempt-rules.ts';

export interface AttemptRule {
  /** How many attempts are allowed before the wait. */
  limit: number;
  waitMinutes: number;
}

export type RuleName = keyof typeof ATTEMPT_RULES;

export interface AttemptCount {
  count: number;
  /** Until the count starts again. */
  msLeft: number;
}

export interface AttemptsStore {
  /**
   * Counts one attempt and returns the new total. The count starts again once its time has passed,
   * and reaching `limit` starts a full new wait. Attempts at the same moment must all count.
   */
  add(key: string, limit: number, waitMs: number): Promise<AttemptCount>;
  subtract(key: string): Promise<void>;
  remove(key: string): Promise<void>;
}

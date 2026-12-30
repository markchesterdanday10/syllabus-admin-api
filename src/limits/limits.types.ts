import type { ATTEMPT_RULES } from './attempt-rules.ts';
import type { attemptsRepository } from './attempts.repository.ts';

export interface AttemptRule {
  /** How many attempts are allowed before the wait. */
  limit: number;
  waitMinutes: number;
}

export type RuleName = keyof typeof ATTEMPT_RULES;

export type AttemptsRepository = ReturnType<typeof attemptsRepository>;

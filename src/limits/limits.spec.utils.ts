import type { Database } from '../shared/database.types.ts';
import type { AttemptLimiter } from '../shared/limits.types.ts';

/** One failed login. */
export const attempt = (limiter: AttemptLimiter, who = 'a@example.com') =>
  limiter.count('login:email', who);

export async function attempts(limiter: AttemptLimiter, count: number): Promise<void> {
  for (let done = 0; done < count; done++) {
    await attempt(limiter);
  }
}

/** Moves every wait to an earlier time, instead of really waiting. */
export async function passTime({ collections }: Database, minutes: number): Promise<void> {
  await collections.attempts.updateMany({}, [
    { $set: { expiresAt: { $subtract: ['$expiresAt', minutes * 60_000] } } },
  ]);
}

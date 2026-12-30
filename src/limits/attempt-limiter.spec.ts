import { beforeEach, describe, expect, it } from 'vitest';
import type { AttemptLimiter } from '../shared/limits.types.ts';
import { useDatabase } from '../testing/database.ts';
import { attemptLimiter } from './attempt-limiter.ts';
import { attemptsRepository } from './attempts.repository.ts';

const database = useDatabase();
let limiter: AttemptLimiter;

beforeEach(() => {
  limiter = attemptLimiter(attemptsRepository(database()));
});

const attempt = (who = 'a@example.com') => limiter.count('login:email', who);
async function attempts(count: number): Promise<void> {
  for (let done = 0; done < count; done++) {
    await attempt();
  }
}
/** Moves every wait to an earlier time, instead of really waiting. */
async function pass(minutes: number): Promise<void> {
  const { attempts } = database().collections;
  await attempts.updateMany({}, [
    { $set: { expiresAt: { $subtract: ['$expiresAt', minutes * 60_000] } } },
  ]);
}

describe('attemptLimiter', () => {
  it('refuses the attempt after the last allowed one, and says how long to wait', async () => {
    await attempts(5);
    await expect(attempt()).rejects.toMatchObject({
      status: 429,
      body: { code: 'too-many-requests', message: 'Too many attempts. Try again in 15 minutes.' },
    });
  });

  it('counts each person and each rule separately', async () => {
    await attempts(5);
    await expect(attempt('b@example.com')).resolves.toBeUndefined();
    await expect(limiter.count('reset:email', 'a@example.com')).resolves.toBeUndefined();
  });

  it('starts the wait at the last allowed attempt, and trying again does not extend it', async () => {
    await attempts(4);
    await pass(14);
    await attempts(1);
    await pass(14);
    await expect(attempt()).rejects.toMatchObject({
      body: { message: 'Too many attempts. Try again in 1 minute.' },
    });
    await pass(1);
    await attempts(5);
    await expect(attempt()).rejects.toMatchObject({ status: 429 });
  });

  it('forgets a few attempts after the time has passed', async () => {
    await attempts(4);
    await pass(15);
    await attempts(5);
  });

  it('can take back one attempt or all of them', async () => {
    await attempts(5);
    await limiter.uncount('login:email', 'a@example.com');
    await attempts(1);
    await expect(attempt()).rejects.toMatchObject({ status: 429 });
    await limiter.clear('login:email', 'a@example.com');
    await attempts(5);
  });

  it('allows no extra attempts when many arrive at the same moment', async () => {
    const results = await Promise.allSettled(Array.from({ length: 40 }, () => attempt()));
    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(5);
    for (const result of results) {
      if (result.status === 'rejected') {
        expect(result.reason).toMatchObject({ status: 429 });
      }
    }
  });

  it('does not store who made the attempt', async () => {
    await attempt();
    const [record] = await database().collections.attempts.find().toArray();
    expect(JSON.stringify(record)).not.toContain('example.com');
  });
});

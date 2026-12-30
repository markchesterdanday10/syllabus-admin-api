import { beforeEach, describe, expect, it } from 'vitest';
import type { AttemptLimiter } from '../shared/limits.types.ts';
import { useDatabase } from '../testing/database.utils.ts';
import { attemptLimiter } from './attempt-limiter.ts';
import { attemptsRepository } from './attempts.repository.ts';
import { attempt, attempts, passTime } from './limits.spec.utils.ts';

const database = useDatabase();
let limiter: AttemptLimiter;

beforeEach(() => {
  limiter = attemptLimiter(attemptsRepository(database()));
});

describe('attemptLimiter', () => {
  it('refuses the attempt after the last allowed one, and says how long to wait', async () => {
    await attempts(limiter, 5);
    await expect(attempt(limiter)).rejects.toMatchObject({
      status: 429,
      body: { code: 'too-many-requests', message: 'Too many attempts. Try again in 15 minutes.' },
    });
  });

  it('counts each person and each rule separately', async () => {
    await attempts(limiter, 5);
    await expect(attempt(limiter, 'b@example.com')).resolves.toBeUndefined();
    await expect(limiter.count('reset:email', 'a@example.com')).resolves.toBeUndefined();
  });

  it('starts the wait at the last allowed attempt, and trying again does not extend it', async () => {
    await attempts(limiter, 4);
    await passTime(database(), 14);
    await attempts(limiter, 1);
    await passTime(database(), 14);
    await expect(attempt(limiter)).rejects.toMatchObject({
      body: { message: 'Too many attempts. Try again in 1 minute.' },
    });
    await passTime(database(), 1);
    await attempts(limiter, 5);
    await expect(attempt(limiter)).rejects.toMatchObject({ status: 429 });
  });

  it('forgets a few attempts after the time has passed', async () => {
    await attempts(limiter, 4);
    await passTime(database(), 15);
    await attempts(limiter, 5);
  });

  it('can take back one attempt or all of them', async () => {
    await attempts(limiter, 5);
    await limiter.uncount('login:email', 'a@example.com');
    await attempts(limiter, 1);
    await expect(attempt(limiter)).rejects.toMatchObject({ status: 429 });
    await limiter.clear('login:email', 'a@example.com');
    await attempts(limiter, 5);
  });

  it('allows no extra attempts when many arrive at the same moment', async () => {
    const results = await Promise.allSettled(Array.from({ length: 40 }, () => attempt(limiter)));
    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(5);
    for (const result of results) {
      if (result.status === 'rejected') {
        expect(result.reason).toMatchObject({ status: 429 });
      }
    }
  });

  it('does not store who made the attempt', async () => {
    await attempt(limiter);
    const [record] = await database().collections.attempts.find().toArray();
    expect(JSON.stringify(record)).not.toContain('example.com');
  });
});

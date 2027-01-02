import type { Collections, Database } from '../shared/database.types.ts';
import type { AttemptCount, AttemptsStore } from './limits.types.ts';

export class AttemptsRepository implements AttemptsStore {
  readonly #attempts: Collections['attempts'];

  constructor({ collections }: Database) {
    this.#attempts = collections.attempts;
  }

  /** This is one step in the database, so attempts at the same moment cannot slip past each other. */
  async add(key: string, limit: number, waitMs: number): Promise<AttemptCount> {
    const now = new Date();
    const waitUntil = new Date(now.getTime() + waitMs);
    const expired = { $lte: [{ $ifNull: ['$expiresAt', now] }, now] };
    const record = await this.#attempts.findOneAndUpdate(
      { _id: key },
      [
        {
          $set: {
            count: { $cond: [expired, 1, { $add: ['$count', 1] }] },
            expiresAt: { $cond: [expired, waitUntil, '$expiresAt'] },
          },
        },
        { $set: { expiresAt: { $cond: [{ $eq: ['$count', limit] }, waitUntil, '$expiresAt'] } } },
      ],
      { upsert: true, returnDocument: 'after' },
    );
    if (!record) {
      throw new Error('The database did not return the attempt it counted.');
    }
    return { count: record.count, msLeft: record.expiresAt.getTime() - now.getTime() };
  }

  async subtract(key: string): Promise<void> {
    await this.#attempts.updateOne({ _id: key, count: { $gt: 0 } }, { $inc: { count: -1 } });
  }

  async remove(key: string): Promise<void> {
    await this.#attempts.deleteOne({ _id: key });
  }
}

import type { Database } from '../db/database.ts';

export type AttemptsRepository = ReturnType<typeof attemptsRepository>;

export function attemptsRepository({ collections: { attempts } }: Database) {
  return {
    /**
     * Counts one attempt and returns the new total. The count starts again once `expiresAt` has
     * passed, and reaching `limit` starts a full new wait. This is one step in the database, so
     * attempts at the same moment cannot slip past each other.
     */
    async add(key: string, limit: number, waitMs: number) {
      const now = new Date();
      const waitUntil = new Date(now.getTime() + waitMs);
      const expired = { $lte: [{ $ifNull: ['$expiresAt', now] }, now] };
      const record = await attempts.findOneAndUpdate(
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
    },

    async subtract(key: string): Promise<void> {
      await attempts.updateOne({ _id: key, count: { $gt: 0 } }, { $inc: { count: -1 } });
    },

    async remove(key: string): Promise<void> {
      await attempts.deleteOne({ _id: key });
    },
  };
}

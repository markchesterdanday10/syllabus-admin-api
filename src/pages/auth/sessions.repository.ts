import type { Database } from '../../shared/database.types.ts';
import type { SessionRecord } from '../../shared/records.types.ts';

export function sessionsRepository({ collections: { sessions } }: Database) {
  return {
    async insert(session: SessionRecord): Promise<void> {
      await sessions.insertOne(session);
    },

    /** Checks the time as well, because expired records are not deleted at once. */
    findCurrent: (id: string): Promise<SessionRecord | null> =>
      sessions.findOne({ _id: id, expiresAt: { $gt: new Date() } }),

    async extend(id: string, expiresAt: Date): Promise<void> {
      await sessions.updateOne({ _id: id }, { $max: { expiresAt } });
    },

    async remove(id: string): Promise<void> {
      await sessions.deleteOne({ _id: id });
    },

    async removeAllOf(userId: string, exceptId?: string): Promise<void> {
      await sessions.deleteMany({
        userId,
        ...(exceptId !== undefined && { _id: { $ne: exceptId } }),
      });
    },
  };
}

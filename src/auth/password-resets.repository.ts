import type { Database } from '../db/database.ts';
import type { PasswordResetRecord } from '../db/records.ts';

export type PasswordResetsRepository = ReturnType<typeof passwordResetsRepository>;

export function passwordResetsRepository({ collections: { passwordResets } }: Database) {
  return {
    async insert(reset: PasswordResetRecord): Promise<void> {
      await passwordResets.insertOne(reset);
    },

    /** Removes and returns the reset in one step, so that a link works only once. */
    take: (id: string): Promise<PasswordResetRecord | null> =>
      passwordResets.findOneAndDelete({ _id: id, expiresAt: { $gt: new Date() } }),

    async removeAllOf(userId: string): Promise<void> {
      await passwordResets.deleteMany({ userId });
    },
  };
}

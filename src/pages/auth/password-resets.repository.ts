import type { PasswordResetsStore } from '../../shared/auth.types.ts';
import type { Collections, Database } from '../../shared/database.types.ts';
import type { PasswordResetRecord } from '../../shared/records.types.ts';

export class PasswordResetsRepository implements PasswordResetsStore {
  readonly #passwordResets: Collections['passwordResets'];

  constructor({ collections }: Database) {
    this.#passwordResets = collections.passwordResets;
  }

  async insert(reset: PasswordResetRecord): Promise<void> {
    await this.#passwordResets.insertOne(reset);
  }

  take(id: string): Promise<PasswordResetRecord | null> {
    return this.#passwordResets.findOneAndDelete({ _id: id, expiresAt: { $gt: new Date() } });
  }

  async removeAllOf(userId: string): Promise<void> {
    await this.#passwordResets.deleteMany({ userId });
  }
}

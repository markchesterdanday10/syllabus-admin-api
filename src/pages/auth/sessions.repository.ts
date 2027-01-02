import type { Collections, Database } from '../../shared/database.types.ts';
import type { SessionRecord } from '../../shared/records.types.ts';
import type { SessionsStore } from './auth.types.ts';

export class SessionsRepository implements SessionsStore {
  readonly #sessions: Collections['sessions'];

  constructor({ collections }: Database) {
    this.#sessions = collections.sessions;
  }

  async insert(session: SessionRecord): Promise<void> {
    await this.#sessions.insertOne(session);
  }

  /** Checks the time as well, because expired records are not deleted at once. */
  findCurrent(id: string): Promise<SessionRecord | null> {
    return this.#sessions.findOne({ _id: id, expiresAt: { $gt: new Date() } });
  }

  async extend(id: string, expiresAt: Date): Promise<void> {
    await this.#sessions.updateOne({ _id: id }, { $max: { expiresAt } });
  }

  async remove(id: string): Promise<void> {
    await this.#sessions.deleteOne({ _id: id });
  }

  async removeAllOf(userId: string, exceptId?: string): Promise<void> {
    await this.#sessions.deleteMany({
      userId,
      ...(exceptId !== undefined && { _id: { $ne: exceptId } }),
    });
  }
}

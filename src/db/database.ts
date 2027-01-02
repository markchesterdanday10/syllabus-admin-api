import { type ClientSession, MongoClient } from 'mongodb';
import type { Collections, Database } from '../shared/database.types.ts';
import type { LockName } from '../shared/records.types.ts';
import { createIndexes } from './db.utils.ts';
import { LOCK_NAMES } from './lock-names.ts';

export class MongoDatabase implements Database {
  readonly collections: Collections;
  readonly #client: MongoClient;

  private constructor(client: MongoClient) {
    this.#client = client;
    const db = client.db();
    this.collections = {
      users: db.collection('users'),
      formerUsers: db.collection('formerUsers'),
      subjects: db.collection('subjects'),
      schoolYears: db.collection('schoolYears'),
      syllabi: db.collection('syllabi'),
      syllabusVersions: db.collection('syllabusVersions'),
      comments: db.collection('comments'),
      notifications: db.collection('notifications'),
      sessions: db.collection('sessions'),
      passwordResets: db.collection('passwordResets'),
      attempts: db.collection('attempts'),
      locks: db.collection('locks'),
    };
  }

  /** Connects and prepares the indexes. The database's name is part of `uri`. */
  static async connect(uri: string): Promise<MongoDatabase> {
    const client = new MongoClient(uri, {
      // The default of 30 seconds leaves a server that cannot start looking as if it hangs.
      serverSelectionTimeoutMS: 5000,
      ignoreUndefined: true,
    });
    const database = new MongoDatabase(client);
    const { locks } = database.collections;
    try {
      await client.connect();
      await createIndexes(database.collections);
      await Promise.all(
        LOCK_NAMES.map((_id) =>
          locks.updateOne({ _id }, { $setOnInsert: { uses: 0 } }, { upsert: true }),
        ),
      );
    } catch (error) {
      await client.close();
      throw error;
    }
    return database;
  }

  transaction<T>(work: (session: ClientSession) => Promise<T>): Promise<T> {
    return this.#client.withSession((session) => session.withTransaction(work));
  }

  async lock(name: LockName, session: ClientSession): Promise<void> {
    await this.collections.locks.updateOne({ _id: name }, { $inc: { uses: 1 } }, { session });
  }

  close(): Promise<void> {
    return this.#client.close();
  }
}

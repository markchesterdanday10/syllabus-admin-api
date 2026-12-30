import { MongoClient } from 'mongodb';
import type { Collections, Database } from '../shared/database.types.ts';
import { createIndexes } from './db.utils.ts';
import { LOCK_NAMES } from './lock-names.ts';

/** Connects and prepares the indexes. The database's name is part of `uri`. */
export async function connectDatabase(uri: string): Promise<Database> {
  const client = new MongoClient(uri, {
    // The default of 30 seconds leaves a server that cannot start looking as if it hangs.
    serverSelectionTimeoutMS: 5000,
    ignoreUndefined: true,
  });
  const db = client.db();
  const collections: Collections = {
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
  try {
    await client.connect();
    await createIndexes(collections);
    await Promise.all(
      LOCK_NAMES.map((_id) =>
        collections.locks.updateOne({ _id }, { $setOnInsert: { uses: 0 } }, { upsert: true }),
      ),
    );
  } catch (error) {
    await client.close();
    throw error;
  }
  return {
    collections,
    transaction: (work) => client.withSession((session) => session.withTransaction(work)),
    lock: async (_id, session) => {
      await collections.locks.updateOne({ _id }, { $inc: { uses: 1 } }, { session });
    },
    ping: async () => {
      await db.command({ ping: 1 });
    },
    close: () => client.close(),
  };
}

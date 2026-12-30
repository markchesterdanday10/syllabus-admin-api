import { MongoClient, type ClientSession, type Collection } from 'mongodb';
import {
  LOCK_NAMES,
  type AttemptRecord,
  type CommentRecord,
  type FormerUserRecord,
  type LockName,
  type LockRecord,
  type NotificationRecord,
  type PasswordResetRecord,
  type SchoolYearRecord,
  type SessionRecord,
  type SubjectRecord,
  type SyllabusRecord,
  type SyllabusVersionRecord,
  type UserRecord,
} from './records.ts';

export interface Collections {
  users: Collection<UserRecord>;
  formerUsers: Collection<FormerUserRecord>;
  subjects: Collection<SubjectRecord>;
  schoolYears: Collection<SchoolYearRecord>;
  syllabi: Collection<SyllabusRecord>;
  syllabusVersions: Collection<SyllabusVersionRecord>;
  comments: Collection<CommentRecord>;
  notifications: Collection<NotificationRecord>;
  sessions: Collection<SessionRecord>;
  passwordResets: Collection<PasswordResetRecord>;
  attempts: Collection<AttemptRecord>;
  locks: Collection<LockRecord>;
}

export interface Database {
  collections: Collections;
  /**
   * Saves everything that `work` does, or nothing if it throws. Pass `session` to every call in it,
   * one at a time. It runs again after a conflict with another transaction.
   */
  transaction: <T>(work: (session: ClientSession) => Promise<T>) => Promise<T>;
  /**
   * Makes other transactions that take the same lock wait until this one ends. Take it before
   * reading, or what was read can change before the transaction saves.
   */
  lock: (name: LockName, session: ClientSession) => Promise<void>;
  /** Fails when the database cannot answer. */
  ping: () => Promise<void>;
  close: () => Promise<void>;
}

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

/** Does nothing for indexes that exist. The unique ones are what prevents duplicates. */
async function createIndexes(collections: Collections): Promise<void> {
  // The database deletes these records itself, at most a minute or so after they expire.
  const expire = { key: { expiresAt: 1 }, expireAfterSeconds: 0 } as const;
  await Promise.all([
    collections.users.createIndexes([
      { key: { email: 1 }, unique: true },
      { key: { employeeId: 1 }, unique: true },
    ]),
    collections.subjects.createIndexes([
      // Strength 2 ignores case, so "web 101" and "WEB 101" are the same course.
      { key: { courseCode: 1 }, unique: true, collation: { locale: 'en', strength: 2 } },
    ]),
    collections.schoolYears.createIndexes([{ key: { title: 1 }, unique: true }]),
    collections.syllabi.createIndexes([
      { key: { authorId: 1 } },
      { key: { subjectId: 1 } },
      { key: { schoolYearId: 1 } },
      { key: { updatedAt: -1 } },
    ]),
    collections.syllabusVersions.createIndexes([
      { key: { syllabusId: 1, version: -1 }, unique: true },
    ]),
    collections.comments.createIndexes([{ key: { syllabusId: 1, createdAt: -1 } }]),
    collections.notifications.createIndexes([
      { key: { userId: 1, createdAt: -1 } },
      { key: { syllabusId: 1 } },
    ]),
    collections.sessions.createIndexes([{ key: { userId: 1 } }, expire]),
    collections.passwordResets.createIndexes([{ key: { userId: 1 } }, expire]),
    collections.attempts.createIndexes([expire]),
  ]);
}

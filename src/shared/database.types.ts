import type { ClientSession, Collection, Document, Filter } from 'mongodb';
import type {
  AttemptRecord,
  CommentRecord,
  FormerUserRecord,
  LockName,
  LockRecord,
  NotificationRecord,
  PasswordResetRecord,
  SchoolYearRecord,
  SessionRecord,
  SubjectRecord,
  SyllabusRecord,
  SyllabusVersionRecord,
  UserRecord,
} from './records.types.ts';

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

export interface PageSource<T> {
  /** Which records the list is about. A field that is undefined does not limit it. */
  filter: Filter<T>;
  /** The fields that may contain the search text. */
  searchIn: string[];
  /** Steps before searching and sorting, such as adding fields from another collection. */
  prepare?: Document[];
}

export interface FoundPage<T> {
  records: T[];
  /** Matching records across all pages. */
  total: number;
}

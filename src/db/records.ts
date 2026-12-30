import type {
  Department,
  NotificationType,
  Role,
  SchoolYearStatus,
  SyllabusStatus,
} from '../models.ts';

/**
 * What the database stores. IDs are UUIDs kept as text, so records can move to another kind of
 * database without changing.
 */

export interface UserRecord {
  _id: string;
  employeeId: string;
  name: string;
  /** Lowercase. */
  email: string;
  department: Department;
  role: Role;
  /** Must never be part of a response. */
  passwordHash: string;
  createdAt: Date;
}

/** What is left of a deleted account, because its syllabi and comments still name the person. */
export type FormerUserRecord = Pick<UserRecord, '_id' | 'name' | 'department'>;

export interface SubjectRecord {
  _id: string;
  courseCode: string;
  title: string;
  description: string;
  creditUnits: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface SchoolYearRecord {
  _id: string;
  title: string;
  /** Calendar date, `YYYY-MM-DD`. */
  startDate: string;
  /** Calendar date, `YYYY-MM-DD`. */
  endDate: string;
  status: SchoolYearStatus;
  createdAt: Date;
}

/** Only a description of the file. Storing files comes later. */
export interface SyllabusFile {
  name: string;
  mimeType: string;
  sizeBytes: number;
}

export interface SyllabusRecord {
  _id: string;
  title: string;
  description: string;
  status: SyllabusStatus;
  authorId: string;
  subjectId: string;
  schoolYearId: string;
  file: SyllabusFile | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * The subject and school year are copied rather than referenced, so a subject that only past
 * versions mention can still be deleted.
 */
export interface SyllabusVersionRecord {
  _id: string;
  syllabusId: string;
  title: string;
  description: string;
  status: SyllabusStatus;
  subject: { id: string; courseCode: string; title: string };
  schoolYear: { id: string; title: string };
  file: SyllabusFile | null;
  version: number;
  replacedById: string;
  replacedAt: Date;
}

export interface CommentRecord {
  _id: string;
  syllabusId: string;
  authorId: string;
  body: string;
  createdAt: Date;
}

export interface NotificationRecord {
  _id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  syllabusId: string;
  read: boolean;
  createdAt: Date;
}

/** How often something was tried, such as logging in with one email. */
export interface AttemptRecord {
  /** The rule and a hash of who it counts. */
  _id: string;
  count: number;
  expiresAt: Date;
}

export interface SessionRecord {
  /** A hash of the token in the cookie. */
  _id: string;
  userId: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface PasswordResetRecord {
  /** A hash of the token in the link. */
  _id: string;
  userId: string;
  expiresAt: Date;
}

/**
 * What a transaction can lock: how many administrators there are, and which subjects and school
 * years the syllabi use.
 */
export const LOCK_NAMES = ['administrators', 'syllabus-references'] as const;
export type LockName = (typeof LOCK_NAMES)[number];

/** Changed by transactions that must not run at the same time, so that one of them waits. */
export interface LockRecord {
  _id: LockName;
  uses: number;
}

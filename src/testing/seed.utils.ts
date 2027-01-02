import { SYLLABUS_STATUS_LABELS } from '../models.ts';
import type { Database } from '../shared/database.types.ts';
import { hashPassword } from '../shared/password.utils.ts';
import type {
  CommentRecord,
  NotificationRecord,
  SchoolYearRecord,
  SubjectRecord,
  SyllabusRecord,
  SyllabusVersionRecord,
  UserRecord,
} from '../shared/records.types.ts';
import { emptyDatabase } from './empty-database.utils.ts';
import {
  COMMENTS,
  REVIEW,
  REVISE,
  SCHOOL_YEARS,
  SEED_PASSWORD,
  SUBJECTS,
  SYLLABI,
  USERS,
} from './seed-data.ts';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Fixed dates counted from 1 June 2026, so the seed is always the same. */
function day(offset: number, hour = 9): Date {
  return new Date(Date.UTC(2026, 5, 1, hour) + offset * DAY_MS);
}

const id = (prefix: string, number: number) => `${prefix}-${String(number).padStart(2, '0')}`;

/** Rows refer to each other by position, starting at 1. */
function nth<T>(records: T[], number: number): T {
  const record = records[number - 1];
  if (record === undefined) {
    throw new Error(`The seed has no record ${number} in this list.`);
  }
  return record;
}

function createSeed(passwordHash: string) {
  const users = USERS.map(([name, emailName, department, role], index): UserRecord => ({
    _id: id('user', index + 1),
    employeeId: `EMP-${String(index + 1).padStart(4, '0')}`,
    name,
    email: `${emailName}@example.com`,
    department,
    role,
    passwordHash,
    createdAt: day(index - 700),
  }));

  const subjects = SUBJECTS.map(
    ([courseCode, title, creditUnits, description], index): SubjectRecord => ({
      _id: id('subject', index + 1),
      courseCode,
      title,
      description,
      creditUnits,
      createdAt: day(index - 690),
      updatedAt: day(index - 690),
    }),
  );

  const schoolYears = SCHOOL_YEARS.map((year, index): SchoolYearRecord => ({
    ...year,
    _id: id('school-year', index + 1),
    title: `SY ${year.startDate.slice(0, 4)}-${year.endDate.slice(0, 4)}`,
    createdAt: day(index - 680),
  }));

  const syllabi: SyllabusRecord[] = [];
  const syllabusVersions: SyllabusVersionRecord[] = [];
  const notifications: NotificationRecord[] = [];

  SYLLABI.forEach(
    ([author, subjectNumber, yearNumber, label, status, pastVersions, pdf], index) => {
      const number = index + 1;
      const subject = nth(subjects, subjectNumber);
      const schoolYear = nth(schoolYears, yearNumber);
      const authorId = id('user', author);
      // Two years ago, last year and this year, in the order of the rows.
      const created = (yearNumber - 3) * 365 + number;
      const updatedAt = day(created + pastVersions * 5 + 20, 14);
      const syllabus: SyllabusRecord = {
        _id: id('syllabus', number),
        title: `${subject.title}: ${label}`,
        description: `Weekly topics, activities and grading for ${subject.title}, ${schoolYear.title}.`,
        status,
        authorId,
        subjectId: subject._id,
        schoolYearId: schoolYear._id,
        file: pdf ? { name: pdf[0], mimeType: 'application/pdf', sizeBytes: pdf[1] } : null,
        version: pastVersions + 1,
        createdAt: day(created),
        updatedAt,
      };
      syllabi.push(syllabus);

      for (let version = 1; version <= pastVersions; version++) {
        syllabusVersions.push({
          _id: `${syllabus._id}-version-${version}`,
          syllabusId: syllabus._id,
          title: `${syllabus.title} (draft ${version})`,
          description: `Draft ${version}. ${syllabus.description}`,
          status: REVISE,
          subject: { id: subject._id, courseCode: subject.courseCode, title: subject.title },
          schoolYear: { id: schoolYear._id, title: schoolYear.title },
          file: syllabus.file,
          version,
          replacedById: authorId,
          replacedAt: day(created + version * 5),
        });
      }

      if (status !== REVIEW) {
        const statusLabel = SYLLABUS_STATUS_LABELS[status];
        notifications.push({
          _id: id('notification', notifications.length + 1),
          userId: authorId,
          type: 'syllabus-status-changed',
          title: `Syllabus status: ${statusLabel}`,
          message: `Alex Rivera changed the status of "${syllabus.title}" to ${statusLabel}.`,
          syllabusId: syllabus._id,
          // Only this school year's notifications are still unread.
          read: yearNumber < 3,
          createdAt: updatedAt,
        });
      }
    },
  );

  const comments = COMMENTS.map(([syllabusNumber, author, body], index): CommentRecord => {
    const syllabus = nth(syllabi, syllabusNumber);
    return {
      _id: id('comment', index + 1),
      syllabusId: syllabus._id,
      authorId: id('user', author),
      body,
      createdAt: new Date(syllabus.updatedAt.getTime() + (index + 1) * 60 * 60 * 1000),
    };
  });

  return { users, subjects, schoolYears, syllabi, syllabusVersions, comments, notifications };
}

/** Not in the mock's seed, because these emails come from the settings. */
function createSuperAdmins(emails: string[], passwordHash: string): UserRecord[] {
  return emails.map((email, index) => ({
    _id: id('super-admin', index + 1),
    employeeId: `SUPER-${String(index + 1).padStart(4, '0')}`,
    name: 'Super Admin',
    email,
    department: 'wmad',
    role: 'administrator',
    passwordHash,
    createdAt: day(-701),
  }));
}

// Hashing is slow on purpose, and specs seed before every test.
let seedPasswordHash: Promise<string> | undefined;

/** Replaces everything in the database with the seed, and adds an account for each super admin. */
export async function seedDatabase(
  { collections }: Pick<Database, 'collections'>,
  superAdmins: string[] = [],
): Promise<void> {
  seedPasswordHash ??= hashPassword(SEED_PASSWORD);
  const passwordHash = await seedPasswordHash;
  const seed = createSeed(passwordHash);
  const seeded = new Set(seed.users.map(({ email }) => email));
  const added = superAdmins.filter((email) => !seeded.has(email));
  await emptyDatabase(collections);
  await Promise.all([
    collections.users.insertMany([...seed.users, ...createSuperAdmins(added, passwordHash)]),
    collections.subjects.insertMany(seed.subjects),
    collections.schoolYears.insertMany(seed.schoolYears),
    collections.syllabi.insertMany(seed.syllabi),
    collections.syllabusVersions.insertMany(seed.syllabusVersions),
    collections.comments.insertMany(seed.comments),
    collections.notifications.insertMany(seed.notifications),
  ]);
}

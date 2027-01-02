import { randomUUID } from 'node:crypto';
import type {
  SchoolYearRecord,
  SubjectRecord,
  SyllabusRecord,
  UserRecord,
} from '../shared/records.types.ts';

/** A made-up account. Values that must be unique are random. */
export const newUser = (values: Partial<UserRecord> = {}): UserRecord => ({
  _id: randomUUID(),
  employeeId: randomUUID(),
  name: 'Rowan Ellery',
  email: `${randomUUID()}@example.com`,
  department: 'wmad',
  role: 'faculty',
  passwordHash: 'not a real hash',
  createdAt: new Date(),
  ...values,
});

export const newSubject = (values: Partial<SubjectRecord> = {}): SubjectRecord => ({
  _id: randomUUID(),
  courseCode: randomUUID(),
  title: 'Web Fundamentals',
  description: 'Basics.',
  creditUnits: 3,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...values,
});

export const newSchoolYear = (values: Partial<SchoolYearRecord> = {}): SchoolYearRecord => ({
  _id: randomUUID(),
  title: randomUUID(),
  startDate: '2026-08-03',
  endDate: '2027-05-28',
  status: 'open',
  createdAt: new Date(),
  ...values,
});

export const newSyllabus = (values: Partial<SyllabusRecord> = {}): SyllabusRecord => ({
  _id: randomUUID(),
  title: 'Web Fundamentals: Day section',
  description: 'Weekly topics.',
  status: 'needs-review',
  authorId: randomUUID(),
  subjectId: randomUUID(),
  schoolYearId: randomUUID(),
  file: null,
  version: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...values,
});

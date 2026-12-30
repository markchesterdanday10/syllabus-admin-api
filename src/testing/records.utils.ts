import { randomUUID } from 'node:crypto';
import type { SubjectRecord, UserRecord } from '../shared/records.types.ts';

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

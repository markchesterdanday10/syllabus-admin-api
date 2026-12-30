import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { SubjectRecord, UserRecord } from '../shared/records.types.ts';
import { useDatabase } from '../testing/database.ts';
import { connectDatabase } from './database.ts';

const database = useDatabase();

const user = (values: Partial<UserRecord> = {}): UserRecord => ({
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

const subject = (courseCode: string): SubjectRecord => ({
  _id: randomUUID(),
  courseCode,
  title: 'Web Fundamentals',
  description: 'Basics.',
  creditUnits: 3,
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe('connectDatabase', () => {
  it('answers a ping', async () => {
    await expect(database().ping()).resolves.toBeUndefined();
  });

  it('gives up within seconds when there is no database', async () => {
    await expect(connectDatabase('mongodb://127.0.0.1:1/none')).rejects.toThrow('ECONNREFUSED');
  }, 10_000);
});

describe('unique values', () => {
  it('refuses a second account with the same email or employee ID', async () => {
    const { users } = database().collections;
    await users.insertOne(user({ email: 'rowan@example.com', employeeId: 'EMP-1' }));
    await expect(users.insertOne(user({ email: 'rowan@example.com' }))).rejects.toThrow('E11000');
    await expect(users.insertOne(user({ employeeId: 'EMP-1' }))).rejects.toThrow('E11000');
    expect(await users.countDocuments()).toBe(1);
  });

  it('ignores case in course codes', async () => {
    const { subjects } = database().collections;
    await subjects.insertOne(subject('WEB 101'));
    await expect(subjects.insertOne(subject('web 101'))).rejects.toThrow('E11000');
  });
});

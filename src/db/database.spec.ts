import { describe, expect, it } from 'vitest';
import { useDatabase } from '../testing/database.utils.ts';
import { newSubject, newUser } from '../testing/records.utils.ts';
import { connectDatabase } from './database.ts';

const database = useDatabase();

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
    await users.insertOne(newUser({ email: 'rowan@example.com', employeeId: 'EMP-1' }));
    await expect(users.insertOne(newUser({ email: 'rowan@example.com' }))).rejects.toThrow(
      'E11000',
    );
    await expect(users.insertOne(newUser({ employeeId: 'EMP-1' }))).rejects.toThrow('E11000');
    expect(await users.countDocuments()).toBe(1);
  });

  it('ignores case in course codes', async () => {
    const { subjects } = database().collections;
    await subjects.insertOne(newSubject({ courseCode: 'WEB 101' }));
    await expect(subjects.insertOne(newSubject({ courseCode: 'web 101' }))).rejects.toThrow(
      'E11000',
    );
  });
});

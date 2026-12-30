import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { UserRecord } from '../shared/records.types.ts';
import type { UsersRepository } from '../shared/users.types.ts';
import { useDatabase } from '../testing/database.ts';
import { seedDatabase } from '../testing/seed.ts';
import { saveUniqueUser } from './unique-user.ts';
import { usersRepository } from './users.repository.ts';

const database = useDatabase();
let users: UsersRepository;

beforeEach(async () => {
  await seedDatabase(database());
  users = usersRepository(database());
});

const newUser = (values: Partial<UserRecord>): UserRecord => ({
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
const add = (values: Partial<UserRecord>) => {
  const user = newUser(values);
  return saveUniqueUser(users, user, () => users.insert(user));
};

describe('saveUniqueUser', () => {
  it('names every value that is taken', async () => {
    await expect(add({ email: 'admin@example.com', employeeId: 'EMP-0002' })).rejects.toMatchObject(
      {
        status: 409,
        body: {
          code: 'conflict',
          fieldErrors: {
            email: 'This email is already in use.',
            employeeId: 'This employee ID is already in use.',
          },
        },
      },
    );
  });

  it('lets an account keep its own values', async () => {
    const values = { email: 'faculty@example.com', employeeId: 'EMP-0003' };
    const save = () => users.update('user-03', { ...values, name: 'Sam T.' });
    expect(await saveUniqueUser(users, values, save, 'user-03')).toMatchObject({ name: 'Sam T.' });
  });

  it('gives a value to only one of several requests at the same moment', async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () => add({ email: 'new@example.com' })),
    );
    const refused = results.filter((result) => result.status === 'rejected');
    expect(refused).toHaveLength(9);
    for (const { reason } of refused) {
      expect(reason).toMatchObject({
        status: 409,
        body: { fieldErrors: { email: expect.any(String) as string } },
      });
    }
  });
});

describe('usersRepository', () => {
  it('leaves the password hash out unless it is asked for', async () => {
    expect(await users.find('user-01')).not.toHaveProperty('passwordHash');
    expect(await users.findByEmail('admin@example.com')).not.toHaveProperty('passwordHash');
    expect(await users.update('user-01', { name: 'A' })).not.toHaveProperty('passwordHash');
    expect(await users.findWithHash({ _id: 'user-01' })).toHaveProperty('passwordHash');
  });
});

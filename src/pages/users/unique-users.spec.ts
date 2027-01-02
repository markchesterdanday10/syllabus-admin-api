import { beforeEach, describe, expect, it } from 'vitest';
import type { UserRecord } from '../../shared/records.types.ts';
import { ACCOUNTS } from '../../testing/accounts.ts';
import { useDatabase } from '../../testing/database.utils.ts';
import { newUser } from '../../testing/records.utils.ts';
import { UniqueUsers } from './unique-users.ts';
import { UsersRepository } from './users.repository.ts';

const database = useDatabase();
let users: UsersRepository;
let uniqueUsers: UniqueUsers;

beforeEach(async () => {
  await database().collections.users.insertMany(Object.values(ACCOUNTS).map(newUser));
  users = new UsersRepository(database());
  uniqueUsers = new UniqueUsers(users, []);
});

describe('UniqueUsers', () => {
  const add = (values: Partial<UserRecord>) => {
    const user = newUser(values);
    return uniqueUsers.save(user, () => users.insert(user));
  };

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
    const save = () => users.update('faculty', { ...values, name: 'Sam T.' });
    expect(await uniqueUsers.save(values, save, 'faculty')).toMatchObject({ name: 'Sam T.' });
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

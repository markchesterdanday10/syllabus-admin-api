import { expect, it } from 'vitest';
import { useDatabase } from '../../testing/database.utils.ts';
import { newUser } from '../../testing/records.utils.ts';
import { UsersRepository } from './users.repository.ts';

const database = useDatabase();

it('leaves the password hash out unless it is asked for', async () => {
  await database().collections.users.insertOne(newUser({ _id: 'rowan', email: 'r@example.com' }));
  const users = new UsersRepository(database());
  expect(await users.find('rowan')).not.toHaveProperty('passwordHash');
  expect(await users.findByEmail('r@example.com')).not.toHaveProperty('passwordHash');
  expect(await users.update('rowan', { name: 'A' })).not.toHaveProperty('passwordHash');
  expect(await users.findWithHash({ _id: 'rowan' })).toHaveProperty('passwordHash');
});

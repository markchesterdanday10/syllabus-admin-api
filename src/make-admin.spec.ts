import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { beforeEach, expect, it } from 'vitest';
import { useDatabase } from './testing/database.ts';
import { seedDatabase } from './testing/seed.ts';

const database = useDatabase();
beforeEach(() => seedDatabase(database()));

function run(...args: string[]) {
  const script = fileURLToPath(new URL('make-admin.ts', import.meta.url));
  const env = { ...process.env, MONGODB_URI: database().uri };
  return spawnSync(process.execPath, [script, ...args], { env, encoding: 'utf8' });
}

it('gives the administrator role to an existing account only', async () => {
  const { users } = database().collections;
  const administrators = () => users.countDocuments({ role: 'administrator' });

  expect(run()).toMatchObject({ status: 1 });
  expect(run('nobody@example.com')).toMatchObject({ status: 1 });
  expect(await administrators()).toBe(2);

  expect(run('Faculty@Example.com')).toMatchObject({ status: 0 });
  expect(await users.findOne({ _id: 'user-03' })).toMatchObject({ role: 'administrator' });
  expect(await administrators()).toBe(3);
}, 20_000);

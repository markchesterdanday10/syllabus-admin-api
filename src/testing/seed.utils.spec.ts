import { describe, expect, it } from 'vitest';
import { isCorrectPassword } from '../shared/password.utils.ts';
import { useDatabase } from './database.utils.ts';
import { SEED_IDS, SEED_PASSWORD } from './seed-data.ts';
import { seedDatabase } from './seed.utils.ts';

const database = useDatabase();

describe('seedDatabase', () => {
  it('fills an empty database, and gives the same records when it runs again', async () => {
    const { collections } = database();
    await seedDatabase(database());
    const first = await collections.syllabi.find().sort({ _id: 1 }).toArray();
    await collections.subjects.updateOne({ _id: 'subject-01' }, { $set: { title: 'Changed' } });
    await seedDatabase(database());
    expect(await collections.syllabi.find().sort({ _id: 1 }).toArray()).toEqual(first);
    expect(await collections.subjects.countDocuments({ title: 'Changed' })).toBe(0);
    expect(first).toHaveLength(30);
  });

  it('has an account for each role with the known password', async () => {
    await seedDatabase(database());
    const { users } = database().collections;
    for (const [_id, role] of [
      [SEED_IDS.admin, 'administrator'],
      [SEED_IDS.chair, 'area-chair'],
      [SEED_IDS.faculty, 'faculty'],
    ] as const) {
      const user = await users.findOne({ _id });
      expect(user?.role).toBe(role);
      expect(await isCorrectPassword(SEED_PASSWORD, user?.passwordHash ?? '')).toBe(true);
    }
  });
});

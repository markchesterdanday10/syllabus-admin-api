import type { Collection } from 'mongodb';
import type { Collections } from '../db/database.ts';

/** Deletes every record but keeps the indexes. */
export async function emptyDatabase(collections: Collections): Promise<void> {
  const all = Object.values(collections) as Pick<Collection, 'deleteMany'>[];
  await Promise.all(all.map((collection) => collection.deleteMany()));
}

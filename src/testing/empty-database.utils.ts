import type { Collection } from 'mongodb';
import type { Collections } from '../shared/database.types.ts';

/** Deletes every record but keeps what `MongoDatabase.connect` prepares: the indexes and the locks. */
export async function emptyDatabase(collections: Collections): Promise<void> {
  const all = Object.values(collections) as Pick<Collection, 'collectionName' | 'deleteMany'>[];
  await Promise.all(
    all
      .filter(({ collectionName }) => collectionName !== 'locks')
      .map((collection) => collection.deleteMany()),
  );
}

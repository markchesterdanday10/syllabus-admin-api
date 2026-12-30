import type { Collection } from 'mongodb';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';
import { connectDatabase, type Database } from '../db/database.ts';

/** Gives the current spec file its own database, empty before each test. */
export function useDatabase(): () => Database {
  let database: Database;
  beforeAll(async () => {
    const uri = new URL(inject('mongoUri'));
    uri.pathname = `/test-${randomUUID()}`;
    database = await connectDatabase(uri.href);
  });
  beforeEach(async () => {
    const collections = Object.values(database.collections) as Pick<Collection, 'deleteMany'>[];
    await Promise.all(collections.map((collection) => collection.deleteMany()));
  });
  afterAll(() => database.close());
  return () => database;
}

import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';
import { MongoDatabase } from '../db/database.ts';
import type { Database } from '../shared/database.types.ts';
import { emptyDatabase } from './empty-database.utils.ts';

/** Gives the current spec file its own database, empty before each test. */
export function useDatabase(): () => Database {
  let database: Database;
  beforeAll(async () => {
    const uri = new URL(inject('mongoUri'));
    uri.pathname = `/test-${randomUUID()}`;
    database = await MongoDatabase.connect(uri.href);
  });
  beforeEach(() => emptyDatabase(database.collections));
  afterAll(() => database.close());
  return () => database;
}

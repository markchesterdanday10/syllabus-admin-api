import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';
import { connectDatabase } from '../db/database.ts';
import type { Database } from '../shared/database.types.ts';
import { emptyDatabase } from './empty-database.utils.ts';

/** Gives the current spec file its own database, empty before each test. */
export function useDatabase(): () => Database & { uri: string } {
  let database: Database & { uri: string };
  beforeAll(async () => {
    const uri = new URL(inject('mongoUri'));
    uri.pathname = `/test-${randomUUID()}`;
    database = { ...(await connectDatabase(uri.href)), uri: uri.href };
  });
  beforeEach(() => emptyDatabase(database.collections));
  afterAll(() => database.close());
  return () => database;
}

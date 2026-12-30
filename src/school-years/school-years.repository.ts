import type { Database } from '../db/database.ts';
import { findPage } from '../db/find-page.ts';
import type { SchoolYearRecord } from '../db/records.ts';
import type { ListQuery } from '../http/list-query.ts';
import type { SchoolYearStatus } from '../models.ts';

export interface SchoolYearListQuery extends ListQuery {
  status?: SchoolYearStatus | undefined;
}

export type SchoolYearsRepository = ReturnType<typeof schoolYearsRepository>;

export function schoolYearsRepository({ collections }: Database) {
  const { schoolYears } = collections;

  return {
    page: ({ status, ...query }: SchoolYearListQuery) =>
      findPage(schoolYears, query, { filter: { status }, searchIn: ['title'] }),

    find: (id: string): Promise<SchoolYearRecord | null> => schoolYears.findOne({ _id: id }),

    async insert(schoolYear: SchoolYearRecord): Promise<void> {
      await schoolYears.insertOne(schoolYear);
    },

    /** Returns the changed school year, or null if it no longer exists. */
    update: (id: string, changes: Partial<SchoolYearRecord>): Promise<SchoolYearRecord | null> =>
      schoolYears.findOneAndUpdate({ _id: id }, { $set: changes }, { returnDocument: 'after' }),
  };
}

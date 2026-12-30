import type { Database } from '../db/database.ts';
import { findPage } from '../db/find-page.ts';
import type { SchoolYearRecord } from '../db/records.ts';
import type { ListQuery } from '../http/list-query.ts';
import type { SchoolYearStatus } from '../models.ts';

export interface SchoolYearListQuery extends ListQuery {
  status?: SchoolYearStatus | undefined;
}

export type SchoolYearsRepository = ReturnType<typeof schoolYearsRepository>;

export function schoolYearsRepository({ collections, transaction, lock }: Database) {
  const { schoolYears, syllabi } = collections;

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

    /** Keeps a school year that a syllabus uses. */
    remove: (id: string): Promise<'removed' | 'in-use' | 'missing'> =>
      transaction(async (session) => {
        // Without this, someone could save a syllabus for the year while it is being deleted.
        await lock('syllabus-references', session);
        if (await syllabi.findOne({ schoolYearId: id }, { session, projection: { _id: 1 } })) {
          return 'in-use';
        }
        const { deletedCount } = await schoolYears.deleteOne({ _id: id }, { session });
        return deletedCount === 1 ? 'removed' : 'missing';
      }),
  };
}

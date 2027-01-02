import type { Database, FoundPage } from '../../shared/database.types.ts';
import { findPage } from '../../shared/database.utils.ts';
import type { SchoolYearRecord } from '../../shared/records.types.ts';
import type { SchoolYearListQuery, SchoolYearsStore } from './school-years.types.ts';

export class SchoolYearsRepository implements SchoolYearsStore {
  readonly #database: Database;

  constructor(database: Database) {
    this.#database = database;
  }

  page({ status, ...query }: SchoolYearListQuery): Promise<FoundPage<SchoolYearRecord>> {
    return findPage(this.#schoolYears, query, { filter: { status }, searchIn: ['title'] });
  }

  find(id: string): Promise<SchoolYearRecord | null> {
    return this.#schoolYears.findOne({ _id: id });
  }

  async insert(schoolYear: SchoolYearRecord): Promise<void> {
    await this.#schoolYears.insertOne(schoolYear);
  }

  update(id: string, changes: Partial<SchoolYearRecord>): Promise<SchoolYearRecord | null> {
    return this.#schoolYears.findOneAndUpdate(
      { _id: id },
      { $set: changes },
      { returnDocument: 'after' },
    );
  }

  remove(id: string): Promise<'removed' | 'in-use' | 'missing'> {
    const { schoolYears, syllabi } = this.#database.collections;
    return this.#database.transaction(async (session) => {
      // Without this, someone could save a syllabus for the year while it is being deleted.
      await this.#database.lock('syllabus-references', session);
      if (await syllabi.findOne({ schoolYearId: id }, { session, projection: { _id: 1 } })) {
        return 'in-use';
      }
      const { deletedCount } = await schoolYears.deleteOne({ _id: id }, { session });
      return deletedCount === 1 ? 'removed' : 'missing';
    });
  }

  get #schoolYears() {
    return this.#database.collections.schoolYears;
  }
}

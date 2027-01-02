import type { Database, FoundPage } from '../../shared/database.types.ts';
import { findPage } from '../../shared/database.utils.ts';
import type { ListQuery } from '../../shared/list-query.types.ts';
import type { SubjectRecord } from '../../shared/records.types.ts';
import type { SubjectsStore } from './subjects.types.ts';

export class SubjectsRepository implements SubjectsStore {
  readonly #database: Database;

  constructor(database: Database) {
    this.#database = database;
  }

  page(query: ListQuery): Promise<FoundPage<SubjectRecord>> {
    return findPage(this.#subjects, query, { filter: {}, searchIn: ['courseCode', 'title'] });
  }

  find(id: string): Promise<SubjectRecord | null> {
    return this.#subjects.findOne({ _id: id });
  }

  async insert(subject: SubjectRecord): Promise<void> {
    await this.#subjects.insertOne(subject);
  }

  update(id: string, changes: Partial<SubjectRecord>): Promise<SubjectRecord | null> {
    return this.#subjects.findOneAndUpdate(
      { _id: id },
      { $set: changes },
      { returnDocument: 'after' },
    );
  }

  remove(id: string): Promise<'removed' | 'in-use' | 'missing'> {
    const { subjects, syllabi } = this.#database.collections;
    return this.#database.transaction(async (session) => {
      // Without this, someone could save a syllabus for the subject while it is being deleted.
      await this.#database.lock('syllabus-references', session);
      if (await syllabi.findOne({ subjectId: id }, { session, projection: { _id: 1 } })) {
        return 'in-use';
      }
      const { deletedCount } = await subjects.deleteOne({ _id: id }, { session });
      return deletedCount === 1 ? 'removed' : 'missing';
    });
  }

  get #subjects() {
    return this.#database.collections.subjects;
  }
}

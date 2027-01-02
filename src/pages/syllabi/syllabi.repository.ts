import type { Document } from 'mongodb';
import type { Collections, Database, FoundPage } from '../../shared/database.types.ts';
import { findPage, lookUp } from '../../shared/database.utils.ts';
import type { SyllabusRecord } from '../../shared/records.types.ts';
import type { JoinedSyllabus } from '../../shared/syllabi.types.ts';
import type { SyllabiStore, SyllabusListQuery } from './syllabi.types.ts';

export class SyllabiRepository implements SyllabiStore {
  readonly #syllabi: Collections['syllabi'];
  /**
   * Read together with each syllabus, so a new name shows everywhere. The database does this for
   * thousands of syllabi in a few hundredths of a second.
   */
  readonly #references: Document[];

  constructor({ collections }: Database) {
    const { syllabi, users, formerUsers, subjects, schoolYears } = collections;
    this.#syllabi = syllabi;
    this.#references = [
      lookUp(users, 'authorId', 'author'),
      lookUp(formerUsers, 'authorId', 'formerAuthor'),
      lookUp(subjects, 'subjectId', 'subject'),
      lookUp(schoolYears, 'schoolYearId', 'schoolYear'),
      {
        $set: {
          author: { $first: { $concatArrays: ['$author', '$formerAuthor'] } },
          subject: { $first: '$subject' },
          schoolYear: { $first: '$schoolYear' },
        },
      },
      { $unset: ['formerAuthor', 'author.passwordHash'] },
    ];
  }

  pageOf(authorId: string, query: SyllabusListQuery): Promise<FoundPage<JoinedSyllabus>> {
    const { status, subjectId, schoolYearId, sort } = query;
    return findPage<SyllabusRecord, JoinedSyllabus>(
      this.#syllabi,
      { ...query, sort: sort === 'author' ? 'author.name' : sort },
      {
        filter: { authorId, status, subjectId, schoolYearId },
        searchIn: ['title', 'author.name', 'subject.courseCode'],
        prepare: this.#references,
      },
    );
  }
}

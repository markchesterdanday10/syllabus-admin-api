import type { Document } from 'mongodb';
import type { Database } from '../../shared/database.types.ts';
import { findPage, lookUp } from '../../shared/database.utils.ts';
import type { SyllabusRecord } from '../../shared/records.types.ts';
import type { JoinedSyllabus } from '../../shared/syllabi.types.ts';
import type { SyllabusListQuery } from './syllabi.types.ts';

export function syllabiRepository({ collections }: Database) {
  const { syllabi, users, formerUsers, subjects, schoolYears } = collections;

  // Read together with each syllabus, so a new name shows everywhere. The database does this for
  // thousands of syllabi in a few hundredths of a second.
  const references: Document[] = [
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

  return {
    /** The syllabi of one author. */
    pageOf(authorId: string, query: SyllabusListQuery) {
      const { status, subjectId, schoolYearId, sort } = query;
      return findPage<SyllabusRecord, JoinedSyllabus>(
        syllabi,
        { ...query, sort: sort === 'author' ? 'author.name' : sort },
        {
          filter: { authorId, status, subjectId, schoolYearId },
          searchIn: ['title', 'author.name', 'subject.courseCode'],
          prepare: references,
        },
      );
    },
  };
}

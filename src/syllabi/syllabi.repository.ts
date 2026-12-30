import type { Collection, Document } from 'mongodb';
import type { Collections, Database } from '../db/database.ts';
import { findPage } from '../db/find-page.ts';
import type { SyllabusRecord } from '../db/records.ts';
import type { SyllabusListQuery } from './syllabus-list.ts';
import type { JoinedSyllabus } from './syllabus.ts';

export type SyllabiRepository = ReturnType<typeof syllabiRepository>;

export function syllabiRepository({ collections }: Database) {
  const { syllabi } = collections;
  const join = joinReferences(collections);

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
          prepare: join,
        },
      );
    },
  };
}

/**
 * Reads the author, subject and school year of each syllabus, so a new name shows everywhere. The
 * database does this for thousands of syllabi in a few hundredths of a second.
 */
function joinReferences({ users, formerUsers, subjects, schoolYears }: Collections): Document[] {
  const find = (from: Pick<Collection, 'collectionName'>, localField: string, as: string) => ({
    $lookup: { from: from.collectionName, localField, foreignField: '_id', as },
  });
  return [
    find(users, 'authorId', 'author'),
    find(formerUsers, 'authorId', 'formerAuthor'),
    find(subjects, 'subjectId', 'subject'),
    find(schoolYears, 'schoolYearId', 'schoolYear'),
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

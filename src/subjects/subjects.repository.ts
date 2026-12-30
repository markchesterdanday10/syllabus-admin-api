import type { Database } from '../db/database.ts';
import { findPage } from '../db/find-page.ts';
import type { SubjectRecord } from '../db/records.ts';
import type { ListQuery } from '../http/list-query.ts';

export type SubjectsRepository = ReturnType<typeof subjectsRepository>;

export function subjectsRepository({ collections }: Database) {
  const { subjects } = collections;

  return {
    page: (query: ListQuery) =>
      findPage(subjects, query, { filter: {}, searchIn: ['courseCode', 'title'] }),

    find: (id: string): Promise<SubjectRecord | null> => subjects.findOne({ _id: id }),
  };
}

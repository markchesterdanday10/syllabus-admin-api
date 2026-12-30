import type { SubjectRecord } from '../db/records.ts';
import { notFound } from '../http/errors.ts';
import type { ListQuery } from '../http/list-query.ts';
import type { SubjectsRepository } from './subjects.repository.ts';

export type SubjectService = ReturnType<typeof subjectService>;

export function subjectService(subjects: SubjectsRepository) {
  return {
    page: (query: ListQuery) => subjects.page(query),

    get: async (id: string): Promise<SubjectRecord> => existing(await subjects.find(id)),
  };
}

function existing(subject: SubjectRecord | null): SubjectRecord {
  if (!subject) {
    throw notFound('Subject');
  }
  return subject;
}

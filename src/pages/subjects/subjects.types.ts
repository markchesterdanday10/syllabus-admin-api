import type { SubjectRecord } from '../../shared/records.types.ts';
import type { subjectsRepository } from './subjects.repository.ts';
import type { subjectService } from './subjects.service.ts';

/** What an administrator fills in. */
export type SubjectValues = Pick<
  SubjectRecord,
  'courseCode' | 'title' | 'description' | 'creditUnits'
>;

export interface Subject extends SubjectValues {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export type SubjectsRepository = ReturnType<typeof subjectsRepository>;

export type SubjectService = ReturnType<typeof subjectService>;

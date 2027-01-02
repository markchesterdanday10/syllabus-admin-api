import type { FoundPage } from '../../shared/database.types.ts';
import type { ListQuery } from '../../shared/list-query.types.ts';
import type { SubjectRecord } from '../../shared/records.types.ts';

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

export interface SubjectsStore {
  page(query: ListQuery): Promise<FoundPage<SubjectRecord>>;
  find(id: string): Promise<SubjectRecord | null>;
  insert(subject: SubjectRecord): Promise<void>;
  /** Returns the changed subject, or null if it no longer exists. */
  update(id: string, changes: Partial<SubjectRecord>): Promise<SubjectRecord | null>;
  /** Keeps a subject that a syllabus uses. */
  remove(id: string): Promise<'removed' | 'in-use' | 'missing'>;
}

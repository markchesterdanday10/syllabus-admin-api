import type { FoundPage } from '../../shared/database.types.ts';
import type { ListQuery } from '../../shared/list-query.types.ts';
import type { SchoolYearStatus } from '../../shared/models.types.ts';
import type { SchoolYearRecord } from '../../shared/records.types.ts';

/** What an administrator fills in. The title is made from the dates. */
export type SchoolYearValues = Pick<SchoolYearRecord, 'startDate' | 'endDate' | 'status'>;

export interface SchoolYear extends SchoolYearValues {
  id: string;
  title: string;
  createdAt: string;
}

export interface SchoolYearListQuery extends ListQuery {
  status?: SchoolYearStatus | undefined;
}

export interface SchoolYearsStore {
  page(query: SchoolYearListQuery): Promise<FoundPage<SchoolYearRecord>>;
  find(id: string): Promise<SchoolYearRecord | null>;
  insert(schoolYear: SchoolYearRecord): Promise<void>;
  /** Returns the changed school year, or null if it no longer exists. */
  update(id: string, changes: Partial<SchoolYearRecord>): Promise<SchoolYearRecord | null>;
  /** Keeps a school year that a syllabus uses. */
  remove(id: string): Promise<'removed' | 'in-use' | 'missing'>;
}

import type { SchoolYearRecord } from '../db/records.ts';

/** What an administrator fills in. The title is made from the dates. */
export type SchoolYearValues = Pick<SchoolYearRecord, 'startDate' | 'endDate' | 'status'>;

export interface SchoolYear extends SchoolYearValues {
  id: string;
  title: string;
  createdAt: string;
}

export function toSchoolYear(record: SchoolYearRecord): SchoolYear {
  const { _id, title, startDate, endDate, status, createdAt } = record;
  return { id: _id, title, startDate, endDate, status, createdAt: createdAt.toISOString() };
}

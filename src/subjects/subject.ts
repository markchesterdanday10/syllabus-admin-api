import type { SubjectRecord } from '../db/records.ts';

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

export function toSubject(record: SubjectRecord): Subject {
  const { _id, courseCode, title, description, creditUnits, createdAt, updatedAt } = record;
  return {
    id: _id,
    courseCode,
    title,
    description,
    creditUnits,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  };
}

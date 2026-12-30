import type { SubjectRecord } from '../shared/records.types.ts';
import type { Subject } from './subjects.types.ts';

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

import { conflict, notFound } from '../../shared/errors.utils.ts';
import type { SubjectRecord } from '../../shared/records.types.ts';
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

export function courseCodeInUse() {
  const message = 'This course code is already in use.';
  return conflict(message, { courseCode: message });
}

export function existingSubject(subject: SubjectRecord | null): SubjectRecord {
  if (!subject) {
    throw notFound('Subject');
  }
  return subject;
}

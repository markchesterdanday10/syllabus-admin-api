import type { SchoolYearRecord } from '../shared/records.types.ts';
import type { SchoolYear } from './school-years.types.ts';

export function toSchoolYear(record: SchoolYearRecord): SchoolYear {
  const { _id, title, startDate, endDate, status, createdAt } = record;
  return { id: _id, title, startDate, endDate, status, createdAt: createdAt.toISOString() };
}

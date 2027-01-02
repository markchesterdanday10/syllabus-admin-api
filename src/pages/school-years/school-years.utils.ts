import { conflict, notFound, validationFailed } from '../../shared/errors.utils.ts';
import type { SchoolYearRecord } from '../../shared/records.types.ts';
import type { SchoolYear, SchoolYearValues } from './school-years.types.ts';

export function toSchoolYear(record: SchoolYearRecord): SchoolYear {
  const { _id, title, startDate, endDate, status, createdAt } = record;
  return { id: _id, title, startDate, endDate, status, createdAt: createdAt.toISOString() };
}

export function titleOf({ startDate, endDate }: SchoolYearValues): string {
  // Plain comparison works because both are YYYY-MM-DD.
  if (endDate <= startDate) {
    throw validationFailed({ endDate: 'The end date must be after the start date.' });
  }
  return `SY ${startDate.slice(0, 4)}-${endDate.slice(0, 4)}`;
}

/** Nobody types the title, so a duplicate is reported on the start date. */
export const titleInUse = (title: string) => () => {
  const message = `${title} already exists.`;
  return conflict(message, { startDate: message });
};

export function existingSchoolYear(schoolYear: SchoolYearRecord | null): SchoolYearRecord {
  if (!schoolYear) {
    throw notFound('School year');
  }
  return schoolYear;
}

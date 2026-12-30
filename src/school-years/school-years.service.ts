import type { SchoolYearRecord } from '../db/records.ts';
import { notFound } from '../http/errors.ts';
import type { SchoolYearListQuery, SchoolYearsRepository } from './school-years.repository.ts';

export type SchoolYearService = ReturnType<typeof schoolYearService>;

export function schoolYearService(schoolYears: SchoolYearsRepository) {
  return {
    page: (query: SchoolYearListQuery) => schoolYears.page(query),

    get: async (id: string): Promise<SchoolYearRecord> => existing(await schoolYears.find(id)),
  };
}

function existing(schoolYear: SchoolYearRecord | null): SchoolYearRecord {
  if (!schoolYear) {
    throw notFound('School year');
  }
  return schoolYear;
}

import { randomUUID } from 'node:crypto';
import { saveUnique } from '../db/errors.ts';
import type { SchoolYearRecord } from '../db/records.ts';
import { conflict, notFound, validationFailed } from '../http/errors.ts';
import type { SchoolYearValues } from './school-year.ts';
import type { SchoolYearListQuery, SchoolYearsRepository } from './school-years.repository.ts';

export type SchoolYearService = ReturnType<typeof schoolYearService>;

export function schoolYearService(schoolYears: SchoolYearsRepository) {
  return {
    page: (query: SchoolYearListQuery) => schoolYears.page(query),

    get: async (id: string): Promise<SchoolYearRecord> => existing(await schoolYears.find(id)),

    async create(values: SchoolYearValues): Promise<SchoolYearRecord> {
      const title = titleOf(values);
      const schoolYear = { _id: randomUUID(), title, ...values, createdAt: new Date() };
      await saveUnique(() => schoolYears.insert(schoolYear), titleInUse(title));
      return schoolYear;
    },

    async replace(id: string, values: SchoolYearValues): Promise<SchoolYearRecord> {
      const title = titleOf(values);
      const save = () => schoolYears.update(id, { ...values, title });
      return existing(await saveUnique(save, titleInUse(title)));
    },

    async remove(id: string): Promise<void> {
      const result = await schoolYears.remove(id);
      if (result === 'missing') {
        throw notFound('School year');
      }
      if (result === 'in-use') {
        throw conflict('This school year is still used by a syllabus.');
      }
    },
  };
}

function titleOf({ startDate, endDate }: SchoolYearValues): string {
  // Plain comparison works because both are YYYY-MM-DD.
  if (endDate <= startDate) {
    throw validationFailed({ endDate: 'The end date must be after the start date.' });
  }
  return `SY ${startDate.slice(0, 4)}-${endDate.slice(0, 4)}`;
}

/** Nobody types the title, so a duplicate is reported on the start date. */
const titleInUse = (title: string) => () => {
  const message = `${title} already exists.`;
  return conflict(message, { startDate: message });
};

function existing(schoolYear: SchoolYearRecord | null): SchoolYearRecord {
  if (!schoolYear) {
    throw notFound('School year');
  }
  return schoolYear;
}

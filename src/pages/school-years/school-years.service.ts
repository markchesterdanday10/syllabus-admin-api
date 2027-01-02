import { randomUUID } from 'node:crypto';
import { saveUnique } from '../../shared/database.utils.ts';
import { conflict, notFound } from '../../shared/errors.utils.ts';
import type { SchoolYearRecord } from '../../shared/records.types.ts';
import type {
  SchoolYearListQuery,
  SchoolYearsRepository,
  SchoolYearValues,
} from './school-years.types.ts';
import { existingSchoolYear, titleInUse, titleOf } from './school-years.utils.ts';

export function schoolYearService(schoolYears: SchoolYearsRepository) {
  return {
    page: (query: SchoolYearListQuery) => schoolYears.page(query),

    get: async (id: string): Promise<SchoolYearRecord> =>
      existingSchoolYear(await schoolYears.find(id)),

    async create(values: SchoolYearValues): Promise<SchoolYearRecord> {
      const title = titleOf(values);
      const schoolYear = { _id: randomUUID(), title, ...values, createdAt: new Date() };
      await saveUnique(() => schoolYears.insert(schoolYear), titleInUse(title));
      return schoolYear;
    },

    async replace(id: string, values: SchoolYearValues): Promise<SchoolYearRecord> {
      const title = titleOf(values);
      const save = () => schoolYears.update(id, { ...values, title });
      return existingSchoolYear(await saveUnique(save, titleInUse(title)));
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

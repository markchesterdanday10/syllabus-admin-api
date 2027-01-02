import { randomUUID } from 'node:crypto';
import type { FoundPage } from '../../shared/database.types.ts';
import { saveUnique } from '../../shared/database.utils.ts';
import { conflict, notFound } from '../../shared/errors.utils.ts';
import type { SchoolYearRecord } from '../../shared/records.types.ts';
import type {
  SchoolYearListQuery,
  SchoolYearsStore,
  SchoolYearValues,
} from './school-years.types.ts';
import { existingSchoolYear, titleInUse, titleOf } from './school-years.utils.ts';

export class SchoolYearService {
  readonly #schoolYears: SchoolYearsStore;

  constructor(schoolYears: SchoolYearsStore) {
    this.#schoolYears = schoolYears;
  }

  page(query: SchoolYearListQuery): Promise<FoundPage<SchoolYearRecord>> {
    return this.#schoolYears.page(query);
  }

  async get(id: string): Promise<SchoolYearRecord> {
    return existingSchoolYear(await this.#schoolYears.find(id));
  }

  async create(values: SchoolYearValues): Promise<SchoolYearRecord> {
    const title = titleOf(values);
    const schoolYear = { _id: randomUUID(), title, ...values, createdAt: new Date() };
    await saveUnique(() => this.#schoolYears.insert(schoolYear), titleInUse(title));
    return schoolYear;
  }

  async replace(id: string, values: SchoolYearValues): Promise<SchoolYearRecord> {
    const title = titleOf(values);
    const save = () => this.#schoolYears.update(id, { ...values, title });
    return existingSchoolYear(await saveUnique(save, titleInUse(title)));
  }

  async remove(id: string): Promise<void> {
    const result = await this.#schoolYears.remove(id);
    if (result === 'missing') {
      throw notFound('School year');
    }
    if (result === 'in-use') {
      throw conflict('This school year is still used by a syllabus.');
    }
  }
}

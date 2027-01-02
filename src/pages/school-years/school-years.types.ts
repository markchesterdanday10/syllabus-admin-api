import type { ListQuery } from '../../shared/list-query.types.ts';
import type { SchoolYearStatus } from '../../shared/models.types.ts';
import type { SchoolYearRecord } from '../../shared/records.types.ts';
import type { schoolYearsRepository } from './school-years.repository.ts';
import type { schoolYearService } from './school-years.service.ts';

/** What an administrator fills in. The title is made from the dates. */
export type SchoolYearValues = Pick<SchoolYearRecord, 'startDate' | 'endDate' | 'status'>;

export interface SchoolYear extends SchoolYearValues {
  id: string;
  title: string;
  createdAt: string;
}

export interface SchoolYearListQuery extends ListQuery {
  status?: SchoolYearStatus | undefined;
}

export type SchoolYearsRepository = ReturnType<typeof schoolYearsRepository>;

export type SchoolYearService = ReturnType<typeof schoolYearService>;

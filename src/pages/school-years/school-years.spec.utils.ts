import type { ApiClient } from '../../testing/api-client.ts';
import type { SchoolYear } from './school-years.types.ts';

export const NEW_SCHOOL_YEAR = { startDate: '2030-08-01', endDate: '2031-05-30', status: 'open' };

export const createSchoolYear = (client: ApiClient, changes: object = {}) =>
  client.send<SchoolYear>('POST', '/school-years', { ...NEW_SCHOOL_YEAR, ...changes });

export const replaceSchoolYear = (client: ApiClient, id: string, changes: object = {}) =>
  client.send<SchoolYear>('PUT', `/school-years/${id}`, { ...NEW_SCHOOL_YEAR, ...changes });

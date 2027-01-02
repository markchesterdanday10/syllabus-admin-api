import type { ApiClient } from '../../testing/api-client.ts';
import type { Subject } from './subjects.types.ts';

export const NEW_SUBJECT = {
  courseCode: ' NEW-100 ',
  title: ' New Subject ',
  description: ' About it. ',
  creditUnits: 1.5,
};

export const createSubject = (client: ApiClient, changes: object = {}) =>
  client.send<Subject>('POST', '/subjects', { ...NEW_SUBJECT, ...changes });

export const replaceSubject = (client: ApiClient, id: string, changes: object = {}) =>
  client.send<Subject>('PUT', `/subjects/${id}`, { ...NEW_SUBJECT, ...changes });

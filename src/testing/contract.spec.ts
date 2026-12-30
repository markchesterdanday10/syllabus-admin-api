import { describe, expect, it } from 'vitest';
import {
  DEPARTMENTS,
  NOTIFICATION_TYPES,
  ROLES,
  SCHOOL_YEAR_STATUSES,
  SYLLABUS_STATUSES,
} from '../models.ts';
import { contract, responseProblems, schemaProblems } from './contract.ts';
import * as errors from '../shared/errors.utils.ts';

const { schemas } = contract.components;
const example = (name: string) => schemas[name]?.examples?.[0] as Record<string, unknown>;

describe('fixed values', () => {
  it.each([
    ['ApiErrorCode', errors.API_ERROR_CODES],
    ['Department', DEPARTMENTS],
    ['NotificationType', NOTIFICATION_TYPES],
    ['Role', ROLES],
    ['SchoolYearStatus', SCHOOL_YEAR_STATUSES],
    ['SyllabusStatus', SYLLABUS_STATUSES],
  ])('%s matches the contract', (name, values) => {
    expect(schemas[name]?.enum).toEqual(values);
  });
});

describe('error bodies', () => {
  it.each([
    errors.unauthenticated(),
    errors.invalidCredentials(),
    errors.forbidden(),
    errors.notFound('Subject'),
    errors.conflict('In use.'),
    errors.validationFailed({ title: 'Enter a title.' }),
    errors.tooManyRequests(60),
    errors.requestTooLarge(),
    errors.internalError(),
  ])('$body.code matches the contract', ({ body }) => {
    expect(schemaProblems('ApiErrorBody', body)).toEqual([]);
  });
});

describe('responseProblems', () => {
  const user = example('User');

  it('accepts what the contract describes', () => {
    expect(responseProblems('GET', '/users/1', 200, user)).toEqual([]);
    expect(responseProblems('GET', '/auth/session', 200, { user })).toEqual([]);
    expect(responseProblems('POST', '/auth/logout', 204, undefined)).toEqual([]);
    expect(responseProblems('GET', '/notifications', 200, [example('AppNotification')])).toEqual(
      [],
    );
    const page = { items: [example('Syllabus')], total: 1, page: 1, pageSize: 10 };
    expect(responseProblems('GET', '/syllabi?page=1', 200, page)).toEqual([]);
  });

  it('refuses a field that the contract does not name, at any depth', () => {
    const leaking = { ...user, passwordHash: 'x' };
    expect(responseProblems('GET', '/users/1', 200, leaking)).not.toEqual([]);
    expect(responseProblems('GET', '/auth/session', 200, { user: leaking })).not.toEqual([]);
    const syllabus = { ...example('Syllabus'), author: user };
    expect(responseProblems('GET', '/syllabi/1', 200, syllabus)).not.toEqual([]);
  });

  it('refuses missing fields and badly written dates', () => {
    expect(responseProblems('GET', '/users/1', 200, { ...user, name: undefined })).not.toEqual([]);
    const createdAt = 'Mon Aug 03 2026';
    expect(responseProblems('GET', '/users/1', 200, { ...user, createdAt })).not.toEqual([]);
  });

  it('refuses addresses, statuses and bodies that the contract does not have', () => {
    expect(responseProblems('GET', '/nothing', 200, {})).not.toEqual([]);
    expect(responseProblems('GET', '/users/1', 418, {})).not.toEqual([]);
    expect(responseProblems('POST', '/auth/logout', 204, {})).not.toEqual([]);
  });
});

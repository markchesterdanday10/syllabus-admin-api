import { describe, expect, it } from 'vitest';
import type { Page } from '../http/list-query.ts';
import { expectError, type ApiClient } from '../testing/api-client.ts';
import { useApi } from '../testing/api.ts';
import type { Subject } from './subject.ts';

const api = useApi();

const VALUES = {
  courseCode: ' NEW-100 ',
  title: ' New Subject ',
  description: ' About it. ',
  creditUnits: 1.5,
};
const ALL_FIELDS = ['courseCode', 'title', 'description', 'creditUnits'];

const create = (client: ApiClient, changes: object = {}) =>
  client.send<Subject>('POST', '/subjects', { ...VALUES, ...changes });
const replace = (client: ApiClient, id: string, changes: object = {}) =>
  client.send<Subject>('PUT', `/subjects/${id}`, { ...VALUES, ...changes });

describe('without a session', () => {
  it.each([
    ['GET', '/subjects?page=0'],
    ['GET', '/subjects/nope'],
    ['POST', '/subjects'],
    ['PUT', '/subjects/nope'],
  ] as const)('%s %s is refused before any other check', async (method, path) => {
    await expectError(api.visitor().send(method, path), 401, 'unauthenticated');
  });
});

describe('reading subjects', () => {
  it.each(['faculty', 'chair', 'admin'] as const)('is open to %s', async (who) => {
    const client = await api.logIn(who);
    const { status, body } = await client.send<Page<Subject>>('GET', '/subjects');
    expect(status).toBe(200);
    expect(body).toMatchObject({ total: 12, page: 1, pageSize: 10 });
    expect(body.items).toHaveLength(10);
    const first = await client.send<Subject>('GET', '/subjects/subject-01');
    expect(first.body).toEqual({
      id: 'subject-01',
      courseCode: 'WMAD-101',
      title: 'Web Fundamentals',
      description: 'HTML, CSS and JavaScript basics.',
      creditUnits: 3,
      createdAt: '2024-07-11T09:00:00.000Z',
      updatedAt: '2024-07-11T09:00:00.000Z',
    });
  });

  it('answers 404 for an unknown ID', async () => {
    const client = await api.logIn('faculty');
    await expectError(client.send('GET', '/subjects/nope'), 404, 'not-found');
  });

  it('pages, sorts and searches', async () => {
    const client = await api.logIn('faculty');
    const codes = async (query: string) =>
      (await client.send<Page<Subject>>('GET', `/subjects?${query}`)).body.items.map(
        ({ courseCode }) => courseCode,
      );
    expect(await codes('pageSize=2')).toEqual(['BA-101', 'BA-201']);
    expect(await codes('pageSize=5&page=3')).toEqual(['WMAD-202', 'WMAD-301']);
    expect((await codes('sort=creditUnits&direction=desc'))[0]).toBe('SM-301');
    expect((await codes('sort=creditUnits'))[0]).toBe('SM-202');
    expect(await codes('search=%20wmad-2%20')).toEqual(['WMAD-201', 'WMAD-202']);
    expect(await codes('search=VISUAL')).toEqual(['BA-201']);
  });

  it('refuses a query that the contract does not allow', async () => {
    const client = await api.logIn('faculty');
    const query = 'page=0&pageSize=101&sort=description&direction=up';
    const answer = client.send('GET', `/subjects?${query}`);
    await expectError(answer, 422, 'validation-failed', ['page', 'pageSize', 'sort', 'direction']);
  });
});

describe('changing subjects', () => {
  it.each(['faculty', 'chair'] as const)(
    'is refused for %s before the ID and the values are checked',
    async (who) => {
      const client = await api.logIn(who);
      await expectError(client.send('POST', '/subjects', {}), 403, 'forbidden');
      await expectError(client.send('PUT', '/subjects/nope', {}), 403, 'forbidden');
      await expectError(replace(client, 'subject-01'), 403, 'forbidden');
      expect(await api.collections.subjects.countDocuments({ title: 'New Subject' })).toBe(0);
    },
  );

  it('needs the XSRF token', async () => {
    const client = await api.logIn('admin');
    client.cookies.delete('XSRF-TOKEN');
    await expectError(create(client), 403, 'forbidden');
  });

  it('creates and replaces a subject with trimmed values', async () => {
    const client = await api.logIn('admin');
    const created = await create(client, { id: 'mine', createdAt: 'never' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      courseCode: 'NEW-100',
      title: 'New Subject',
      description: 'About it.',
      creditUnits: 1.5,
    });
    const { id, createdAt, updatedAt } = created.body;
    expect(id).toMatch(/^[\da-f-]{36}$/);
    expect(updatedAt).toBe(createdAt);

    const replaced = await replace(client, id, { courseCode: 'new-100', creditUnits: 12 });
    expect(replaced.status).toBe(200);
    expect(replaced.body).toMatchObject({ id, courseCode: 'new-100', creditUnits: 12, createdAt });
    expect(replaced.body.updatedAt >= updatedAt).toBe(true);
    expect((await client.send('GET', `/subjects/${id}`)).body).toEqual(replaced.body);
  });

  it('checks every field, after the ID', async () => {
    const client = await api.logIn('admin');
    await expectError(client.send('PUT', '/subjects/nope', {}), 404, 'not-found');
    await expectError(client.send('POST', '/subjects', {}), 422, 'validation-failed', ALL_FIELDS);
    const tooLong = {
      courseCode: 'x'.repeat(21),
      title: 'x'.repeat(201),
      description: 'x'.repeat(5001),
      creditUnits: 12.5,
    };
    const answer = replace(client, 'subject-01', tooLong);
    await expectError(answer, 422, 'validation-failed', ALL_FIELDS);
    for (const body of [undefined, ['a'], 'text']) {
      await expectError(client.send('POST', '/subjects', body), 422, 'validation-failed');
    }
  });

  it.each([0, -1, 1.25, 1e300, '3', null, {}])('refuses %j credit units', async (creditUnits) => {
    const client = await api.logIn('admin');
    await expectError(create(client, { creditUnits }), 422, 'validation-failed', ['creditUnits']);
  });

  it('refuses a course code already in use, ignoring case', async () => {
    const client = await api.logIn('admin');
    const taken = { courseCode: 'wmad-101' };
    await expectError(create(client, taken), 409, 'conflict', ['courseCode']);
    await expectError(replace(client, 'subject-02', taken), 409, 'conflict', ['courseCode']);
    expect((await replace(client, 'subject-01', taken)).body.courseCode).toBe('wmad-101');
  });

  it('gives a course code to only one of several requests at the same moment', async () => {
    const client = await api.logIn('admin');
    const answers = await Promise.all(Array.from({ length: 8 }, () => create(client)));
    expect(answers.filter(({ status }) => status === 201)).toHaveLength(1);
    expect(answers.filter(({ status }) => status === 409)).toHaveLength(7);
  });
});

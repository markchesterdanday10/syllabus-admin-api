import { describe, expect, it } from 'vitest';
import type { Page } from '../http/list-query.ts';
import { expectError } from '../testing/api-client.ts';
import { useApi } from '../testing/api.ts';
import type { Subject } from './subject.ts';

const api = useApi();

describe('without a session', () => {
  it.each(['/subjects?page=0', '/subjects/subject-01', '/subjects/nope'])(
    'GET %s is refused before any other check',
    async (path) => {
      await expectError(api.visitor().send('GET', path), 401, 'unauthenticated');
    },
  );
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

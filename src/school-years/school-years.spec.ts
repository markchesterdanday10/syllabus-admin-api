import { describe, expect, it } from 'vitest';
import type { Page } from '../http/list-query.ts';
import { expectError, type ApiClient } from '../testing/api-client.ts';
import { useApi } from '../testing/api.ts';
import type { SchoolYear } from './school-year.ts';

const api = useApi();

const VALUES = { startDate: '2030-08-01', endDate: '2031-05-30', status: 'open' };

const create = (client: ApiClient, changes: object = {}) =>
  client.send<SchoolYear>('POST', '/school-years', { ...VALUES, ...changes });
const replace = (client: ApiClient, id: string, changes: object = {}) =>
  client.send<SchoolYear>('PUT', `/school-years/${id}`, { ...VALUES, ...changes });

describe('without a session', () => {
  it.each([
    ['GET', '/school-years?page=0'],
    ['GET', '/school-years/nope'],
    ['POST', '/school-years'],
    ['PUT', '/school-years/nope'],
  ] as const)('%s %s is refused before any other check', async (method, path) => {
    await expectError(api.visitor().send(method, path), 401, 'unauthenticated');
  });
});

describe('reading school years', () => {
  it.each(['faculty', 'chair', 'admin'] as const)('is open to %s, newest first', async (who) => {
    const client = await api.logIn(who);
    const { status, body } = await client.send<Page<SchoolYear>>('GET', '/school-years');
    expect(status).toBe(200);
    expect(body.items.map(({ title }) => title)).toEqual([
      'SY 2027-2028',
      'SY 2026-2027',
      'SY 2025-2026',
      'SY 2024-2025',
    ]);
    const first = await client.send<SchoolYear>('GET', '/school-years/school-year-01');
    expect(first.body).toEqual({
      id: 'school-year-01',
      title: 'SY 2024-2025',
      startDate: '2024-08-05',
      endDate: '2025-05-30',
      status: 'closed',
      createdAt: '2024-07-21T09:00:00.000Z',
    });
  });

  it('answers 404 for an unknown ID', async () => {
    const client = await api.logIn('faculty');
    await expectError(client.send('GET', '/school-years/nope'), 404, 'not-found');
  });

  it('filters, sorts and searches', async () => {
    const client = await api.logIn('faculty');
    const titles = async (query: string) =>
      (await client.send<Page<SchoolYear>>('GET', `/school-years?${query}`)).body.items.map(
        ({ title }) => title,
      );
    expect(await titles('status=closed')).toEqual(['SY 2025-2026', 'SY 2024-2025']);
    expect(await titles('status=open&direction=asc')).toEqual(['SY 2026-2027', 'SY 2027-2028']);
    expect((await titles('sort=title'))[0]).toBe('SY 2027-2028');
    expect(await titles('search=2026')).toEqual(['SY 2026-2027', 'SY 2025-2026']);
    await expectError(
      client.send('GET', '/school-years?status=ended&sort=status'),
      422,
      'validation-failed',
      ['status', 'sort'],
    );
  });
});

describe('changing school years', () => {
  it.each(['faculty', 'chair'] as const)(
    'is refused for %s before the ID and the values are checked',
    async (who) => {
      const client = await api.logIn(who);
      await expectError(client.send('POST', '/school-years', {}), 403, 'forbidden');
      await expectError(client.send('PUT', '/school-years/nope', {}), 403, 'forbidden');
      await expectError(replace(client, 'school-year-01'), 403, 'forbidden');
      const { schoolYears } = api.collections;
      expect(await schoolYears.countDocuments({ title: { $ne: 'SY 2030-2031' } })).toBe(4);
    },
  );

  it('creates and replaces a school year, making the title from the dates', async () => {
    const client = await api.logIn('admin');
    const created = await create(client, { title: 'Mine' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ ...VALUES, title: 'SY 2030-2031' });
    const { id, createdAt } = created.body;
    const changes = { startDate: '2031-08-01', endDate: '2032-05-30', status: 'closed' };
    const replaced = await replace(client, id, changes);
    expect(replaced.status).toBe(200);
    expect(replaced.body).toEqual({ ...changes, id, title: 'SY 2031-2032', createdAt });
    expect((await client.send('GET', `/school-years/${id}`)).body).toEqual(replaced.body);
  });

  it('checks the dates and the status, after the ID', async () => {
    const client = await api.logIn('admin');
    await expectError(client.send('PUT', '/school-years/nope', {}), 404, 'not-found');
    const empty = client.send('POST', '/school-years', {});
    await expectError(empty, 422, 'validation-failed', ['startDate', 'endDate', 'status']);
    const badDate = create(client, { startDate: '2032-02-30' });
    await expectError(badDate, 422, 'validation-failed', ['startDate']);
    for (const endDate of ['2030-08-01', '2029-05-30']) {
      await expectError(create(client, { endDate }), 422, 'validation-failed', ['endDate']);
      const change = replace(client, 'school-year-01', { endDate });
      await expectError(change, 422, 'validation-failed', ['endDate']);
    }
  });

  it('refuses a second school year with the same years', async () => {
    const client = await api.logIn('admin');
    const taken = { startDate: '2026-09-01', endDate: '2027-06-30' };
    await expectError(create(client, taken), 409, 'conflict', ['startDate']);
    await expectError(replace(client, 'school-year-04', taken), 409, 'conflict', ['startDate']);
    expect((await replace(client, 'school-year-03', taken)).body).toMatchObject(taken);
    const answers = await Promise.all(Array.from({ length: 8 }, () => create(client)));
    expect(answers.filter(({ status }) => status === 201)).toHaveLength(1);
    expect(answers.filter(({ status }) => status === 409)).toHaveLength(7);
  });
});

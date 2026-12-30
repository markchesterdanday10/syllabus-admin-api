import { describe, expect, it } from 'vitest';
import type { Page } from '../http/list-query.ts';
import { expectError } from '../testing/api-client.ts';
import { useApi } from '../testing/api.ts';
import type { SchoolYear } from './school-year.ts';

const api = useApi();

describe('without a session', () => {
  it.each([
    ['GET', '/school-years?page=0'],
    ['GET', '/school-years/nope'],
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

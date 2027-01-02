import { beforeEach, describe, expect, it } from 'vitest';
import type { Page } from '../../shared/list-query.types.ts';
import type { ApiClient } from '../../testing/api-client.ts';
import { useApi } from '../../testing/api.utils.ts';
import { expectError } from '../../testing/errors.utils.ts';
import { newSchoolYear, newSyllabus } from '../../testing/records.utils.ts';
import { createSchoolYear, NEW_SCHOOL_YEAR, replaceSchoolYear } from './school-years.spec.utils.ts';
import type { SchoolYear } from './school-years.types.ts';

const api = useApi();

beforeEach(async () => {
  const { schoolYears, syllabi } = api.collections;
  await schoolYears.insertMany([
    newSchoolYear({ _id: 'current', title: 'SY 2026-2027' }),
    newSchoolYear({
      _id: 'used',
      title: 'SY 2025-2026',
      startDate: '2025-08-04',
      endDate: '2026-05-29',
      status: 'closed',
      createdAt: new Date('2025-07-01T09:00:00Z'),
    }),
    newSchoolYear({
      _id: 'unused',
      title: 'SY 2027-2028',
      startDate: '2027-08-02',
      endDate: '2028-05-26',
    }),
  ]);
  await syllabi.insertOne(newSyllabus({ _id: 'syllabus', schoolYearId: 'used' }));
});

describe('without a session', () => {
  it.each([
    ['GET', '/school-years?page=0'],
    ['GET', '/school-years/nope'],
    ['POST', '/school-years'],
    ['PUT', '/school-years/nope'],
    ['DELETE', '/school-years/nope'],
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
    ]);
    const first = await client.send<SchoolYear>('GET', '/school-years/used');
    expect(first.body).toEqual({
      id: 'used',
      title: 'SY 2025-2026',
      startDate: '2025-08-04',
      endDate: '2026-05-29',
      status: 'closed',
      createdAt: '2025-07-01T09:00:00.000Z',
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
    expect(await titles('status=closed')).toEqual(['SY 2025-2026']);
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
      await expectError(replaceSchoolYear(client, 'used'), 403, 'forbidden');
      await expectError(client.send('DELETE', '/school-years/nope'), 403, 'forbidden');
      await expectError(client.send('DELETE', '/school-years/unused'), 403, 'forbidden');
      const { schoolYears } = api.collections;
      expect(await schoolYears.countDocuments({ title: { $ne: 'SY 2030-2031' } })).toBe(3);
    },
  );

  it('creates and replaces a school year, making the title from the dates', async () => {
    const client = await api.logIn('admin');
    const created = await createSchoolYear(client, { title: 'Mine' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ ...NEW_SCHOOL_YEAR, title: 'SY 2030-2031' });
    const { id, createdAt } = created.body;
    const changes = { startDate: '2031-08-01', endDate: '2032-05-30', status: 'closed' };
    const replaced = await replaceSchoolYear(client, id, changes);
    expect(replaced.status).toBe(200);
    expect(replaced.body).toEqual({ ...changes, id, title: 'SY 2031-2032', createdAt });
    expect((await client.send('GET', `/school-years/${id}`)).body).toEqual(replaced.body);
  });

  it('checks the dates and the status, after the ID', async () => {
    const client = await api.logIn('admin');
    await expectError(client.send('PUT', '/school-years/nope', {}), 404, 'not-found');
    const empty = client.send('POST', '/school-years', {});
    await expectError(empty, 422, 'validation-failed', ['startDate', 'endDate', 'status']);
    const badDate = createSchoolYear(client, { startDate: '2032-02-30' });
    await expectError(badDate, 422, 'validation-failed', ['startDate']);
    for (const endDate of ['2030-08-01', '2029-05-30']) {
      await expectError(createSchoolYear(client, { endDate }), 422, 'validation-failed', [
        'endDate',
      ]);
      const change = replaceSchoolYear(client, 'used', { endDate });
      await expectError(change, 422, 'validation-failed', ['endDate']);
    }
  });

  it('refuses a second school year with the same years', async () => {
    const client = await api.logIn('admin');
    const taken = { startDate: '2026-09-01', endDate: '2027-06-30' };
    await expectError(createSchoolYear(client, taken), 409, 'conflict', ['startDate']);
    await expectError(replaceSchoolYear(client, 'unused', taken), 409, 'conflict', ['startDate']);
    expect((await replaceSchoolYear(client, 'current', taken)).body).toMatchObject(taken);
    const answers = await Promise.all(Array.from({ length: 8 }, () => createSchoolYear(client)));
    expect(answers.filter(({ status }) => status === 201)).toHaveLength(1);
    expect(answers.filter(({ status }) => status === 409)).toHaveLength(7);
  });
});

describe('deleting a school year', () => {
  const remove = (client: ApiClient, id: string) => client.send('DELETE', `/school-years/${id}`);

  it('works only when no syllabus uses it', async () => {
    const client = await api.logIn('admin');
    await expectError(remove(client, 'used'), 409, 'conflict');
    expect((await client.send('GET', '/school-years/used')).status).toBe(200);
    expect((await remove(client, 'unused')).status).toBe(204);
    await expectError(client.send('GET', '/school-years/unused'), 404, 'not-found');
    await expectError(remove(client, 'unused'), 404, 'not-found');
  });

  it('waits for a syllabus that is being saved at the same moment', async () => {
    const client = await api.logIn('admin');
    const { database } = api;
    const { syllabi } = database.collections;
    let removal: ReturnType<typeof remove> | undefined;
    await database.transaction(async (session) => {
      await database.lock('syllabus-references', session);
      removal ??= remove(client, 'unused');
      // Long enough for the removal to finish if it did not wait.
      await new Promise((resolve) => setTimeout(resolve, 200));
      const change = { $set: { schoolYearId: 'unused' } };
      await syllabi.updateOne({ _id: 'syllabus' }, change, { session });
    });
    await expectError(removal ?? Promise.reject(new Error('Not sent.')), 409, 'conflict');
    expect((await client.send('GET', '/school-years/unused')).status).toBe(200);
  });
});

import { beforeEach, describe, expect, it } from 'vitest';
import type { Page } from '../../shared/list-query.types.ts';
import type { ApiClient } from '../../testing/api-client.ts';
import { useApi } from '../../testing/api.utils.ts';
import { expectError } from '../../testing/errors.utils.ts';
import { newSubject, newSyllabus } from '../../testing/records.utils.ts';
import { createSubject, replaceSubject } from './subjects.spec.utils.ts';
import type { Subject } from './subjects.types.ts';

const api = useApi();
const ALL_FIELDS = ['courseCode', 'title', 'description', 'creditUnits'];

beforeEach(async () => {
  const { subjects, syllabi } = api.collections;
  const createdAt = new Date('2026-06-01T09:00:00Z');
  await subjects.insertMany([
    newSubject({ _id: 'used', courseCode: 'WMAD-101', createdAt, updatedAt: createdAt }),
    newSubject({ _id: 'unused', courseCode: 'WMAD-202', title: 'Servers', creditUnits: 6 }),
    newSubject({ courseCode: 'WMAD-201', title: 'Mobile Apps', creditUnits: 4 }),
    newSubject({ courseCode: 'BA-201', title: 'Data Visualization' }),
    newSubject({ courseCode: 'BA-101', title: 'Analytics', creditUnits: 1.5 }),
  ]);
  await syllabi.insertOne(newSyllabus({ _id: 'syllabus', subjectId: 'used' }));
});

describe('without a session', () => {
  it.each([
    ['GET', '/subjects?page=0'],
    ['GET', '/subjects/nope'],
    ['POST', '/subjects'],
    ['PUT', '/subjects/nope'],
    ['DELETE', '/subjects/nope'],
  ] as const)('%s %s is refused before any other check', async (method, path) => {
    await expectError(api.visitor().send(method, path), 401, 'unauthenticated');
  });
});

describe('reading subjects', () => {
  it.each(['faculty', 'chair', 'admin'] as const)('is open to %s', async (who) => {
    const client = await api.logIn(who);
    const { status, body } = await client.send<Page<Subject>>('GET', '/subjects');
    expect(status).toBe(200);
    expect(body).toMatchObject({ total: 5, page: 1, pageSize: 10 });
    expect(body.items).toHaveLength(5);
    const first = await client.send<Subject>('GET', '/subjects/used');
    expect(first.body).toEqual({
      id: 'used',
      courseCode: 'WMAD-101',
      title: 'Web Fundamentals',
      description: 'Basics.',
      creditUnits: 3,
      createdAt: '2026-06-01T09:00:00.000Z',
      updatedAt: '2026-06-01T09:00:00.000Z',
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
    expect(await codes('pageSize=2&page=3')).toEqual(['WMAD-202']);
    expect((await codes('sort=creditUnits&direction=desc'))[0]).toBe('WMAD-202');
    expect((await codes('sort=creditUnits'))[0]).toBe('BA-101');
    expect(await codes('search=%20wmad-2%20')).toEqual(['WMAD-201', 'WMAD-202']);
    expect(await codes('search=VISUAL')).toEqual(['BA-201']);
  });

  it('gives 10 on a page when the query does not say how many', async () => {
    await api.collections.subjects.insertMany(Array.from({ length: 6 }, () => newSubject()));
    const client = await api.logIn('faculty');
    const { body } = await client.send<Page<Subject>>('GET', '/subjects');
    expect(body.total).toBe(11);
    expect(body.items).toHaveLength(10);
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
      await expectError(replaceSubject(client, 'used'), 403, 'forbidden');
      await expectError(client.send('DELETE', '/subjects/nope'), 403, 'forbidden');
      await expectError(client.send('DELETE', '/subjects/unused'), 403, 'forbidden');
      const { subjects } = api.collections;
      expect(await subjects.countDocuments({ title: { $ne: 'New Subject' } })).toBe(5);
    },
  );

  it('needs the XSRF token', async () => {
    const client = await api.logIn('admin');
    client.cookies.delete('XSRF-TOKEN');
    await expectError(createSubject(client), 403, 'forbidden');
  });

  it('creates and replaces a subject with trimmed values', async () => {
    const client = await api.logIn('admin');
    const created = await createSubject(client, { id: 'mine', createdAt: 'never' });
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

    const replaced = await replaceSubject(client, id, { courseCode: 'new-100', creditUnits: 12 });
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
    const answer = replaceSubject(client, 'used', tooLong);
    await expectError(answer, 422, 'validation-failed', ALL_FIELDS);
    for (const body of [undefined, ['a'], 'text']) {
      await expectError(client.send('POST', '/subjects', body), 422, 'validation-failed');
    }
  });

  it.each([0, -1, 1.25, 1e300, '3', null, {}])('refuses %j credit units', async (creditUnits) => {
    const client = await api.logIn('admin');
    await expectError(createSubject(client, { creditUnits }), 422, 'validation-failed', [
      'creditUnits',
    ]);
  });

  it('refuses a course code already in use, ignoring case', async () => {
    const client = await api.logIn('admin');
    const taken = { courseCode: 'wmad-101' };
    await expectError(createSubject(client, taken), 409, 'conflict', ['courseCode']);
    await expectError(replaceSubject(client, 'unused', taken), 409, 'conflict', ['courseCode']);
    expect((await replaceSubject(client, 'used', taken)).body.courseCode).toBe('wmad-101');
  });

  it('gives a course code to only one of several requests at the same moment', async () => {
    const client = await api.logIn('admin');
    const answers = await Promise.all(Array.from({ length: 8 }, () => createSubject(client)));
    expect(answers.filter(({ status }) => status === 201)).toHaveLength(1);
    expect(answers.filter(({ status }) => status === 409)).toHaveLength(7);
  });
});

describe('deleting a subject', () => {
  const remove = (client: ApiClient, id: string) => client.send('DELETE', `/subjects/${id}`);

  it('works only when no syllabus uses it', async () => {
    const client = await api.logIn('admin');
    await expectError(remove(client, 'used'), 409, 'conflict');
    expect((await client.send('GET', '/subjects/used')).status).toBe(200);
    expect((await remove(client, 'unused')).status).toBe(204);
    await expectError(client.send('GET', '/subjects/unused'), 404, 'not-found');
    await expectError(remove(client, 'unused'), 404, 'not-found');
  });

  it('is possible when only a past version of a syllabus names it', async () => {
    await api.collections.syllabusVersions.insertOne({
      _id: 'version',
      syllabusId: 'syllabus',
      title: 'Servers: Day section',
      description: 'Weekly topics.',
      status: 'needs-revisions',
      subject: { id: 'unused', courseCode: 'WMAD-202', title: 'Servers' },
      schoolYear: { id: 'school-year', title: 'SY 2026-2027' },
      file: null,
      version: 1,
      replacedById: 'faculty',
      replacedAt: new Date(),
    });
    expect((await remove(await api.logIn('admin'), 'unused')).status).toBe(204);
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
      const change = { $set: { subjectId: 'unused' } };
      await syllabi.updateOne({ _id: 'syllabus' }, change, { session });
    });
    await expectError(removal ?? Promise.reject(new Error('Not sent.')), 409, 'conflict');
    expect((await client.send('GET', '/subjects/unused')).status).toBe(200);
  });
});

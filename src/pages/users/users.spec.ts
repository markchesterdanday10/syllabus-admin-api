import { beforeEach, describe, expect, it } from 'vitest';
import type { Page } from '../../shared/list-query.types.ts';
import type { Syllabus } from '../../shared/syllabi.types.ts';
import type { User } from '../../shared/users.types.ts';
import type { ApiClient } from '../../testing/api-client.ts';
import { useApi } from '../../testing/api.utils.ts';
import { expectError } from '../../testing/errors.utils.ts';
import { newSchoolYear, newSubject, newSyllabus } from '../../testing/records.utils.ts';
import { listUserNames, listUsers } from './users.spec.utils.ts';

const api = useApi();

/** People of other departments, next to the three accounts of `useApi()`. */
beforeEach(async () => {
  await api.addUser({
    _id: 'jamie',
    employeeId: 'EMP-0004',
    name: 'Jamie Okafor',
    email: 'jamie.okafor@example.com',
    department: 'business-analytics',
    createdAt: new Date('2026-06-01T09:00:00Z'),
  });
  await api.addUser({
    _id: 'priya',
    employeeId: 'EMP-0005',
    name: 'Priya Nair',
    email: 'priya.nair@example.com',
    department: 'business-analytics',
    role: 'administrator',
  });
  await api.addUser({
    _id: 'casey',
    employeeId: 'EMP-0006',
    name: 'Casey Kim',
    department: 'service-management',
    role: 'area-chair',
  });
});

describe('who may use these addresses', () => {
  const addresses = [
    ['GET', '/users?sort=nope'],
    ['GET', '/users/nope'],
    ['GET', '/users/admin'],
    ['GET', '/users/nope/syllabi?page=0'],
    ['PATCH', '/users/nope'],
    ['PATCH', '/users/admin'],
  ] as const;

  it.each(addresses)('%s %s needs a session', async (method, path) => {
    await expectError(api.visitor().send(method, path), 401, 'unauthenticated');
  });

  it.each(addresses)('%s %s is refused for faculty before any other check', async (...request) => {
    const client = await api.logIn('faculty');
    await expectError(client.send(...request), 403, 'forbidden');
  });
});

describe('listing users', () => {
  it('gives an administrator everyone, by name', async () => {
    const { items, total } = await listUsers(await api.logIn('admin'));
    expect(total).toBe(6);
    expect(items.map(({ name }) => name)).toEqual([
      'Alex Rivera',
      'Casey Kim',
      'Jamie Okafor',
      'Morgan Lee',
      'Priya Nair',
      'Sam Torres',
    ]);
    expect(items[2]).toEqual({
      id: 'jamie',
      employeeId: 'EMP-0004',
      name: 'Jamie Okafor',
      email: 'jamie.okafor@example.com',
      department: 'business-analytics',
      role: 'faculty',
      createdAt: '2026-06-01T09:00:00.000Z',
    });
  });

  it('filters, sorts and searches', async () => {
    const client = await api.logIn('admin');
    expect((await listUsers(client, '&department=business-analytics')).total).toBe(2);
    expect((await listUsers(client, '&role=area-chair')).total).toBe(2);
    expect(await listUserNames(client, '&role=area-chair&department=wmad')).toEqual(['Morgan Lee']);
    expect((await listUserNames(client, '&sort=employeeId&direction=desc'))[0]).toBe('Casey Kim');
    expect(await listUserNames(client, '&search=torres')).toEqual(['Sam Torres']);
    expect(await listUserNames(client, '&search=priya.nair@')).toEqual(['Priya Nair']);
    expect(await listUserNames(client, '&search=emp-0004')).toEqual(['Jamie Okafor']);
  });

  it('refuses a query that the contract does not allow', async () => {
    const client = await api.logIn('chair');
    const query = '/users?sort=passwordHash&role=boss&department=it';
    const fields = ['sort', 'role', 'department'];
    await expectError(client.send('GET', query), 422, 'validation-failed', fields);
  });

  it('gives an area chair only their own department, whatever they ask for', async () => {
    const client = await api.logIn('chair');
    const { items, total } = await listUsers(client);
    expect(total).toBe(3);
    expect(new Set(items.map(({ department }) => department))).toEqual(new Set(['wmad']));
    expect(await listUserNames(client, '&department=wmad&role=administrator')).toEqual([
      'Alex Rivera',
    ]);
    expect(await listUsers(client, '&department=service-management')).toMatchObject({
      items: [],
      total: 0,
    });
    // Jamie works in another department.
    expect((await listUsers(client, '&search=jamie')).total).toBe(0);
  });
});

describe('opening a user', () => {
  it('works for everyone when an administrator asks', async () => {
    const client = await api.logIn('admin');
    expect((await client.send<User>('GET', '/users/jamie')).body.name).toBe('Jamie Okafor');
    await expectError(client.send('GET', '/users/nope'), 404, 'not-found');
  });

  it('works only in their own department when an area chair asks', async () => {
    const client = await api.logIn('chair');
    expect((await client.send<User>('GET', '/users/faculty')).body.name).toBe('Sam Torres');
    await expectError(client.send('GET', '/users/jamie'), 403, 'forbidden');
    await expectError(client.send('GET', '/users/nope'), 404, 'not-found');
  });

  it('follows a change of department or role at once', async () => {
    const client = await api.logIn('chair');
    const { users } = api.collections;
    await users.updateOne({ _id: 'chair' }, { $set: { department: 'business-analytics' } });
    expect((await client.send('GET', '/users/jamie')).status).toBe(200);
    await expectError(client.send('GET', '/users/faculty'), 403, 'forbidden');
    await users.updateOne({ _id: 'chair' }, { $set: { role: 'faculty' } });
    await expectError(client.send('GET', '/users/jamie'), 403, 'forbidden');
  });
});

describe("a user's syllabi", () => {
  const syllabiOf = async (client: ApiClient, id: string, query = '') =>
    (await client.send<Page<Syllabus>>('GET', `/users/${id}/syllabi${query}`)).body;

  beforeEach(async () => {
    const { subjects, schoolYears, syllabi } = api.collections;
    await subjects.insertMany([
      newSubject({ _id: 'web', courseCode: 'WMAD-101', title: 'Web Fundamentals' }),
      newSubject({ _id: 'mobile', courseCode: 'WMAD-201', title: 'Mobile Apps' }),
    ]);
    await schoolYears.insertMany([
      newSchoolYear({ _id: 'last-year', title: 'SY 2025-2026' }),
      newSchoolYear({ _id: 'this-year', title: 'SY 2026-2027' }),
    ]);
    // Not in the order of their IDs or last changes, so a missing sort shows.
    await syllabi.insertMany([
      newSyllabus({
        _id: 'syllabus-2',
        title: 'Web Fundamentals: Day section',
        status: 'approved',
        authorId: 'faculty',
        subjectId: 'web',
        schoolYearId: 'this-year',
        file: { name: 'web.pdf', mimeType: 'application/pdf', sizeBytes: 201728 },
        version: 2,
        createdAt: new Date('2026-06-18T09:00:00Z'),
        updatedAt: new Date('2026-07-13T14:00:00Z'),
      }),
      newSyllabus({
        _id: 'syllabus-3',
        title: 'Web Fundamentals: Evening section',
        status: 'needs-revisions',
        authorId: 'faculty',
        subjectId: 'web',
        schoolYearId: 'last-year',
        updatedAt: new Date('2025-07-01T09:00:00Z'),
      }),
      newSyllabus({
        _id: 'syllabus-1',
        title: 'Mobile Apps: Day section',
        authorId: 'faculty',
        subjectId: 'mobile',
        schoolYearId: 'this-year',
        updatedAt: new Date('2026-08-01T09:00:00Z'),
      }),
      newSyllabus({ authorId: 'jamie', subjectId: 'web', schoolYearId: 'this-year' }),
    ]);
  });

  it('come with their author, subject and school year, last changed first', async () => {
    const { items, total } = await syllabiOf(await api.logIn('admin'), 'faculty');
    expect(total).toBe(3);
    expect(items.map(({ id }) => id)).toEqual(['syllabus-1', 'syllabus-2', 'syllabus-3']);
    expect(items[1]).toEqual({
      id: 'syllabus-2',
      title: 'Web Fundamentals: Day section',
      description: 'Weekly topics.',
      status: 'approved',
      author: { id: 'faculty', name: 'Sam Torres', department: 'wmad' },
      subject: { id: 'web', courseCode: 'WMAD-101', title: 'Web Fundamentals' },
      schoolYear: { id: 'this-year', title: 'SY 2026-2027' },
      file: { name: 'web.pdf', mimeType: 'application/pdf', sizeBytes: 201728 },
      version: 2,
      createdAt: '2026-06-18T09:00:00.000Z',
      updatedAt: '2026-07-13T14:00:00.000Z',
    });
  });

  it('can be filtered, sorted and searched, but not switched to another author', async () => {
    const client = await api.logIn('admin');
    const total = async (query: string) => (await syllabiOf(client, 'faculty', query)).total;
    expect(await total('?authorId=jamie')).toBe(3);
    expect(await total('?status=needs-revisions')).toBe(1);
    expect(await total('?subjectId=web')).toBe(2);
    expect(await total('?schoolYearId=this-year&subjectId=web')).toBe(1);
    expect(await total('?subjectId=nope')).toBe(0);
    expect(await total('?search=evening')).toBe(1);
    expect(await total('?search=WMAD-101')).toBe(2);
    expect(await total('?search=torres')).toBe(3);
    // The author is the same everywhere, so the ID decides.
    const { items } = await syllabiOf(client, 'faculty', '?sort=author&pageSize=2');
    expect(items.map(({ id }) => id)).toEqual(['syllabus-1', 'syllabus-2']);
  });

  it('are open to an area chair only for people of their own department', async () => {
    const client = await api.logIn('chair');
    expect((await syllabiOf(client, 'faculty')).total).toBe(3);
    const other = client.send('GET', '/users/jamie/syllabi?page=0');
    await expectError(other, 403, 'forbidden');
    await expectError(client.send('GET', '/users/nope/syllabi?page=0'), 404, 'not-found');
    const wrong = client.send('GET', '/users/faculty/syllabi?sort=nope&status=done');
    await expectError(wrong, 422, 'validation-failed', ['sort', 'status']);
  });
});

describe('changing a user', () => {
  const change = (client: ApiClient, id: string, changes: unknown) =>
    client.send<User>('PATCH', `/users/${id}`, changes);

  it('is refused for an area chair, also in their own department', async () => {
    const client = await api.logIn('chair');
    await expectError(change(client, 'faculty', { name: 'Sam T.' }), 403, 'forbidden');
    await expectError(change(client, 'chair', { role: 'administrator' }), 403, 'forbidden');
    await expectError(change(client, 'nope', {}), 403, 'forbidden');
  });

  it('changes only what is supplied, and never the email', async () => {
    const client = await api.logIn('admin');
    const changes = { role: 'area-chair', department: 'service-management' };
    const { status, body } = await change(client, 'faculty', {
      ...changes,
      email: 'x@example.com',
    });
    expect(status).toBe(200);
    expect(body).toMatchObject({ ...changes, name: 'Sam Torres', email: 'faculty@example.com' });
    expect((await client.send('GET', '/users/faculty')).body).toEqual(body);
  });

  it('gives the new role and department to someone who is signed in', async () => {
    const [admin, faculty] = [await api.logIn('admin'), await api.logIn('faculty')];
    await expectError(faculty.send('GET', '/users'), 403, 'forbidden');
    await change(admin, 'faculty', { role: 'area-chair', department: 'service-management' });
    expect((await listUsers(faculty)).total).toBe(2);
  });

  it('checks the ID, then the values, then conflicts', async () => {
    const client = await api.logIn('admin');
    await expectError(change(client, 'nope', {}), 404, 'not-found');
    for (const body of [{}, { email: 'x@example.com' }, undefined, []]) {
      await expectError(change(client, 'faculty', body), 422, 'validation-failed');
    }
    const wrong = { role: 'boss', department: 'it', name: ' ', employeeId: 'EMP-0001' };
    const answer = change(client, 'faculty', wrong);
    await expectError(answer, 422, 'validation-failed', ['role', 'department', 'name']);
    const taken = { employeeId: 'EMP-0001' };
    await expectError(change(client, 'faculty', taken), 409, 'conflict', ['employeeId']);
    expect((await change(client, 'admin', taken)).status).toBe(200);
  });

  it('keeps the role of the last administrator', async () => {
    const client = await api.logIn('admin');
    expect((await change(client, 'priya', { role: 'faculty' })).status).toBe(200);
    const demotion = change(client, 'admin', { role: 'faculty', name: 'Alex R.' });
    await expectError(demotion, 409, 'conflict', ['role']);
    const allowed = await change(client, 'admin', { role: 'administrator', name: 'Alex' });
    expect(allowed.body).toMatchObject({ role: 'administrator', name: 'Alex' });
  });

  it('keeps one administrator when they all step down at the same moment', async () => {
    const { users } = api.collections;
    await Promise.all(Array.from({ length: 4 }, () => api.addUser({ role: 'administrator' })));
    const administrators = await users.find({ role: 'administrator' }).toArray();
    expect(administrators).toHaveLength(6);
    const clients = await Promise.all(
      administrators.map(async (user) => ({ id: user._id, client: await api.logIn(user) })),
    );
    const answers = await Promise.all(
      clients.map(({ id, client }) => change(client, id, { role: 'faculty' })),
    );
    expect(answers.filter(({ status }) => status === 409)).toHaveLength(1);
    expect(await users.countDocuments({ role: 'administrator' })).toBe(1);
  });
});

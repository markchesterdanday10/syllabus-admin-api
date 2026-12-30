import { describe, expect, it } from 'vitest';
import type { Page } from '../shared/list-query.types.ts';
import type { Syllabus } from '../shared/syllabi.types.ts';
import type { User } from '../shared/users.types.ts';
import { type ApiClient, expectError } from '../testing/api-client.ts';
import { useApi } from '../testing/api.ts';

const api = useApi();

const list = async (client: ApiClient, query = '') =>
  (await client.send<Page<User>>('GET', `/users?pageSize=100${query}`)).body;
const names = async (client: ApiClient, query: string) =>
  (await list(client, query)).items.map(({ name }) => name);

describe('who may use these addresses', () => {
  const addresses = [
    ['GET', '/users?sort=nope'],
    ['GET', '/users/nope'],
    ['GET', '/users/user-01'],
    ['GET', '/users/nope/syllabi?page=0'],
    ['PATCH', '/users/nope'],
    ['PATCH', '/users/user-01'],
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
    const { items, total } = await list(await api.logIn('admin'));
    expect(total).toBe(15);
    expect(items[0]).toEqual({
      id: 'user-01',
      employeeId: 'EMP-0001',
      name: 'Alex Rivera',
      email: 'admin@example.com',
      department: 'wmad',
      role: 'administrator',
      createdAt: '2024-07-01T09:00:00.000Z',
    });
    const all = items.map(({ name }) => name);
    expect(all).toEqual([...all].sort());
  });

  it('filters, sorts and searches', async () => {
    const client = await api.logIn('admin');
    expect((await list(client, '&department=business-analytics')).total).toBe(5);
    expect((await list(client, '&role=area-chair')).total).toBe(3);
    expect(await names(client, '&role=area-chair&department=wmad')).toEqual(['Morgan Lee']);
    expect((await names(client, '&sort=employeeId&direction=desc'))[0]).toBe('Skyler Evans');
    expect(await names(client, '&search=torres')).toEqual(['Sam Torres']);
    expect(await names(client, '&search=priya.nair@')).toEqual(['Priya Nair']);
    expect(await names(client, '&search=emp-0007')).toEqual(['Taylor Quinn']);
  });

  it('refuses a query that the contract does not allow', async () => {
    const client = await api.logIn('chair');
    const query = '/users?sort=passwordHash&role=boss&department=it';
    const fields = ['sort', 'role', 'department'];
    await expectError(client.send('GET', query), 422, 'validation-failed', fields);
  });

  it('gives an area chair only their own department, whatever they ask for', async () => {
    const client = await api.logIn('chair');
    const { items, total } = await list(client);
    expect(total).toBe(5);
    expect(new Set(items.map(({ department }) => department))).toEqual(new Set(['wmad']));
    expect(await names(client, '&department=wmad&role=administrator')).toEqual(['Alex Rivera']);
    expect(await list(client, '&department=service-management')).toMatchObject({
      items: [],
      total: 0,
    });
    // Avery works in another department.
    expect((await list(client, '&search=avery')).total).toBe(0);
  });
});

describe('opening a user', () => {
  it('works for everyone when an administrator asks', async () => {
    const client = await api.logIn('admin');
    expect((await client.send<User>('GET', '/users/user-09')).body.name).toBe('Jamie Okafor');
    await expectError(client.send('GET', '/users/nope'), 404, 'not-found');
  });

  it('works only in their own department when an area chair asks', async () => {
    const client = await api.logIn('chair');
    expect((await client.send<User>('GET', '/users/user-03')).body.name).toBe('Sam Torres');
    await expectError(client.send('GET', '/users/user-09'), 403, 'forbidden');
    await expectError(client.send('GET', '/users/nope'), 404, 'not-found');
  });

  it('follows a change of department or role at once', async () => {
    const client = await api.logIn('chair');
    const { users } = api.collections;
    await users.updateOne({ _id: 'user-02' }, { $set: { department: 'business-analytics' } });
    expect((await client.send('GET', '/users/user-09')).status).toBe(200);
    await expectError(client.send('GET', '/users/user-03'), 403, 'forbidden');
    await users.updateOne({ _id: 'user-02' }, { $set: { role: 'faculty' } });
    await expectError(client.send('GET', '/users/user-09'), 403, 'forbidden');
  });
});

describe("a user's syllabi", () => {
  const syllabiOf = async (client: ApiClient, id: string, query = '') =>
    (await client.send<Page<Syllabus>>('GET', `/users/${id}/syllabi${query}`)).body;

  it('come with their author, subject and school year, last changed first', async () => {
    const { items, total } = await syllabiOf(await api.logIn('admin'), 'user-03');
    expect(total).toBe(11);
    expect(items).toHaveLength(10);
    const changed = items.map(({ updatedAt }) => updatedAt);
    expect(changed).toEqual([...changed].sort().reverse());
    expect(items.find(({ id }) => id === 'syllabus-17')).toEqual({
      id: 'syllabus-17',
      title: 'Web Fundamentals: Day section',
      description: 'Weekly topics, activities and grading for Web Fundamentals, SY 2026-2027.',
      status: 'approved',
      author: { id: 'user-03', name: 'Sam Torres', department: 'wmad' },
      subject: { id: 'subject-01', courseCode: 'WMAD-101', title: 'Web Fundamentals' },
      schoolYear: { id: 'school-year-03', title: 'SY 2026-2027' },
      file: { name: 'web-fundamentals-2026.pdf', mimeType: 'application/pdf', sizeBytes: 201728 },
      version: 2,
      createdAt: '2026-06-18T09:00:00.000Z',
      updatedAt: '2026-07-13T14:00:00.000Z',
    });
  });

  it('can be filtered, sorted and searched, but not switched to another author', async () => {
    const client = await api.logIn('admin');
    const total = async (query: string) => (await syllabiOf(client, 'user-03', query)).total;
    expect(await total('?authorId=user-07')).toBe(11);
    expect(await total('?status=needs-revisions')).toBe(2);
    expect(await total('?subjectId=subject-01')).toBe(4);
    expect(await total('?schoolYearId=school-year-03&subjectId=subject-01')).toBe(2);
    expect(await total('?subjectId=nope')).toBe(0);
    expect(await total('?search=evening')).toBe(5);
    expect(await total('?search=WMAD-101')).toBe(4);
    expect(await total('?search=torres')).toBe(11);
    // The author is the same everywhere, so the ID decides.
    const { items } = await syllabiOf(client, 'user-03', '?sort=author&pageSize=2');
    expect(items.map(({ id }) => id)).toEqual(['syllabus-01', 'syllabus-05']);
  });

  it('are open to an area chair only for people of their own department', async () => {
    const client = await api.logIn('chair');
    expect((await syllabiOf(client, 'user-03')).total).toBe(11);
    const other = client.send('GET', '/users/user-09/syllabi?page=0');
    await expectError(other, 403, 'forbidden');
    await expectError(client.send('GET', '/users/nope/syllabi?page=0'), 404, 'not-found');
    const wrong = client.send('GET', '/users/user-03/syllabi?sort=nope&status=done');
    await expectError(wrong, 422, 'validation-failed', ['sort', 'status']);
  });
});

describe('changing a user', () => {
  const change = (client: ApiClient, id: string, changes: unknown) =>
    client.send<User>('PATCH', `/users/${id}`, changes);

  it('is refused for an area chair, also in their own department', async () => {
    const client = await api.logIn('chair');
    await expectError(change(client, 'user-03', { name: 'Sam T.' }), 403, 'forbidden');
    await expectError(change(client, 'user-02', { role: 'administrator' }), 403, 'forbidden');
    await expectError(change(client, 'nope', {}), 403, 'forbidden');
  });

  it('changes only what is supplied, and never the email', async () => {
    const client = await api.logIn('admin');
    const changes = { role: 'area-chair', department: 'service-management' };
    const { status, body } = await change(client, 'user-03', {
      ...changes,
      email: 'x@example.com',
    });
    expect(status).toBe(200);
    expect(body).toMatchObject({ ...changes, name: 'Sam Torres', email: 'faculty@example.com' });
    expect((await client.send('GET', '/users/user-03')).body).toEqual(body);
  });

  it('gives the new role and department to someone who is signed in', async () => {
    const [admin, faculty] = [await api.logIn('admin'), await api.logIn('faculty')];
    await expectError(faculty.send('GET', '/users'), 403, 'forbidden');
    await change(admin, 'user-03', { role: 'area-chair', department: 'service-management' });
    expect((await list(faculty)).total).toBe(6);
  });

  it('checks the ID, then the values, then conflicts', async () => {
    const client = await api.logIn('admin');
    await expectError(change(client, 'nope', {}), 404, 'not-found');
    for (const body of [{}, { email: 'x@example.com' }, undefined, []]) {
      await expectError(change(client, 'user-03', body), 422, 'validation-failed');
    }
    const wrong = { role: 'boss', department: 'it', name: ' ', employeeId: 'EMP-0001' };
    const answer = change(client, 'user-03', wrong);
    await expectError(answer, 422, 'validation-failed', ['role', 'department', 'name']);
    const taken = { employeeId: 'EMP-0001' };
    await expectError(change(client, 'user-03', taken), 409, 'conflict', ['employeeId']);
    expect((await change(client, 'user-01', taken)).status).toBe(200);
  });

  it('keeps the role of the last administrator', async () => {
    const client = await api.logIn('admin');
    expect((await change(client, 'user-04', { role: 'faculty' })).status).toBe(200);
    const demotion = change(client, 'user-01', { role: 'faculty', name: 'Alex R.' });
    await expectError(demotion, 409, 'conflict', ['role']);
    const allowed = await change(client, 'user-01', { role: 'administrator', name: 'Alex' });
    expect(allowed.body).toMatchObject({ role: 'administrator', name: 'Alex' });
  });

  it('keeps one administrator when they all step down at the same moment', async () => {
    const { users } = api.collections;
    await users.updateMany({ department: 'wmad' }, { $set: { role: 'administrator' } });
    const administrators = await users.find({ role: 'administrator' }).toArray();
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

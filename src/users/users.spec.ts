import { describe, expect, it } from 'vitest';
import type { Page } from '../http/list-query.ts';
import { expectError, type ApiClient } from '../testing/api-client.ts';
import { useApi } from '../testing/api.ts';
import type { User } from './user.ts';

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

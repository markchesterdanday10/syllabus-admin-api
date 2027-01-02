import { describe, expect, it } from 'vitest';
import type { User } from '../../shared/users.types.ts';
import { ACCOUNTS, PASSWORD } from '../../testing/accounts.ts';
import type { ApiClient } from '../../testing/api-client.ts';
import { useApi } from '../../testing/api.utils.ts';
import { expectError } from '../../testing/errors.utils.ts';
import { newSyllabus } from '../../testing/records.utils.ts';
import { getSession } from '../../testing/session.utils.ts';

const api = useApi();

describe('without a session', () => {
  it.each([
    ['PATCH', '/account'],
    ['PUT', '/account/email'],
    ['PUT', '/account/password'],
    ['DELETE', '/account'],
  ] as const)('%s %s is refused before the body is checked', async (method, path) => {
    await expectError(api.visitor().send(method, path, {}), 401, 'unauthenticated');
  });
});

describe('profile', () => {
  it('updates only the supplied fields and ignores a role', async () => {
    const client = await api.logIn('faculty');
    const changes = { name: ' Sam T. ', role: 'administrator' };
    const { status, body } = await client.send<User>('PATCH', '/account', changes);
    expect(status).toBe(200);
    expect(body).toMatchObject({ name: 'Sam T.', role: 'faculty', employeeId: 'EMP-0003' });
    expect((await getSession(client)).body).toEqual({ user: body });
  });

  it('checks the values, and needs at least one known field', async () => {
    const client = await api.logIn('faculty');
    const update = (body: unknown) => client.send('PATCH', '/account', body);
    await expectError(update({ role: 'faculty' }), 422, 'validation-failed');
    await expectError(update([]), 422, 'validation-failed');
    await expectError(update({ name: ' ', department: null }), 422, 'validation-failed', [
      'name',
      'department',
    ]);
  });

  it("refuses another account's employee ID but accepts the current one", async () => {
    const client = await api.logIn('faculty');
    const update = (employeeId: string) => client.send('PATCH', '/account', { employeeId });
    await expectError(update('EMP-0001'), 409, 'conflict', ['employeeId']);
    expect((await update('EMP-0003')).status).toBe(200);
  });

  it('lets everyone but an area chair change their own department', async () => {
    const move = (client: ApiClient) =>
      client.send<User>('PATCH', '/account', { department: 'business-analytics' });
    for (const who of ['faculty', 'admin'] as const) {
      expect((await move(await api.logIn(who))).body.department).toBe('business-analytics');
    }
    const chair = await api.logIn('chair');
    await expectError(move(chair), 403, 'forbidden');
    const unchanged = { name: 'Morgan L.', department: 'wmad' };
    expect((await chair.send<User>('PATCH', '/account', unchanged)).body).toMatchObject(unchanged);
  });
});

describe('email', () => {
  it('changes, checking the password before duplicates', async () => {
    const client = await api.logIn('faculty');
    const change = (email: string, currentPassword: string) =>
      client.send<User>('PUT', '/account/email', { email, currentPassword });
    await expectError(change('admin@example.com', 'wrong'), 422, 'validation-failed', [
      'currentPassword',
    ]);
    await expectError(change('nope', ''), 422, 'validation-failed', ['email', 'currentPassword']);
    await expectError(change('Admin@example.com', PASSWORD), 409, 'conflict', ['email']);
    const { status, body } = await change('Sam@Example.com', PASSWORD);
    expect(status).toBe(200);
    expect(body.email).toBe('sam@example.com');
    expect((await api.logIn({ email: 'sam@example.com' })).cookies.size).toBe(2);
  });

  it("refuses a super admin's email, except to that super admin", async () => {
    const client = await api.logIn('faculty');
    const change = { email: 'Super@Example.com', currentPassword: PASSWORD };
    await expectError(client.send('PUT', '/account/email', change), 409, 'conflict', ['email']);
    await api.collections.users.updateOne(
      { _id: ACCOUNTS.faculty._id },
      { $set: { email: 'super@example.com' } },
    );
    expect((await client.send('PUT', '/account/email', change)).status).toBe(200);
  });

  it('makes reset links that went to the old address useless', async () => {
    const client = await api.logIn('faculty');
    await client.send('POST', '/auth/forgot-password', { email: 'faculty@example.com' });
    await expect.poll(() => api.mails.length).toBe(1);
    const token = new URL(api.mails[0]?.link ?? '').searchParams.get('token');
    const change = { email: 'sam@example.com', currentPassword: PASSWORD };
    expect((await client.send('PUT', '/account/email', change)).status).toBe(200);
    const reset = client.send('POST', '/auth/reset-password', { token, password: 'new-password' });
    await expectError(reset, 422, 'validation-failed', ['token']);
  });
});

describe('password', () => {
  it('changes, and ends only the other sessions of that person', async () => {
    const [here, elsewhere] = [await api.logIn('faculty'), await api.logIn('faculty')];
    const admin = await api.logIn('admin');
    const change = (currentPassword: string, newPassword: string) =>
      here.send('PUT', '/account/password', { currentPassword, newPassword });

    await expectError(change('wrong', 'new-password'), 422, 'validation-failed', [
      'currentPassword',
    ]);
    await expectError(change(PASSWORD, 'short'), 422, 'validation-failed', ['newPassword']);
    expect((await getSession(elsewhere)).status).toBe(200);

    expect((await change(PASSWORD, 'new-password')).status).toBe(204);
    expect((await getSession(here)).status).toBe(200);
    expect((await getSession(admin)).status).toBe(200);
    await expectError(getSession(elsewhere), 401, 'unauthenticated');
    await expectError(change(PASSWORD, 'other-password'), 422, 'validation-failed', [
      'currentPassword',
    ]);
  });

  it('cannot be guessed on a computer that someone left open', async () => {
    const client = await api.logIn('faculty');
    const guess = (currentPassword: string) =>
      client.send('DELETE', '/account', { currentPassword });
    for (let attempt = 1; attempt <= 5; attempt++) {
      await expectError(guess('wrong'), 422, 'validation-failed', ['currentPassword']);
    }
    await expectError(guess(PASSWORD), 429, 'too-many-requests');
    const change = { email: 'thief@example.com', currentPassword: PASSWORD };
    await expectError(client.send('PUT', '/account/email', change), 429, 'too-many-requests');
    // The owner can still log in elsewhere.
    expect((await getSession(await api.logIn('faculty'))).status).toBe(200);
  });
});

describe('deleting an account', () => {
  const remove = (client: ApiClient, currentPassword = PASSWORD) =>
    client.send('DELETE', '/account', { currentPassword });

  it('ends every session but keeps the syllabi, comments and name', async () => {
    const { users, formerUsers, syllabi, comments, notifications, sessions } = api.collections;
    const id = ACCOUNTS.faculty._id;
    const [authorId, userId, syllabusId, createdAt] = [id, id, 'syllabus', new Date()];
    await syllabi.insertOne(newSyllabus({ _id: syllabusId, authorId }));
    await comments.insertOne({ _id: 'comment', syllabusId, authorId, body: 'Done.', createdAt });
    await notifications.insertOne({
      _id: 'notification',
      userId,
      type: 'syllabus-status-changed',
      title: 'Syllabus status: Approved',
      message: 'The status changed to Approved.',
      syllabusId,
      read: false,
      createdAt,
    });

    const [client, elsewhere] = [await api.logIn('faculty'), await api.logIn('faculty')];
    await expectError(remove(client, 'wrong'), 422, 'validation-failed', ['currentPassword']);
    expect((await remove(client)).status).toBe(204);
    expect(client.cookies.size).toBe(0);
    await expectError(getSession(elsewhere), 401, 'unauthenticated');
    const login = { email: 'faculty@example.com', password: PASSWORD };
    await expectError(client.send('POST', '/auth/login', login), 401, 'invalid-credentials');

    expect(await users.findOne({ _id: id })).toBeNull();
    expect(await formerUsers.find().toArray()).toEqual([
      { _id: id, name: 'Sam Torres', department: 'wmad' },
    ]);
    expect(await syllabi.countDocuments({ authorId })).toBe(1);
    expect(await comments.countDocuments({ authorId })).toBe(1);
    expect(await notifications.countDocuments({ userId })).toBe(0);
    expect(await sessions.countDocuments({ userId })).toBe(0);
  });

  it('is refused for the last administrator', async () => {
    const other = await api.addUser({ role: 'administrator' });
    const [first, last] = [await api.logIn(other), await api.logIn('admin')];
    expect((await remove(first)).status).toBe(204);
    await expectError(remove(last, 'wrong'), 422, 'validation-failed', ['currentPassword']);
    await expectError(remove(last), 409, 'conflict');
    expect((await getSession(last)).status).toBe(200);
  });

  it('keeps one administrator when all of them delete their account at the same moment', async () => {
    const { users, formerUsers } = api.collections;
    await Promise.all(Array.from({ length: 5 }, () => api.addUser({ role: 'administrator' })));
    const administrators = await users.find({ role: 'administrator' }).toArray();
    expect(administrators).toHaveLength(6);
    const clients = await Promise.all(administrators.map((user) => api.logIn(user)));
    const answers = await Promise.all(clients.map((client) => remove(client)));
    expect(answers.filter(({ status }) => status === 409)).toHaveLength(1);
    expect(await users.countDocuments({ role: 'administrator' })).toBe(1);
    expect(await formerUsers.countDocuments()).toBe(administrators.length - 1);
  });
});

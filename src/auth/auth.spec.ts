import { describe, expect, it } from 'vitest';
import type { ApiClient } from '../testing/api-client.ts';
import { expectError } from '../testing/api-client.ts';
import { useApi } from '../testing/api.ts';
import { SEED_PASSWORD } from '../testing/seed.ts';
import type { User } from '../users/user.ts';

const api = useApi();

interface Session {
  user: User;
}

const NEW_ACCOUNT = {
  employeeId: ' EMP-9000 ',
  name: ' New Person ',
  email: ' New.Person@Example.com ',
  department: 'wmad',
  password: ' spaced password ',
};

const login = (
  email: string,
  password = SEED_PASSWORD,
  { client = api.visitor(), network = '203.0.113.1' } = {},
) =>
  client.send<Session>('POST', '/auth/login', { email, password }, { 'X-Forwarded-For': network });
const session = (client: ApiClient) => client.send<Session>('GET', '/auth/session');

describe('login', () => {
  it.each([
    ['admin@example.com', 'administrator'],
    ['chair@example.com', 'area-chair'],
    ['faculty@example.com', 'faculty'],
  ])('signs in %s as %s and keeps the session', async (email, role) => {
    const client = api.visitor();
    const { status, body } = await login(email.toUpperCase(), SEED_PASSWORD, { client });
    expect(status).toBe(200);
    expect(body.user).toMatchObject({ email, role });
    expect((await session(client)).body).toEqual(body);
  });

  it('answers the same for an unknown email and a wrong password', async () => {
    const [unknown, wrong] = await Promise.all([
      login('nobody@example.com'),
      login('admin@example.com', 'short'),
    ]);
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
    await expectError(login('nope', ''), 422, 'validation-failed', ['email', 'password']);
  });

  it('hides the session from scripts and other sites', async () => {
    const { headers } = await login('admin@example.com');
    const [sid = '', xsrf = ''] = headers.getSetCookie();
    expect(sid).toMatch(/^sid=[\w-]{43}; Path=\/; HttpOnly; SameSite=Lax$/);
    expect(xsrf).toMatch(/^XSRF-TOKEN=[\w-]{43}; Path=\/; SameSite=Lax$/);
  });

  it('replaces the session of someone who logs in again', async () => {
    const client = await api.logIn('faculty');
    const old = api.visitor();
    client.cookies.forEach((value, name) => old.cookies.set(name, value));
    await login('admin@example.com', SEED_PASSWORD, { client });
    expect((await session(client)).body.user.role).toBe('administrator');
    await expectError(session(old), 401, 'unauthenticated');
  });

  it('never accepts a session that the server did not create', async () => {
    const client = api.visitor();
    client.cookies.set('sid', 'chosen-by-someone-else');
    await expectError(session(client), 401, 'unauthenticated');
    await login('admin@example.com', SEED_PASSWORD, { client });
    expect(client.cookies.get('sid')).not.toBe('chosen-by-someone-else');
  });
});

describe('login limits', () => {
  it('makes an email wait after five wrong passwords, even with the right one', async () => {
    for (let attempt = 1; attempt <= 5; attempt++) {
      await expectError(login('chair@example.com', 'wrong'), 401, 'invalid-credentials');
    }
    await expectError(login('Chair@example.com'), 429, 'too-many-requests');
    expect((await login('faculty@example.com')).status).toBe(200);
  });

  it('counts an unknown email the same way, so the limit does not show who has an account', async () => {
    for (let attempt = 1; attempt <= 5; attempt++) {
      await expectError(login('nobody@example.com'), 401, 'invalid-credentials');
    }
    await expectError(login('nobody@example.com'), 429, 'too-many-requests');
  });

  it('starts again after a successful login', async () => {
    for (let round = 1; round <= 2; round++) {
      for (let attempt = 1; attempt <= 4; attempt++) {
        await expectError(login('chair@example.com', 'wrong'), 401, 'invalid-credentials');
      }
      expect((await login('chair@example.com')).status).toBe(200);
    }
  });

  it('makes a network wait after wrong passwords for many emails, but not others', async () => {
    await login('admin@example.com', 'wrong');
    await api.collections.attempts.updateMany({ _id: /^login:network/ }, { $set: { count: 100 } });
    await expectError(login('faculty@example.com'), 429, 'too-many-requests');
    const elsewhere = { network: '203.0.113.2' };
    expect((await login('faculty@example.com', SEED_PASSWORD, elsewhere)).status).toBe(200);
  });

  it('does not count successful logins against the network', async () => {
    await login('admin@example.com');
    const [record] = await api.collections.attempts.find({ _id: /^login:network/ }).toArray();
    expect(record?.count).toBe(0);
  });
});

describe('session', () => {
  it('ends with logout, also for a copy of the cookie', async () => {
    const client = await api.logIn('faculty');
    const copy = api.visitor();
    client.cookies.forEach((value, name) => copy.cookies.set(name, value));
    expect((await client.send('POST', '/auth/logout', {})).status).toBe(204);
    expect(client.cookies.size).toBe(0);
    await expectError(session(copy), 401, 'unauthenticated');
  });

  it('refuses changes without the right XSRF token, but still allows reading', async () => {
    const client = await api.logIn('faculty');
    const other = await api.logIn('admin');
    const right = client.cookies.get('XSRF-TOKEN') ?? '';
    for (const token of ['', 'wrong', other.cookies.get('XSRF-TOKEN') ?? '']) {
      client.cookies.set('XSRF-TOKEN', token);
      await expectError(client.send('POST', '/auth/logout', {}), 403, 'forbidden');
    }
    expect((await session(client)).status).toBe(200);
    client.cookies.set('XSRF-TOKEN', right);
    expect((await client.send('POST', '/auth/logout', {})).status).toBe(204);
  });

  it('ends after 2 hours without a request, and each request starts those again', async () => {
    const client = await api.logIn('faculty');
    const { sessions } = api.collections;
    const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000);

    await sessions.updateMany({}, { $set: { expiresAt: inMinutes(1) } });
    expect((await session(client)).status).toBe(200);
    const [extended] = await sessions.find().toArray();
    expect(extended?.expiresAt.getTime()).toBeGreaterThan(inMinutes(119).getTime());

    await sessions.updateMany({}, { $set: { expiresAt: inMinutes(-0.01) } });
    await expectError(session(client), 401, 'unauthenticated');
  });

  it('ends after 12 hours, however busy it is', async () => {
    const client = await api.logIn('faculty');
    const { sessions } = api.collections;
    const started = Date.now() - 11.5 * 60 * 60_000;
    await sessions.updateMany(
      {},
      { $set: { createdAt: new Date(started), expiresAt: new Date(Date.now() + 60_000) } },
    );
    await session(client);
    const [record] = await sessions.find().toArray();
    expect(record?.expiresAt.getTime()).toBe(started + 12 * 60 * 60_000);
  });

  it('follows a new role at once, and ends when the account is gone', async () => {
    const client = await api.logIn('faculty');
    const { users } = api.collections;
    await users.updateOne({ _id: 'user-03' }, { $set: { role: 'area-chair' } });
    expect((await session(client)).body.user.role).toBe('area-chair');
    await users.deleteOne({ _id: 'user-03' });
    await expectError(session(client), 401, 'unauthenticated');
  });

  it('is not readable from the database', async () => {
    const client = await api.logIn('faculty');
    const [record] = await api.collections.sessions.find().toArray();
    expect(JSON.stringify(record)).not.toContain(client.cookies.get('sid'));
  });
});

describe('signup', () => {
  const signup = (values: object, client = api.visitor()) =>
    client.send<Session>('POST', '/auth/signup', { ...NEW_ACCOUNT, ...values });

  it('creates a faculty account whatever role is sent, and signs in', async () => {
    const client = api.visitor();
    const { status, body } = await signup({ role: 'administrator' }, client);
    expect(status).toBe(201);
    expect(body.user).toMatchObject({
      employeeId: 'EMP-9000',
      name: 'New Person',
      email: 'new.person@example.com',
      role: 'faculty',
    });
    expect((await session(client)).body).toEqual(body);
    // Passwords are not trimmed.
    expect((await login('new.person@example.com', NEW_ACCOUNT.password)).status).toBe(200);
    await expectError(
      login('new.person@example.com', NEW_ACCOUNT.password.trim()),
      401,
      'invalid-credentials',
    );
  });

  it('checks every value before looking for duplicates', async () => {
    await expectError(api.visitor().send('POST', '/auth/signup', {}), 422, 'validation-failed', [
      'employeeId',
      'name',
      'email',
      'department',
      'password',
    ]);
    await expectError(
      signup({
        employeeId: 'x'.repeat(41),
        name: 'x'.repeat(121),
        email: 'admin@example.com',
        department: 'physics',
        password: 'x'.repeat(129),
      }),
      422,
      'validation-failed',
      ['employeeId', 'name', 'department', 'password'],
    );
    await expectError(signup({ password: 'x'.repeat(7) }), 422, 'validation-failed', ['password']);
  });

  it('reports every duplicate value in one 409', async () => {
    const taken = { email: 'ADMIN@example.com', employeeId: 'EMP-0002' };
    await expectError(signup(taken), 409, 'conflict', ['email', 'employeeId']);
  });

  it('limits how many accounts one network can try to create', async () => {
    await signup({ email: 'admin@example.com' });
    await api.collections.attempts.updateMany({ _id: /^signup:network/ }, { $set: { count: 50 } });
    await expectError(signup({}), 429, 'too-many-requests');
  });
});

describe('every other address', () => {
  it('needs a session', async () => {
    await expectError(api.visitor().send('POST', '/auth/logout', {}), 401, 'unauthenticated');
    await expectError(session(api.visitor()), 401, 'unauthenticated');
  });
});

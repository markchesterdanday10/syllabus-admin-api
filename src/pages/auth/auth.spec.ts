import { describe, expect, it } from 'vitest';
import type { SessionBody } from '../../shared/auth.types.ts';
import { ACCOUNTS, PASSWORD } from '../../testing/accounts.ts';
import { useApi } from '../../testing/api.utils.ts';
import { expectError } from '../../testing/errors.utils.ts';
import { getSession } from '../../testing/session.utils.ts';
import { logIn } from './auth.spec.utils.ts';

const api = useApi();

const NEW_ACCOUNT = {
  employeeId: ' EMP-9000 ',
  name: ' New Person ',
  email: ' New.Person@Example.com ',
  department: 'wmad',
  password: ' spaced password ',
};

describe('login', () => {
  it.each([
    ['admin@example.com', 'administrator'],
    ['chair@example.com', 'area-chair'],
    ['faculty@example.com', 'faculty'],
  ])('signs in %s as %s and keeps the session', async (email, role) => {
    const client = api.visitor();
    const { status, body } = await logIn(client, email.toUpperCase());
    expect(status).toBe(200);
    expect(body.user).toMatchObject({ email, role });
    expect((await getSession(client)).body).toEqual(body);
  });

  it('answers the same for an unknown email and a wrong password', async () => {
    const [unknown, wrong] = await Promise.all([
      logIn(api.visitor(), 'nobody@example.com'),
      logIn(api.visitor(), 'admin@example.com', 'short'),
    ]);
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
    await expectError(logIn(api.visitor(), 'nope', ''), 422, 'validation-failed', [
      'email',
      'password',
    ]);
  });

  it('hides the session from scripts and other sites', async () => {
    const { headers } = await logIn(api.visitor(), 'admin@example.com');
    const [sid = '', xsrf = ''] = headers.getSetCookie();
    expect(sid).toMatch(/^sid=[\w-]{43}; Path=\/; HttpOnly; SameSite=Lax$/);
    expect(xsrf).toMatch(/^XSRF-TOKEN=[\w-]{43}; Path=\/; SameSite=Lax$/);
  });

  it('replaces the session of someone who logs in again', async () => {
    const client = await api.logIn('faculty');
    const old = api.visitor();
    client.cookies.forEach((value, name) => old.cookies.set(name, value));
    await logIn(client, 'admin@example.com');
    expect((await getSession(client)).body.user.role).toBe('administrator');
    await expectError(getSession(old), 401, 'unauthenticated');
  });

  it('never accepts a session that the server did not create', async () => {
    const client = api.visitor();
    client.cookies.set('sid', 'chosen-by-someone-else');
    await expectError(getSession(client), 401, 'unauthenticated');
    await logIn(client, 'admin@example.com');
    expect(client.cookies.get('sid')).not.toBe('chosen-by-someone-else');
  });
});

describe('login limits', () => {
  it('makes an email wait after five wrong passwords, even with the right one', async () => {
    for (let attempt = 1; attempt <= 5; attempt++) {
      await expectError(
        logIn(api.visitor(), 'chair@example.com', 'wrong'),
        401,
        'invalid-credentials',
      );
    }
    await expectError(logIn(api.visitor(), 'Chair@example.com'), 429, 'too-many-requests');
    expect((await logIn(api.visitor(), 'faculty@example.com')).status).toBe(200);
  });

  it('counts an unknown email the same way, so the limit does not show who has an account', async () => {
    for (let attempt = 1; attempt <= 5; attempt++) {
      await expectError(logIn(api.visitor(), 'nobody@example.com'), 401, 'invalid-credentials');
    }
    await expectError(logIn(api.visitor(), 'nobody@example.com'), 429, 'too-many-requests');
  });

  it('starts again after a successful login', async () => {
    for (let round = 1; round <= 2; round++) {
      for (let attempt = 1; attempt <= 4; attempt++) {
        await expectError(
          logIn(api.visitor(), 'chair@example.com', 'wrong'),
          401,
          'invalid-credentials',
        );
      }
      expect((await logIn(api.visitor(), 'chair@example.com')).status).toBe(200);
    }
  });

  it('makes a network wait after wrong passwords for many emails, but not others', async () => {
    await logIn(api.visitor(), 'admin@example.com', 'wrong');
    await api.collections.attempts.updateMany({ _id: /^login:network/ }, { $set: { count: 100 } });
    await expectError(logIn(api.visitor(), 'faculty@example.com'), 429, 'too-many-requests');
    const elsewhere = '203.0.113.2';
    expect((await logIn(api.visitor(), 'faculty@example.com', PASSWORD, elsewhere)).status).toBe(
      200,
    );
  });

  it('does not count successful logins against the network', async () => {
    await logIn(api.visitor(), 'admin@example.com');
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
    await expectError(getSession(copy), 401, 'unauthenticated');
  });

  it('refuses changes without the right XSRF token, but still allows reading', async () => {
    const client = await api.logIn('faculty');
    const other = await api.logIn('admin');
    const right = client.cookies.get('XSRF-TOKEN') ?? '';
    for (const token of ['', 'wrong', other.cookies.get('XSRF-TOKEN') ?? '']) {
      client.cookies.set('XSRF-TOKEN', token);
      await expectError(client.send('POST', '/auth/logout', {}), 403, 'forbidden');
    }
    expect((await getSession(client)).status).toBe(200);
    client.cookies.set('XSRF-TOKEN', right);
    expect((await client.send('POST', '/auth/logout', {})).status).toBe(204);
  });

  it('ends after 2 hours without a request, and each request starts those again', async () => {
    const client = await api.logIn('faculty');
    const { sessions } = api.collections;
    const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000);

    await sessions.updateMany({}, { $set: { expiresAt: inMinutes(1) } });
    expect((await getSession(client)).status).toBe(200);
    const [extended] = await sessions.find().toArray();
    expect(extended?.expiresAt.getTime()).toBeGreaterThan(inMinutes(119).getTime());

    await sessions.updateMany({}, { $set: { expiresAt: inMinutes(-0.01) } });
    await expectError(getSession(client), 401, 'unauthenticated');
  });

  it('ends after 12 hours, however busy it is', async () => {
    const client = await api.logIn('faculty');
    const { sessions } = api.collections;
    const started = Date.now() - 11.5 * 60 * 60_000;
    await sessions.updateMany(
      {},
      { $set: { createdAt: new Date(started), expiresAt: new Date(Date.now() + 60_000) } },
    );
    await getSession(client);
    const [record] = await sessions.find().toArray();
    expect(record?.expiresAt.getTime()).toBe(started + 12 * 60 * 60_000);
  });

  it('follows a new role at once, and ends when the account is gone', async () => {
    const client = await api.logIn('faculty');
    const { users } = api.collections;
    const { _id } = ACCOUNTS.faculty;
    await users.updateOne({ _id }, { $set: { role: 'area-chair' } });
    expect((await getSession(client)).body.user.role).toBe('area-chair');
    await users.deleteOne({ _id });
    await expectError(getSession(client), 401, 'unauthenticated');
  });

  it('is not readable from the database', async () => {
    const client = await api.logIn('faculty');
    const [record] = await api.collections.sessions.find().toArray();
    expect(JSON.stringify(record)).not.toContain(client.cookies.get('sid'));
  });
});

describe('signup', () => {
  const signup = (values: object, client = api.visitor()) =>
    client.send<SessionBody>('POST', '/auth/signup', { ...NEW_ACCOUNT, ...values });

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
    expect((await getSession(client)).body).toEqual(body);
    // Passwords are not trimmed.
    expect(
      (await logIn(api.visitor(), 'new.person@example.com', NEW_ACCOUNT.password)).status,
    ).toBe(200);
    await expectError(
      logIn(api.visitor(), 'new.person@example.com', NEW_ACCOUNT.password.trim()),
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

  it("refuses a super admin's email, also when it has no account", async () => {
    await expectError(signup({ email: 'Super@Example.com' }), 409, 'conflict', ['email']);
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
    await expectError(getSession(api.visitor()), 401, 'unauthenticated');
  });
});

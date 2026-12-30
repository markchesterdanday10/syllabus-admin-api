import { describe, expect, it } from 'vitest';
import { expectError } from '../testing/api-client.ts';
import { useApi } from '../testing/api.ts';
import { SEED_PASSWORD } from '../testing/seed.ts';

const api = useApi();

const login = (email: string, password: string) =>
  api.visitor().send('POST', '/auth/login', { email, password });
const forgot = (email: string, headers = {}) =>
  api.visitor().send('POST', '/auth/forgot-password', { email }, headers);
const reset = (token: string, password: string) =>
  api.visitor().send('POST', '/auth/reset-password', { token, password });

/** Asks for a link and reads the token from the email. */
async function requestToken(email: string): Promise<string> {
  const before = api.mails.length;
  expect((await forgot(email)).status).toBe(204);
  await expect.poll(() => api.mails.length).toBe(before + 1);
  const mail = api.mails.at(-1);
  expect(mail?.to).toBe(email.toLowerCase());
  const link = new URL(mail?.link ?? '');
  expect(link.origin + link.pathname).toBe('https://panel.example.com/reset-password');
  return link.searchParams.get('token') ?? '';
}

describe('forgot password', () => {
  it('answers the same for an unknown email, but sends nothing', async () => {
    expect((await forgot('nobody@example.com')).status).toBe(204);
    await requestToken('Chair@Example.com');
    expect(api.mails).toHaveLength(1);
    await expectError(forgot('nope'), 422, 'validation-failed', ['email']);
  });

  it('sends the link to the configured address, whatever the request says', async () => {
    await forgot('chair@example.com', { 'X-Forwarded-Host': 'evil.example', Host: 'evil.example' });
    await expect.poll(() => api.mails.length).toBe(1);
    expect(api.mails[0]?.link).toMatch(/^https:\/\/panel\.example\.com\//);
  });

  it.each(['chair@example.com', 'nobody@example.com'])('allows %s 3 times an hour', async (who) => {
    for (let request = 1; request <= 3; request++) {
      expect((await forgot(who)).status).toBe(204);
    }
    await expectError(forgot(who), 429, 'too-many-requests');
  });
});

describe('reset password', () => {
  it('changes the password once', async () => {
    const token = await requestToken('chair@example.com');
    expect((await reset(token, 'new-password')).status).toBe(204);
    expect((await login('chair@example.com', 'new-password')).status).toBe(200);
    await expectError(login('chair@example.com', SEED_PASSWORD), 401, 'invalid-credentials');
    await expectError(reset(token, 'other-password'), 422, 'validation-failed', ['token']);
  });

  it('ends every session and every other link of that person only', async () => {
    const [chair, faculty] = [await api.logIn('chair'), await api.logIn('faculty')];
    const other = await requestToken('chair@example.com');
    const token = await requestToken('chair@example.com');
    await reset(token, 'new-password');
    await expectError(chair.send('GET', '/auth/session'), 401, 'unauthenticated');
    await expectError(reset(other, 'other-password'), 422, 'validation-failed', ['token']);
    expect((await faculty.send('GET', '/auth/session')).status).toBe(200);
  });

  it('lets someone log in who was waiting after too many wrong passwords', async () => {
    for (let attempt = 1; attempt <= 6; attempt++) {
      await login('chair@example.com', 'wrong');
    }
    await expectError(login('chair@example.com', SEED_PASSWORD), 429, 'too-many-requests');
    await reset(await requestToken('chair@example.com'), 'new-password');
    expect((await login('chair@example.com', 'new-password')).status).toBe(200);
  });

  it('refuses wrong and expired links, and keeps the link after a password that is too short', async () => {
    await expectError(reset('wrong', 'new-password'), 422, 'validation-failed', ['token']);
    const token = await requestToken('chair@example.com');
    await expectError(reset(token, 'short'), 422, 'validation-failed', ['password']);
    await api.collections.passwordResets.updateMany({}, { $set: { expiresAt: new Date() } });
    await expectError(reset(token, 'new-password'), 422, 'validation-failed', ['token']);
  });

  it('works once when a link is used twice at the same moment', async () => {
    const token = await requestToken('chair@example.com');
    const answers = await Promise.all([reset(token, 'password-1'), reset(token, 'password-2')]);
    expect(answers.map(({ status }) => status).sort()).toEqual([204, 422]);
  });

  it('does not store the token', async () => {
    const token = await requestToken('chair@example.com');
    const [record] = await api.collections.passwordResets.find().toArray();
    expect(JSON.stringify(record)).not.toContain(token);
  });
});

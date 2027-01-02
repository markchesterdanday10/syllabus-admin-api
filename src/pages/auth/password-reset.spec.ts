import { describe, expect, it } from 'vitest';
import { useApi } from '../../testing/api.utils.ts';
import { expectError } from '../../testing/errors.utils.ts';
import { SEED_PASSWORD } from '../../testing/seed-data.ts';
import { forgotPassword, logIn, requestResetToken, resetPassword } from './auth.spec.utils.ts';

const api = useApi();

describe('forgot password', () => {
  it('answers the same for an unknown email, but sends nothing', async () => {
    expect((await forgotPassword(api, 'nobody@example.com')).status).toBe(204);
    await requestResetToken(api, 'Chair@Example.com');
    expect(api.mails).toHaveLength(1);
    await expectError(forgotPassword(api, 'nope'), 422, 'validation-failed', ['email']);
  });

  it('sends the link to the configured address, whatever the request says', async () => {
    await forgotPassword(api, 'chair@example.com', {
      'X-Forwarded-Host': 'evil.example',
      Host: 'evil.example',
    });
    await expect.poll(() => api.mails.length).toBe(1);
    expect(api.mails[0]?.link).toMatch(/^https:\/\/panel\.example\.com\//);
  });

  it.each(['chair@example.com', 'nobody@example.com'])('allows %s 3 times an hour', async (who) => {
    for (let request = 1; request <= 3; request++) {
      expect((await forgotPassword(api, who)).status).toBe(204);
    }
    await expectError(forgotPassword(api, who), 429, 'too-many-requests');
  });
});

describe('reset password', () => {
  it('changes the password once', async () => {
    const token = await requestResetToken(api, 'chair@example.com');
    expect((await resetPassword(api, token, 'new-password')).status).toBe(204);
    expect((await logIn(api.visitor(), 'chair@example.com', 'new-password')).status).toBe(200);
    await expectError(
      logIn(api.visitor(), 'chair@example.com', SEED_PASSWORD),
      401,
      'invalid-credentials',
    );
    await expectError(resetPassword(api, token, 'other-password'), 422, 'validation-failed', [
      'token',
    ]);
  });

  it('ends every session and every other link of that person only', async () => {
    const [chair, faculty] = [await api.logIn('chair'), await api.logIn('faculty')];
    const other = await requestResetToken(api, 'chair@example.com');
    const token = await requestResetToken(api, 'chair@example.com');
    await resetPassword(api, token, 'new-password');
    await expectError(chair.send('GET', '/auth/session'), 401, 'unauthenticated');
    await expectError(resetPassword(api, other, 'other-password'), 422, 'validation-failed', [
      'token',
    ]);
    expect((await faculty.send('GET', '/auth/session')).status).toBe(200);
  });

  it('lets someone log in who was waiting after too many wrong passwords', async () => {
    for (let attempt = 1; attempt <= 6; attempt++) {
      await logIn(api.visitor(), 'chair@example.com', 'wrong');
    }
    await expectError(
      logIn(api.visitor(), 'chair@example.com', SEED_PASSWORD),
      429,
      'too-many-requests',
    );
    await resetPassword(api, await requestResetToken(api, 'chair@example.com'), 'new-password');
    expect((await logIn(api.visitor(), 'chair@example.com', 'new-password')).status).toBe(200);
  });

  it('refuses wrong and expired links, and keeps the link after a password that is too short', async () => {
    await expectError(resetPassword(api, 'wrong', 'new-password'), 422, 'validation-failed', [
      'token',
    ]);
    const token = await requestResetToken(api, 'chair@example.com');
    await expectError(resetPassword(api, token, 'short'), 422, 'validation-failed', ['password']);
    await api.collections.passwordResets.updateMany({}, { $set: { expiresAt: new Date() } });
    await expectError(resetPassword(api, token, 'new-password'), 422, 'validation-failed', [
      'token',
    ]);
  });

  it('works once when a link is used twice at the same moment', async () => {
    const token = await requestResetToken(api, 'chair@example.com');
    const answers = await Promise.all([
      resetPassword(api, token, 'password-1'),
      resetPassword(api, token, 'password-2'),
    ]);
    expect(answers.map(({ status }) => status).sort()).toEqual([204, 422]);
  });

  it('does not store the token', async () => {
    const token = await requestResetToken(api, 'chair@example.com');
    const [record] = await api.collections.passwordResets.find().toArray();
    expect(JSON.stringify(record)).not.toContain(token);
  });
});

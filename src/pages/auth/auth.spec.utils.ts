import { expect } from 'vitest';
import type { SessionBody } from '../../shared/auth.types.ts';
import type { ApiClient } from '../../testing/api-client.ts';
import { SEED_PASSWORD } from '../../testing/seed-data.ts';
import type { TestApi } from '../../testing/testing.types.ts';

/** `network` is the address that the request seems to come from. */
export const logIn = (
  client: ApiClient,
  email: string,
  password = SEED_PASSWORD,
  network = '203.0.113.1',
) =>
  client.send<SessionBody>(
    'POST',
    '/auth/login',
    { email, password },
    { 'X-Forwarded-For': network },
  );

export const forgotPassword = (api: TestApi, email: string, headers = {}) =>
  api.visitor().send('POST', '/auth/forgot-password', { email }, headers);

export const resetPassword = (api: TestApi, token: string, password: string) =>
  api.visitor().send('POST', '/auth/reset-password', { token, password });

/** Asks for a link and reads the token from the email. */
export async function requestResetToken(api: TestApi, email: string): Promise<string> {
  const before = api.mails.length;
  expect((await forgotPassword(api, email)).status).toBe(204);
  await expect.poll(() => api.mails.length).toBe(before + 1);
  const mail = api.mails.at(-1);
  expect(mail?.to).toBe(email.toLowerCase());
  const link = new URL(mail?.link ?? '');
  expect(link.origin + link.pathname).toBe('https://panel.example.com/reset-password');
  return link.searchParams.get('token') ?? '';
}

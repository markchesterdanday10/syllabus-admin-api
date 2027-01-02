import { expect, it } from 'vitest';
import { loggedBy } from '../testing/logged.utils.ts';
import { LogMailer } from './mailer.ts';

it('shows the link in development only, and never the email', async () => {
  const logged = (production: boolean) =>
    loggedBy((logger) =>
      new LogMailer(logger, { production }).sendPasswordReset(
        'rowan@example.com',
        'http://localhost:4200/reset-password?token=abc',
      ),
    );
  expect(await logged(false)).toContain('token=abc');
  expect(await logged(true)).not.toContain('abc');
  expect(await logged(true)).toContain('no mail service');
  expect((await logged(false)) + (await logged(true))).not.toContain('rowan');
});

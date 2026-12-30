import { expect, it } from 'vitest';
import { createLogger } from '../logger.ts';
import { logMailer } from './mailer.ts';

async function logged(production: boolean): Promise<string> {
  let output = '';
  const logger = createLogger(
    { production: true, logLevel: 'info' },
    { write: (line) => (output += line) },
  );
  await logMailer(logger, { production }).sendPasswordReset(
    'rowan@example.com',
    'http://localhost:4200/reset-password?token=abc',
  );
  return output;
}

it('shows the link in development only, and never the email', async () => {
  expect(await logged(false)).toContain('token=abc');
  expect(await logged(true)).not.toContain('abc');
  expect(await logged(true)).toContain('no mail service');
  expect((await logged(false)) + (await logged(true))).not.toContain('rowan');
});

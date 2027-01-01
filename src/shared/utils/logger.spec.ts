import { describe, expect, it } from 'vitest';
import { loggedBy } from '../../testing/logged.utils.ts';

describe('createLogger', () => {
  const logged = (error: unknown) =>
    loggedBy((logger) => {
      logger.error({ err: error }, 'Request failed');
    });

  it('logs the type, code and place of an error', async () => {
    const output = await logged(Object.assign(new TypeError('Not a function'), { code: 'E_TEST' }));
    expect(output).toContain('Request failed');
    expect(output).toContain('TypeError');
    expect(output).toContain('E_TEST');
    expect(output).toContain('logger.spec.ts');
  });

  it('keeps the values of a rejected record out of the log', async () => {
    const error = Object.assign(
      new Error('E11000 duplicate key error index: email_1 dup key: { email: "sam@example.com" }'),
      { code: 11000, keyValue: { email: 'sam@example.com' } },
    );
    const output = await logged(new Error('Could not save', { cause: error }));
    expect(output).toContain('E11000');
    expect(output).toContain('email_1');
    expect(output).not.toContain('sam@example.com');
  });

  it('does not log a thrown value that is not an error', async () => {
    expect(await logged('password123')).not.toContain('password123');
  });
});

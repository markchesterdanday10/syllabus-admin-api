import { describe, expect, it } from 'vitest';
import { createLogger } from './logger.ts';

function logged(error: unknown): string {
  let output = '';
  const logger = createLogger(
    { production: true, logLevel: 'info' },
    { write: (line) => (output += line) },
  );
  logger.error({ err: error }, 'Request failed');
  return output;
}

describe('createLogger', () => {
  it('logs the type, code and place of an error', () => {
    const output = logged(Object.assign(new TypeError('Not a function'), { code: 'E_TEST' }));
    expect(output).toContain('Request failed');
    expect(output).toContain('TypeError');
    expect(output).toContain('E_TEST');
    expect(output).toContain('logger.spec.ts');
  });

  it('keeps the values of a rejected record out of the log', () => {
    const error = Object.assign(
      new Error('E11000 duplicate key error index: email_1 dup key: { email: "sam@example.com" }'),
      { code: 11000, keyValue: { email: 'sam@example.com' } },
    );
    const output = logged(new Error('Could not save', { cause: error }));
    expect(output).toContain('E11000');
    expect(output).toContain('email_1');
    expect(output).not.toContain('sam@example.com');
  });

  it('does not log a thrown value that is not an error', () => {
    expect(logged('password123')).not.toContain('password123');
  });
});

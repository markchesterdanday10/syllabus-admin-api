import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDatabase } from '../testing/database.utils.ts';
import { TEST_CONFIG } from '../testing/test-config.ts';
import { createLogger } from '../shared/utils/logger.ts';
import { Container } from './container.ts';
import type { GivenParts } from './container.types.ts';

const database = useDatabase();
let given: GivenParts;

beforeEach(() => {
  given = { config: TEST_CONFIG, logger: createLogger(TEST_CONFIG), database: database() };
});

describe('Container', () => {
  it('creates a part only once', () => {
    const limiter = vi.fn(() => new Container(given).get('limiter'));
    const parts = new Container(given, { limiter });
    parts.get('app');
    expect(parts.get('limiter')).toBe(parts.get('limiter'));
    expect(limiter).toHaveBeenCalledOnce();
  });

  it('gives a replacement to every part that needs it', async () => {
    const sendPasswordReset = vi.fn(() => Promise.resolve());
    const parts = new Container(given, { mailer: () => ({ sendPasswordReset }) });
    await parts.get('authService').signup(
      {
        email: 'rowan@example.com',
        password: 'password123',
        employeeId: 'EMP-1',
        name: 'Rowan',
        department: 'wmad',
      },
      'network',
    );
    await parts.get('passwordResetService').sendLink('rowan@example.com');
    expect(sendPasswordReset).toHaveBeenCalledOnce();
  });

  it('names the parts that need each other', () => {
    const parts = new Container(given, {
      mailer: (others) => {
        others.get('passwordResetService');
        return { sendPasswordReset: () => Promise.resolve() };
      },
    });
    expect(() => parts.get('passwordResetService')).toThrow(
      'passwordResetService > mailer > passwordResetService',
    );
  });
});

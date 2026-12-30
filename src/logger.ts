import { type DestinationStream, type Logger, pino } from 'pino';
import type { Config } from './shared/config.types.ts';

/** Readable lines in development, JSON for a log service in production. */
export function createLogger(
  { production, logLevel }: Pick<Config, 'production' | 'logLevel'>,
  destination?: DestinationStream,
): Logger {
  const options = { level: logLevel, base: null, serializers: { err: describeError } };
  if (destination) {
    return pino(options, destination);
  }
  return pino({
    ...options,
    ...(!production && {
      transport: {
        target: 'pino-pretty',
        options: { singleLine: true, translateTime: 'SYS:HH:MM:ss' },
      },
    }),
  });
}

/**
 * Database errors carry the record that caused them, so only known-safe parts are logged, not
 * every property as pino does by default.
 */
export function describeError(error: unknown): unknown {
  if (!(error instanceof Error)) {
    return { type: typeof error };
  }
  return {
    type: error.name,
    ...('code' in error && { code: error.code }),
    stack: withoutValues(error.stack ?? error.message),
    ...(error.cause !== undefined && { cause: describeError(error.cause) }),
  };
}

/** A duplicate key message ends with the value, for example an email address. */
function withoutValues(text: string): string {
  return text.replaceAll(/dup key: \{.*\}/g, 'dup key: [hidden]');
}

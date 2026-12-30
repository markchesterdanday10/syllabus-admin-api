import { type DestinationStream, type Logger, pino } from 'pino';
import { describeError } from './logger.utils.ts';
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

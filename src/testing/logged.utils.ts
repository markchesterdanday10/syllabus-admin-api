import type { Logger } from 'pino';
import { createLogger } from '../shared/utils/logger.ts';

/** Everything that `work` writes to the log. */
export async function loggedBy(work: (logger: Logger) => unknown): Promise<string> {
  let output = '';
  const logger = createLogger(
    { production: true, logLevel: 'info' },
    { write: (line) => (output += line) },
  );
  await work(logger);
  return output;
}

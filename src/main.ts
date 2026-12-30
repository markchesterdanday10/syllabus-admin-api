import { readConfig } from './config.ts';
import { connectDatabase } from './db/database.ts';
import { createLogger } from './logger.ts';
import { startServer } from './server.ts';

const config = readConfig(process.env);
const logger = createLogger(config);

try {
  startServer(config, logger, await connectDatabase(config.databaseUri));
} catch (error) {
  const hint = config.production ? '' : ' Start it with "pnpm db", in another terminal.';
  logger.fatal({ err: error }, `Could not connect to the database.${hint}`);
  process.exitCode = 1;
}

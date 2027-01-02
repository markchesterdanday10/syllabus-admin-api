import settings from 'config';
import { readConfig } from './config.ts';
import { MongoDatabase } from './db/database.ts';
import { createLogger } from './shared/utils/logger.ts';
import { startServer } from './server.ts';

const config = readConfig(settings, process.env.NODE_ENV);
const logger = createLogger(config);

try {
  startServer(config, logger, await MongoDatabase.connect(config.databaseUri));
} catch (error) {
  const hint = config.production ? '' : ' Start it with "pnpm db".';
  logger.fatal({ err: error }, `Could not connect to the database.${hint}`);
  process.exitCode = 1;
}

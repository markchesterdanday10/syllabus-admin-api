import settings from 'config';
import { readConfig } from './config.ts';
import { Container } from './container/container.ts';
import { MongoDatabase } from './db/database.ts';
import { createLogger } from './shared/utils/logger.ts';

const config = readConfig(settings, process.env.NODE_ENV);
const logger = createLogger(config);

try {
  const database = await MongoDatabase.connect(config.databaseUri);
  new Container({ config, logger, database }).get('server').start();
} catch (error) {
  const hint = config.production ? '' : ' Start it with "pnpm db".';
  logger.fatal({ err: error }, `Could not connect to the database.${hint}`);
  process.exitCode = 1;
}

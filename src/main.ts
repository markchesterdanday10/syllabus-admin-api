import { createApi } from './api.ts';
import { createApp } from './app.ts';
import { readConfig } from './config.ts';
import { connectDatabase } from './db/database.ts';
import { docsRoutes } from './docs/docs.routes.ts';
import { createLogger } from './logger.ts';
import { logMailer } from './mail/mailer.ts';
import type { Database } from './shared/database.types.ts';

const config = readConfig(process.env);
const logger = createLogger(config);

try {
  start(await connectDatabase(config.databaseUri));
} catch (error) {
  const hint = config.production ? '' : ' Start it with "pnpm db", in another terminal.';
  logger.fatal({ err: error }, `Could not connect to the database.${hint}`);
  process.exitCode = 1;
}

function start(database: Database): void {
  const app = createApp({
    logger,
    trustedProxies: config.trustedProxies,
    api: createApi({ config, database, logger, mailer: logMailer(logger, config) }),
    checkHealth: database.ping,
    // Strangers do not need a map of the server, or a page to try it from.
    docs: config.production ? undefined : docsRoutes(),
  });
  const server = app.listen(config.port, config.host, (error) => {
    if (error) {
      logger.fatal({ err: error }, `Could not listen on port ${config.port}`);
      process.exitCode = 1;
      void database.close();
      return;
    }
    const address = `http://${config.host}:${config.port}`;
    logger.info(`Listening on ${address}`);
    if (!config.production) {
      logger.info(`API documentation on ${address}/docs`);
    }
  });

  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      logger.info('Stopping');
      // Requests that are being answered may finish before the database is closed.
      server.close(() => void database.close());
    });
  }
}

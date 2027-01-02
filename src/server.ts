import type { Server as HttpServer } from 'node:http';
import type { Logger } from 'pino';
import type { App } from './app.ts';
import type { Config } from './shared/config.types.ts';
import type { Database } from './shared/database.types.ts';

/** Listens for requests until the process is told to stop. */
export class Server {
  readonly #app: App;
  readonly #config: Config;
  readonly #logger: Logger;
  readonly #database: Database;

  constructor(app: App, config: Config, logger: Logger, database: Database) {
    this.#app = app;
    this.#config = config;
    this.#logger = logger;
    this.#database = database;
  }

  start(): void {
    const { host, port, production } = this.#config;
    const server = this.#app.express.listen(port, host, (error) => {
      if (error) {
        this.#logger.fatal({ err: error }, `Could not listen on port ${port}`);
        process.exitCode = 1;
        void this.#database.close();
        return;
      }
      const address = `http://${host}:${port}`;
      this.#logger.info(`Listening on ${address}`);
      if (!production) {
        this.#logger.info(`API documentation on ${address}/docs`);
      }
    });
    for (const signal of ['SIGINT', 'SIGTERM'] as const) {
      process.once(signal, () => {
        this.#stop(server);
      });
    }
  }

  #stop(server: HttpServer): void {
    this.#logger.info('Stopping');
    // Requests that are being answered may finish before the database is closed.
    server.close(() => void this.#database.close());
  }
}

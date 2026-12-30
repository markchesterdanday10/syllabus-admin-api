import { once } from 'node:events';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, expect } from 'vitest';
import { createApi } from '../api.ts';
import { createApp } from '../app.ts';
import { createLogger } from '../logger.ts';
import { ApiClient } from './api-client.ts';
import { useDatabase } from './database.ts';
import { SEED_PASSWORD, seedDatabase } from './seed.ts';
import type { TestApi } from './testing.types.ts';

/** Runs the whole server for the current spec file, with the seed's data before each test. */
export function useApi(): TestApi {
  const database = useDatabase();
  let server: Server;
  let origin: string;
  const mails: TestApi['mails'] = [];

  beforeAll(async () => {
    const logger = createLogger({ production: true, logLevel: 'error' });
    const app = createApp({
      logger,
      // Lets a test choose its network with the X-Forwarded-For header.
      trustedProxies: 1,
      api: createApi({
        config: { production: false, appUrl: 'https://panel.example.com' },
        database: database(),
        logger,
        mailer: {
          sendPasswordReset: (to, link) => {
            mails.push({ to, link });
            return Promise.resolve();
          },
        },
      }),
      checkHealth: database().ping,
    });
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  beforeEach(async () => {
    mails.length = 0;
    await seedDatabase(database());
  });
  afterAll(() => {
    server.closeAllConnections();
    server.close();
  });

  const visitor = () => new ApiClient(origin);
  return {
    get database() {
      return database();
    },
    get collections() {
      return database().collections;
    },
    mails,
    visitor,
    async logIn(who) {
      const client = visitor();
      const email = typeof who === 'string' ? `${who}@example.com` : who.email;
      const { status } = await client.send('POST', '/auth/login', {
        email,
        password: SEED_PASSWORD,
      });
      expect(status).toBe(200);
      return client;
    },
  };
}

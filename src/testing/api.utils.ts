import { once } from 'node:events';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Express } from 'express';
import { afterAll, beforeAll, beforeEach, expect } from 'vitest';
import { createApi } from '../api.ts';
import { createApp } from '../app.ts';
import { createLogger } from '../shared/utils/logger.ts';
import type { Database } from '../shared/database.types.ts';
import { ApiClient } from './api-client.ts';
import { useDatabase } from './database.utils.ts';
import { SEED_PASSWORD } from './seed-data.ts';
import { seedDatabase } from './seed.utils.ts';
import type { TestApi, TestAppOptions } from './testing.types.ts';

/** The whole server on a test database. Emails are added to `mails` instead of being sent. */
export function createTestApp(
  database: Database,
  { mails = [], docs }: TestAppOptions = {},
): Express {
  const logger = createLogger({ production: true, logLevel: 'error' });
  return createApp({
    logger,
    // Lets a test choose its network with the X-Forwarded-For header.
    trustedProxies: 1,
    api: createApi({
      config: {
        production: false,
        appUrl: 'https://panel.example.com',
        superAdmins: ['super@example.com'],
      },
      database,
      logger,
      mailer: {
        sendPasswordReset: (to, link) => {
          mails.push({ to, link });
          return Promise.resolve();
        },
      },
    }),
    docs,
  });
}

/** Runs the whole server for the current spec file, with the seed's data before each test. */
export function useApi(): TestApi {
  const database = useDatabase();
  let server: Server;
  let origin: string;
  const mails: TestApi['mails'] = [];

  beforeAll(async () => {
    server = createTestApp(database(), { mails }).listen(0, '127.0.0.1');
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

import { once } from 'node:events';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Express } from 'express';
import { afterAll, beforeAll, beforeEach, expect } from 'vitest';
import { createApi } from '../api.ts';
import { App } from '../app.ts';
import { ErrorHandler } from '../http/error-handler.ts';
import { RequestLog } from '../http/request-log.ts';
import { createLogger } from '../shared/utils/logger.ts';
import type { Database } from '../shared/database.types.ts';
import { hashPassword } from '../shared/password.utils.ts';
import { ACCOUNTS, PASSWORD } from './accounts.ts';
import { ApiClient } from './api-client.ts';
import { useDatabase } from './database.utils.ts';
import { newUser } from './records.utils.ts';
import type { TestApi, TestAppOptions } from './testing.types.ts';

/** The whole server on a test database. Emails are added to `mails` instead of being sent. */
export function createTestApp(
  database: Database,
  { mails = [], docs }: TestAppOptions = {},
): Express {
  const logger = createLogger({ production: true, logLevel: 'error' });
  return new App({
    requestLog: new RequestLog(logger),
    errorHandler: new ErrorHandler(logger),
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
  }).express;
}

/** Runs the whole server for the current spec file, with only `ACCOUNTS` before each test. */
export function useApi(): TestApi {
  const database = useDatabase();
  let server: Server;
  let origin: string;
  const mails: TestApi['mails'] = [];
  // Hashing is slow on purpose, and every test adds accounts.
  let passwordHash: Promise<string> | undefined;

  const addUser: TestApi['addUser'] = async (values) => {
    passwordHash ??= hashPassword(PASSWORD);
    const user = newUser({ passwordHash: await passwordHash, ...values });
    await database().collections.users.insertOne(user);
    return user;
  };

  beforeAll(async () => {
    server = createTestApp(database(), { mails }).listen(0, '127.0.0.1');
    await once(server, 'listening');
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  beforeEach(async () => {
    mails.length = 0;
    await Promise.all(Object.values(ACCOUNTS).map(addUser));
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
    addUser,
    visitor,
    async logIn(who) {
      const client = visitor();
      const { email } = typeof who === 'string' ? ACCOUNTS[who] : who;
      const { status } = await client.send('POST', '/auth/login', { email, password: PASSWORD });
      expect(status).toBe(200);
      return client;
    },
  };
}
